import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';

interface Booking {
  id: string;
  client_name: string;
  title: string;
  billboard_code: string;
  start_date: string;
  end_date: string;
}

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;
const cell = { width: 22, minWidth: 22, height: 30, border: '1px solid #e2e8f0', textAlign: 'center', fontSize: 11, padding: 0 } as const;
const sticky = { position: 'sticky', left: 0, background: 'white', padding: '0 8px', fontWeight: 'bold', fontSize: 12, whiteSpace: 'nowrap', textAlign: 'left' } as const;

const bg = (date: string) => date.split('-').reverse().join('.');
const overlaps = (a: Booking, from: string, to: string) => a.start_date <= to && a.end_date >= from;

export function OccupancyCalendar({ billboards, loggedIn }: { billboards: Billboard[]; loggedIn: boolean }) {
  const [month, setMonth] = useState(() => new Date().toLocaleDateString('sv-SE').slice(0, 7));
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [form, setForm] = useState({ billboard_code: '', client_name: '', title: '', start_date: '', end_date: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [year, monthNumber] = month.split('-').map(Number);
  const days = new Date(year, monthNumber, 0).getDate() || 31;
  const day = (n: number) => `${month}-${String(n).padStart(2, '0')}`;
  const first = day(1);
  const last = day(days);

  const load = useCallback(async () => {
    const { data, error: readError } = await supabase.from('campaigns')
      .select('id, client_name, title, billboard_code, start_date, end_date')
      .neq('status', 'cancelled')
      .order('start_date')
      .limit(500);
    if (readError) setError('Заетостта не може да се зареди.');
    else setBookings(data);
  }, []);

  useEffect(() => {
    if (loggedIn) void load();
  }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Заетостта се вижда само след вход.</div>;

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm(f => ({ ...f, [key]: e.target.value }));
  const hasPeriod = !!form.start_date && !!form.end_date && form.end_date >= form.start_date;
  const busyCodes = new Set(hasPeriod ? bookings.filter(b => overlaps(b, form.start_date, form.end_date)).map(b => b.billboard_code) : []);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!hasPeriod) {
      setError('Крайната дата е преди началната.');
      return;
    }
    setBusy(true);
    const { error: saveError } = await supabase.from('campaigns').insert([{ id: crypto.randomUUID(), ...form, status: 'active' }]);
    if (saveError) {
      setError(saveError.code === '23P01' ? 'Билбордът вече е зает в част от този период.' : 'Записът не успя.');
    } else {
      setMonth(form.start_date.slice(0, 7));
      setForm({ billboard_code: '', client_name: '', title: '', start_date: '', end_date: '' });
    }
    await load();
    setBusy(false);
  };

  const remove = async (b: Booking) => {
    if (!window.confirm(`Да се изтрие ли заемането на ${b.billboard_code} за ${b.client_name}?`)) return;
    const { data, error: deleteError } = await supabase.from('campaigns').delete().eq('id', b.id).select('id');
    if (deleteError || !data?.length) setError('Записът не беше изтрит.');
    await load();
  };

  const inMonth = bookings.filter(b => overlaps(b, first, last));

  return (
    <div>
      <div style={card}>
        <label>Месец <input type="month" style={field} value={month} onChange={e => e.target.value && setMonth(e.target.value)} /></label>
        <div style={{ overflowX: 'auto', marginTop: 10 }}>
          <table style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={sticky}>Билборд</th>
                {Array.from({ length: days }, (_, i) => <th key={i} style={cell}>{i + 1}</th>)}
              </tr>
            </thead>
            <tbody>
              {billboards.map(b => (
                <tr key={b.id}>
                  <td style={sticky}>{b.code}</td>
                  {Array.from({ length: days }, (_, i) => {
                    const taken = inMonth.find(x => x.billboard_code === b.code && overlaps(x, day(i + 1), day(i + 1)));
                    return (
                      <td key={i} title={taken?.client_name}
                        onClick={() => taken && window.alert(`${b.code}: ${taken.client_name}, ${taken.title}\n${bg(taken.start_date)} – ${bg(taken.end_date)}`)}
                        style={{ ...cell, background: taken ? '#dc2626' : '#dcfce7' }} />
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>🟩 свободен · 🟥 зает (натиснете за подробности)</div>
      </div>

      <form onSubmit={create} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <b>➕ Ново заемане</b>
        <label>От дата <input required type="date" style={field} value={form.start_date} onChange={set('start_date')} /></label>
        <label>До дата <input required type="date" style={field} value={form.end_date} onChange={set('end_date')} /></label>
        <select required aria-label="Билборд" style={field} value={form.billboard_code} onChange={set('billboard_code')}>
          <option value="">{hasPeriod ? '— Изберете свободен билборд —' : '— Изберете билборд —'}</option>
          {billboards.map(b => (
            <option key={b.id} value={b.code} disabled={busyCodes.has(b.code)}>
              {b.code} · {b.address}{busyCodes.has(b.code) ? ' (зает)' : ''}
            </option>
          ))}
        </select>
        <input required style={field} placeholder="Клиент" value={form.client_name} onChange={set('client_name')} />
        <input required style={field} placeholder="Кампания" value={form.title} onChange={set('title')} />
        {error && <p style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}
        <button type="submit" disabled={busy} style={button}>Запиши</button>
      </form>

      {!inMonth.length && <p style={{ color: '#64748b' }}>Няма заемания за този месец.</p>}
      {inMonth.map(b => (
        <div key={b.id} style={card}>
          <b>{b.billboard_code} · {b.client_name}</b>
          <div style={{ fontSize: 13 }}>{b.title}</div>
          <div style={{ fontSize: 12, color: '#64748b', margin: '4px 0' }}>{bg(b.start_date)} – {bg(b.end_date)}</div>
          <button type="button" onClick={() => void remove(b)}
            style={{ ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' }}>🗑️ Изтрий</button>
        </div>
      ))}
    </div>
  );
}
