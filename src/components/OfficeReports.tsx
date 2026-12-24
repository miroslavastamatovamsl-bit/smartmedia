import { useEffect, useState } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';

interface Report {
  id: string;
  billboard_id: string;
  title: string;
  description: string | null;
  performed_by: string | null;
  created_at: string;
  image_before_url: string | null;
  image_after_url: string | null;
}

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const thumb = { display: 'block', width: '100%', height: 140, objectFit: 'contain', background: '#f1f5f9', borderRadius: 8 } as const;

export function OfficeReports({ billboards, loggedIn }: { billboards: Billboard[]; loggedIn: boolean }) {
  const [billboardId, setBillboardId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reports, setReports] = useState<Report[]>([]);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [ready, setReady] = useState<{ id: string; files: File[] } | null>(null);
  const [status, setStatus] = useState('Зареждане…');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!loggedIn) return;
    let cancelled = false;
    const load = async () => {
      setStatus('Зареждане…');
      let query = supabase.from('activities')
        .select('id, billboard_id, title, description, performed_by, created_at, image_before_url, image_after_url')
        .order('created_at', { ascending: false })
        .limit(50);
      if (billboardId) query = query.eq('billboard_id', billboardId);
      if (from) query = query.gte('created_at', new Date(`${from}T00:00:00`).toISOString());
      if (to) query = query.lte('created_at', new Date(`${to}T23:59:59.999`).toISOString());
      const { data, error } = await query;
      if (cancelled) return;
      if (error) {
        setReports([]);
        setStatus('Отчетите не могат да се заредят.');
        return;
      }
      const paths = data.flatMap(r => [r.image_before_url, r.image_after_url]).filter((p): p is string => !!p);
      const map: Record<string, string> = {};
      if (paths.length) {
        const { data: signed } = await supabase.storage.from('maintenance-photos').createSignedUrls(paths, 3600);
        signed?.forEach(s => { if (s.path && s.signedUrl) map[s.path] = s.signedUrl; });
      }
      if (cancelled) return;
      setLinks(map);
      setReports(data);
      setStatus(data.length ? '' : 'Няма отчети за избрания билборд и период.');
    };
    void load();
    return () => { cancelled = true; };
  }, [loggedIn, billboardId, from, to]);

  const label = (r: Report) => billboards.find(b => b.id === r.billboard_id);

  // Споделя самите снимки (не връзки към частната папка)
  const share = async (r: Report) => {
    setNotice('');
    try {
      let files = ready?.id === r.id ? ready.files : null;
      if (!files) {
        const paths = [r.image_before_url, r.image_after_url].filter((p): p is string => !!p);
        files = await Promise.all(paths.map(async (path, i) => {
          const { data, error } = await supabase.storage.from('maintenance-photos').download(path);
          if (error) throw error;
          const kind = path === r.image_before_url ? 'predi' : 'sled';
          return new File([data], `${label(r)?.code ?? 'obekt'}-${kind}-${i + 1}.jpg`, { type: data.type || 'image/jpeg' });
        }));
        setReady({ id: r.id, files });
      }
      if (!navigator.canShare?.({ files })) {
        setNotice('Този браузър не споделя файлове. Отворете снимките и ги запазете.');
        return;
      }
      const b = label(r);
      await navigator.share({
        files,
        title: `Фотоотчет ${b?.code ?? ''}`,
        text: `Фотоотчет ${b?.code ?? ''}, ${b?.address ?? ''}, ${new Date(r.created_at).toLocaleDateString('bg-BG')}`
      });
    } catch (problem) {
      const name = (problem as { name?: string }).name;
      if (name === 'AbortError') return;
      setNotice(name === 'NotAllowedError' ? 'Снимките са готови. Натиснете „Сподели“ още веднъж.' : 'Споделянето не успя.');
    }
  };

  if (!loggedIn) return <div style={card}>Фотоотчетите се виждат само след вход.</div>;

  const photo = (path: string | null, name: string) => (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 12, fontWeight: 'bold' }}>{name}</div>
      {path && links[path]
        ? <a href={links[path]} target="_blank" rel="noreferrer"><img src={links[path]} alt={name} style={thumb} /></a>
        : <div style={{ ...thumb, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>—</div>}
    </div>
  );

  return (
    <div>
      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <select aria-label="Билборд" style={field} value={billboardId} onChange={e => setBillboardId(e.target.value)}>
          <option value="">Всички билбордове</option>
          {billboards.map(b => <option key={b.id} value={b.id}>{b.code} · {b.address}</option>)}
        </select>
        <label>От дата <input type="date" style={field} value={from} onChange={e => setFrom(e.target.value)} /></label>
        <label>До дата <input type="date" style={field} value={to} onChange={e => setTo(e.target.value)} /></label>
      </div>
      {status && <p style={{ color: '#64748b' }}>{status}</p>}
      {!status && reports.map(r => {
        const b = label(r);
        const hasPhoto = !!(r.image_before_url || r.image_after_url);
        return (
          <div key={r.id} style={card}>
            <b>{b?.code ?? '—'} · {r.image_after_url ? '✅ Приключен' : '🟠 Без снимка СЛЕД'}</b>
            <div style={{ fontSize: 13 }}>{b?.address}</div>
            <div style={{ fontSize: 12, color: '#64748b', margin: '4px 0' }}>{r.title} · {new Date(r.created_at).toLocaleString('bg-BG')}{r.performed_by && ` · ${r.performed_by}`}</div>
            {r.description && <p style={{ fontSize: 13, margin: '4px 0' }}>{r.description}</p>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {photo(r.image_before_url, 'ПРЕДИ')}
              {photo(r.image_after_url, 'СЛЕД')}
            </div>
            {hasPhoto && (
              <button type="button" onClick={() => void share(r)}
                style={{ width: '100%', padding: 12, marginTop: 8, borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold' }}>
                📤 Сподели към клиент
              </button>
            )}
            {notice && ready?.id === r.id && <p style={{ fontSize: 13 }}>{notice}</p>}
          </div>
        );
      })}
    </div>
  );
}
