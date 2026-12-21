import React, { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { Map } from './components/Map';
import { WorkOrdersList, type WorkOrder } from './components/WorkOrdersList';
import { QuoteBuilder } from './components/QuoteBuilder';
import { billboardService } from './lib/billboardService';
import type { Billboard, BillboardActivity, BillboardCondition } from './types/billboard';
import type { UserRole } from './types/user';

export default function App() {
  const [currentView, setCurrentView] = useState<'map' | 'dashboard' | 'work_orders' | 'quotes'>('map');
  const [userRole, setUserRole] = useState<UserRole>('admin');
  const [billboards, setBillboards] = useState<Billboard[]>([]);
  const [selectedBillboard, setSelectedBillboard] = useState<Billboard | null>(null);

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([
    {
      id: 'wo-1',
      billboardCode: 'SF-012',
      billboardTitle: 'Пиза 4x3 - бул. Цариградско шосе',
      orderType: 'print_and_mount',
      status: 'in_progress',
      priority: 'urgent',
      technicianName: 'Иван Иванов',
      printDimensions: '400 x 300 см',
      mountingDeadline: '2026-12-22',
    },
  ]);

  const loadData = async () => {
    const data = await billboardService.getBillboards();
    setBillboards(data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveNewBillboard = async (newB: Omit<Billboard, 'id'>) => {
    const created = await billboardService.addBillboard(newB);
    if (created) {
      await loadData();
    }
  };

  const handleUpdateBillboard = async (id: string, updates: Partial<Billboard>) => {
    const success = await billboardService.updateBillboard(id, updates);
    if (success) {
      await loadData();
    }
  };

  const handleAddActivity = async (
    act: Omit<BillboardActivity, 'id' | 'createdAt'>,
    newCondition: BillboardCondition
  ) => {
    const success = await billboardService.addActivity(act, newCondition);
    if (success) {
      await loadData();
    }
  };

  const activeWorkOrdersCount = workOrders.filter((w) => w.status !== 'completed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden', fontFamily: 'sans-serif', position: 'relative' }}>
      
      {/* ГЛАВНО МЕНЮ И НАВИГАЦИЯ */}
      <header style={{
        height: '56px',
        backgroundColor: '#881337',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
        zIndex: 9999,
        position: 'relative'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '20px' }}>🏙️</span>
          <span style={{ fontWeight: 'bold', fontSize: '16px', letterSpacing: '0.5px' }}>sMartMedia</span>
        </div>

        <nav style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setCurrentView('map')}
            style={{
              backgroundColor: currentView === 'map' ? 'rgba(255,255,255,0.25)' : 'transparent',
              color: 'white',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '8px',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            🗺️ Карта
          </button>

          <button
            onClick={() => setCurrentView('dashboard')}
            style={{
              backgroundColor: currentView === 'dashboard' ? 'rgba(255,255,255,0.25)' : 'transparent',
              color: 'white',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '8px',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            📊 Табло & KPI
          </button>

          <button
            onClick={() => setCurrentView('quotes')}
            style={{
              backgroundColor: currentView === 'quotes' ? 'rgba(255,255,255,0.25)' : 'transparent',
              color: 'white',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '8px',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            📜 Оферти
          </button>

          <button
            onClick={() => setCurrentView('work_orders')}
            style={{
              backgroundColor: currentView === 'work_orders' ? 'rgba(255,255,255,0.25)' : 'transparent',
              color: 'white',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '8px',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            👷 Нареждания
            {activeWorkOrdersCount > 0 && (
              <span style={{ backgroundColor: '#dc2626', color: 'white', padding: '2px 6px', borderRadius: '10px', fontSize: '10px' }}>
                {activeWorkOrdersCount}
              </span>
            )}
          </button>
        </nav>

        <select
          value={userRole}
          onChange={(e) => setUserRole(e.target.value as UserRole)}
          style={{
            backgroundColor: 'rgba(0,0,0,0.3)',
            color: 'white',
            border: '1px solid rgba(255,255,255,0.3)',
            padding: '4px 8px',
            borderRadius: '6px',
            fontSize: '12px'
          }}
        >
          <option value="admin">👨‍💼 Админ</option>
          <option value="technician">👷 Техник</option>
          <option value="sales">💼 Търговец</option>
        </select>
      </header>

      {/* ОСНОВНА СЕКЦИЯ */}
      <main style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        {currentView === 'map' && (
          <Map
            billboards={billboards}
            userRole={userRole}
            onSelectBillboard={(b) => setSelectedBillboard(b)}
            onSaveNewBillboard={handleSaveNewBillboard}
            onUpdateBillboard={handleUpdateBillboard}
            onAddActivity={handleAddActivity}
          />
        )}

        {currentView === 'dashboard' && (
          <div style={{ height: '100%', overflowY: 'auto' }}>
            <Dashboard
              billboards={billboards}
              onSelectBillboard={(b) => setSelectedBillboard(b)}
              onAddActivity={handleAddActivity}
            />
          </div>
        )}

        {currentView === 'quotes' && (
          <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
            <QuoteBuilder
              billboards={billboards}
              onQuoteSaved={loadData}
            />
          </div>
        )}

        {currentView === 'work_orders' && (
          <div style={{ height: '100%', overflowY: 'auto', padding: '20px', backgroundColor: '#f8fafc' }}>
            <WorkOrdersList
              workOrders={workOrders}
              onUpdateStatus={(id, newStatus) => {
                setWorkOrders((prev) => prev.map((w) => w.id === id ? { ...w, status: newStatus } : w));
              }}
            />
          </div>
        )}
      </main>
    </div>
  );
}
