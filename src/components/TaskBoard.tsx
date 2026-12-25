import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';
import { readCache, writeCache, type CachedUser } from '../lib/cache';
import { flush, listItems, saveItem, type OutboxItem } from '../lib/outbox';

export interface Task {
  id: string;
  billboard_id: string;
  tech_id: string | null;
  type: 'installation' | 'dismantle' | 'repair';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed';
  notes: string | null;
  scheduled_date: string;
}

interface Props {
  mode: 'office' | 'tech';
  billboards: Billboard[];
  loggedIn: boolean;
  onOpenReport?: (billboardId: string) => void;
  onLoaded?: (tasks: Task[]) => void; // за показателите в таблото
}

const TYPES = { installation: '🎨 Монтаж', dismantle: '🗑️ Демонтаж', repair: '🛠️ Повреда / ремонт' };
const PRIORITIES = { urgent: '🔴 Спешно', high: '🟠 Висок', medium: '🟡 Нормален', low: '🟢 Нисък' };
const STATUSES = { pending: '⏳ Чака', in_progress: '🔧 В процес', completed: '✅ Изпълнена' };

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;

const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD в местно време

export function TaskBoard({ mode, billboards, loggedIn, onOpenReport, onLoaded }: Props) {
  const office = mode === 'office';
  const empty = { billboard_id: '', type: 'repair' as Task['type'], priority: 'medium' as Task['priority'], scheduled_date: today(), tech_id: '', notes: '' };
  const [tasks, setTasks] = useState<Task[]>([]);
  const [technicians, setTechnicians] = useState<{ id: string; email: string }[]>([]);
  const [form, setForm] = useState<typeof empty | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error: readError } = await supabase.from('maintenance_tasks')
      .select('id, billboard_id, tech_id, type, priority, status, notes, scheduled_date')
      .order('scheduled_date', { ascending: true })
      .limit(200);
    let list = data as Task[] | null;
    if (list) writeCache(`tasks-${mode}`, list);
    else list = readCache<Task[]>(`tasks-${mode}`) ?? [];
    setError(readError ? 'Няма връзка: показани са последно заредените задачи.' : '');
    // Чакащите в телефона промени се виждат веднага
    const me = readCache<CachedUser>('user')?.id;
    const waiting: OutboxItem[] = mode === 'tech' && me ? await listItems(me).catch(() => []) : [];
    for (const item of waiting) {
      if (item.error) continue;
      if (item.kind === 'status') list = list.map(t => (t.id === item.taskId ? { ...t, status: item.status, tech_id: item.userId } : t));
      if (item.kind === 'signal' && !list.some(t => t.id === item.id)) {
        list = [...list, { ...item.row, id: item.id, priority: item.row.priority as Task['priority'], type: 'repair', status: 'pending', tech_id: null }];
      }
    }
    setTasks(list);
    onLoaded?.(list);
  }, [mode, onLoaded]);

  useEffect(() => {
    if (!loggedIn) return;
    const reload = () => void load();
    window.addEventListener('outbox-synced', reload);
    return () => window.removeEventListener('outbox-synced', reload);
  }, [loggedIn, load]);

  useEffect(() => {
    if (!loggedIn) return;
    void load();
    if (office) {
      supabase.from('profiles').select('id, email').eq('role', 'technician')
        .then(({ data }) => setTechnicians(data ?? []));
    }
  }, [loggedIn, office, load]);

  if (!loggedIn) return <div style={card}>Задачите и сигналите се виждат само след вход.</div>;

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm(f => (f ? { ...f, [key]: e.target.value } : f));

  const run = async (action: () => PromiseLike<{ error: unknown; data: unknown[] | null }>, failure: string) => {
    setBusy(true);
    setError('');
    const { data, error: problem } = await action();
    if (problem || !data?.length) setError(failure);
    await load();
    setBusy(false);
    return !problem && !!data?.length;
  };

  // Записите на техника минават през опашката в телефона
  const queue = async (item: (me: string) => OutboxItem) => {
    const me = readCache<CachedUser>('user')?.id;
    if (!me) return false;
    setBusy(true);
    setError('');
    try {
      await saveItem(item(me));
      await flush(me).catch(() => undefined);
      await load();
      return true;
    } catch {
      setError('Записът не беше запазен в телефона.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const code = (id: string) => billboards.find(b => b.id === id)?.code ?? '';

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const ok = office
      ? await run(() => supabase.from('maintenance_tasks').insert([{ ...form, tech_id: form.tech_id || null }]).select('id'), 'Записът не успя.')
      : await queue(me => ({
          kind: 'signal', id: crypto.randomUUID(), userId: me, createdAt: new Date().toISOString(),
          label: `⚠️ Сигнал · ${code(form.billboard_id)}`,
          row: { billboard_id: form.billboard_id, priority: form.priority, scheduled_date: today(), notes: form.notes }
        }));
    if (ok) setForm(null);
  };

  const move = async (task: Task, status: Task['status']) => {
    if (office) {
      await run(() => supabase.from('maintenance_tasks').update({ status }).eq('id', task.id).select('id'), 'Статусът не беше сменен.');
      return;
    }
    // Техникът поема свободна задача, когато я започне
    await queue(me => ({
      kind: 'status', id: crypto.randomUUID(), userId: me, createdAt: new Date().toISOString(),
      label: `${STATUSES[status]} · ${code(task.billboard_id)}`, taskId: task.id, status
    }));
  };

  const remove = async (task: Task) => {
    if (!window.confirm('Да се изтрие ли задачата?')) return;
    await run(() => supabase.from('maintenance_tasks').delete().eq('id', task.id).select('id'), 'Задачата не беше изтрита.');
  };

  const shown = tasks.filter(t => showDone || t.status !== 'completed');

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
        <b style={{ flex: 1, color: '#881337' }}>{office ? '🔧 Монтаж и сигнали' : '📋 Моите задачи'} ({shown.length})</b>
        <button type="button" style={button} onClick={() => setForm(form ? null : empty)}>
          {office ? '➕ Нова задача' : '⚠️ Сигнал за повреда'}
        </button>
        <button type="button" style={{ ...button, background: '#334155' }} onClick={() => void load()}>↻</button>
      </div>

      {form && (
        <form onSubmit={create} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <select required aria-label="Билборд" style={field} value={form.billboard_id} onChange={set('billboard_id')}>
            <option value="">— Изберете билборд —</option>
            {billboards.map(b => <option key={b.id} value={b.id}>{b.code} · {b.address}</option>)}
          </select>
          {office && (
            <>
              <select aria-label="Вид" style={field} value={form.type} onChange={set('type')}>
                {Object.entries(TYPES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
              <label>Дата <input required type="date" style={field} value={form.scheduled_date} onChange={set('scheduled_date')} /></label>
              <select aria-label="Техник" style={field} value={form.tech_id} onChange={set('tech_id')}>
                <option value="">Всеки техник</option>
                {technicians.map(t => <option key={t.id} value={t.id}>{t.email}</option>)}
              </select>
            </>
          )}
          <select aria-label="Приоритет" style={field} value={form.priority} onChange={set('priority')}>
            {Object.entries(PRIORITIES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
          <textarea required={!office} rows={2} style={field} placeholder="Описание" value={form.notes} onChange={set('notes')} />
          <button type="submit" disabled={busy} style={button}>Запиши</button>
        </form>
      )}

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      <label style={{ fontSize: 13 }}>
        <input type="checkbox" checked={showDone} onChange={e => setShowDone(e.target.checked)} /> Покажи и изпълнените
      </label>
      {!shown.length && <p style={{ color: '#64748b' }}>Няма задачи.</p>}

      {shown.map(t => {
        const b = billboards.find(x => x.id === t.billboard_id);
        const late = t.status !== 'completed' && t.scheduled_date < today();
        return (
          <div key={t.id} style={{ ...card, marginTop: 8, borderColor: t.priority === 'urgent' || late ? '#dc2626' : '#cbd5e1' }}>
            <b>{TYPES[t.type]} · {b?.code ?? '—'}</b>
            <div style={{ fontSize: 13 }}>{b?.address}</div>
            <div style={{ fontSize: 12, color: late ? '#dc2626' : '#64748b', margin: '4px 0' }}>
              {t.scheduled_date.split('-').reverse().join('.')}{late && ' · просрочена'} · {PRIORITIES[t.priority]} · {STATUSES[t.status]}
              {office && ` · ${technicians.find(x => x.id === t.tech_id)?.email ?? (t.tech_id ? 'друг потребител' : 'всеки техник')}`}
            </div>
            {t.notes && <p style={{ fontSize: 13, margin: '4px 0' }}>{t.notes}</p>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
              {!office && t.status === 'pending' && <button type="button" disabled={busy} style={button} onClick={() => void move(t, 'in_progress')}>▶ Започни</button>}
              {!office && t.status === 'in_progress' && <button type="button" disabled={busy} style={{ ...button, background: '#166534' }} onClick={() => void move(t, 'completed')}>✅ Изпълнена</button>}
              {!office && onOpenReport && <button type="button" style={{ ...button, background: '#1d4ed8' }} onClick={() => onOpenReport(t.billboard_id)}>📸 Отчет</button>}
              {office && t.status === 'completed' && <button type="button" disabled={busy} style={button} onClick={() => void move(t, 'pending')}>↩ Отвори отново</button>}
              {office && <button type="button" disabled={busy} style={{ ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' }} onClick={() => void remove(t)}>🗑️ Изтрий</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
