import React, { useState } from 'react';
import type { Billboard, BillboardActivity, BillboardCondition } from '../types/billboard';
import type { UserRole } from '../types/user';

interface BillboardDrawerProps {
  billboard: Billboard;
  userRole: UserRole;
  onClose: () => void;
  onUpdateBillboard: (id: string, updates: Partial<Billboard>) => Promise<void>;
  onAddActivity: (act: Omit<BillboardActivity, 'id' | 'createdAt'>, newCondition: BillboardCondition) => Promise<void>;
}

export function BillboardDrawer({
  billboard,
  userRole,
  onClose,
  onUpdateBillboard,
  onAddActivity
}: BillboardDrawerProps) {
  const [status, setStatus] = useState<Billboard['status']>(billboard.status);
  const [type, setType] = useState<Billboard['type']>(billboard.type);
  const [otsTraffic, setOtsTraffic] = useState(billboard.otsTraffic || '25 000 авт./ден');
  const [activityNote, setActivityNote] = useState('');
  const [newCondition, setNewCondition] = useState<BillboardCondition>(billboard.condition);
  const [updating, setUpdating] = useState(false);

  const handleStatusChange = async (newStatus: Billboard['status']) => {
    setStatus(newStatus);
    setUpdating(true);
    await onUpdateBillboard(billboard.id, { status: newStatus, type, otsTraffic });
    setUpdating(false);
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityNote) return;
    setUpdating(true);
    await onAddActivity(
      {
        billboardId: billboard.id,
        type: 'repair',
        description: activityNote,
        performedBy: userRole === 'admin' ? 'Администратор' : 'Техник'
      },
      newCondition
    );
    setActivityNote('');
    setUpdating(false);
  };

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
        <h4 style={{ margin: 0, fontSize: '13px' }}>🛠️ Запис на поддръжка / Сервиз</h4>
        <select value={newCondition} onChange={(e) => setNewCondition(e.target.value as BillboardCondition)} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}>
          <option value="excellent">Отлично състояние</option>
          <option value="good">Добро състояние</option>
          <option value="needs_maintenance">Нужда от поддръжка</option>
          <option value="damaged">Повредено</option>
        </select>
        <textarea
          placeholder="Бележки за извършения оглед/монтаж..."
          value={activityNote}
          onChange={(e) => setActivityNote(e.target.value)}
          rows={3}
          style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
        />
        <button type="submit" disabled={updating} style={{ backgroundColor: '#0284c7', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
          Добави сервизен запис
        </button>
      </form>
    </div>
  );
}
