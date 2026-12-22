import { useState, type FormEvent } from 'react';
import type { Billboard, BillboardCondition } from '../types/billboard';

interface AddBillboardModalProps {
  onClose: () => void;
  onSave: (b: Omit<Billboard, 'id'>) => Promise<void>;
}

export function AddBillboardModal({ onClose, onSave }: AddBillboardModalProps) {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<Billboard['type']>('pisa');
  const [size, setSize] = useState('4x3');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState(42.6977);
  const [lng, setLng] = useState(23.3219);
  const [condition, setCondition] = useState<BillboardCondition>('excellent');
  const [monthlyPrice, setMonthlyPrice] = useState(800);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave({
      code,
      title,
      type,
      size,
      address,
      lat,
      lng,
      status: 'available',
      condition,
      monthlyPrice,
      otsTraffic: '20 000 авт./ден',
      visibilityDirection: 'Двустранна',
      hasLighting: true
    });
    setSaving(false);
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '90%', maxWidth: '500px' }}>
        <h3 style={{ marginTop: 0, color: '#881337' }}>➕ Добавяне на нов билборд</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input required placeholder="Код (напр. SF-099)" value={code} onChange={(e) => setCode(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} />
          <input required placeholder="Заглавие / Локация" value={title} onChange={(e) => setTitle(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} />
          <select value={type} onChange={(e) => setType(e.target.value as Billboard['type'])} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}>
            <option value="pisa">Пиза (4x3)</option>
            <option value="scrolling">Скролер</option>
            <option value="megaboard">Мегаборд</option>
            <option value="citylight">Ситилайт</option>
          </select>
          <input placeholder="Размер (напр. 4x3m)" value={size} onChange={(e) => setSize(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} />
          <input placeholder="Адрес" value={address} onChange={(e) => setAddress(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} />
          <div style={{ display: 'flex', gap: '10px' }}>
            <input type="number" step="any" placeholder="Ширина (Lat)" value={lat} onChange={(e) => setLat(parseFloat(e.target.value))} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} />
            <input type="number" step="any" placeholder="Дължина (Lng)" value={lng} onChange={(e) => setLng(parseFloat(e.target.value))} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} />
          </div>
          <select value={condition} onChange={(e) => setCondition(e.target.value as BillboardCondition)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}>
            <option value="excellent">Отлично състояние</option>
            <option value="good">Добро състояние</option>
            <option value="needs_maintenance">Нужда от поддръжка</option>
            <option value="damaged">Повредено</option>
          </select>
          <input type="number" placeholder="Месечен наем (€)" value={monthlyPrice} onChange={(e) => setMonthlyPrice(Number(e.target.value))} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button type="button" onClick={onClose} style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #ccc', background: '#f1f5f9' }}>Отказ</button>
            <button type="submit" disabled={saving} style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', background: '#881337', color: 'white', fontWeight: 'bold' }}>{saving ? 'Запазване...' : 'Запиши'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
