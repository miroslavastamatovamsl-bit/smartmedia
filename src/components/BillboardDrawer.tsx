import { useState } from 'react';
import type { Billboard } from '../types/billboard';
import type { UserRole } from '../types/user';

interface BillboardDrawerProps {
  billboard: Billboard;
  userRole: UserRole;
  onClose: () => void;
  onUpdateBillboard: (id: string, updates: Partial<Billboard>) => Promise<boolean>;
}

const sheet = { position: 'fixed', left: 0, right: 0, bottom: 0, maxHeight: '70vh', overflowY: 'auto', background: 'white', borderRadius: '16px 16px 0 0', boxShadow: '0 -4px 20px rgba(0,0,0,0.2)', zIndex: 9999, padding: 16 } as const;
const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;

export function BillboardDrawer({ billboard, userRole, onClose, onUpdateBillboard }: BillboardDrawerProps) {
  const [status, setStatus] = useState(billboard.status);
  const [type, setType] = useState(billboard.type);
  const [price, setPrice] = useState(String(billboard.monthlyPrice));
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const staff = userRole !== 'sales';

  const save = async (updates: Partial<Billboard>) => {
    setBusy(true);
    setMessage('');
    const ok = await onUpdateBillboard(billboard.id, updates);
    if (ok && updates.status) setStatus(updates.status);
    setMessage(ok ? '✅ Записано' : 'Промяната не беше записана. Проверете връзката и правата си.');
    setBusy(false);
  };

  const saveDetails = () => {
    const monthlyPrice = Number(price.replace(',', '.'));
    if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0) setMessage('Въведете валидна цена.');
    else void save({ type, monthlyPrice });
  };

  const statusButton = (value: Billboard['status'], label: string, color: string) => (
    <button type="button" disabled={busy} onClick={() => void save({ status: value })}
      style={{ flex: 1, padding: 10, borderRadius: 8, border: 'none', fontWeight: 'bold', background: status === value ? color : '#e2e8f0', color: status === value ? 'white' : '#334155' }}>
      {label}
    </button>
  );

  return (
    <div style={sheet}>
      <button onClick={onClose} aria-label="Затвори" style={{ float: 'right', background: 'none', border: 'none', fontSize: 22 }}>✕</button>
      <b style={{ color: '#881337' }}>{billboard.code}</b>
      <h3 style={{ margin: '4px 0 8px', fontSize: 16 }}>{billboard.title}</h3>
      <div>📍 {billboard.address}</div>
      <div>📐 Размер: {billboard.size}</div>

      {!staff ? (
        // Клиентската карта: само информация, без служебни инструменти
        <>
          <div>{status === 'available' ? '🟢 Свободен' : '🔴 Зает'}</div>
          {status === 'available' && billboard.monthlyPrice > 0 && <div><b>{billboard.monthlyPrice} €</b> / месец без ДДС</div>}
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {statusButton('available', 'Свободен', '#16a34a')}
            {statusButton('occupied', 'Зает', '#dc2626')}
          </div>
          <label>Тип съоръжение
            <select style={field} value={type} onChange={e => setType(e.target.value as Billboard['type'])}>
              <option value="pisa">Пиза</option>
              <option value="scrolling">Скролер</option>
              <option value="megaboard">Мегаборд</option>
              <option value="citylight">Ситилайт</option>
            </select>
          </label>
          <label>Месечен наем (€ без ДДС)
            <input style={field} inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} />
          </label>
          <button type="button" disabled={busy} onClick={saveDetails}
            style={{ padding: 10, borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold' }}>
            Запиши тип и цена
          </button>
          {message && <div>{message}</div>}
        </div>
      )}
    </div>
  );
}
