import type { Billboard } from '../types/billboard';
import type { Task } from './TaskBoard';

interface DashboardViewProps {
  billboards: Billboard[];
  tasks: Task[];
  onNavigateToMap: () => void;
  onNavigateToRoute: () => void;
}

const card = { backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 } as const;
const button = { color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 'bold', fontSize: 14, cursor: 'pointer', flex: '1 1 220px' } as const;
const PRIORITY = { urgent: 0, high: 1, medium: 2, low: 3 };

export function DashboardView({ billboards, tasks, onNavigateToMap, onNavigateToRoute }: DashboardViewProps) {
  const total = billboards.length;
  const occupied = billboards.filter(b => b.status === 'occupied');
  const available = billboards.filter(b => b.status === 'available').length;
  const rent = occupied.reduce((sum, b) => sum + b.monthlyPrice, 0);
  const today = new Date().toLocaleDateString('sv-SE');

  const open = tasks.filter(t => t.status !== 'completed');
  const signals = open.filter(t => t.type === 'repair');
  const late = open.filter(t => t.scheduled_date < today);
  // Изискват внимание: повреди, спешни и просрочени
  const attention = open
    .filter(t => t.type === 'repair' || t.priority === 'urgent' || t.priority === 'high' || t.scheduled_date < today)
    .sort((a, b) => PRIORITY[a.priority] - PRIORITY[b.priority] || a.scheduled_date.localeCompare(b.scheduled_date));

  const kpis: [string, string, string][] = [
    ['Общо съоръжения', `${total} бр.`, '#0f172a'],
    ['Заетост', `${total ? Math.round((occupied.length / total) * 100) : 0}%`, '#16a34a'],
    ['Свободни за наемане', `${available} бр.`, '#0284c7'],
    ['Месечен наем от заети', `${rent.toLocaleString('bg-BG')} €`, '#881337'],
    ['Отворени сигнали за повреда', `${signals.length}`, '#dc2626'],
    ['Просрочени задачи', `${late.length}`, '#b45309']
  ];

  return (
    <div style={{ marginBottom: 16 }}>
      <h2 style={{ margin: '0 0 12px', color: '#881337', fontSize: 20 }}>📊 Табло за Управление & KPI</h2>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <button type="button" onClick={onNavigateToMap} style={{ ...button, background: '#881337' }}>🗺️ Отвори Интерактивната Карта</button>
        <button type="button" onClick={onNavigateToRoute} style={{ ...button, background: '#0284c7' }}>🚗 GPS маршрут за деня</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 12 }}>
        {kpis.map(([label, value, color]) => (
          <div key={label} style={card}>
            <div style={{ fontSize: 12, color: '#64748b' }}>{label}</div>
            <div style={{ fontSize: 22, fontWeight: 'bold', color, marginTop: 4 }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={card}>
        <b style={{ fontSize: 15 }}>⚠️ Изискват внимание ({attention.length})</b>
        {!attention.length && <div style={{ fontSize: 13, color: '#16a34a', marginTop: 8 }}>🟢 Няма отворени сигнали и спешни задачи.</div>}
        {attention.map(t => {
          const b = billboards.find(x => x.id === t.billboard_id);
          return (
            <div key={t.id} style={{ marginTop: 8, padding: 10, background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 6, fontSize: 13 }}>
              <b style={{ color: '#991b1b' }}>{b?.code ?? '—'}</b> · {b?.address}
              <div style={{ color: '#64748b', fontSize: 12 }}>
                {t.scheduled_date.split('-').reverse().join('.')}{t.priority === 'urgent' && ' · 🔴 Спешно'}{t.notes && ` · ${t.notes}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
