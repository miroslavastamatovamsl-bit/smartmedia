import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { Billboard, BillboardActivity, BillboardCondition } from '../types/billboard';
import type { InventoryItem } from '../types/inventory';
import type { UserRole } from '../types/user';

interface BillboardDrawerProps {
  billboard: Billboard;
  userRole: UserRole;
  inventory: InventoryItem[];
  onClose: () => void;
  onUpdateBillboard: (id: string, updates: Partial<Billboard>) => Promise<void>;
  onAddActivity: (act: Omit<BillboardActivity, 'id' | 'createdAt'>, newCondition: BillboardCondition) => Promise<void>;
  onDeductInventory: (itemId: string, quantity: number) => void;
}

export function BillboardDrawer({
  billboard,
  userRole,
  inventory,
  onClose,
  onUpdateBillboard,
  onAddActivity,
  onDeductInventory
}: BillboardDrawerProps) {
  const [status, setStatus] = useState<Billboard['status']>(billboard.status);
  const [type, setType] = useState<Billboard['type']>(billboard.type);
  const [otsTraffic, setOtsTraffic] = useState(billboard.otsTraffic || '25 000 авт./ден');
  const [activityNote, setActivityNote] = useState('');
  const [activityType, setActivityType] = useState<BillboardActivity['type']>('repair');
  const [newCondition, setNewCondition] = useState<BillboardCondition>(billboard.condition);
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>('');
  const [inventoryQtyUsed, setInventoryQtyUsed] = useState<number>(1);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [previewZoomUrl, setPreviewZoomUrl] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const handleStatusChange = async (newStatus: Billboard['status']) => {
    setStatus(newStatus);
    setUpdating(true);
    await onUpdateBillboard(billboard.id, { status: newStatus, type, otsTraffic });
    setUpdating(false);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddLog = async (e: FormEvent) => {
    e.preventDefault();
    if (!activityNote) return;
    setUpdating(true);

    let finalNote = activityNote;
    if (selectedInventoryId && inventoryQtyUsed > 0) {
      const item = inventory.find((i) => i.id === selectedInventoryId);
      if (item) {
        onDeductInventory(selectedInventoryId, inventoryQtyUsed);
        finalNote += ` [📦 Изписано от склада: ${inventoryQtyUsed} ${item.unit} ${item.name}]`;
      }
    }

    await onAddActivity(
      {
        billboardId: billboard.id,
        type: activityType,
        description: finalNote,
        performedBy: userRole === 'admin' ? 'Администратор' : 'Техник',
        imageUrl: imageUrl || undefined
      },
      newCondition
    );

    setActivityNote('');
    setImageUrl('');
    setSelectedInventoryId('');
    setInventoryQtyUsed(1);
    setUpdating(false);
  };

  // Клиентската карта: само информация, без служебни инструменти
  if (userRole === 'sales') {
    return (
      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, maxHeight: '60vh', overflowY: 'auto', background: 'white', borderRadius: '16px 16px 0 0', boxShadow: '0 -4px 20px rgba(0,0,0,0.2)', zIndex: 9999, padding: 16 }}>
        <button onClick={onClose} aria-label="Затвори" style={{ float: 'right', background: 'none', border: 'none', fontSize: 22 }}>✕</button>
        <b style={{ color: '#881337' }}>{billboard.code}</b>
        <h3 style={{ margin: '4px 0 8px', fontSize: 16 }}>{billboard.title}</h3>
        <div>📍 {billboard.address}</div>
        <div>📐 Размер: {billboard.size}</div>
        <div>{billboard.status === 'available' ? '🟢 Свободен' : '🔴 Зает'}</div>
        {billboard.status === 'available' && billboard.monthlyPrice > 0 && <div><b>{billboard.monthlyPrice} €</b> / месец без ДДС</div>}
      </div>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      right: 0,
      top: 0,
      bottom: 0,
      width: '380px',
      maxWidth: '100vw',
      backgroundColor: 'white',
      boxShadow: '-4px 0 20px rgba(0,0,0,0.15)',
      zIndex: 9999,
      padding: '20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      overflowY: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#881337' }}>{billboard.code}</span>
          <h3 style={{ margin: 0, fontSize: '16px' }}>{billboard.title}</h3>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>✕</button>
      </div>

      <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div><b>Размер:</b> {billboard.size}</div>
        <div><b>Адрес:</b> {billboard.address}</div>
        <div>
          <b>Тип съоръжение:</b>{' '}
          <select value={type} onChange={(e) => setType(e.target.value as Billboard['type'])} style={{ padding: '2px 6px', borderRadius: '4px' }}>
            <option value="pisa">Пиза</option>
            <option value="scrolling">Скролер</option>
            <option value="megaboard">Мегаборд</option>
            <option value="citylight">Ситилайт</option>
          </select>
        </div>
        <div>
          <b>OTS Трафик:</b>{' '}
          <input value={otsTraffic} onChange={(e) => setOtsTraffic(e.target.value)} style={{ padding: '2px 6px', borderRadius: '4px', border: '1px solid #ccc', width: '140px' }} />
        </div>
        {userRole !== 'technician' && (
          <div><b>Месечен наем:</b> <span style={{ color: '#16a34a', fontWeight: 'bold' }}>{billboard.monthlyPrice} €</span></div>
        )}
      </div>

      <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '13px' }}>Статус на съоръжението</h4>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => handleStatusChange('available')}
            disabled={updating}
            style={{
              flex: 1,
              padding: '6px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: status === 'available' ? '#22c55e' : '#e2e8f0',
              color: status === 'available' ? 'white' : '#334155',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Свободен
          </button>
          <button
            onClick={() => handleStatusChange('occupied')}
            disabled={updating}
            style={{
              flex: 1,
              padding: '6px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: status === 'occupied' ? '#ef4444' : '#e2e8f0',
              color: status === 'occupied' ? 'white' : '#334155',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Зает
          </button>
        </div>
      </div>

      <form onSubmit={handleAddLog} style={{ borderTop: '1px solid #e2e8f0', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <h4 style={{ margin: 0, fontSize: '13px' }}>🛠️ Нов сервизен запис & Снимка</h4>
        
        <select value={activityType} onChange={(e) => setActivityType(e.target.value as BillboardActivity['type'])} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}>
          <option value="repair">🛠️ Ремонт</option>
          <option value="inspection">🔍 Оглед / Инспекция</option>
          <option value="cleaning">🧼 Почистване / Поддръжка</option>
          <option value="mounting">🖼️ Монтаж на плакат/винил</option>
          <option value="unmounting">📦 Демонтаж</option>
        </select>

        <select value={newCondition} onChange={(e) => setNewCondition(e.target.value as BillboardCondition)} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}>
          <option value="excellent">🟢 Отлично състояние</option>
          <option value="good">🔵 Добро състояние</option>
          <option value="needs_maintenance">🟡 Нужда от поддръжка</option>
          <option value="damaged">🔴 Повредено</option>
        </select>

        <textarea
          placeholder="Бележки за извършения оглед/ремонт..."
          value={activityNote}
          onChange={(e) => setActivityNote(e.target.value)}
          rows={3}
          style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
        />

        <div style={{ backgroundColor: '#f8fafc', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
          <label style={{ fontSize: '11px', display: 'block', fontWeight: 'bold', marginBottom: '4px', color: '#475569' }}>
            📦 Изписване на консуматив от склада (по желание):
          </label>
          <div style={{ display: 'flex', gap: '6px' }}>
            <select
              value={selectedInventoryId}
              onChange={(e) => setSelectedInventoryId(e.target.value)}
              style={{ flex: 1, padding: '4px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '11px' }}
            >
              <option value="">-- Без изписване на консуматив --</option>
              {inventory.map((inv) => (
                <option key={inv.id} value={inv.id} disabled={inv.quantity === 0}>
                  {inv.name} ({inv.size || inv.code}) — Наличност: {inv.quantity} {inv.unit}
                </option>
              ))}
            </select>
            {selectedInventoryId && (
              <input
                type="number"
                min="1"
                value={inventoryQtyUsed}
                onChange={(e) => setInventoryQtyUsed(Math.max(1, Number(e.target.value)))}
                style={{ width: '55px', padding: '4px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '11px', textAlign: 'center' }}
              />
            )}
          </div>
        </div>

        <div style={{ backgroundColor: '#f8fafc', padding: '8px', borderRadius: '6px', border: '1px dashed #cbd5e1' }}>
          <label style={{ fontSize: '11px', display: 'block', fontWeight: 'bold', marginBottom: '4px', color: '#475569' }}>
            📸 Прикачи снимка от терена:
          </label>
          <input type="file" accept="image/*" onChange={handleFileChange} style={{ fontSize: '11px', width: '100%' }} />
          {imageUrl && (
            <div style={{ marginTop: '6px', position: 'relative' }}>
              <img src={imageUrl} alt="Преглед" style={{ width: '100%', maxHeight: '100px', objectFit: 'cover', borderRadius: '4px' }} />
              <button
                type="button"
                onClick={() => setImageUrl('')}
                style={{ position: 'absolute', top: '4px', right: '4px', backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', padding: '2px 6px', fontSize: '10px', cursor: 'pointer' }}
              >
                ✕ Премахни
              </button>
            </div>
          )}
        </div>

        <button type="submit" disabled={updating} style={{ backgroundColor: '#0284c7', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
          Добави сервизен запис
        </button>
      </form>

      {billboard.activities && billboard.activities.length > 0 && (
        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
          <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', color: '#0f172a' }}>📜 История на обслужването</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
            {billboard.activities.map((act) => (
              <div key={act.id} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px', fontSize: '11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', marginBottom: '4px' }}>
                  <span><b>{act.performedBy}</b> ({act.type})</span>
                  <span>{new Date(act.createdAt).toLocaleDateString('bg-BG')}</span>
                </div>
                <div>{act.description}</div>
                {act.imageUrl && (
                  <div style={{ marginTop: '6px' }}>
                    <img
                      src={act.imageUrl}
                      alt="Сервизна снимка"
                      onClick={() => setPreviewZoomUrl(act.imageUrl || null)}
                      style={{ width: '100%', maxHeight: '110px', objectFit: 'cover', borderRadius: '4px', cursor: 'pointer', border: '1px solid #cbd5e1' }}
                    />
                    <span style={{ fontSize: '10px', color: '#0284c7', display: 'block', marginTop: '2px' }}>🔍 Натиснете снимката за пълен преглед</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {previewZoomUrl && (
        <div
          onClick={() => setPreviewZoomUrl(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            zIndex: 100000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <img src={previewZoomUrl} alt="Увеличена снимка" style={{ width: '100%', height: 'auto', maxHeight: '80vh', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }} />
            <button style={{ position: 'absolute', top: '-12px', right: '-12px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '28px', height: '28px', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
          </div>
        </div>
      )}
    </div>
  );
}
