import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { InventoryItem, ItemCategory, ItemCondition } from '../types/inventory';
import { VehicleLogModal } from './VehicleLogModal';
import type { VehicleDocuments, VehicleServiceEntry } from '../types/vehicle';

interface InventoryViewProps {
  items: InventoryItem[];
  onUpdateItems: (items: InventoryItem[]) => void;
}

export function InventoryView({ items, onUpdateItems }: InventoryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [selectedVehicleItem, setSelectedVehicleItem] = useState<InventoryItem | null>(null);

  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ItemCategory>('material');
  const [newSize, setNewSize] = useState('');
  const [newQuantity, setNewQuantity] = useState<number>(1);
  const [newUnit, setNewUnit] = useState('бр.');
  const [newCondition, setNewCondition] = useState<ItemCondition>('new');
  const [newAssignedTo, setNewAssignedTo] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const handleQuantityChange = (id: string, delta: number) => {
    const updated = items.map((item) => {
      if (item.id !== id) return item;
      const updatedQty = Math.max(0, item.quantity + delta);
      return { ...item, quantity: updatedQty, updatedAt: new Date().toISOString() };
    });
    onUpdateItems(updated);
  };

  const handleSaveVehicleData = (itemId: string, docs: VehicleDocuments, logs: VehicleServiceEntry[]) => {
    const updated = items.map((item) => {
      if (item.id !== itemId) return item;
      return { ...item, vehicleDocs: docs, vehicleServiceLogs: logs, updatedAt: new Date().toISOString() };
    });
    onUpdateItems(updated);
  };

  const handleAddItem = (e: FormEvent) => {
    e.preventDefault();
    if (!newName || !newCode) return;

    const newItem: InventoryItem = {
      id: `inv-${Date.now()}`,
      code: newCode.trim().toUpperCase(),
      name: newName.trim(),
      category: newCategory,
      size: newSize.trim() || undefined,
      quantity: Number(newQuantity) || 0,
      unit: newUnit.trim() || 'бр.',
      condition: newCondition,
      assignedTo: newAssignedTo.trim() || undefined,
      location: newLocation.trim() || undefined,
      notes: newNotes.trim() || undefined,
      updatedAt: new Date().toISOString()
    };

    onUpdateItems([newItem, ...items]);

    setNewCode('');
    setNewName('');
    setNewSize('');
    setNewQuantity(1);
    setNewUnit('бр.');
    setNewAssignedTo('');
    setNewLocation('');
    setNewNotes('');
    setIsAddModalOpen(false);
  };

  const filteredItems = items.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesCondition = selectedCondition === 'all' || item.condition === selectedCondition;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.code.toLowerCase().includes(q) ||
      (item.size && item.size.toLowerCase().includes(q)) ||
      (item.assignedTo && item.assignedTo.toLowerCase().includes(q)) ||
      (item.location && item.location.toLowerCase().includes(q));

    return matchesCategory && matchesCondition && matchesSearch;
  });

  const countNew = items.filter((i) => i.condition === 'new').reduce((s, i) => s + i.quantity, 0);
  const countUsed = items.filter((i) => i.condition === 'used').reduce((s, i) => s + i.quantity, 0);
  const countScrapped = items.filter((i) => i.condition === 'scrapped').reduce((s, i) => s + i.quantity, 0);
  const totalAssignedTools = items.filter((i) => i.category === 'tool' || i.category === 'vehicle' || i.category === 'equipment').length;

  const getConditionBadge = (cond: ItemCondition) => {
    switch (cond) {
      case 'new':
        return <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🟢 Нов</span>;
      case 'used':
        return <span style={{ backgroundColor: '#dbeafe', color: '#1d4ed8', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🔵 Използван</span>;
      case 'scrapped':
        return <span style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🔴 Бракуван</span>;
    }
  };

  const getCategoryIcon = (cat: ItemCategory) => {
    switch (cat) {
      case 'material': return '📦';
      case 'tool': return '🛠️';
      case 'chemical': return '🧪';
      case 'vehicle': return '🚗';
      case 'equipment': return '🪜';
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#881337', display: 'flex', alignItems: 'center', gap: '8px' }}>
            📦 Склад & Зачислени Инструменти
          </h2>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
            Управление на наличностите по размер, състояние (нови, използвани, бракувани) и зачислени активи.
          </div>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          style={{
            backgroundColor: '#881337',
            color: 'white',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '8px',
            fontWeight: 'bold',
            fontSize: '13px',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(136, 19, 55, 0.3)'
          }}
        >
          ➕ Добави Нов Артикул / Инструмент
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Общо Наличности (Нови)</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#15803d', marginTop: '4px' }}>{countNew} бр.</div>
        </div>
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Използвани Материали & Уреди</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#1d4ed8', marginTop: '4px' }}>{countUsed} бр.</div>
        </div>
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Бракувани Артикули</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#b91c1c', marginTop: '4px' }}>{countScrapped} бр.</div>
        </div>
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Зачислена Техника & Автопарк</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#0284c7', marginTop: '4px' }}>{totalAssignedTools} позиции</div>
        </div>
      </div>

      <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: '220px' }}>
          <input
            type="text"
            placeholder="🔍 Търсене по код, име, размер, отговорник..."
            value={searchQuery}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => setSelectedCategory(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#f8fafc' }}
        >
          <option value="all">📁 Всички Категории</option>
          <option value="material">📦 Рекламни Материали (Винили, Платна)</option>
          <option value="tool">🛠️ Инструменти (Храсторез, Винтоверт)</option>
          <option value="chemical">🧪 Растителна защита / Химия</option>
          <option value="vehicle">🚗 Сервизен Автопарк</option>
          <option value="equipment">🪜 Оборудване & Стълби</option>
        </select>

        <select
          value={selectedCondition}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => setSelectedCondition(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#f8fafc' }}
        >
          <option value="all">🏷️ Всички Състояния</option>
          <option value="new">🟢 Нови</option>
          <option value="used">🔵 Използвани</option>
          <option value="scrapped">🔴 Бракувани</option>
        </select>
      </div>

      <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '12px 16px' }}>Код & Наименование</th>
                <th style={{ padding: '12px 16px' }}>Категория</th>
                <th style={{ padding: '12px 16px' }}>Размер / Спецификация</th>
                <th style={{ padding: '12px 16px' }}>Състояние</th>
                <th style={{ padding: '12px 16px' }}>Наличност</th>
                <th style={{ padding: '12px 16px' }}>Зачислен на / Локация</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Действия</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                    Няма намерени артикули по зададените критерии.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontWeight: 'bold', color: '#881337', fontSize: '11px', display: 'block' }}>{item.code}</span>
                      <span style={{ fontWeight: '500', color: '#0f172a' }}>{item.name}</span>
                      {item.notes && <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>📝 {item.notes}</div>}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span>{getCategoryIcon(item.category)} </span>
                      <span style={{ textTransform: 'capitalize', color: '#334155' }}>
                        {item.category === 'material' ? 'Материал' : item.category === 'tool' ? 'Инструмент' : item.category === 'chemical' ? 'Химия' : item.category === 'vehicle' ? 'Автомобил' : 'Оборудване'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 'bold', color: '#0284c7' }}>
                      {item.size || '—'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {getConditionBadge(item.condition)}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          onClick={() => handleQuantityChange(item.id, -1)}
                          style={{ border: '1px solid #cbd5e1', background: '#f8fafc', borderRadius: '4px', padding: '2px 6px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          -
                        </button>
                        <span style={{ fontWeight: 'bold', minWidth: '35px', textAlign: 'center' }}>
                          {item.quantity} {item.unit}
                        </span>
                        <button
                          onClick={() => handleQuantityChange(item.id, 1)}
                          style={{ border: '1px solid #cbd5e1', background: '#f8fafc', borderRadius: '4px', padding: '2px 6px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {item.assignedTo ? (
                        <div style={{ color: '#0f172a', fontWeight: '500' }}>👤 {item.assignedTo}</div>
                      ) : (
                        <div style={{ color: '#64748b', fontSize: '12px' }}>📍 {item.location || 'Склад'}</div>
                      )}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        {item.category === 'vehicle' && (
                          <button
                            onClick={() => setSelectedVehicleItem(item)}
                            style={{ background: '#881337', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}
                          >
                            🚗 Дневник
                          </button>
                        )}
                        <button
                          onClick={() => {
                            const newOwner = prompt(`Промяна на зачисленото лице/локация за ${item.name}:`, item.assignedTo || item.location || '');
                            if (newOwner !== null) {
                              const updated = items.map((i) => (i.id === item.id ? { ...i, assignedTo: newOwner.trim() || undefined } : i));
                              onUpdateItems(updated);
                            }
                          }}
                          style={{ background: 'none', border: 'none', color: '#0284c7', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                        >
                          ✏️ Зачисли
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Модал за Автомобилния дневник */}
      {selectedVehicleItem && (
        <VehicleLogModal
          item={selectedVehicleItem}
          onClose={() => setSelectedVehicleItem(null)}
          onSaveVehicleData={handleSaveVehicleData}
        />
      )}

      {isAddModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '520px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            <h3 style={{ marginTop: 0, color: '#881337', marginBottom: '16px' }}>➕ Зачисляване на Нов Инструмент / Автомобил</h3>

            <form onSubmit={handleAddItem} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  required
                  placeholder="Код (напр. VEH-DACIA-02) *"
                  value={newCode}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewCode(e.target.value)}
                  style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
                <select
                  value={newCategory}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setNewCategory(e.target.value as ItemCategory)}
                  style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                >
                  <option value="vehicle">🚗 Сервизен Автомобил</option>
                  <option value="material">📦 Рекламен Материал</option>
                  <option value="tool">🛠️ Инструмент / Храсторез</option>
                  <option value="chemical">🧪 Растителна защита</option>
                  <option value="equipment">🪜 Оборудване / Стълба</option>
                </select>
              </div>

              <input
                required
                placeholder="Наименование (напр. Dacia Dokker Van / Renault Master) *"
                value={newName}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewName(e.target.value)}
                style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <input
                  placeholder="Размер / Рег. №"
                  value={newSize}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewSize(e.target.value)}
                  style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Количество *"
                  value={newQuantity}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewQuantity(Number(e.target.value))}
                  style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
                <input
                  placeholder="Мярка (бр., авт.)"
                  value={newUnit}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewUnit(e.target.value)}
                  style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>Състояние:</label>
                  <select
                    value={newCondition}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => setNewCondition(e.target.value as ItemCondition)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                  >
                    <option value="new">🟢 Нов</option>
                    <option value="used">🔵 Използван</option>
                    <option value="scrapped">🔴 Бракуван</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>Зачислен на (Отговорник):</label>
                  <input
                    placeholder="напр. Иван Иванов / Екип 1"
                    value={newAssignedTo}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNewAssignedTo(e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                  />
                </div>
              </div>

              <input
                placeholder="Склад / Гараж (напр. Централен Гараж Бургас)"
                value={newLocation}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewLocation(e.target.value)}
                style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
              />

              <textarea
                placeholder="Допълнителни бележки..."
                value={newNotes}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNewNotes(e.target.value)}
                rows={2}
                style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontSize: '12px', cursor: 'pointer' }}
                >
                  Отказ
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}
                >
                  Запиши
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
