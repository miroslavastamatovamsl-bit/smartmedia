import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Billboard, BillboardActivity, BillboardCondition } from '../types/billboard';
import type { UserRole } from '../types/user';
import { BillboardDrawer } from './BillboardDrawer';
import { AddBillboardModal } from './AddBillboardModal';

interface MapProps {
  billboards: Billboard[];
  userRole: UserRole;
  onSelectBillboard?: (b: Billboard) => void;
  onSaveNewBillboard: (b: Omit<Billboard, 'id'>) => Promise<void>;
  onUpdateBillboard: (id: string, updates: Partial<Billboard>) => Promise<void>;
  onAddActivity: (act: Omit<BillboardActivity, 'id' | 'createdAt'>, newCondition: BillboardCondition) => Promise<void>;
}

export function Map({
  billboards,
  userRole,
  onSelectBillboard,
  onSaveNewBillboard,
  onUpdateBillboard,
  onAddActivity
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const [selectedBillboard, setSelectedBillboard] = useState<Billboard | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    if (!mapRef.current) {
      const map = L.map('map-container').setView([42.6977, 23.3219], 7);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;
    if (!map) return;

    map.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    billboards.forEach((b) => {
      const marker = L.marker([b.lat, b.lng]).addTo(map);
      marker.bindPopup(`<b>${b.code}</b><br/>${b.title}<br/>${b.size}`);
      marker.on('click', () => {
        setSelectedBillboard(b);
        if (onSelectBillboard) onSelectBillboard(b);
      });
    });
  }, [billboards, onSelectBillboard]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div id="map-container" style={{ width: '100%', height: '100%' }} />

      {userRole === 'admin' && (
        <button
          onClick={() => setIsAddModalOpen(true)}
          style={{
            position: 'absolute',
            bottom: '24px',
            right: '24px',
            zIndex: 1000,
            backgroundColor: '#881337',
            color: 'white',
            border: 'none',
            padding: '12px 20px',
            borderRadius: '30px',
            fontWeight: 'bold',
            fontSize: '14px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            cursor: 'pointer'
          }}
        >
          + Добави Нов Билборд
        </button>
      )}

      {selectedBillboard && (
        <BillboardDrawer
          billboard={selectedBillboard}
          userRole={userRole}
          onClose={() => setSelectedBillboard(null)}
          onUpdateBillboard={onUpdateBillboard}
          onAddActivity={onAddActivity}
        />
      )}

      {isAddModalOpen && (
        <AddBillboardModal
          onClose={() => setIsAddModalOpen(false)}
          onSave={onSaveNewBillboard}
        />
      )}
    </div>
  );
}
