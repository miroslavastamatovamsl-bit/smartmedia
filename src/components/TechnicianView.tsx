import { useState, useEffect, useRef, type FormEvent } from 'react';
import type { Billboard, BillboardCondition } from '../types/billboard';
import type { InventoryItem } from '../types/inventory';
import { supabase } from '../lib/supabase';
import { calculateDistanceKm } from '../utils/routeOptimizer';
import { uploadPhoto } from '../lib/uploadPhoto';
import { PhotoField, type Photo } from './PhotoField';
import { ReportHistory } from './ReportHistory';
import { AddObjectForm, type NewObject } from './AddObjectForm';

interface TechnicianViewProps {
  billboards: Billboard[];
  inventory: InventoryItem[];
  canUpload: boolean;
  canDelete: boolean;
  picked: { id: string; at: number } | null; // избор от картата
  onAddObject: (object: NewObject) => Promise<string>;
  onDeleteObject: (id: string) => Promise<void>;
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

export function TechnicianView({ billboards, inventory, canUpload, canDelete, picked, onAddObject, onDeleteObject, performedBy, onAddActivity, onDeductInventory }: TechnicianViewProps) {
  const [selectedId, setSelectedId] = useState('');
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
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const pickerRef = useRef<HTMLSelectElement>(null);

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
  // Смяната на обекта изчиства снимките, за да не попаднат към друг билборд
  const selectObject = (id: string) => {
    if (id === selectedId || busy) return;
    if ((before || after) && !window.confirm('Има незаписани снимки. Да ги изчистя ли?')) return;
    setSelectedId(id);
    setBefore(null);
    setAfter(null);
    setNote('');
    setMessage('');
  };

  useEffect(() => {
    if (!picked) return;
    selectObject(picked.id);
    pickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [picked]);

  const deleteObject = async (b: Billboard) => {
    if (!window.confirm(`Да се изтрие ли окончателно обект ${b.code} (${b.address})?`)) return;
    setMessage('');
    try {
      await onDeleteObject(b.id);
      setSelectedId('');
      setBefore(null);
      setAfter(null);
      setNote('');
    } catch (problem) {
      const linked = (problem as { code?: string }).code === '23503';
      window.alert(linked
        ? 'Обектът има отчети или други записи. Първо изтрийте отчетите от историята му.'
        : 'Обектът не беше изтрит. Проверете връзката и правата си.');
    }
  };

  const distance = (b: Billboard) => (position ? calculateDistanceKm(position.lat, position.lng, b.lat, b.lng) : null);
  const selectedKm = selected ? distance(selected) : null;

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
        const beforePath = before ? await uploadPhoto(selected.id, 'before', before.blob) : null;
        const afterPath = after ? await uploadPhoto(selected.id, 'after', after.blob) : null;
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
      setVersion(v => v + 1);
    } catch {
      setMessage('❌ Качването не успя. Снимките са запазени на екрана. Проверете връзката и опитайте пак.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2 style={{ color: '#881337', fontSize: 18 }}>👷 Отчет за обект</h2>
      {!position && <p style={{ fontSize: 13, color: '#64748b' }}>Разрешете достъпа до местоположението, за да виждате разстоянията.</p>}

      <select ref={pickerRef} aria-label="Избор на обект" style={{ ...field, marginBottom: 12, borderColor: '#881337', scrollMarginTop: 70 }}
        value={selectedId} disabled={busy} onChange={e => selectObject(e.target.value)}>
        <option value="">— Изберете обект —</option>
        {billboards.map(b => {
          const km = distance(b);
          return <option key={b.id} value={b.id}>{b.code} · {b.address}{km !== null && ` · ${km.toFixed(1)} км`}</option>;
        })}
      </select>

      {adding ? (
        <AddObjectForm codes={billboards.map(b => b.code)} position={position} onSave={onAddObject}
          onDone={id => { setAdding(false); if (id) selectObject(id); }} />
      ) : (
        <button type="button" onClick={() => setAdding(true)} style={{ ...action, width: '100%', marginBottom: 12, background: '#166534' }}>➕ Нов обект</button>
      )}

      {selected && (
        <div style={card}>
          <b>{selected.code}</b>{selectedKm !== null && ` · ${selectedKm.toFixed(1)} км по права линия`}
          <div style={{ fontSize: 13, margin: '4px 0 10px' }}>{selected.address}, {selected.city}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <a style={{ ...action, background: '#1d4ed8' }} target="_blank" rel="noreferrer"
              href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}&travelmode=driving`}>🧭 Google Maps</a>
            <a style={{ ...action, background: '#0e7490' }} target="_blank" rel="noreferrer"
              href={`https://waze.com/ul?ll=${selected.lat},${selected.lng}&navigate=yes`}>Waze</a>
          </div>
          {canDelete && (
            <button type="button" disabled={busy} onClick={() => void deleteObject(selected)}
              style={{ marginTop: 12, padding: '8px 12px', borderRadius: 8, border: '1px solid #b91c1c', background: 'white', color: '#b91c1c' }}>
              🗑️ Изтрий обекта
            </button>
          )}
        </div>
      )}

      {selected && (
        <form onSubmit={submit} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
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

      {selected && canUpload && <ReportHistory billboardId={selected.id} version={version} canDelete={canDelete} />}
    </div>
  );
}
