import React, { useState, useEffect } from 'react';
import type { Billboard, BillboardType, BillboardStatus, BillboardCondition } from '../types/billboard';

interface EditBillboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  billboard: Billboard;
  onSave: (updatedBillboard: Billboard) => void;
}

export function EditBillboardModal({ isOpen, onClose, billboard, onSave }: EditBillboardModalProps) {
  const [title, setTitle] = useState(billboard.title);
  const [type, setType] = useState<BillboardType>(billboard.type);
  const [size, setSize] = useState(billboard.size);
  const [address, setAddress] = useState(billboard.address);
  const [lat, setLat] = useState(billboard.lat);
  const [lng, setLng] = useState(billboard.lng);
  const [status, setStatus] = useState<BillboardStatus>(billboard.status);
  const [condition, setCondition] = useState<BillboardCondition>(billboard.condition);
  const [monthlyPrice, setMonthlyPrice] = useState(billboard.monthlyPrice);
  const [counterparty, setCounterparty] = useState(billboard.counterparty || '');
  const [otsTraffic, setOtsTraffic] = useState(billboard.otsTraffic || '');
  const [visibilityDirection, setVisibilityDirection] = useState(billboard.visibilityDirection || '');
  const [hasLighting, setHasLighting] = useState(billboard.hasLighting ?? true);
  const [availableFrom, setAvailableFrom] = useState(billboard.availableFrom || '');
  const [imageUrl, setImageUrl] = useState(billboard.imageUrl || '');

  useEffect(() => {
    setTitle(billboard.title);
    setType(billboard.type);
    setSize(billboard.size);
    setAddress(billboard.address);
    setLat(billboard.lat);
    setLng(billboard.lng);
    setStatus(billboard.status);
    setCondition(billboard.condition);
    setMonthlyPrice(billboard.monthlyPrice);
    setCounterparty(billboard.counterparty || '');
    setOtsTraffic(billboard.otsTraffic || '');
    setVisibilityDirection(billboard.visibilityDirection || '');
    setHasLighting(billboard.hasLighting ?? true);
    setAvailableFrom(billboard.availableFrom || '');
    setImageUrl(billboard.imageUrl || '');
  }, [billboard]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...billboard,
      title,
      type,
      size,
      address,
      lat: Number(lat),
      lng: Number(lng),
      status,
      condition,
      monthlyPrice: Number(monthlyPrice),
      counterparty: counterparty.trim() || undefined,
      otsTraffic: otsTraffic.trim() || undefined,
      visibilityDirection: visibilityDirection.trim() || undefined,
      hasLighting,
      availableFrom: availableFrom.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
    });
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2500, padding: '16px' }}>
      <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '20px', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>{billboard.code}</span>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>✏️ Редакция на съоръжение</h2>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>Заглавие / Локация</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }} />
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>Тип съоръжение</label>
              <select value={type} onChange={(e) => setType(e.target.value as BillboardType)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}>
                <option value="pisa">Билборд (Пиза 4x3)</option>
                <option value="scroller">Скролер (Динамичен)</option>
                <option value="megaboard">Мегаборд</option>
                <option value="citylight">Ситилайт</option>
                <option value="led">LED Екран</option>
                <option value="facade">Калкан / Фасада</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>Размер</label>
              <input type="text" value={size} onChange={(e) => setSize(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>Статус</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as BillboardStatus)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: 'bold' }}>
                <option value="available">🟢 Свободен</option>
                <option value="in_negotiation">🟡 В договаряне</option>
                <option value="pending_mounting">🔵 Предстои монтаж</option>
                <option value="occupied">🔴 Зает</option>
                <option value="maintenance">🟠 В ремонт</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>Свободен от (Дата)</label>
              <input type="date" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>🚗 Дневен трафик (OTS)</label>
              <input type="text" placeholder="напр. 45 000 МПС/ден" value={otsTraffic} onChange={(e) => setOtsTraffic(e.target.value)} style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>👁️ Посока видимост</label>
              <input type="text" placeholder="София ➔ Пловдив" value={visibilityDirection} onChange={(e) => setVisibilityDirection(e.target.value)} style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="checkbox" checked={hasLighting} onChange={(e) => setHasLighting(e.target.checked)} />
              💡 24/7 LED Нощно осветление
            </label>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>URL на снимка</label>
              <input type="text" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '4px' }}>Клиент / Контрагент</label>
              <input type="text" placeholder="напр. А1 / Кока Кола" value={counterparty} onChange={(e) => setCounterparty(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button type="button" onClick={onClose} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: 'white', color: '#475569', cursor: 'pointer', fontSize: '13px' }}>Отказ</button>
            <button type="submit" style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: 'white', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>Запази</button>
          </div>
        </form>
      </div>
    </div>
  );
}
