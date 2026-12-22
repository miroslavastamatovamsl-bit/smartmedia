import { useState, type FormEvent } from 'react';
import type { InventoryItem } from '../types/inventory';
import type { VehicleServiceEntry, VehicleDocuments } from '../types/vehicle';

interface VehicleLogModalProps {
  item: InventoryItem;
  onClose: () => void;
  onSaveVehicleData: (itemId: string, docs: VehicleDocuments, entries: VehicleServiceEntry[]) => void;
}

export function VehicleLogModal({ item, onClose, onSaveVehicleData }: VehicleLogModalProps) {
  const initialDocs: VehicleDocuments = (item as any).vehicleDocs || {
    insuranceExpiry: '2027-04-15',
    motExpiry: '2027-02-10',
    vignetteExpiry: '2027-01-31',
    cascoExpiry: '2027-05-20',
    currentMileageKm: 182450
  };

  const initialEntries: VehicleServiceEntry[] = (item as any).vehicleServiceLogs || [
    {
      id: 'log-1',
      date: '2026-11-10',
      mileageKm: 180000,
      type: 'oil',
      description: 'Смяна на двигателно масло 5W30, маслен, въздушен и купе филтър',
      costBgn: 240,
      nextServiceMileageKm: 195000,
      performer: 'Автосервиз Бургас'
    }
  ];

  const [docs, setDocs] = useState<VehicleDocuments>(initialDocs);
  const [entries, setEntries] = useState<VehicleServiceEntry[]>(initialEntries);

  const [entryDate, setEntryDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [entryMileage, setEntryMileage] = useState<number>(docs.currentMileageKm || 182450);
  const [entryType, setEntryType] = useState<VehicleServiceEntry['type']>('oil');
  const [entryDesc, setEntryDesc] = useState<string>('');
  const [entryCost, setEntryCost] = useState<number>(0);
  const [entryNextMileage, setEntryNextMileage] = useState<number>((docs.currentMileageKm || 182450) + 15000);
  const [entryPerformer, setEntryPerformer] = useState<string>('Сервизен екип');

  const getDocStatusBadge = (dateStr?: string) => {
    if (!dateStr) return <span style={{ color: '#94a3b8' }}>Няма данни</span>;
    const today = new Date();
    const expDate = new Date(dateStr);
    const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 3600 * 24));

    if (diffDays < 0) {
      return <span style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🔴 ИЗТЕКЪЛ ({dateStr})</span>;
    }
    if (diffDays <= 15) {
      return <span style={{ backgroundColor: '#fef3c7', color: '#b45309', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>⚠️ Изтича след {diffDays} дни ({dateStr})</span>;
    }
    return <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🟢 Валиден до {dateStr}</span>;
  };

  const handleAddEntry = (e: FormEvent) => {
    e.preventDefault();
    if (!entryDesc) return;

    const newEntry: VehicleServiceEntry = {
      id: `vlog-${Date.now()}`,
      date: entryDate,
      mileageKm: Number(entryMileage) || 0,
      type: entryType,
      description: entryDesc.trim(),
      costBgn: Number(entryCost) || 0,
      nextServiceMileageKm: entryNextMileage ? Number(entryNextMileage) : undefined,
      performer: entryPerformer.trim()
    };

    const updatedEntries = [newEntry, ...entries];
    const updatedDocs = { ...docs, currentMileageKm: Number(entryMileage) };

    setEntries(updatedEntries);
    setDocs(updatedDocs);

    setEntryDesc('');
    setEntryCost(0);
    setEntryPerformer('Сервизен екип');
  };

  const handleSaveAll = () => {
    onSaveVehicleData(item.id, docs, entries);
    onClose();
  };

  const totalMaintenanceCost = entries.reduce((s, e) => s + e.costBgn, 0);

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
          <div>
            <h3 style={{ margin: 0, color: '#881337', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🚗 Сервизен Дневник & Срокове — {item.name}
            </h3>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
              Код: {item.code} | Спецификация: {item.size || 'Автомобил'}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>✕</button>
        </div>

        {/* Срокове на документи */}
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '14px', marginBottom: '20px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a' }}>📋 Гражданска, ГТП, Винетка & Пробег</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '12px' }}>
            <div>
              <label style={{ fontWeight: 'bold', display: 'block', color: '#475569' }}>🛡️ Гражданска отговорност:</label>
              <div style={{ marginTop: '4px' }}>{getDocStatusBadge(docs.insuranceExpiry)}</div>
              <input type="date" value={docs.insuranceExpiry || ''} onChange={(e) => setDocs({ ...docs, insuranceExpiry: e.target.value })} style={{ marginTop: '4px', padding: '3px', fontSize: '11px', borderRadius: '4px', border: '1px solid #ccc' }} />
            </div>

            <div>
              <label style={{ fontWeight: 'bold', display: 'block', color: '#475569' }}>🔍 Годишен преглед (ГТП):</label>
              <div style={{ marginTop: '4px' }}>{getDocStatusBadge(docs.motExpiry)}</div>
              <input type="date" value={docs.motExpiry || ''} onChange={(e) => setDocs({ ...docs, motExpiry: e.target.value })} style={{ marginTop: '4px', padding: '3px', fontSize: '11px', borderRadius: '4px', border: '1px solid #ccc' }} />
            </div>

            <div>
              <label style={{ fontWeight: 'bold', display: 'block', color: '#475569' }}>🛣️ Годишна Винетка:</label>
              <div style={{ marginTop: '4px' }}>{getDocStatusBadge(docs.vignetteExpiry)}</div>
              <input type="date" value={docs.vignetteExpiry || ''} onChange={(e) => setDocs({ ...docs, vignetteExpiry: e.target.value })} style={{ marginTop: '4px', padding: '3px', fontSize: '11px', borderRadius: '4px', border: '1px solid #ccc' }} />
            </div>

            <div>
              <label style={{ fontWeight: 'bold', display: 'block', color: '#475569' }}>📑 Автокаско:</label>
              <div style={{ marginTop: '4px' }}>{getDocStatusBadge(docs.cascoExpiry)}</div>
              <input type="date" value={docs.cascoExpiry || ''} onChange={(e) => setDocs({ ...docs, cascoExpiry: e.target.value })} style={{ marginTop: '4px', padding: '3px', fontSize: '11px', borderRadius: '4px', border: '1px solid #ccc' }} />
            </div>
          </div>
        </div>

        {/* Форма за нов ремонт/обслужване */}
        <form onSubmit={handleAddEntry} style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '10px', padding: '14px', marginBottom: '20px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#881337' }}>🛠️ Добави извършено обслужване / ремонт</h4>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '8px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Дата:</label>
              <input type="date" required value={entryDate} onChange={(e) => setEntryDate(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Текущ километраж (км):</label>
              <input type="number" required value={entryMileage} onChange={(e) => setEntryMileage(Number(e.target.value))} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Тип обслужване:</label>
              <select value={entryType} onChange={(e) => setEntryType(e.target.value as any)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}>
                <option value="oil">🛢️ Смяна Масло & Филтри</option>
                <option value="repair">🛠️ Сервизен Ремонт</option>
                <option value="tires">🛞 Смяна Гуми (Сезонна)</option>
                <option value="inspection">🔍 Техническа Диагностика</option>
                <option value="other">📦 Други Разходи</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px', marginBottom: '8px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Описание на извършеното *:</label>
              <input placeholder="напр. Смяна на предни накладки и дискове" required value={entryDesc} onChange={(e) => setEntryDesc(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Стойност (Лв.):</label>
              <input type="number" step="0.01" value={entryCost} onChange={(e) => setEntryCost(Number(e.target.value))} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Следващо масло на (км):</label>
              <input type="number" value={entryNextMileage} onChange={(e) => setEntryNextMileage(Number(e.target.value))} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', marginBottom: '8px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Извършител (Сервиз / Екип):</label>
              <input placeholder="напр. Автосервиз Бургас / Иван Г." value={entryPerformer} onChange={(e) => setEntryPerformer(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button type="submit" style={{ backgroundColor: '#881337', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
              + Запиши обслужването
            </button>
          </div>
        </form>

        {/* История на сервизирането */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h4 style={{ margin: 0, fontSize: '14px', color: '#0f172a' }}>📜 История на обслужването ({entries.length})</h4>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#16a34a' }}>
              Общо разходи: {totalMaintenanceCost.toFixed(2)} лв.
            </div>
          </div>

          {entries.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8', fontSize: '12px' }}>Все още няма въведени обслужвания за този автомобил.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
              {entries.map((log) => (
                <div key={log.id} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', marginBottom: '4px', fontWeight: 'bold' }}>
                    <span>📅 {log.date} | 🚗 {log.mileageKm.toLocaleString()} км {log.performer ? `| 👤 ${log.performer}` : ''}</span>
                    <span style={{ color: '#881337' }}>{log.costBgn > 0 ? `${log.costBgn.toFixed(2)} лв.` : '—'}</span>
                  </div>
                  <div style={{ color: '#0f172a' }}>{log.description}</div>
                  {log.nextServiceMileageKm && (
                    <div style={{ fontSize: '11px', color: '#0284c7', marginTop: '2px' }}>
                      📍 Следващо обслужване при: <b>{log.nextServiceMileageKm.toLocaleString()} км</b>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontSize: '12px', cursor: 'pointer' }}>Отказ</button>
          <button onClick={handleSaveAll} style={{ padding: '8px 18px', borderRadius: '6px', border: 'none', background: '#16a34a', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>Запиши и Затвори</button>
        </div>

      </div>
    </div>
  );
}
