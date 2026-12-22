import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { addToOfflineQueue, syncOfflineQueue } from '../lib/offlineQueue';
import type { Billboard } from '../types/billboard';

export interface BillboardLocation {
  id: string;
  code: string;
  address: string;
  city: string;
  type: string;
  size: string;
  lat: number;
  lng: number;
  status: 'free' | 'occupied' | 'reserved';
  monthlyPrice: number;
}

const DEFAULT_LOCATIONS: BillboardLocation[] = [
  { id: 'b-1', code: 'BS-001', address: 'бул. Стефан Стамболов (вход от София)', city: 'Бургас', type: 'Pisa', size: '4x3', lat: 42.5251, lng: 27.4563, status: 'occupied', monthlyPrice: 850 },
  { id: 'b-2', code: 'BS-002', address: 'Път Бургас - Созопол (кръгово Юг)', city: 'Бургас', type: 'Megaboard', size: '8x3', lat: 42.4735, lng: 27.4589, status: 'free', monthlyPrice: 1400 },
  { id: 'b-3', code: 'BS-003', address: 'к.к. Слънчев бряг (главен вход)', city: 'Несебър', type: 'Pisa', size: '4x3', lat: 42.6931, lng: 27.7082, status: 'free', monthlyPrice: 950 }
];

export function MapView(props: { billboards?: Billboard[] }) {
  const propBillboards = props?.billboards;
  const initialList: BillboardLocation[] = Array.isArray(propBillboards) && propBillboards.length > 0 
    ? propBillboards.map(b => ({
        id: b.id,
        code: b.code,
        address: b.address,
        city: b.city,
        type: b.type,
        size: b.size,
        lat: b.lat,
        lng: b.lng,
        status: (b.status === 'occupied' || b.status === 'reserved' ? b.status : 'free') as 'free' | 'occupied' | 'reserved',
        monthlyPrice: b.monthlyPrice
      }))
    : DEFAULT_LOCATIONS;
  
  const [locations, setLocations] = useState<BillboardLocation[]>(initialList);
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsOnline(navigator.onLine);
    }
    const handleOnline = () => { setIsOnline(true); syncOfflineQueue(); };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    fetchLocations();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('billboards').select('*');
      if (!error && data && Array.isArray(data) && data.length > 0) {
        const mapped: BillboardLocation[] = data.map((b: any) => ({
          id: String(b?.id || `b-${Math.random()}`),
          code: String(b?.code || 'BS-000'),
          address: String(b?.address || 'гр. Бургас'),
          city: String(b?.city || 'Бургас'),
          type: String(b?.type || 'Pisa'),
          size: String(b?.size || '4x3'),
          lat: Number(b?.lat) || 42.505,
          lng: Number(b?.lng) || 27.467,
          status: (b?.status === 'occupied' || b?.status === 'reserved' ? b.status : 'free') as 'free' | 'occupied' | 'reserved',
          monthlyPrice: Number(b?.monthly_price || b?.monthlyPrice) || 850
        }));
        setLocations(mapped);
        try {
          localStorage.setItem('smartmedia_cached_billboards', JSON.stringify(mapped));
        } catch {}
      } else {
        loadFromCache();
      }
    } catch (err) {
      console.error('Грешка при зареждане:', err);
      loadFromCache();
    } finally {
      setLoading(false);
    }
  };

  const loadFromCache = () => {
    try {
      const cached = localStorage.getItem('smartmedia_cached_billboards');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLocations(parsed);
          return;
        }
      }
    } catch {}
    setLocations(DEFAULT_LOCATIONS);
  };

  const safeLocations = Array.isArray(locations) ? locations : DEFAULT_LOCATIONS;
  const filtered = selectedCity === 'all'
    ? safeLocations
    : safeLocations.filter(l => l && String(l.city || '').toLowerCase() === selectedCity.toLowerCase());

  const handleStatusChange = async (id: string, newStatus: 'free' | 'occupied' | 'reserved') => {
    const updated = safeLocations.map(l => l && l.id === id ? { ...l, status: newStatus } : l);
    setLocations(updated);
    try {
      localStorage.setItem('smartmedia_cached_billboards', JSON.stringify(updated));
    } catch {}

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      try {
        await supabase.from('billboards').update({ status: newStatus }).eq('id', id);
      } catch (e) {
        console.error('Supabase status update error:', e);
      }
    } else {
      addToOfflineQueue('billboards', { id, status: newStatus });
      alert('📡 Няма връзка с интернет. Промяната е запазена локално!');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      
      {/* Статус лента за мрежово състояние */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: isOnline ? '#f0fdf4' : '#fff1f2', border: `1px solid ${isOnline ? '#bbf7d0' : '#fecdd3'}`, padding: '12px 20px', borderRadius: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ height: '10px', width: '10px', borderRadius: '50%', backgroundColor: isOnline ? '#16a34a' : '#e11d48', display: 'inline-block' }}></span>
          <span style={{ fontWeight: 'bold', fontSize: '13px', color: isOnline ? '#15803d' : '#9f1239' }}>
            {isOnline ? '🌐 Онлайн режим — Пряка връзка с Supabase' : '📡 Офлайн режим — Работи се с локалния кеш'}
          </span>
        </div>
        <button onClick={fetchLocations} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', fontSize: '11px', cursor: 'pointer', fontWeight: 'bold' }}>
          🔄 Опресни
        </button>
      </div>

      {/* Голяма интерактивна OpenStreetMap Карта (Разпъната на 480px) */}
      <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #cbd5e1', padding: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h2 style={{ margin: 0, color: '#881337', fontSize: '18px' }}>🗺️ Интерактивна Географска Карта</h2>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Регион Бургас, Несебър, Слънчев бряг & Черноморие</div>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <select value={selectedCity} onChange={e => setSelectedCity(e.target.value)} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 'bold', fontSize: '12px' }}>
              <option value="all">Всички Градове ({safeLocations.length})</option>
              <option value="Бургас">Бургас</option>
              <option value="Несебър">Несебър / Слънчев бряг</option>
            </select>
          </div>
        </div>

        {/* Разпънат интерактивен прозорец с OpenStreetMap */}
        <div style={{ overflow: 'hidden', borderRadius: '10px', border: '1px solid #cbd5e1', height: '480px', width: '100%', position: 'relative' }}>
          <iframe 
            title="SmartMedia OpenStreetMap"
            width="100%" 
            height="100%" 
            frameBorder="0" 
            scrolling="no" 
            src="https://www.openstreetmap.org/export/embed.html?bbox=27.3500%2C42.4000%2C27.7800%2C42.7200&amp;layer=mapnik"
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        </div>
      </div>

      {/* Списък и управление на статусите */}
      <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #cbd5e1', padding: '20px' }}>
        <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '16px', marginBottom: '16px' }}>📍 Обекти и Статуси на Билбордове ({filtered.length})</h3>

        {loading && safeLocations.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>⏳ Зареждане на локации...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            {filtered.map(b => (
              <div key={b.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', backgroundColor: '#f8fafc', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 'bold', fontSize: '16px', color: '#881337' }}>{b.code}</span>
                  <span style={{ backgroundColor: b.status === 'free' ? '#dcfce7' : '#fee2e2', color: b.status === 'free' ? '#15803d' : '#991b1b', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>
                    {b.status === 'free' ? 'СВОБОДЕН' : 'ЗАЕТ'}
                  </span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1e293b', marginTop: '6px' }}>{b.address}</div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Град: {b.city} | Формат: {b.type} ({b.size})</div>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#881337', marginTop: '8px' }}>{b.monthlyPrice} лв./месец</div>

                <div style={{ display: 'flex', gap: '6px', marginTop: '12px' }}>
                  <button onClick={() => handleStatusChange(b.id, 'free')} style={{ flex: 1, padding: '6px', borderRadius: '4px', border: 'none', backgroundColor: '#16a34a', color: 'white', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>Освободи</button>
                  <button onClick={() => handleStatusChange(b.id, 'occupied')} style={{ flex: 1, padding: '6px', borderRadius: '4px', border: 'none', backgroundColor: '#dc2626', color: 'white', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>Заеми</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

export default MapView;
