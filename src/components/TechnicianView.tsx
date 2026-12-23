import { useState, useEffect, useRef, type FormEvent } from 'react';
import type { Billboard, BillboardCondition } from '../types/billboard';
import type { InventoryItem } from '../types/inventory';
import { supabase } from '../lib/supabase';
import { calculateDistanceKm } from '../utils/routeOptimizer';
import { PhotoField, type Photo } from './PhotoField';

interface TechnicianViewProps {
  billboards: Billboard[];
  inventory: InventoryItem[];
  canUpload: boolean;
  performedBy: string;
  onAddActivity: (activity: any, newCondition: BillboardCondition) => void;
  onDeductInventory: (itemId: string, quantity: number) => void;
}

const WORK = {
  mounting: { label: '🎨 Монтаж на винил', dbType: 'mounting' },
  unmounting: { label: '🗑️ Демонтаж', dbType: 'mounting' },
  repair: { label: '🛠️ Ремонт / осветление', dbType: 'maintenance' },
  inspection: { label: '🧹 Инспекция и почистване', dbType: 'inspection' }
};

const card = { background: 'white', border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12 } as const;
const field = { display: 'block', width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16 } as const;
const action = { flex: 1, textAlign: 'center', padding: 12, borderRadius: 8, fontWeight: 'bold', textDecoration: 'none', color: 'white', border: 'none', cursor: 'pointer' } as const;

export function TechnicianView({ billboards, inventory, canUpload, performedBy, onAddActivity, onDeductInventory }: TechnicianViewProps) {
  const [selectedId, setSelectedId] = useState(billboards[0]?.id ?? '');
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [work, setWork] = useState<keyof typeof WORK>('mounting');
  const [note, setNote] = useState('');
  const [condition, setCondition] = useState<BillboardCondition>('excellent');
  const [before, setBefore] = useState<Photo | null>(null);
  const [after, setAfter] = useState<Photo | null>(null);
  const [materialId, setMaterialId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    const watch = navigator.geolocation.watchPosition(
      p => setPosition({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setPosition(null),
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, []);

  const selected = billboards.find(b => b.id === selectedId);
  const formRef = useRef<HTMLFormElement>(null);

  const openReport = (id: string) => {
    selectObject(id);
    // изчаква формата да се обнови и превърта до нея (под лепкавия хедър)
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // Смяната на обекта изчиства снимките, за да не попаднат към друг билборд
  const selectObject = (id: string) => {
    if (id === selectedId) return;
    setSelectedId(id);
    setBefore(null);
    setAfter(null);
    setNote('');
    setMessage('');
  };

  const upload = async (photo: Photo | null, name: string) => {
    if (!photo) return null;
    const type = photo.blob.type || 'image/jpeg';
    const extension = type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    const path = `${selectedId}/${Date.now()}-${name}.${extension}`;
    const { error } = await supabase.storage.from('maintenance-photos').upload(path, photo.blob, { contentType: type });
    if (error) throw error;
    return path;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (!before && !after) {
      setMessage('Добавете поне една снимка.');
      return;
    }
    setBusy(true);
    setMessage('');
    const title = `${WORK[work].label} · ${selected.code}`;
    try {
      if (canUpload) {
        const beforePath = await upload(before, 'before');
        const afterPath = await upload(after, 'after');
        const gps = position ? ` [GPS ${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}]` : '';
        const { error } = await supabase.from('activities').insert([{
          billboard_id: selected.id,
          type: WORK[work].dbType,
          title,
          description: `${note}${gps}`.trim(),
          performed_by: performedBy,
          image_before_url: beforePath,
          image_after_url: afterPath
        }]);
        if (error) throw error;
      }
      onAddActivity({
        billboardId: selected.id,
        type: work,
        title,
        description: note || title,
        performedBy,
        imageBeforeUrl: before?.url,
        imageAfterUrl: after?.url
      }, condition);
      if (materialId) onDeductInventory(materialId, quantity);
      setMessage(canUpload ? '✅ Отчетът и снимките са записани.' : '✅ Демо режим: отчетът не се качва и изчезва при презареждане.');
      setBefore(null);
      setAfter(null);
      setNote('');
      setMaterialId('');
    } catch {
      setMessage('❌ Качването не успя. Снимките са запазени на екрана. Проверете връзката и опитайте пак.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2 style={{ color: '#881337', fontSize: 18 }}>👷 Обекти за посещение</h2>
      {!position && <p style={{ fontSize: 13, color: '#64748b' }}>Разрешете достъпа до местоположението, за да виждате разстоянията.</p>}

      {billboards.map(b => {
        const km = position ? calculateDistanceKm(position.lat, position.lng, b.lat, b.lng) : null;
        return (
          <div key={b.id} style={{ ...card, borderColor: b.id === selectedId ? '#881337' : '#cbd5e1', borderWidth: b.id === selectedId ? 2 : 1 }}>
            <b>{b.code}</b>{km !== null && ` · ${km.toFixed(1)} км по права линия`}
            <div style={{ fontSize: 13, margin: '4px 0 10px' }}>{b.address}, {b.city}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <a style={{ ...action, background: '#1d4ed8' }} target="_blank" rel="noreferrer"
                href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}&travelmode=driving`}>🧭 Google Maps</a>
              <a style={{ ...action, background: '#0e7490' }} target="_blank" rel="noreferrer"
                href={`https://waze.com/ul?ll=${b.lat},${b.lng}&navigate=yes`}>Waze</a>
              <button type="button" style={{ ...action, background: '#881337' }} onClick={() => openReport(b.id)}>📸 Отчет</button>
            </div>
          </div>
        );
      })}

      {selected && (
        <form ref={formRef} onSubmit={submit} style={{ ...card, scrollMarginTop: 70, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0 }}>Фотоотчет · {selected.code}</h3>
          <select style={field} value={work} onChange={e => setWork(e.target.value as keyof typeof WORK)}>
            {Object.entries(WORK).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
          </select>
          <PhotoField label="Снимка ПРЕДИ" photo={before} onChange={setBefore} />
          <PhotoField label="Снимка СЛЕД" photo={after} onChange={setAfter} />
          <textarea style={field} rows={2} placeholder="Бележки от терен" value={note} onChange={e => setNote(e.target.value)} />
          <select style={field} value={condition} onChange={e => setCondition(e.target.value as BillboardCondition)}>
            <option value="excellent">🟢 Отлично</option>
            <option value="good">🟡 Добро</option>
            <option value="damaged">🔴 Нужда от ремонт</option>
          </select>
          <select style={field} value={materialId} onChange={e => setMaterialId(e.target.value)}>
            <option value="">Без изписване от склада</option>
            {inventory.map(i => <option key={i.id} value={i.id}>{i.name} ({i.quantity} {i.unit})</option>)}
          </select>
          {materialId && (
            <input style={field} type="number" min="1" value={quantity} onChange={e => setQuantity(Math.max(1, Number(e.target.value)))} />
          )}
          {message && <p style={{ margin: 0 }}>{message}</p>}
          <button type="submit" disabled={busy} style={{ ...action, background: '#881337' }}>{busy ? 'Качване…' : '💾 Запази отчета'}</button>
        </form>
      )}
    </div>
  );
}
