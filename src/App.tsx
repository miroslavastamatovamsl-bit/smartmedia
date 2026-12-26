import { useCallback, useEffect, useRef, useState } from 'react';
import { Map as BillboardMap } from './components/Map';
import { ClientPortalView } from './components/ClientPortalView';
import { OfflineBar } from './components/OfflineBar';
import { readCache, writeCache } from './lib/cache';
import { ActivityDashboard } from './components/ActivityDashboard';
import { DashboardView } from './components/DashboardView';
import { DesignerView } from './components/DesignerView';
import { TechnicianView } from './components/TechnicianView';
import { TaskBoard, type Task } from './components/TaskBoard';
import { AddObjectForm, type NewObject } from './components/AddObjectForm';
import { RouteOptimizerView } from './components/RouteOptimizerView';
import { OfficeManagerView, type Lead } from './components/OfficeManagerView';
import { FinanceView } from './components/FinanceView';
import { CampaignsView } from './components/CampaignsView';
import { ClientContractsView } from './components/ClientContractsView';
import { LandLeaseManagerView } from './components/LandLeaseManagerView';
import { InventoryView } from './components/InventoryView';
import { QuoteBuilder } from './components/QuoteBuilder';
import { AuthGate, type AppRole, type AppUser } from './components/AuthGate';
import { MyRentals } from './components/MyRentals';
import { UsersView } from './components/UsersView';
import { supabase } from './lib/supabase';
import type { Billboard, BillboardActivity, BillboardCondition } from './types/billboard';
import type { InventoryItem } from './types/inventory';
import type { RouteStop } from './utils/routeOptimizer';
import type { UserRole } from './types/user';

const demo = (id: string, code: string, address: string, city: string, type: string, size: string,
  lat: number, lng: number, status: string, monthlyPrice: number): Billboard =>
  ({ id, code, title: `${code} · ${city}`, address, city, type, size, lat, lng, status, condition: 'good', monthlyPrice });

const DEMO_BILLBOARDS: Billboard[] = [
  demo('b-1', 'BS-001', 'бул. Стефан Стамболов (вход от София)', 'Бургас', 'pisa', '4x3', 42.5251, 27.4563, 'occupied', 850),
  demo('b-2', 'BS-002', 'Път Бургас - Созопол (кръгово Юг)', 'Бургас', 'megaboard', '8x3', 42.4735, 27.4589, 'available', 1400),
  demo('b-3', 'BS-003', 'к.к. Слънчев бряг (главен вход)', 'Несебър', 'pisa', '4x3', 42.6931, 27.7082, 'available', 950)
];

const now = () => new Date().toISOString();

// Сменя се при всяко публикуване, за да се вижда коя версия е на телефона
const VERSION = '26.12-1';

const MENU = [
  ['map', '🗺️ Клиент (Портал и Карта)'],
  ['admin', '📊 Администратор (Kanban)'],
  ['designer', '🎨 Дизайнер'],
  ['technician', '🔧 Техник'],
  ['office', '🗂️ Офис мениджър'],
  ['finance', '💳 Финанси и клиенти'],
  ['campaigns', '🖨️ Кампании и печат'],
  ['contracts', '📄 Договори'],
  ['leases', '🏛️ Наеми и разрешителни'],
  ['inventory', '📦 Склад и автомобили'],
  ['quotes', '🧾 Оферти'],
  ['activity', '📈 Табло и дейности'],
  ['users', '👥 Потребители и достъп']
];

const ROLE_MENU: Record<AppRole, string[]> = {
  client: ['map'],
  admin: MENU.map(([id]) => id),
  office_manager: ['map', 'office', 'designer', 'finance', 'campaigns', 'contracts', 'leases', 'inventory', 'quotes', 'activity'],
  designer: ['map', 'designer'],
  technician: ['map', 'technician', 'inventory', 'activity']
};

export default function App() {
  return <AuthGate>{user => <Shell user={user} />}</AuthGate>;
}

function Shell({ user }: { user: AppUser }) {
  const allowed = user.role ? ROLE_MENU[user.role] : null;
  // Без вход се вижда само публичната част
  const menu = MENU.filter(([id]) => (allowed ?? ['map']).includes(id));
  const [tab, setTab] = useState('map');
  const [menuOpen, setMenuOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const [billboards, setBillboards] = useState<Billboard[]>(
    () => (user.role && readCache<Billboard[]>('billboards')) || DEMO_BILLBOARDS);
  const [inventory, setInventory] = useState<InventoryItem[]>(
    () => (user.role && readCache<InventoryItem[]>('inventory')) || []);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newPosition, setNewPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [routeStops, setRouteStops] = useState<RouteStop[]>([]);

  useEffect(() => {
    const load = () => void supabase.from('billboards').select('*').then(({ data }) => {
      if (!data?.length) return;
      const list = data.map(r => ({
        ...demo(r.id, r.code, r.address, r.city, String(r.type).toLowerCase(), r.size,
          Number(r.lat), Number(r.lng), r.status === 'free' ? 'available' : r.status, Number(r.monthly_price)),
      }));
      setBillboards(list);
      if (user.role) writeCache('billboards', list);
    });
    load();
    window.addEventListener('online', load);
    return () => window.removeEventListener('online', load);
  }, [user.role]);

  const [picked, setPicked] = useState<{ id: string; at: number } | null>(null);

  const addObject = async (o: NewObject) => {
    const id = crypto.randomUUID();
    if (user.role) {
      const { error } = await supabase.from('billboards').insert([{ id, ...o, status: 'free', monthly_price: 0 }]);
      if (error) throw error;
    }
    setBillboards(list => [...list, demo(id, o.code, o.address, o.city, o.type.toLowerCase(), o.size, o.lat, o.lng, 'available', 0)]);
    return id;
  };

  const deleteObject = async (id: string) => {
    const { data, error } = await supabase.from('billboards').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('not deleted');
    setBillboards(list => list.filter(b => b.id !== id));
  };

  const [showAdminMap, setShowAdminMap] = useState(false);
  const adminMapRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setShowAdminMap(false); setAdding(false); }, [tab]);
  useEffect(() => {
    if (showAdminMap) adminMapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [showAdminMap]);

  const updateBillboard = async (id: string, updates: Partial<Billboard>) => {
    const row: Record<string, unknown> = {};
    if (updates.status) row.status = updates.status === 'available' ? 'free' : updates.status;
    if (updates.type) row.type = updates.type;
    if (updates.monthlyPrice !== undefined) row.monthly_price = updates.monthlyPrice;
    const { data, error } = await supabase.from('billboards').update(row).eq('id', id).select('id');
    if (error || !data?.length) return false;
    setBillboards(list => list.map(b => (b.id === id ? { ...b, ...updates } : b)));
    return true;
  };

  const startAdding = () => {
    setAdding(true);
    navigator.geolocation?.getCurrentPosition(
      p => setNewPosition({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setNewPosition(null), { enableHighAccuracy: true, timeout: 15000 });
  };

  const addActivity = async (act: Omit<BillboardActivity, 'id' | 'createdAt'>, condition: BillboardCondition) => {
    const entry = { ...act, id: `a-${Date.now()}`, createdAt: now() } as BillboardActivity;
    setBillboards(list => list.map(b => (b.id === entry.billboardId
      ? { ...b, condition, activities: [entry, ...(b.activities ?? [])] }
      : b)));
  };

  // Наличностите се презареждат при смяна на менюто
  const loadInventory = useCallback(async () => {
    const { data } = await supabase.from('inventory').select('*').order('name');
    if (!data) return; // без мрежа оставаме с последно заредените наличности
    const list = data.map(r => ({ ...r, size: r.size ?? undefined, updatedAt: r.updated_at })) as InventoryItem[];
    setInventory(list);
    writeCache('inventory', list);
  }, []);

  useEffect(() => {
    if (!user.role) return;
    void loadInventory();
    const reload = () => void loadInventory();
    window.addEventListener('outbox-synced', reload);
    return () => window.removeEventListener('outbox-synced', reload);
  }, [user.role, tab, loadInventory]);

  const deductInventory = async (itemId: string, quantity: number) => {
    const { error } = await supabase.rpc('move_inventory', { p_item: itemId, p_delta: -quantity, p_note: 'Вложено при обслужване на обект' });
    if (error) window.alert('Материалът не беше изписан от склада. Проверете наличността.');
    await loadInventory();
  };

  // Заявките от портала минават през функция в базата, която проверява и ограничава броя им
  const addLead = async (lead: Lead): Promise<boolean> => {
    const { error } = await supabase.rpc('submit_inquiry', {
      p_name: lead.clientName, p_phone: lead.phone, p_email: lead.email,
      p_request: lead.requestedLocations, p_budget: lead.budgetBgn || null
    });
    return !error;
  };

  const map = (role: UserRole, stops?: RouteStop[], onSelect?: (b: Billboard) => void) => (
    <div style={{ height: '65vh', minHeight: 360, borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
      <BillboardMap billboards={billboards} userRole={role} routeStops={stops} onSelect={onSelect}
        onAddNew={startAdding} onUpdateBillboard={updateBillboard} />
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#0f172a', fontFamily: 'sans-serif' }}>
      <header style={{ background: '#881337', color: 'white', padding: 12, display: 'flex', gap: 12, alignItems: 'center', position: 'sticky', top: 0, zIndex: 2000 }}>
        {menu.length > 1 && <button onClick={() => setMenuOpen(o => !o)} style={{ padding: '8px 14px', borderRadius: 8 }}>☰ Меню</button>}
        <b style={{ flex: 1 }}>SmartMedia ERP — Бургас
          <span style={{ display: 'block', fontSize: 11, fontWeight: 'normal', opacity: 0.85 }}>
            {online ? `🟢 Онлайн · версия ${VERSION}` : `📴 Без мрежа · версия ${VERSION}`}
          </span>
        </b>
        {user.role && <button onClick={user.changePassword} title="Смяна на паролата" aria-label="Смяна на паролата" style={{ padding: '8px 10px', borderRadius: 8 }}>🔑</button>}
        <button onClick={user.exit} title={user.email} style={{ padding: '8px 12px', borderRadius: 8 }}>{user.role ? 'Изход' : 'Вход'}</button>
      </header>

      {menuOpen && (
        <nav style={{ position: 'fixed', top: 58, bottom: 0, left: 0, width: 280, maxWidth: '85vw', overflowY: 'auto', background: '#0f172a', padding: 12, zIndex: 2000 }}>
          {menu.map(([id, label]) => (
            <button key={id} onClick={() => { setTab(id); setMenuOpen(false); }}
              style={{ display: 'block', width: '100%', textAlign: 'left', padding: 12, marginBottom: 6, borderRadius: 8, border: 'none', color: 'white', background: tab === id ? '#881337' : '#1e293b' }}>
              {label}
            </button>
          ))}
        </nav>
      )}

      <main style={{ padding: 12, maxWidth: 1200, margin: '0 auto' }}>
        {user.role && <OfflineBar userId={user.id} />}
        {tab === 'map' && <>{user.role === 'client' && <MyRentals />}{map('sales')}<ClientPortalView billboards={billboards} onAddLead={addLead} /></>}
        {tab === 'admin' && (
          <>
            <DashboardView billboards={billboards} tasks={tasks}
              onNavigateToMap={() => setShowAdminMap(true)} onNavigateToRoute={() => setTab('technician')} />
            {showAdminMap && (
              <div ref={adminMapRef} style={{ scrollMarginTop: 70 }}>
                <button type="button" onClick={() => { setShowAdminMap(false); setAdding(false); }}
                  style={{ padding: '8px 12px', marginBottom: 8, borderRadius: 8, border: '1px solid #881337', background: 'white', color: '#881337' }}>
                  ✕ Затвори картата
                </button>
                {adding && (
                  <AddObjectForm codes={billboards.map(b => b.code)} position={newPosition} onSave={addObject} onDone={() => setAdding(false)} />
                )}
                {map('admin')}
              </div>
            )}
            <TaskBoard mode="office" billboards={billboards} loggedIn={user.role !== null} onLoaded={setTasks} />
          </>
        )}
        {tab === 'designer' && <DesignerView billboards={billboards} loggedIn={user.role !== null} canManage={user.role === 'admin' || user.role === 'office_manager'} />}
        {tab === 'technician' && (
          <>
            {map('technician', routeStops, b => setPicked({ id: b.id, at: Date.now() }))}
            <TaskBoard mode="tech" billboards={billboards} loggedIn={user.role !== null}
              onOpenReport={id => setPicked({ id, at: Date.now() })} />
            <TechnicianView billboards={billboards} inventory={inventory}
              userId={user.id} canUpload={user.role !== null} performedBy={user.email || 'Демо техник'} canDelete={user.role === 'admin'} picked={picked} onAddObject={addObject} onDeleteObject={deleteObject}
              onAddActivity={(act, c) => { void addActivity(act, c); }} onDeductInventory={(id, qty) => void deductInventory(id, qty)} />
            <RouteOptimizerView billboards={billboards} onShowOnMap={setRouteStops} />
          </>
        )}
        {tab === 'office' && <OfficeManagerView billboards={billboards} loggedIn={user.role !== null} onUpdateBillboard={updateBillboard} />}
        {tab === 'finance' && <FinanceView billboards={billboards} loggedIn={user.role !== null} />}
        {tab === 'campaigns' && <CampaignsView billboards={billboards} />}
        {tab === 'contracts' && <ClientContractsView billboards={billboards} loggedIn={user.role !== null} />}
        {tab === 'leases' && <LandLeaseManagerView billboards={billboards} loggedIn={user.role !== null} />}
        {tab === 'inventory' && <InventoryView loggedIn={user.role !== null} canManage={user.role === 'admin' || user.role === 'office_manager'}
          canEditItems={user.role === 'admin' || user.role === 'office_manager' || user.role === 'technician'} />}
        {tab === 'quotes' && <QuoteBuilder billboards={billboards} />}
        {tab === 'activity' && <ActivityDashboard billboards={billboards} loggedIn={user.role !== null} />}
        {tab === 'users' && user.role === 'admin' && <UsersView userId={user.id} />}
      </main>
    </div>
  );
}
