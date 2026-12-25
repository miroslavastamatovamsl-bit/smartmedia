import { useState, type FormEvent } from 'react';
import { REGIONS, nextCode } from '../lib/objectCode';

export interface NewObject {
  code: string;
  address: string;
  city: string;
  type: string;
  size: string;
  lat: number;
  lng: number;
}

const field = { display: 'block', width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16 } as const;
const button = { padding: 12, borderRadius: 8, border: '1px solid #881337', background: 'white', color: '#881337', fontWeight: 'bold' } as const;

interface Props {
  codes: string[]; // вече заетите кодове
  position: { lat: number; lng: number } | null;
  onSave: (object: NewObject) => Promise<string>; // връща id на новия обект
  onDone: (id: string | null) => void;
}

export function AddObjectForm({ codes, position, onSave, onDone }: Props) {
  const [values, setValues] = useState({ region: 'BS', address: '', city: 'Бургас', type: 'Pisa', size: '4x3', lat: '', lng: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof values) => (e: { target: { value: string } }) => setValues(v => ({ ...v, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const lat = Number(values.lat.replace(',', '.'));
    const lng = Number(values.lng.replace(',', '.'));
    if (!lat || !lng || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setError('Въведете валидни координати.');
      return;
    }
    setBusy(true);
    setError('');
    const { region, city, type, size } = values;
    // Ако друг потребител вече е взел номера, пробваме следващия
    for (let skip = 0; skip < 5; skip++) {
      try {
        const code = nextCode(region, codes, skip);
        onDone(await onSave({ code, city: city.trim(), type, size, address: values.address.trim(), lat, lng }));
        return;
      } catch (problem) {
        if ((problem as { code?: string }).code !== '23505') break;
      }
    }
    setError('Обектът не беше записан. Проверете връзката и правата си.');
    setBusy(false);
  };

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10, border: '2px solid #881337', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' }}>
      <b>➕ Нов обект</b>
      <select aria-label="Област" style={field} value={values.region}
        onChange={e => {
          const region = e.target.value;
          const name = REGIONS.find(([code]) => code === region)?.[1].replace(/ \(.*\)/, '') ?? '';
          setValues(v => ({ ...v, region, city: name }));
        }}>
        {REGIONS.map(([code, name]) => <option key={code} value={code}>{code} · {name}</option>)}
      </select>
      <div>Код на обекта: <b>{nextCode(values.region, codes)}</b> (генерира се автоматично)</div>
      <input style={field} required placeholder="Адрес" value={values.address} onChange={set('address')} />
      <input style={field} required placeholder="Населено място" value={values.city} onChange={set('city')} />
      <select style={field} value={values.type} onChange={set('type')}>
        <option value="Pisa">Пиза</option>
        <option value="Megaboard">Мегаборд</option>
        <option value="Scrolling">Скролер</option>
        <option value="Citylight">Ситилайт</option>
      </select>
      <input style={field} required placeholder="Размер (напр. 4x3)" value={values.size} onChange={set('size')} />
      <button type="button" style={button} disabled={!position}
        onClick={() => position && setValues(v => ({ ...v, lat: position.lat.toFixed(6), lng: position.lng.toFixed(6) }))}>
        📍 {position ? 'Вземи моето местоположение' : 'Няма GPS сигнал'}
      </button>
      <input style={field} required inputMode="decimal" placeholder="Ширина (напр. 42.5048)" value={values.lat} onChange={set('lat')} />
      <input style={field} required inputMode="decimal" placeholder="Дължина (напр. 27.4626)" value={values.lng} onChange={set('lng')} />
      {error && <p style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}
      <button type="submit" disabled={busy} style={{ ...button, background: '#881337', color: 'white' }}>{busy ? 'Записване…' : 'Запиши обекта'}</button>
      <button type="button" style={button} onClick={() => onDone(null)}>Отказ</button>
    </form>
  );
}
