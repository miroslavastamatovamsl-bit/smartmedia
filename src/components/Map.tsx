import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Billboard, BillboardActivity, BillboardCondition } from '../types/billboard';
import type { UserRole } from '../types/user';
import { BillboardDrawer } from './BillboardDrawer';

interface MapProps {
  billboards: Billboard[];
  userRole: UserRole;
  onSelectBillboard: (b: Billboard) => void;
  onSaveNewBillboard: (b: Omit<Billboard, 'id'>) => void;
  onUpdateBillboard: (id: string, updates: Partial<Billboard>) => void;
  onAddActivity: (
    activity: Omit<BillboardActivity, 'id' | 'createdAt'>,
    newCondition: BillboardCondition
  ) => void;
}

type MapTileStyle = 'satellite' | 'standard' | 'dark';

export function Map({
  billboards,
  userRole,
  onSelectBillboard,
  onSaveNewBillboard,
  onUpdateBillboard,
  onAddActivity,
}: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);

  const [tileStyle, setTileStyle] = useState<MapTileStyle>('satellite');
  const [selectedBillboard, setSelectedBillboard] = useState<Billboard | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [clickedCoords, setClickedCoords] = useState<{ lat: number; lng: number } | null>(null);

  const getTileUrl = (style: MapTileStyle) => {
    switch (style) {
      case 'satellite':
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      case 'dark':
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
      case 'standard':
      default:
        return 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
      }).setView([42.6977, 23.3219], 7);

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      tileLayerRef.current = L.tileLayer(getTileUrl(tileStyle), {
        attribution: '',
        maxZoom: 19,
      }).addTo(map);

      markersGroupRef.current = L.layerGroup().addTo(map);

      map.on('click', (e: L.LeafletMouseEvent) => {
        setClickedCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      });

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (mapInstanceRef.current && tileLayerRef.current) {
      mapInstanceRef.current.removeLayer(tileLayerRef.current);
      tileLayerRef.current = L.tileLayer(getTileUrl(tileStyle), {
        attribution: '',
        maxZoom: 19,
      }).addTo(mapInstanceRef.current);
    }
  }, [tileStyle]);

  useEffect(() => {
    if (!mapInstanceRef.current || !markersGroupRef.current) return;

    markersGroupRef.current.clearLayers();

    billboards.forEach((b) => {
      let color = '#0284c7';
      if (b.condition === 'urgent_repair') color = '#dc2626';
      else if (b.status === 'available') color = '#16a34a';
      else if (b.status === 'in_negotiation') color = '#ca8a04';
      else if (b.status === 'pending_mounting') color = '#2563eb';
      else if (b.status === 'occupied') color = '#991b1b';
      else if (b.status === 'maintenance') color = '#ea580c';

      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `<div style="
          background-color: ${color};
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 12px;
        ">📍</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
      });

      const marker = L.marker([b.lat, b.lng], { icon: customIcon });

      marker.on('click', () => {
        setSelectedBillboard(b);
        setIsAddingNew(false);
        onSelectBillboard(b);
      });

      markersGroupRef.current?.addLayer(marker);
    });
  }, [billboards, onSelectBillboard]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      <div style={{ position: 'absolute', top: '12px', left: '12px', zIndex: 1000 }}>
        <button
          onClick={() => {
            setSelectedBillboard(null);
            setIsAddingNew(true);
          }}
          style={{
            backgroundColor: '#16a34a',
            color: 'white',
            border: 'none',
            padding: '8px 14px',
            borderRadius: '10px',
            fontWeight: 'bold',
            fontSize: '12px',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          ➕ Добави нов обект
        </button>
      </div>

      <div style={{
        position: 'absolute',
        top: '12px',
        right: '12px',
        zIndex: 1000,
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        backdropFilter: 'blur(8px)',
        padding: '4px',
        borderRadius: '12px',
        display: 'flex',
        gap: '4px',
        boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
        border: '1px solid rgba(255,255,255,0.1)'
      }}>
        {[
          { id: 'satellite', label: '🛰️ Спътник' },
          { id: 'standard', label: '🗺️ Карта' },
          { id: 'dark', label: '🌙 Тъмна' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTileStyle(item.id as MapTileStyle)}
            style={{
              backgroundColor: tileStyle === item.id ? '#0284c7' : 'transparent',
              color: 'white',
              border: 'none',
              padding: '6px 10px',
              borderRadius: '8px',
              fontSize: '11px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <BillboardDrawer
        billboard={selectedBillboard}
        isAddingNew={isAddingNew}
        clickedCoords={clickedCoords}
        onClose={() => {
          setSelectedBillboard(null);
          setIsAddingNew(false);
        }}
        onSaveNew={(newB) => {
          onSaveNewBillboard(newB);
          setIsAddingNew(false);
        }}
        onUpdate={(id, updates) => {
          onUpdateBillboard(id, updates);
          setSelectedBillboard((prev) => prev ? { ...prev, ...updates } : null);
        }}
        onAddActivity={(act, newCond) => {
          onAddActivity(act, newCond);
          if (selectedBillboard) {
            setSelectedBillboard({
              ...selectedBillboard,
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
                ...(selectedBillboard.activities || []),
              ],
            });
          }
        }}
      />
    </div>
  );
}
