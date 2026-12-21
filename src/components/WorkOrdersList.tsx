import React, { useState } from 'react';

export interface WorkOrder {
  id: string;
  billboardCode: string;
  billboardTitle: string;
  orderType: 'print_and_mount' | 'remount_vinyl' | 'unmount' | 'emergency_repair' | 'scheduled_maintenance';
  status: 'draft' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'standard' | 'high' | 'urgent';
  technicianName?: string;
  printDimensions?: string;
  mountingDeadline: string;
  notes?: string;
}

interface WorkOrdersListProps {
  workOrders: WorkOrder[];
  onUpdateStatus?: (id: string, newStatus: WorkOrder['status']) => void;
}

export function WorkOrdersList({ workOrders, onUpdateStatus }: WorkOrdersListProps) {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  const getPriorityBadge = (p: WorkOrder['priority']) => {
    switch (p) {
      case 'urgent':
        return <span style={{ backgroundColor: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>🔴 Спешно</span>;
      case 'high':
        return <span style={{ backgroundColor: '#ffedd5', color: '#c2410c', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>🟠 Висок</span>;
      case 'standard':
        return <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>🔵 Стандартен</span>;
      case 'low':
      default:
        return <span style={{ backgroundColor: '#f1f5f9', color: '#64748b', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>⚪ Нисък</span>;
    }
  };

  const getStatusBadge = (s: WorkOrder['status']) => {
    switch (s) {
      case 'completed':
        return <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>✅ Завършено</span>;
      case 'in_progress':
        return <span style={{ backgroundColor: '#fef9c3', color: '#a16207', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>⏳ В процес</span>;
      case 'assigned':
        return <span style={{ backgroundColor: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>👤 Възложено</span>;
      case 'cancelled':
        return <span style={{ backgroundColor: '#f3f4f6', color: '#9ca3af', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>❌ Отказано</span>;
      case 'draft':
      default:
        return <span style={{ backgroundColor: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>📝 Чернова</span>;
    }
  };

  const getTypeLabel = (t: WorkOrder['orderType']) => {
    switch (t) {
      case 'print_and_mount': return '🖨️ Печат & Монтаж';
      case 'remount_vinyl': return '🖼️ Премонтаж';
      case 'unmount': return '🗑️ Демонтаж';
      case 'emergency_repair': return '🛠️ Спешен ремонт';
      case 'scheduled_maintenance': return '🧹 Поддръжка';
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('bg-BG', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const filteredOrders = workOrders.filter((wo) => {
    if (filterStatus !== 'all' && wo.status !== filterStatus) return false;
    if (filterType !== 'all' && wo.orderType !== filterType) return false;
    return true;
  });

  return (
    <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
      {/* Заглавие и филтри */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a', fontWeight: 'bold' }}>👷 Работни нареждания (Печат & Монтаж)</h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>Етап 3 & 4 от Mart Media Workflow</p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', backgroundColor: '#f8fafc', fontWeight: 'bold' }}
          >
            <option value="all">Всички статуси</option>
            <option value="assigned">👤 Възложена</option>
            <option value="in_progress">⏳ В процес</option>
            <option value="completed">✅ Завършена</option>
            <option value="draft">📝 Чернова</option>
          </select>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', backgroundColor: '#f8fafc', fontWeight: 'bold' }}
          >
            <option value="all">Всички типове</option>
            <option value="print_and_mount">🖨️ Печат & Монтаж</option>
            <option value="remount_vinyl">🖼️ Премонтаж</option>
            <option value="unmount">🗑️ Демонтаж</option>
            <option value="emergency_repair">🛠️ Спешен ремонт</option>
          </select>
        </div>
      </div>

      {/* Таблица със задачи */}
      {filteredOrders.length === 0 ? (
        <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontStyle: 'italic' }}>
          Няма намерени работни нареждания по избраните филтри.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '10px 12px' }}>Съоръжение</th>
                <th style={{ padding: '10px 12px' }}>Тип задача</th>
                <th style={{ padding: '10px 12px' }}>Приоритет</th>
                <th style={{ padding: '10px 12px' }}>Техник</th>
                <th style={{ padding: '10px 12px' }}>Краен срок</th>
                <th style={{ padding: '10px 12px' }}>Размер</th>
                <th style={{ padding: '10px 12px' }}>Статус</th>
                {onUpdateStatus && <th style={{ padding: '10px 12px', textAlign: 'right' }}>Действие</th>}
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((wo) => (
                <tr key={wo.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 'bold', color: '#0f172a' }}>
                    {wo.billboardCode}
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'normal' }}>{wo.billboardTitle}</div>
                  </td>
                  <td style={{ padding: '10px 12px', fontWeight: '500' }}>{getTypeLabel(wo.orderType)}</td>
                  <td style={{ padding: '10px 12px' }}>{getPriorityBadge(wo.priority)}</td>
                  <td style={{ padding: '10px 12px', color: '#334155' }}>
                    {wo.technicianName ? `👷 ${wo.technicianName}` : <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Невъзложено</span>}
                  </td>
                  <td style={{ padding: '10px 12px', fontWeight: 'bold', color: '#0f172a' }}>📅 {formatDate(wo.mountingDeadline)}</td>
                  <td style={{ padding: '10px 12px', color: '#475569' }}>{wo.printDimensions || '—'}</td>
                  <td style={{ padding: '10px 12px' }}>{getStatusBadge(wo.status)}</td>
                  {onUpdateStatus && (
                    <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                      {wo.status !== 'completed' && (
                        <button
                          onClick={() => onUpdateStatus(wo.id, 'completed')}
                          style={{ backgroundColor: '#16a34a', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}
                        >
                          ✓ Завърши
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
