import { useState, useEffect } from 'react';
import type { Billboard, BillboardCondition } from '../types/billboard';
import type { InventoryItem } from '../types/inventory';

interface TechnicianViewProps {
  billboards: Billboard[];
  inventory: InventoryItem[];
  onAddActivity: (activity: any, newCondition: BillboardCondition) => void;
  onDeductInventory: (itemId: string, quantity: number) => void;
}

export function TechnicianView({ billboards, inventory, onAddActivity, onDeductInventory }: TechnicianViewProps) {
  const [selectedBillboardId, setSelectedBillboardId] = useState(billboards[0]?.id || '');
  const [activityType, setActivityType] = useState<'mounting' | 'unmounting' | 'maintenance' | 'repair'>('mounting');
  const [description, setDescription] = useState('');
  const [performedBy] = useState('Сервизен Екип Бургас');
  const [newCondition, setNewCondition] = useState<BillboardCondition>('excellent');

  const [imageBeforeUrl, setImageBeforeUrl] = useState<string>('');
  const [imageAfterUrl, setImageAfterUrl] = useState<string>('');
  const [gpsLocation, setGpsLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [usedQuantity, setUsedQuantity] = useState(1);

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setGpsLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.warn('GPS error:', err),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

  const compressAndUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1000;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;

        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);

        if (target === 'before') setImageBeforeUrl(compressedDataUrl);
        else setImageAfterUrl(compressedDataUrl);
      };
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBillboardId) return;

    const targetB = billboards.find(b => b.id === selectedBillboardId);

    onAddActivity(
      {
        billboardId: selectedBillboardId,
        type: activityType,
        description: description || `Извършен ${activityType === 'mounting' ? 'монтаж' : 'сервиз'}${gpsLocation ? ` [GPS: ${gpsLocation.lat.toFixed(4)}, ${gpsLocation.lng.toFixed(4)}]` : ''}`,
        performedBy,
        imageBeforeUrl: imageBeforeUrl || undefined,
        imageAfterUrl: imageAfterUrl || undefined,
        costBgn: 0
      },
      newCondition
    );

    if (selectedMaterialId && usedQuantity > 0) {
      onDeductInventory(selectedMaterialId, usedQuantity);
    }

    alert(`✅ Докладът за ${targetB?.code || ''} е съхранен успешно!`);

    setDescription('');
    setImageBeforeUrl('');
    setImageAfterUrl('');
  };

  return (
    <div style={{ padding: '16px', maxWidth: '900px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
        <h2 style={{ margin: 0, color: '#881337', fontSize: '18px' }}>👷 Сервизен Модул & Монтажи на Терен</h2>
        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
          {gpsLocation ? `📍 Текущи GPS координати: ${gpsLocation.lat.toFixed(5)}, ${gpsLocation.lng.toFixed(5)}` : '📡 Търсене на GPS сигнал...'}
        </div>
      </div>

      <div style={{ backgroundColor: 'white', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
        <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '14px' }}>📸 Нов Сервизен Доклад & Фотоотчет</h3>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Билборд / Локация *</label>
              <select
                value={selectedBillboardId}
                onChange={(e) => setSelectedBillboardId(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }}
              >
                {billboards.map(b => (
                  <option key={b.id} value={b.id}>{b.code} — {b.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Вид Дейност *</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as any)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }}
              >
                <option value="mounting">🎨 Монтаж на нов винил</option>
                <option value="unmounting">🗑️ Демонтаж на винил</option>
                <option value="repair">🛠️ Авариен ремонт / Осветление</option>
                <option value="maintenance">🧹 Инспекция & Почистване</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Бележки от терен</label>
            <textarea
              rows={2}
              placeholder="Пример: Опънат нов винил, сменени LED прожектори..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px', backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#0f172a', marginBottom: '6px' }}>📷 Снимка ПРЕДИ</div>
              <label style={{ display: 'inline-block', backgroundColor: '#0f172a', color: 'white', padding: '6px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                📸 Заснеми / Избери
                <input type="file" accept="image/*" capture="environment" onChange={(e) => compressAndUpload(e, 'before')} hidden />
              </label>
              {imageBeforeUrl && <img src={imageBeforeUrl} alt="Преди" style={{ width: '100%', maxHeight: '140px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px' }} />}
            </div>

            <div>
              <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#0f172a', marginBottom: '6px' }}>📸 Снимка СЛЕД (Готов монтаж)</div>
              <label style={{ display: 'inline-block', backgroundColor: '#881337', color: 'white', padding: '6px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                📸 Заснеми / Избери
                <input type="file" accept="image/*" capture="environment" onChange={(e) => compressAndUpload(e, 'after')} hidden />
              </label>
              {imageAfterUrl && <img src={imageAfterUrl} alt="След" style={{ width: '100%', maxHeight: '140px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px' }} />}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Изпиши консуматив от склада:</label>
              <select
                value={selectedMaterialId}
                onChange={(e) => setSelectedMaterialId(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }}
              >
                <option value="">-- Без изписване --</option>
                {inventory.map(item => (
                  <option key={item.id} value={item.id}>{item.name} ({item.quantity} {item.unit})</option>
                ))}
              </select>
            </div>

            {selectedMaterialId && (
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Количество за изписване:</label>
                <input
                  type="number"
                  min="1"
                  value={usedQuantity}
                  onChange={(e) => setUsedQuantity(Math.max(1, Number(e.target.value)))}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }}
                />
              </div>
            )}

            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Ново състояние:</label>
              <select
                value={newCondition}
                onChange={(e) => setNewCondition(e.target.value as BillboardCondition)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }}
              >
                <option value="excellent">🟢 Отлично (Готово)</option>
                <option value="good">🟡 Добро</option>
                <option value="damaged">🔴 Нужда от ремонт</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            style={{ backgroundColor: '#881337', color: 'white', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', marginTop: '6px' }}
          >
            💾 Запази & Качи Фотоотчета
          </button>

        </form>
      </div>

    </div>
  );
}
