import type { Billboard } from '../types/billboard';
import type { UserRole } from '../types/user';

interface DashboardViewProps {
  billboards: Billboard[];
  userRole?: UserRole;
  onNavigateToMap: () => void;
  onNavigateToUrgent: () => void;
  onNavigateToRoute: () => void;
}

export function DashboardView({
  billboards,
  onNavigateToMap,
  onNavigateToUrgent,
  onNavigateToRoute
}: DashboardViewProps) {
  const total = billboards.length;
  const occupied = billboards.filter((b) => b.status === 'occupied').length;
  const available = billboards.filter((b) => b.status === 'available').length;
  const occupancyRate = total > 0 ? Math.round((occupied / total) * 100) : 0;

  const urgentRepairs = billboards.filter(
    (b) => b.condition === 'needs_maintenance' || b.condition === 'damaged' || b.condition === 'urgent_repair'
  );

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#881337' }}>📊 Табло за Управление & KPI</h2>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
            Общ преглед на заетостта, офертите и техническото състояние на мрежата.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={onNavigateToRoute}
            style={{
              backgroundColor: '#0284c7',
              color: 'white',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '8px',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)'
            }}
          >
            🚗 GPS Оптимизация на Дневен Маршрут
          </button>

          <button
            onClick={onNavigateToMap}
            style={{
              backgroundColor: '#881337',
              color: 'white',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '8px',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(136, 19, 55, 0.3)'
            }}
          >
            🗺️ Отвори Интерактивната Карта
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Общо Съоръжения</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', marginTop: '4px' }}>{total} бр.</div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Заетост (Occupancy Rate)</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#16a34a', marginTop: '4px' }}>{occupancyRate}%</div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Свободни за Наемане</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0284c7', marginTop: '4px' }}>{available} бр.</div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Нужда от Сервиз / Ремонт</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#dc2626', marginTop: '4px' }}>{urgentRepairs.length} обекта</div>
        </div>
      </div>

      <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h4 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>⚠️ Съоръжения с нужда от сервиз</h4>
          {urgentRepairs.length > 0 && (
            <button onClick={onNavigateToRoute} style={{ fontSize: '12px', background: 'none', border: 'none', color: '#0284c7', cursor: 'pointer', fontWeight: 'bold' }}>
              🚗 Генерирай GPS Маршрут за Сервиз →
            </button>
          )}
        </div>

        {urgentRepairs.length === 0 ? (
          <div style={{ fontSize: '13px', color: '#16a34a' }}>🟢 Всички съоръжения са в отлично техническо състояние!</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {urgentRepairs.map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '6px', fontSize: '12px' }}>
                <div>
                  <span style={{ fontWeight: 'bold', color: '#991b1b' }}>{b.code}</span> - {b.title} ({b.address})
                </div>
                <button onClick={onNavigateToUrgent} style={{ background: '#991b1b', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                  Преглед на Картата
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
