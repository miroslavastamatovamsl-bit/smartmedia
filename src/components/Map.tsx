import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Billboard, BillboardActivity, BillboardCondition } from '../types/billboard';
import type { InventoryItem } from '../types/inventory';
import type { UserRole } from '../types/user';
import type { RouteStop } from '../utils/routeOptimizer';
import { BillboardDrawer } from './BillboardDrawer';
import { AddBillboardModal } from './AddBillboardModal';

interface MapProps {
  billboards: Billboard[];
  userRole: UserRole;
  inventory: InventoryItem[];
  routeStops?: RouteStop[];
  onSelect?: (b: Billboard) => void; // ако е подаден, заменя страничния панел
  onSaveNewBillboard: (b: Omit<Billboard, 'id'>) => Promise<void>;
  onUpdateBillboard: (id: string, updates: Partial<Billboard>) => Promise<void>;
  onAddActivity: (act: Omit<BillboardActivity, 'id' | 'createdAt'>, newCondition: BillboardCondition) => Promise<void>;
  onDeductInventory: (itemId: string, quantity: number) => void;
}

export function Map({
  billboards,
  userRole,
  inventory,
  routeStops,
  onSelect,
  onSaveNewBillboard,
  onUpdateBillboard,
  onAddActivity,
  onDeductInventory
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const [selectedBillboard, setSelectedBillboard] = useState<Billboard | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    if (!mapRef.current) {
      const map = L.map('map-container').setView([42.518, 27.422], 10);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;
    if (!map) return;

    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker || layer instanceof L.Marker || layer instanceof L.Polyline) {
        map.removeLayer(layer);
      }
    });

    billboards.forEach((b) => {
      const color = b.status === 'available' ? '#22c55e' : '#ef4444';
      const circle = L.circleMarker([b.lat, b.lng], {
        radius: 11,
        fillColor: color,
        color: '#ffffff',
        weight: 3,
        opacity: 1,
        fillOpacity: 0.95
      }).addTo(map);

      circle.bindPopup(
        `<div style="font-family: sans-serif; font-size: 13px;">` +
          `<b style="color: #881337;">${b.code}</b><br/>` +
          `<b>${b.title}</b><br/>` +
          `Размер: ${b.size}<br/>` +
          `Статус: ${b.status === 'available' ? '🟢 Свободен' : '🔴 Зает'}` +
        `</div>`
      );

      circle.on('click', () => {
        if (onSelect) onSelect(b);
        else setSelectedBillboard(b);
      });
    });

    if (routeStops && routeStops.length > 0) {
      const latLngs: [number, number][] = [
        [42.497, 27.472],
        ...routeStops.map((s) => [s.billboard.lat, s.billboard.lng] as [number, number])
      ];

      const polyline = L.polyline(latLngs, { color: '#881337', weight: 4, dashArray: '8, 8' }).addTo(map);
      map.fitBounds(polyline.getBounds(), { padding: [50, 50] });

      routeStops.forEach((stop) => {
        const customIcon = L.divIcon({
          html: `<div style="background:#881337; color:white; border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:12px; border:2px solid white; box-shadow:0 2px 6px rgba(0,0,0,0.3);">${stop.order}</div>`,
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });
        L.marker([stop.billboard.lat, stop.billboard.lng], { icon: customIcon }).addTo(map);
      });
    }
  }, [billboards, routeStops]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div id="map-container" style={{ width: '100%', height: '100%' }} />

      {userRole === 'admin' && !onSelect && (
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
          inventory={inventory}
          onClose={() => setSelectedBillboard(null)}
          onUpdateBillboard={onUpdateBillboard}
          onAddActivity={onAddActivity}
          onDeductInventory={onDeductInventory}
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
