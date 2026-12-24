import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';

interface Job {
  id: string;
  title: string;
  client_name: string | null;
  billboard_code: string;
  brief: string | null;
  due_date: string | null;
  status: string;
  comment: string | null;
  file_path: string | null;
  file_name: string | null;
  width: number | null;
  height: number | null;
}

const STATUS: Record<string, string> = {
  new: '🆕 Нова', in_design: '🎨 В работа', for_approval: '👀 За одобрение',
  corrections: '✏️ Корекции', approved: '✅ Одобрена', in_print: '🖨️ За печат'
};

const emptyForm = { title: '', client_name: '', billboard_code: '', brief: '', due_date: '' };

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer', display: 'inline-block', fontSize: 14 } as const;
const grey = { ...button, background: '#334155' } as const;

const today = () => new Date().toLocaleDateString('sv-SE'); // ГГГГ-ММ-ДД в местно време
const bgDate = (iso: string) => iso.split('-').reverse().join('.');

// Размери в пиксели; за PDF и други файлове, които браузърът не чете, връща null
const imageSize = (file: File) => new Promise<{ width: number; height: number } | null>(resolve => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(url); };
  img.onerror = () => { resolve(null); URL.revokeObjectURL(url); };
  img.src = url;
});

export function DesignerView({ billboards, loggedIn, canManage }: { billboards: Billboard[]; loggedIn: boolean; canManage: boolean }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [form, setForm] = useState<typeof emptyForm | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: problem } = await supabase.from('design_jobs').select('*').order('due_date', { ascending: true, nullsFirst: false });
    if (problem) setError('Задачите не могат да се заредят.');
    setJobs((data ?? []) as Job[]);
  }, []);

  useEffect(() => {
    if (loggedIn) void load();
  }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Задачите за дизайн се виждат само след вход.</div>;

  const change = async (query: PromiseLike<{ error: unknown; data: unknown[] | null }>) => {
    const { error: problem, data } = await query;
    const ok = !problem && !!data?.length;
    setError(ok ? '' : 'Промяната не беше записана.');
    await load();
    return ok;
  };

  const update = (job: Job, values: Partial<Job>) => change(supabase.from('design_jobs').update(values).eq('id', job.id).select('id'));

  const set = (key: keyof typeof emptyForm) => (e: { target: { value: string } }) => setForm(f => (f ? { ...f, [key]: e.target.value } : f));

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (await change(supabase.from('design_jobs').insert([{ ...form, due_date: form.due_date || null }]).select('id'))) setForm(null);
  };

  const upload = async (job: Job, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(job.id);
    setError('');
    const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const path = `design/${job.id}/${Date.now()}.${extension}`;
    const size = await imageSize(file);
    const { error: uploadError } = await supabase.storage.from('print-files').upload(path, file, { contentType: file.type || undefined });
    if (uploadError) {
      setError(`Файлът не беше качен: ${uploadError.message}`);
    } else if (await update(job, { file_path: path, file_name: file.name, width: size?.width ?? null, height: size?.height ?? null })) {
      if (job.file_path) await supabase.storage.from('print-files').remove([job.file_path]);
      setPreviews(p => ({ ...p, [job.id]: '' }));
    } else {
      await supabase.storage.from('print-files').remove([path]);
    }
    setBusy('');
  };

  const open = async (job: Job, download: boolean) => {
    if (!job.file_path) return;
    const { data, error: problem } = await supabase.storage.from('print-files')
      .createSignedUrl(job.file_path, 3600, download ? { download: job.file_name ?? true } : undefined);
    if (problem || !data) return setError('Файлът не може да се отвори.');
    if (download) window.location.assign(data.signedUrl);
    else setPreviews(p => ({ ...p, [job.id]: data.signedUrl }));
  };

  const remove = async (job: Job) => {
    if (!window.confirm(`Да се изтрие ли задачата „${job.title}“ и файлът към нея?`)) return;
    if (await change(supabase.from('design_jobs').delete().eq('id', job.id).select('id')) && job.file_path) {
      await supabase.storage.from('print-files').remove([job.file_path]);
    }
  };

  const done = (j: Job) => j.status === 'in_print';
  const shown = jobs.filter(j => done(j) === showDone);

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <h2 style={{ color: '#881337' }}>🎨 Дизайн и предпечат</h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <button type="button" style={showDone ? grey : button} onClick={() => setShowDone(false)}>Активни ({jobs.filter(j => !done(j)).length})</button>
        <button type="button" style={showDone ? button : grey} onClick={() => setShowDone(true)}>За печат ({jobs.filter(done).length})</button>
        {canManage && <button type="button" style={button} onClick={() => setForm(form ? null : emptyForm)}>{form ? '✕ Затвори' : '➕ Нова задача'}</button>}
      </div>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      {form && (
        <form onSubmit={create} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input required style={field} placeholder="Визия / кампания" value={form.title} onChange={set('title')} />
          <input style={field} placeholder="Клиент" value={form.client_name} onChange={set('client_name')} />
          <select required style={field} aria-label="Обект" value={form.billboard_code} onChange={set('billboard_code')}>
            <option value="">-- Изберете обект --</option>
            {billboards.map(b => <option key={b.id} value={b.code}>{b.code} ({b.size} м)</option>)}
          </select>
          <textarea style={field} rows={3} placeholder="Задание: текст, цветове, изисквания" value={form.brief} onChange={set('brief')} />
          <label>Срок<input style={field} type="date" value={form.due_date} onChange={set('due_date')} /></label>
          <button type="submit" style={button}>Запиши</button>
        </form>
      )}

      {!shown.length && <p style={{ color: '#64748b' }}>Няма задачи.</p>}
      {shown.map(job => {
        const size = billboards.find(b => b.code === job.billboard_code)?.size ?? '';
        const [w, h] = size.split(/[x×х]/i).map(Number);
        const dpi = job.width && w ? Math.round(job.width / (w / 0.0254)) : 0;
        const ratioOk = job.width && job.height && w && h ? Math.abs(job.width / job.height - w / h) / (w / h) < 0.02 : null;
        const late = job.due_date && job.due_date < today() && !done(job) && job.status !== 'approved';
        return (
          <div key={job.id} style={card}>
            <b>{job.title}</b>
            <div style={{ fontSize: 13 }}>{[job.billboard_code, size && `${size} м`, job.client_name].filter(Boolean).join(' · ')}</div>
            {job.due_date && <div style={{ fontSize: 13, color: late ? '#dc2626' : '#64748b' }}>Срок: {bgDate(job.due_date)}{late && ' – просрочена'}</div>}
            {job.brief && <p style={{ fontSize: 14, whiteSpace: 'pre-wrap', margin: '6px 0' }}>{job.brief}</p>}
            <select aria-label="Статус" style={{ ...field, margin: '6px 0' }} value={job.status} onChange={e => void update(job, { status: e.target.value })}>
              {Object.entries(STATUS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
            <textarea key={job.comment ?? ''} style={field} rows={2} placeholder="Коментар / корекции" defaultValue={job.comment ?? ''}
              onBlur={e => { if (e.target.value !== (job.comment ?? '')) void update(job, { comment: e.target.value }); }} />

            {job.file_name && (
              <div style={{ fontSize: 13, marginTop: 6 }}>
                📎 {job.file_name}
                {job.width ? (
                  <div>
                    {job.width} × {job.height} px · {dpi} DPI в реален размер
                    {ratioOk !== null && (ratioOk ? ' · ✅ пропорцията съвпада' : ' · ⚠️ пропорцията не съвпада')}
                  </div>
                ) : <div>Размерите не се проверяват за този вид файл.</div>}
              </div>
            )}
            {previews[job.id] && <img src={previews[job.id]} alt={job.title} style={{ display: 'block', maxWidth: '100%', borderRadius: 8, marginTop: 8 }} />}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              <label style={button}>
                {busy === job.id ? 'Качване…' : job.file_path ? '⬆️ Замени файла' : '⬆️ Качи визия'}
                <input type="file" accept="image/*,application/pdf,.tif,.tiff,.ai,.eps,.psd,.cdr" hidden disabled={!!busy} onChange={e => void upload(job, e)} />
              </label>
              {job.width && <button type="button" style={grey} onClick={() => void open(job, false)}>👁️ Преглед</button>}
              {job.file_path && <button type="button" style={grey} onClick={() => void open(job, true)}>⬇️ Изтегли</button>}
              {canManage && <button type="button" style={{ ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' }} onClick={() => void remove(job)}>🗑️ Изтрий</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
