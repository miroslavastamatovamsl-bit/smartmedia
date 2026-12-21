import { useState } from 'react';
import type { Billboard, BillboardActivity, BillboardCondition } from '../types/billboard';
import { ActivityLog } from './ActivityLog';

interface DashboardProps {
  billboards: Billboard[];
  onSelectBillboard?: (b: Billboard) => void;
  onAddActivity?: (
    activity: Omit<BillboardActivity, 'id' | 'createdAt'>,
    newCondition: BillboardCondition
  ) => void;
}

export function Dashboard({ billboards, onSelectBillboard, onAddActivity }: DashboardProps) {
  const [modalBillboard, setModalBillboard] = useState<Billboard | null>(null);

  const totalBillboards = billboards.length;
  const availableCount = billboards.filter((b) => b.status === 'available').length;
  const inNegotiationCount = billboards.filter((b) => b.status === 'in_negotiation').length;
  const pendingMountingCount = billboards.filter((b) => b.status === 'pending_mounting').length;
  const urgentRepairCount = billboards.filter((b) => b.condition === 'urgent_repair').length;

  const handleOpenModal = (b: Billboard) => {
    setModalBillboard(b);
    if (onSelectBillboard) {
      onSelectBillboard(b);
    }
  };

  const getStatusLabel = (s: Billboard['status']) => {
    switch (s) {
      case 'available': return '🟢 Свободен';
      case 'in_negotiation': return '🟡 В договаряне';
      case 'pending_mounting': return '🖼️ Предстоящ монтаж';
      case 'occupied': return '🔴 Зает';
      case 'maintenance': return '🟧 Поддръжка';
    }
  };

  return (
    <div style={{ padding: '20px', backgroundColor: '#f8fafc', minHeight: '100vh', position: 'relative' }}>
      <h2 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#0f172a', fontWeight: 'bold' }}>
        📊 Контролно табло (Mart Media KPI)
      </h2>

      {/* KPI КАРТИ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold' }}>Общо съоръжения</span>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', marginTop: '4px' }}>{totalBillboards}</div>
        </div>

        <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '12px', color: '#16a34a', fontWeight: 'bold' }}>🟢 Свободни позиции</span>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#15803d', marginTop: '4px' }}>{availableCount}</div>
        </div>

        <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '12px', color: '#ca8a04', fontWeight: 'bold' }}>🟡 В договаряне</span>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#a16207', marginTop: '4px' }}>{inNegotiationCount}</div>
        </div>

        <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '12px', color: '#2563eb', fontWeight: 'bold' }}>🖼️ Предстоящ монтаж</span>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1d4ed8', marginTop: '4px' }}>{pendingMountingCount}</div>
        </div>

        <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '12px', color: '#dc2626', fontWeight: 'bold' }}>🔴 Спешни ремонти</span>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#b91c1c', marginTop: '4px' }}>{urgentRepairCount}</div>
        </div>
      </div>

      {/* БЪРЗ ПРЕГЛЕД НА СЪОРЪЖЕНИЯТА */}
      <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#0f172a' }}>
          📍 Бърз преглед на съоръженията (Кликнете за пълна хронология)
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {billboards.map((b) => (
            <div
              key={b.id}
              onClick={() => handleOpenModal(b)}
              style={{
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                backgroundColor: '#f8fafc',
                transition: 'all 0.2s'
              }}
            >
              <div>
                <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#0f172a' }}>{b.code}</span>
                <span style={{ marginLeft: '8px', fontSize: '12px', color: '#475569' }}>{b.title}</span>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                  📍 {b.address} | GPS: {b.lat.toFixed(4)}, {b.lng.toFixed(4)}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '11px', fontWeight: 'bold', color: b.status === 'available' ? '#16a34a' : '#0284c7', display: 'block' }}>
                  {b.monthlyPrice} € / мес.
                </span>
                <span style={{ fontSize: '10px', color: '#64748b' }}>
                  📋 Хронология: <b>{b.activities?.length || 0} записи</b>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ДИАЛОГОВ ПРОЗОРЕЦ (MODAL) ЗА ПЪЛНА ХРОНОЛОГИЯ */}
      {modalBillboard && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '650px',
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
            overflow: 'hidden'
          }}>
            {/* ХЕДЪР НА МОДАЛА */}
            <div style={{
              padding: '16px',
              backgroundColor: '#881337',
              color: 'white',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold' }}>
                  📜 Хронология на обект: {modalBillboard.code}
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', opacity: 0.85 }}>
                  {modalBillboard.title}
                </p>
              </div>
              <button
                onClick={() => setModalBillboard(null)}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            {/* СЪДЪРЖАНИЕ НА МОДАЛА */}
            <div style={{ padding: '16px', overflowY: 'auto', flex: 1 }}>
              
              {/* РЕЗЮМЕ НА ОБЕКТА */}
              <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                  <div><span style={{ color: '#64748b' }}>Локация:</span> <b>{modalBillboard.address}</b></div>
                  <div><span style={{ color: '#64748b' }}>GPS:</span> <b>{modalBillboard.lat.toFixed(5)}, {modalBillboard.lng.toFixed(5)}</b></div>
                  <div><span style={{ color: '#64748b' }}>Размери:</span> <b>{modalBillboard.size}</b></div>
                  <div><span style={{ color: '#64748b' }}>Месечен наем:</span> <b style={{ color: '#16a34a' }}>{modalBillboard.monthlyPrice} €</b></div>
                  <div><span style={{ color: '#64748b' }}>Статус:</span> <b>{getStatusLabel(modalBillboard.status)}</b></div>
                  <div><span style={{ color: '#64748b' }}>Състояние:</span> <b>{modalBillboard.condition}</b></div>
                </div>
              </div>

              {/* ХРОНОЛОГИЯ НА ДЕЙНОСТИТЕ (ACTIVITY LOG) */}
              <ActivityLog
                billboardId={modalBillboard.id}
                activities={modalBillboard.activities || []}
                onAddActivity={(act, newCond) => {
                  if (onAddActivity) {
                    onAddActivity(act, newCond);
                  }
                  setModalBillboard((prev) => prev ? {
                    ...prev,
                    condition: newCond,
                    activities: [
                      {
                        id: String(Date.now()),
                        billboardId: act.billboardId,
                        type: act.type,
                        description: act.description,
                        performedBy: act.performedBy,
                        createdAt: new Date().toISOString(),
                        imageBeforeUrl: act.imageBeforeUrl,
                        imageAfterUrl: act.imageAfterUrl,
                      },
                      ...(prev.activities || [])
                    ]
                  } : null);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
