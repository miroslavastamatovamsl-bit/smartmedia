import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';

interface Shipment {
  id: string;
  recipient: string;
  document_type: string | null;
  courier: string;
  tracking_number: string | null;
  sent_date: string;
  status: 'pending' | 'in_transit' | 'delivered';
}

interface Supply {
  id: string;
  item: string;
  category: string;
  quantity: string | null;
  priority: 'high' | 'medium' | 'low';
  status: 'needed' | 'ordered' | 'received';
}

const SHIPMENT_STATUS = { pending: '⏳ За изпращане', in_transit: '🚚 Пътува', delivered: '✅ Доставена' };
const SUPPLY_STATUS = { needed: '🛒 За поръчка', ordered: '📦 Поръчано', received: '✅ Получено' };
const PRIORITIES = { high: '🔴 Висок', medium: '🟡 Среден', low: '🟢 Нисък' };

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;
const danger = { ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' } as const;

const emptyShipment = () => ({ recipient: '', document_type: '', courier: 'Спиди', tracking_number: '', sent_date: new Date().toLocaleDateString('sv-SE'), status: 'in_transit' });
const emptySupply = { item: '', category: 'Монтажни консумативи', quantity: '', priority: 'medium' };

export function OfficeLogistics({ loggedIn }: { loggedIn: boolean }) {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [shipment, setShipment] = useState(emptyShipment);
  const [supply, setSupply] = useState(emptySupply);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [s, p] = await Promise.all([
      supabase.from('shipments').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('supply_requests').select('*').order('created_at', { ascending: false }).limit(100)
    ]);
    if (s.error || p.error) setError('Данните не могат да се заредят.');
    setShipments((s.data ?? []) as Shipment[]);
    setSupplies((p.data ?? []) as Supply[]);
  }, []);

  useEffect(() => { if (loggedIn) void load(); }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Пратките и заявките се виждат само след вход.</div>;

  // Всяка промяна проверява, че наистина има засегнат ред
  const change = async (query: PromiseLike<{ error: unknown; data: unknown[] | null }>) => {
    setBusy(true);
    const { error: problem, data } = await query;
    const ok = !problem && !!data?.length;
    setError(ok ? '' : 'Промяната не беше записана.');
    await load();
    setBusy(false);
    return ok;
  };

  const addShipment = async (e: FormEvent) => {
    e.preventDefault();
    if (await change(supabase.from('shipments').insert([shipment]).select('id'))) setShipment(emptyShipment());
  };
  const addSupply = async (e: FormEvent) => {
    e.preventDefault();
    if (await change(supabase.from('supply_requests').insert([supply]).select('id'))) setSupply(emptySupply);
  };
  const setStatus = (table: 'shipments' | 'supply_requests', id: string, status: string) =>
    void change(supabase.from(table).update({ status }).eq('id', id).select('id'));
  const remove = (table: 'shipments' | 'supply_requests', id: string, name: string) => {
    if (window.confirm(`Да се изтрие ли „${name}“?`)) void change(supabase.from(table).delete().eq('id', id).select('id'));
  };

  const options = (map: Record<string, string>) => Object.entries(map).map(([key, name]) => <option key={key} value={key}>{name}</option>);
  const onShipment = (key: keyof ReturnType<typeof emptyShipment>) => (e: { target: { value: string } }) => setShipment(f => ({ ...f, [key]: e.target.value }));
  const onSupply = (key: keyof typeof emptySupply) => (e: { target: { value: string } }) => setSupply(f => ({ ...f, [key]: e.target.value }));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))', gap: 16, alignItems: 'start' }}>
      {error && <p style={{ color: '#b91c1c', gridColumn: '1 / -1', margin: 0 }}>{error}</p>}
      <div>
        <h3 style={{ color: '#881337', marginTop: 0 }}>🚚 Куриерски пратки</h3>
        <form onSubmit={addShipment} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input required style={field} placeholder="Получател" value={shipment.recipient} onChange={onShipment('recipient')} />
          <input style={field} placeholder="Документ / съдържание" value={shipment.document_type} onChange={onShipment('document_type')} />
          <select aria-label="Куриер" style={field} value={shipment.courier} onChange={onShipment('courier')}>
            <option>Спиди</option><option>Еконт</option><option>Друг</option>
          </select>
          <input style={field} placeholder="Товарителница №" value={shipment.tracking_number} onChange={onShipment('tracking_number')} />
          <label>Дата <input required type="date" style={field} value={shipment.sent_date} onChange={onShipment('sent_date')} /></label>
          <select aria-label="Статус" style={field} value={shipment.status} onChange={onShipment('status')}>{options(SHIPMENT_STATUS)}</select>
          <button type="submit" disabled={busy} style={button}>Запиши пратката</button>
        </form>
        {!shipments.length && <p style={{ color: '#64748b' }}>Няма пратки.</p>}
        {shipments.map(s => (
          <div key={s.id} style={card}>
            <b>{s.recipient}</b>
            <div style={{ fontSize: 13, color: '#64748b', margin: '4px 0' }}>
              {s.sent_date.split('-').reverse().join('.')} · {s.courier}{s.tracking_number && ` ${s.tracking_number}`}{s.document_type && ` · ${s.document_type}`}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <select aria-label="Статус" style={field} value={s.status} disabled={busy} onChange={e => setStatus('shipments', s.id, e.target.value)}>{options(SHIPMENT_STATUS)}</select>
              <button type="button" aria-label="Изтрий" disabled={busy} style={danger} onClick={() => remove('shipments', s.id, s.recipient)}>🗑️</button>
            </div>
          </div>
        ))}
      </div>

      <div>
        <h3 style={{ color: '#881337', marginTop: 0 }}>🛒 Заявки за снабдяване</h3>
        <form onSubmit={addSupply} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input required style={field} placeholder="Артикул" value={supply.item} onChange={onSupply('item')} />
          <select aria-label="Категория" style={field} value={supply.category} onChange={onSupply('category')}>
            <option>Монтажни консумативи</option><option>Канцелария</option><option>Офис консумативи</option>
          </select>
          <input style={field} placeholder="Количество (напр. 2 пакета)" value={supply.quantity} onChange={onSupply('quantity')} />
          <select aria-label="Приоритет" style={field} value={supply.priority} onChange={onSupply('priority')}>{options(PRIORITIES)}</select>
          <button type="submit" disabled={busy} style={button}>Запиши заявката</button>
        </form>
        {!supplies.length && <p style={{ color: '#64748b' }}>Няма заявки.</p>}
        {supplies.map(s => (
          <div key={s.id} style={card}>
            <b>{s.item}</b>
            <div style={{ fontSize: 13, color: '#64748b', margin: '4px 0' }}>{s.quantity && `${s.quantity} · `}{s.category} · {PRIORITIES[s.priority]}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <select aria-label="Статус" style={field} value={s.status} disabled={busy} onChange={e => setStatus('supply_requests', s.id, e.target.value)}>{options(SUPPLY_STATUS)}</select>
              <button type="button" aria-label="Изтрий" disabled={busy} style={danger} onClick={() => remove('supply_requests', s.id, s.item)}>🗑️</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
