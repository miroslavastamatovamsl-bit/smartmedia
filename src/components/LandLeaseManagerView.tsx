import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';

interface LeaseRecord {
  id: string;
  billboard_id: string;
  record_type: string;
  document_number: string | null;
  counterparty: string;
  contact_phone: string | null;
  start_date: string;
  expiry_date: string;
  notice_days: number;
  annual_fee: number;
  notes: string | null;
}

const TYPES: Record<string, string> = {
  land_lease: '🌍 Наем на терен',
  facade_lease: '🏢 Наем на фасада',
  municipal_permit: '🏛️ Общинско разрешително'
};

const STATES = {
  expired: { label: '🔴 Изтекъл', color: '#dc2626' },
  soon: { label: '⚠️ Изтича скоро', color: '#d97706' },
  ok: { label: '🟢 Валиден', color: '#16a34a' }
};

const emptyForm = {
  billboard_id: '', record_type: 'land_lease', counterparty: '', contact_phone: '', document_number: '',
  start_date: '', expiry_date: '', annual_fee: '', notice_days: '60', notes: ''
};

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;

const bgDate = (iso: string) => iso.split('-').reverse().join('.');
const daysLeft = (iso: string) => {
  const today = new Date();
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
};
const stateOf = (r: LeaseRecord): keyof typeof STATES => {
  const days = daysLeft(r.expiry_date);
  return days < 0 ? 'expired' : days <= r.notice_days ? 'soon' : 'ok';
};

export function LandLeaseManagerView({ billboards, loggedIn }: { billboards: Billboard[]; loggedIn: boolean }) {
  const [records, setRecords] = useState<LeaseRecord[]>([]);
  const [filter, setFilter] = useState<'all' | keyof typeof STATES>('all');
  const [form, setForm] = useState<typeof emptyForm | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: problem } = await supabase.from('permits_and_leases').select('*').order('expiry_date');
    if (problem) setError('Данните не могат да се заредят.');
    setRecords((data ?? []) as LeaseRecord[]);
  }, []);

  useEffect(() => {
    if (loggedIn) void load();
  }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Наемите и разрешителните се виждат само след вход.</div>;

  const codeOf = (id: string) => billboards.find(b => b.id === id)?.code ?? '—';
  const set = (key: keyof typeof emptyForm) => (e: { target: { value: string } }) =>
    setForm(f => (f ? { ...f, [key]: e.target.value } : f));

  const open = (r?: LeaseRecord) => {
    setError('');
    setEditId(r?.id ?? null);
    setForm(r ? {
      billboard_id: r.billboard_id, record_type: r.record_type, counterparty: r.counterparty,
      contact_phone: r.contact_phone ?? '', document_number: r.document_number ?? '',
      start_date: r.start_date, expiry_date: r.expiry_date, annual_fee: String(r.annual_fee),
      notice_days: String(r.notice_days), notes: r.notes ?? ''
    } : emptyForm);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (form.expiry_date < form.start_date) {
      setError('Крайната дата е преди началната.');
      return;
    }
    const row = {
      ...form,
      annual_fee: Number(form.annual_fee) || 0,
      notice_days: Number(form.notice_days) || 60,
      updated_at: new Date().toISOString()
    };
    const table = supabase.from('permits_and_leases');
    const { data, error: problem } = await (editId ? table.update(row).eq('id', editId) : table.insert([row])).select('id');
    if (problem || !data?.length) {
      setError('Записът не беше запазен.');
      return;
    }
    setError('');
    setForm(null);
    await load();
  };

  const remove = async (r: LeaseRecord) => {
    if (!window.confirm(`Да се изтрие ли записът за ${codeOf(r.billboard_id)} (${r.counterparty})?`)) return;
    const { data, error: problem } = await supabase.from('permits_and_leases').delete().eq('id', r.id).select('id');
    setError(problem || !data?.length ? 'Записът не беше изтрит.' : '');
    await load();
  };

  const count = (state: keyof typeof STATES) => records.filter(r => stateOf(r) === state).length;
  const yearly = records.filter(r => stateOf(r) !== 'expired').reduce((sum, r) => sum + Number(r.annual_fee), 0);
  const shown = records.filter(r => filter === 'all' || stateOf(r) === filter);

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <h2 style={{ color: '#881337' }}>📜 Наеми и разрешителни</h2>
      <p style={{ fontSize: 14 }}>Годишни разходи по действащите: <b>{yearly.toFixed(2)} €</b></p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {(['all', 'expired', 'soon', 'ok'] as const).map(key => (
          <button key={key} type="button" style={{ ...button, background: filter === key ? '#881337' : '#64748b' }} onClick={() => setFilter(key)}>
            {key === 'all' ? `Всички (${records.length})` : `${STATES[key].label} (${count(key)})`}
          </button>
        ))}
        <button type="button" style={button} onClick={() => (form ? setForm(null) : open())}>{form ? '✕ Затвори' : '➕ Нов запис'}</button>
      </div>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      {form && (
        <form onSubmit={submit} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <b>{editId ? 'Редакция' : 'Нов запис'}</b>
          <select required style={field} aria-label="Обект" value={form.billboard_id} onChange={set('billboard_id')}>
            <option value="">-- Изберете обект --</option>
            {billboards.map(b => <option key={b.id} value={b.id}>{b.code} — {b.address}</option>)}
          </select>
          <select style={field} aria-label="Вид" value={form.record_type} onChange={set('record_type')}>
            {Object.entries(TYPES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
          <input required style={field} placeholder="Наемодател / община" value={form.counterparty} onChange={set('counterparty')} />
          <input style={field} type="tel" maxLength={50} placeholder="Телефон" value={form.contact_phone} onChange={set('contact_phone')} />
          <input style={field} placeholder="Номер на договор / разрешително" value={form.document_number} onChange={set('document_number')} />
          <label>Начална дата<input required style={field} type="date" value={form.start_date} onChange={set('start_date')} /></label>
          <label>Крайна дата<input required style={field} type="date" value={form.expiry_date} onChange={set('expiry_date')} /></label>
          <label>Годишна такса / наем (€)<input style={field} type="number" min="0" step="0.01" value={form.annual_fee} onChange={set('annual_fee')} /></label>
          <label>Предупреждение (дни преди изтичане)<input style={field} type="number" min="1" max="365" value={form.notice_days} onChange={set('notice_days')} /></label>
          <textarea style={field} rows={2} placeholder="Бележки" value={form.notes} onChange={set('notes')} />
          <button type="submit" style={button}>Запиши</button>
        </form>
      )}

      {!shown.length && <p style={{ color: '#64748b' }}>Няма записи.</p>}
      {shown.map(r => {
        const state = STATES[stateOf(r)];
        const days = daysLeft(r.expiry_date);
        return (
          <div key={r.id} style={{ ...card, borderLeft: `5px solid ${state.color}` }}>
            <b>{codeOf(r.billboard_id)} · {TYPES[r.record_type] ?? r.record_type}</b>
            <div>{r.counterparty}{r.document_number && ` · № ${r.document_number}`}</div>
            {r.contact_phone && <div><a href={`tel:${r.contact_phone}`}>📞 {r.contact_phone}</a></div>}
            <div style={{ color: state.color, fontWeight: 'bold', fontSize: 14 }}>
              {state.label} — до {bgDate(r.expiry_date)} ({days < 0 ? `преди ${-days} дни` : `остават ${days} дни`})
            </div>
            <div style={{ fontSize: 13, color: '#64748b' }}>От {bgDate(r.start_date)} · {Number(r.annual_fee).toFixed(2)} € годишно</div>
            {r.notes && <p style={{ fontSize: 13, margin: '4px 0' }}>{r.notes}</p>}
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button type="button" style={button} onClick={() => open(r)}>✏️ Редакция</button>
              <button type="button" style={{ ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' }} onClick={() => void remove(r)}>🗑️ Изтрий</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
