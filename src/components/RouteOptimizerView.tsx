import { useState } from 'react';
import type { Billboard } from '../types/billboard';
import { optimizeRoute, type RouteStop, type OptimizedRoute } from '../utils/routeOptimizer';

interface RouteOptimizerViewProps {
  billboards: Billboard[];
  onShowOnMap: (stops: RouteStop[]) => void;
}

export function RouteOptimizerView({ billboards, onShowOnMap }: RouteOptimizerViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    billboards
      .filter((b) => b.condition === 'needs_maintenance' || b.condition === 'damaged' || b.condition === 'urgent_repair')
      .map((b) => b.id)
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSelectAllNeedsRepair = () => {
    const ids = billboards
      .filter((b) => b.condition === 'needs_maintenance' || b.condition === 'damaged' || b.condition === 'urgent_repair')
      .map((b) => b.id);
    setSelectedIds(ids);
  };

  const handleSelectAll = () => {
    setSelectedIds(billboards.map((b) => b.id));
  };

  const selectedBillboards = billboards.filter((b) => selectedIds.includes(b.id));
  const routeData: OptimizedRoute = optimizeRoute(selectedBillboards);

  const estimatedFuelSavedLiters = (routeData.totalDistanceKm * 0.02).toFixed(1);

  return (
    <div style={{ padding: '20px', maxWidth: '1100px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, color: '#881337', display: 'flex', alignItems: 'center', gap: '8px' }}>
          🚗 GPS Оптимизация на Дневния Маршрут
        </h2>
        <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
          Автоматично подреждане на обектите в най-краткия и бърз маршрут за деня, спестяващо време и гориво.
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '20px' }}>
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Избрани обекти за обход</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#0f172a', marginTop: '4px' }}>{selectedIds.length} съоръжения</div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Общ Оптимален Пробег</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#0284c7', marginTop: '4px' }}>{routeData.totalDistanceKm} км</div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Време (Път + Сервиз)</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#16a34a', marginTop: '4px' }}>
            {Math.floor(routeData.estimatedTimeMin / 60)}ч {routeData.estimatedTimeMin % 60}мин
          </div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Очаквано Спестено Гориво</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#881337', marginTop: '4px' }}>~{estimatedFuelSavedLiters} л.</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px', alignItems: 'start' }}>
        
        <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h4 style={{ margin: 0, fontSize: '14px', color: '#0f172a' }}>📋 Избор на обекти</h4>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button onClick={handleSelectAllNeedsRepair} style={{ fontSize: '10px', background: '#fee2e2', color: '#991b1b', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                Само Ремонти
              </button>
              <button onClick={handleSelectAll} style={{ fontSize: '10px', background: '#f1f5f9', color: '#334155', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }}>
                Всички
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '450px', overflowY: 'auto' }}>
            {billboards.map((b) => {
              const isChecked = selectedIds.includes(b.id);
              return (
                <label
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px',
                    borderRadius: '6px',
                    border: isChecked ? '1px solid #0284c7' : '1px solid #f1f5f9',
                    backgroundColor: isChecked ? '#f0f9ff' : '#f8fafc',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  <input type="checkbox" checked={isChecked} onChange={() => toggleSelect(b.id)} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', color: '#881337' }}>{b.code} - {b.title}</div>
                    <div style={{ color: '#64748b', fontSize: '11px' }}>{b.size} | {b.address}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h4 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>🗺️ Оптимизиран последователен обход</h4>
              <div style={{ fontSize: '12px', color: '#64748b' }}>Старт: Начален сервизен гараж (гр. Бургас)</div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {routeData.stops.length > 0 && (
                <button
                  onClick={() => onShowOnMap(routeData.stops)}
                  style={{
                    backgroundColor: '#0f172a',
                    color: 'white',
                    border: 'none',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  🗺️ На Картата
                </button>
              )}

              {routeData.googleMapsUrl && (
                <a
                  href={routeData.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    backgroundColor: '#16a34a',
                    color: 'white',
                    textDecoration: 'none',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    display: 'inline-block'
                  }}
                >
                  📱 GPS Навигация (Google Maps)
                </a>
              )}
            </div>
          </div>

          {routeData.stops.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
              Моля изберете поне едно съоръжение за генериране на маршрут.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {routeData.stops.map((stop: RouteStop) => (
                <div
                  key={stop.billboard.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    padding: '10px'
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      backgroundColor: '#881337',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 'bold',
                      fontSize: '13px'
                    }}
                  >
                    {stop.order}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#0f172a' }}>
                      {stop.billboard.code} — {stop.billboard.title}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      📍 {stop.billboard.address} | Размер: {stop.billboard.size}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', fontSize: '12px' }}>
                    <div style={{ fontWeight: 'bold', color: '#0284c7' }}>+{stop.distanceFromPrevKm} км</div>
                    <div style={{ fontSize: '10px', color: '#64748b' }}>от предходния</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
