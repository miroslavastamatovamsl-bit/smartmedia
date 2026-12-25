import { useState } from 'react';
import type { Billboard } from '../types/billboard';
import { COMPANY } from '../lib/company';

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;

export function OfficeCatalog({ billboards }: { billboards: Billboard[] }) {
  const [client, setClient] = useState('');
  const [discount, setDiscount] = useState(0);
  const [onlyFree, setOnlyFree] = useState(true);
  const [excluded, setExcluded] = useState<string[]>([]);

  const listed = billboards.filter(b => !onlyFree || b.status === 'available');
  const chosen = listed.filter(b => !excluded.includes(b.id));
  const price = (b: Billboard) => Math.round(b.monthlyPrice * (1 - discount / 100));
  const total = chosen.reduce((sum, b) => sum + price(b), 0);
  const money = (value: number) => (value > 0 ? `${value.toLocaleString('bg-BG')} €` : 'цена по запитване');

  return (
    <div>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-catalog, #printable-catalog * { visibility: visible; }
          #printable-catalog { position: absolute; left: 0; top: 0; width: 100%; box-sizing: border-box; border: none !important; }
          #printable-catalog .no-print { display: none !important; }
        }
      `}</style>

      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <input style={field} placeholder="Клиент" value={client} onChange={e => setClient(e.target.value)} />
        <label>Отстъпка (%) <input type="number" min="0" max="100" style={field} value={discount}
          onChange={e => setDiscount(Math.min(100, Math.max(0, Number(e.target.value))))} /></label>
        <label><input type="checkbox" checked={onlyFree} onChange={e => setOnlyFree(e.target.checked)} /> Само свободните обекти</label>
        <button type="button" disabled={!chosen.length} onClick={() => window.print()}
          style={{ padding: 12, borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold' }}>
          🖨️ Отпечатай / PDF ({chosen.length})
        </button>
      </div>

      <div id="printable-catalog" style={{ ...card, padding: 16 }}>
        <div style={{ borderBottom: '3px solid #881337', paddingBottom: 8, marginBottom: 12 }}>
          <b style={{ fontSize: 20, color: '#881337' }}>{COMPANY.name}</b>
          <div style={{ fontSize: 12 }}>{COMPANY.address} · {COMPANY.phone} · {COMPANY.email}</div>
          <h3 style={{ margin: '8px 0 0' }}>ОФЕРТЕН КАТАЛОГ — ВЪНШНА РЕКЛАМА</h3>
          {client && <div>За: <b>{client}</b></div>}
          <div style={{ fontSize: 13 }}>Дата: {new Date().toLocaleDateString('bg-BG')}{discount > 0 && ` · отстъпка ${discount}%`}</div>
        </div>
        {!listed.length && <p>Няма обекти за показване.</p>}
        {listed.map(b => (
          <label key={b.id} className={excluded.includes(b.id) ? 'no-print' : undefined}
            style={{ display: 'flex', gap: 8, padding: '8px 0', borderBottom: '1px solid #e2e8f0', breakInside: 'avoid', opacity: excluded.includes(b.id) ? 0.4 : 1 }}>
            <input type="checkbox" className="no-print" checked={!excluded.includes(b.id)}
              onChange={() => setExcluded(list => (list.includes(b.id) ? list.filter(id => id !== b.id) : [...list, b.id]))} />
            <span style={{ flex: 1 }}>
              <b style={{ color: '#881337' }}>{b.code}</b> · {b.size} м
              <div style={{ fontSize: 13 }}>{b.address}, {b.city}</div>
            </span>
            <b>{money(price(b))}</b>
          </label>
        ))}
        <p style={{ textAlign: 'right' }}>Обща месечна сума: <b>{total.toLocaleString('bg-BG')} € без ДДС</b></p>
      </div>
    </div>
  );
}
