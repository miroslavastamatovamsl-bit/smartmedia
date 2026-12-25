import { useState } from 'react';
import type { Billboard } from '../types/billboard';
import { OfficeReports } from './OfficeReports';
import { TaskBoard } from './TaskBoard';
import { OccupancyCalendar } from './OccupancyCalendar';
import { OfficeSales } from './OfficeSales';
import { DesignerView } from './DesignerView';
import { OfficeLogistics } from './OfficeLogistics';
import { OfficeCatalog } from './OfficeCatalog';
import { PriceList } from './PriceList';

export interface Lead {
  id: string;
  clientName: string;
  phone: string;
  email: string;
  requestedLocations: string;
  budgetBgn: number;
  status: 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
  assignedSales: string;
  createdAt: string;
}

interface OfficeManagerViewProps {
  billboards: Billboard[];
  loggedIn: boolean;
  onUpdateBillboard: (id: string, updates: Partial<Billboard>) => Promise<boolean>;
}

const TABS = [
  ['reports', '📷 Фотоотчети'],
  ['crm', '📞 Запитвания и оферти'],
  ['tasks', '🔧 Монтаж и сигнали'],
  ['occupancy', '📅 Заетост'],
  ['proofs', '🎨 Визии и печат'],
  ['logistics', '🚚 Пратки и снабдяване'],
  ['catalog', '📄 PDF каталог'],
  ['settings', '⚙️ Ценоразписи']
] as const;

export function OfficeManagerView({ billboards, loggedIn, onUpdateBillboard }: OfficeManagerViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number][0]>('reports');

  return (
    <div>
      <h2 style={{ margin: '0 0 10px', color: '#881337', fontSize: 18 }}>🗂️ Офис мениджър и координация</h2>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {TABS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setActiveTab(id)}
            style={{ padding: '10px 12px', borderRadius: 8, border: 'none', fontWeight: 'bold', fontSize: 13, background: activeTab === id ? '#881337' : '#e2e8f0', color: activeTab === id ? 'white' : '#334155' }}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'reports' && <OfficeReports billboards={billboards} loggedIn={loggedIn} />}
      {activeTab === 'crm' && <OfficeSales billboards={billboards} loggedIn={loggedIn} />}
      {activeTab === 'occupancy' && <OccupancyCalendar billboards={billboards} loggedIn={loggedIn} />}
      {activeTab === 'tasks' && <TaskBoard mode="office" billboards={billboards} loggedIn={loggedIn} />}
      {activeTab === 'proofs' && <DesignerView billboards={billboards} loggedIn={loggedIn} canManage />}
      {activeTab === 'logistics' && <OfficeLogistics loggedIn={loggedIn} />}
      {activeTab === 'catalog' && <OfficeCatalog billboards={billboards} />}
      {activeTab === 'settings' && <PriceList billboards={billboards} loggedIn={loggedIn} onSetPrice={onUpdateBillboard} />}
    </div>
  );
}
