import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Billboard } from '../types/billboard';

const TYPES: [string, string][] = [['pisa', 'Пиза'], ['megaboard', 'Мегаборд'], ['scrolling', 'Скролер'], ['citylight', 'Ситилайт']];
const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: 12, borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', width: '100%' } as const;

interface Props {
  billboards: Billboard[];
  loggedIn: boolean;
  onSetPrice: (id: string, updates: Partial<Billboard>) => Promise<boolean>;
}

export function PriceList({ billboards, loggedIn, onSetPrice }: Props) {
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('price_list').select('type, monthly_price');
    if (error) setMessage('Ценоразписът не може да се зареди.');
    else setPrices(Object.fromEntries(data.map(r => [r.type, String(r.monthly_price)])));
  }, []);

  useEffect(() => { if (loggedIn) void load(); }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Ценоразписът се вижда само след вход.</div>;

  const value = (type: string) => Number((prices[type] ?? '').replace(',', '.'));
  // Обектите без цена, за чийто тип има зададена базова цена
  const unpriced = billboards.filter(b => !b.monthlyPrice && value(b.type) > 0);

  const save = async () => {
    const rows = TYPES.map(([type]) => ({ type, monthly_price: value(type) }));
    if (rows.some(r => !Number.isFinite(r.monthly_price) || r.monthly_price < 0)) {
      setMessage('Въведете валидни цени.');
      return;
    }
    setBusy(true);
    const results = await Promise.all(rows.map(r => supabase.from('price_list')
      .update({ monthly_price: r.monthly_price, updated_at: new Date().toISOString() }).eq('type', r.type).select('type')));
    setMessage(results.every(r => !r.error && r.data?.length) ? '✅ Цените са записани.' : 'Цените не бяха записани изцяло.');
    await load();
    setBusy(false);
  };

  const apply = async () => {
    if (!window.confirm(`Да се запише ли базовата цена на ${unpriced.length} обекта без цена?`)) return;
    setBusy(true);
    let done = 0;
    for (const b of unpriced) if (await onSetPrice(b.id, { monthlyPrice: value(b.type) })) done++;
    setMessage(`Записана е цена на ${done} от ${unpriced.length} обекта.`);
    setBusy(false);
  };

  return (
    <div style={card}>
      <h3 style={{ marginTop: 0, color: '#881337' }}>⚙️ Базови месечни цени (€ без ДДС)</h3>
      {TYPES.map(([type, name]) => (
        <label key={type} style={{ display: 'block', marginBottom: 8 }}>{name}
          <input inputMode="decimal" style={field} value={prices[type] ?? ''} onChange={e => setPrices(p => ({ ...p, [type]: e.target.value }))} />
        </label>
      ))}
      <button type="button" disabled={busy} style={button} onClick={() => void save()}>Запиши цените</button>
      {unpriced.length > 0 && (
        <button type="button" disabled={busy} style={{ ...button, background: '#334155', marginTop: 8 }} onClick={() => void apply()}>
          Приложи към обектите без цена ({unpriced.length})
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
