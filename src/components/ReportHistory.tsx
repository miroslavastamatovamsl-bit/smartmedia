import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { uploadPhoto } from '../lib/uploadPhoto';
import { PhotoField, type Photo } from './PhotoField';

interface Report {
  id: string;
  title: string;
  description: string | null;
  performed_by: string;
  created_at: string;
  image_before_url: string | null;
  image_after_url: string | null;
}

const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const thumb = { display: 'block', width: '100%', height: 140, objectFit: 'contain', background: '#f1f5f9', borderRadius: 8 } as const;

export function ReportHistory({ billboardId, version, canDelete }: { billboardId: string; version: number; canDelete: boolean }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [closing, setClosing] = useState<{ id: string; photo: Photo | null } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error: readError } = await supabase.from('activities')
      .select('id, title, description, performed_by, created_at, image_before_url, image_after_url')
      .eq('billboard_id', billboardId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (readError) {
      setError('Историята не може да се зареди.');
      return;
    }
    // Снимките са в частна папка: нужни са временни адреси
    const paths = data.flatMap(r => [r.image_before_url, r.image_after_url]).filter((p): p is string => !!p);
    const map: Record<string, string> = {};
    if (paths.length) {
      const { data: signed } = await supabase.storage.from('maintenance-photos').createSignedUrls(paths, 3600);
      signed?.forEach(s => { if (s.path && s.signedUrl) map[s.path] = s.signedUrl; });
    }
    setError('');
    setLinks(map);
    setReports(data);
  }, [billboardId]);

  useEffect(() => {
    setReports([]);
    setClosing(null);
    void load();
  }, [load, version]);

  const close = async (report: Report) => {
    if (!closing?.photo) return;
    setBusy(true);
    try {
      const path = await uploadPhoto(billboardId, 'after', closing.photo.blob);
      const { data, error: saveError } = await supabase.from('activities')
        .update({ image_after_url: path })
        .eq('id', report.id)
        .is('image_after_url', null)
        .select('id');
      if (saveError || !data?.length) throw saveError ?? new Error('not updated');
      setClosing(null);
      await load();
    } catch {
      setError('Снимката СЛЕД не беше записана. Опитайте пак.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (report: Report) => {
    if (!window.confirm(`Да се изтрие ли окончателно отчетът „${report.title}“ заедно със снимките?`)) return;
    setBusy(true);
    setError('');
    const { data, error: deleteError } = await supabase.from('activities').delete().eq('id', report.id).select('id');
    if (deleteError || !data?.length) {
      setError('Отчетът не беше изтрит.');
    } else {
      const paths = [report.image_before_url, report.image_after_url].filter((p): p is string => !!p);
      const { error: fileError } = paths.length
        ? await supabase.storage.from('maintenance-photos').remove(paths)
        : { error: null };
      await load();
      if (fileError) setError('Отчетът е изтрит, но снимките останаха в Storage.');
    }
    setBusy(false);
  };

  const photo = (path: string | null, label: string) => (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 12, fontWeight: 'bold' }}>{label}</div>
      {path && links[path]
        ? <a href={links[path]} target="_blank" rel="noreferrer"><img src={links[path]} alt={label} style={thumb} /></a>
        : <div style={{ ...thumb, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>—</div>}
    </div>
  );

  return (
    <div style={{ marginBottom: 12 }}>
      <h3 style={{ color: '#881337' }}>🗂️ История на отчетите</h3>
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      {!error && !reports.length && <p style={{ color: '#64748b' }}>Няма записани отчети за този билборд.</p>}
      {reports.map(r => {
        const open = !!r.image_before_url && !r.image_after_url;
        return (
          <div key={r.id} style={{ ...card, borderColor: open ? '#f59e0b' : '#cbd5e1' }}>
            <b>{open ? '🟠 Отворен' : '✅ Приключен'} · {r.title}</b>
            <div style={{ fontSize: 12, color: '#64748b', margin: '4px 0' }}>
              {new Date(r.created_at).toLocaleString('bg-BG')} · {r.performed_by}
            </div>
            {r.description && <p style={{ fontSize: 13 }}>{r.description}</p>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {photo(r.image_before_url, 'ПРЕДИ')}
              {photo(r.image_after_url, 'СЛЕД')}
            </div>
            {open && closing?.id !== r.id && (
              <button type="button" onClick={() => setClosing({ id: r.id, photo: null })}
                style={{ width: '100%', padding: 12, marginTop: 8, borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold' }}>
                📸 Добави снимка СЛЕД
              </button>
            )}
            {closing?.id === r.id && (
              <div style={{ marginTop: 8 }}>
                <PhotoField label="Снимка СЛЕД" photo={closing.photo} onChange={p => setClosing({ id: r.id, photo: p })} />
                <button type="button" disabled={busy || !closing.photo} onClick={() => void close(r)}
                  style={{ width: '100%', padding: 12, marginTop: 8, borderRadius: 8 }}>
                  {busy ? 'Качване…' : '✅ Приключи отчета'}
                </button>
              </div>
            )}
            {canDelete && (
              <button type="button" disabled={busy} onClick={() => void remove(r)}
                style={{ marginTop: 12, padding: '8px 12px', borderRadius: 8, border: '1px solid #b91c1c', background: 'white', color: '#b91c1c' }}>
                🗑️ Изтрий
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
