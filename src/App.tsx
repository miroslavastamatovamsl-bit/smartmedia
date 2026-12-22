import { useState } from 'react';
import { FinanceView } from './components/FinanceView';
import { CampaignsView } from './components/CampaignsView';
import MapView from './components/MapView';
import type { Billboard } from './types/billboard';
import { getOfflineQueue } from './lib/offlineQueue';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('map');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [showDebugModal, setShowDebugModal] = useState<boolean>(false);

  const defaultBillboards: Billboard[] = [
    { 
      id: 'b-1', 
      code: 'BS-001', 
      title: 'Билборд BS-001 (Стефан Стамболов)',
      address: 'бул. Стефан Стамболов (вход от София)', 
      city: 'Бургас', 
      type: 'Pisa', 
      size: '4x3', 
      lat: 42.5251, 
      lng: 27.4563, 
      status: 'occupied', 
      condition: 'good',
      monthlyPrice: 850 
    },
    { 
      id: 'b-2', 
      code: 'BS-002', 
      title: 'Мегаборд BS-002 (Созопол)',
      address: 'Път Бургас - Созопол (кръгово Юг)', 
      city: 'Бургас', 
      type: 'Megaboard', 
      size: '8x3', 
      lat: 42.4735, 
      lng: 27.4589, 
      status: 'free', 
      condition: 'good',
      monthlyPrice: 1400 
    },
    { 
      id: 'b-3', 
      code: 'BS-003', 
      title: 'Билборд BS-003 (Слънчев бряг)',
      address: 'к.к. Слънчев бряг (главен вход)', 
      city: 'Несебър', 
      type: 'Pisa', 
      size: '4x3', 
      lat: 42.6931, 
      lng: 27.7082, 
      status: 'free', 
      condition: 'good',
      monthlyPrice: 950 
    }
  ];

  const pendingQueueCount = getOfflineQueue().length;

  const navItems = [
    { id: 'map', label: '1. Клиент (Портал & Карта)', icon: '🗺️', desc: 'Търсене & резервация на билбордове' },
    { id: 'admin', label: '2. Администратор (Kanban & Склад)', icon: '📊', desc: 'Управление на договори & наличности' },
    { id: 'designer', label: '3. Дизайнер (Предпечат & Визии)', icon: '🎨', desc: 'Качване на визии & одобрения' },
    { id: 'technician', label: '4. Техник (Мобилен терен)', icon: '🔧', desc: 'Маршрути, монтаж & фото-отчети' },
    { id: 'finance', label: '5. Финанси & Клиенти', icon: '💳', desc: 'Фактури, плащания & CRM' },
    { id: 'campaigns', label: '6. Кампании & Печат', icon: '🖨️', desc: 'Печатни поръчки & график' },
    { id: 'schema', label: '7. DB Схема (PostgreSQL / Supabase)', icon: '🗄️', desc: 'База данни & системни структури' }
  ];

  const selectTab = (id: string) => {
    setActiveTab(id);
    setIsSidebarOpen(false); // Автоматично скриване на панела след избор
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'sans-serif', position: 'relative' }}>
      
      {/* 1. Горен главен панел (Header) */}
      <header style={{ backgroundColor: '#881337', color: 'white', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', position: 'sticky', top: 0, zIndex: 40 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Бутон за отваряне на Пълния Навигационен Панел */}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            style={{ backgroundColor: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)', color: 'white', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            ☰ {isSidebarOpen ? 'Затвори Меню' : 'Пълен Навигационен Панел'}
          </button>
          
          <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>
            📡 SmartMedia ERP — Бургас
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {pendingQueueCount > 0 && (
            <span style={{ backgroundColor: '#f59e0b', color: 'black', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>
              ⏳ {pendingQueueCount} офлайн
            </span>
          )}
          <button 
            onClick={() => setShowDebugModal(true)}
            style={{ backgroundColor: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', color: 'white', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}
          >
            ⚙️ Дебъг
          </button>
        </div>
      </header>

      {/* 2. Изскачащ Покриващ Панел с Всички Менюта (Drawer) — Появява се само при избор */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)', zIndex: 50, display: 'flex' }}
        >
          <aside 
            onClick={e => e.stopPropagation()}
            style={{ width: '320px', maxWidth: '85vw', backgroundColor: '#0f172a', color: 'white', height: '100%', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '8px', boxShadow: '4px 0 25px rgba(0,0,0,0.3)', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid #334155' }}>
              <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#94a3b8', textTransform: 'uppercase' }}>
                📋 Пълен Списък с Менюта
              </div>
              <button onClick={() => setIsSidebarOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}>✕</button>
            </div>

            {navItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '4px',
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: isActive ? '2px solid #f43f5e' : '1px solid #1e293b',
                    backgroundColor: isActive ? '#881337' : '#1e293b',
                    color: 'white',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  <div style={{ fontSize: '11px', color: isActive ? '#fecdd3' : '#94a3b8', marginLeft: '24px' }}>
                    {item.desc}
                  </div>
                </button>
              );
            })}

            <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid #334155', fontSize: '11px', color: '#94a3b8' }}>
              📍 Бургас & Черноморие ERP v2.4<br/>
              ⚡ Пълна синхронизация с Supabase
            </div>
          </aside>
        </div>
      )}

      {/* 3. Основна Работна Зона */}
      <main style={{ padding: '20px 12px', maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Модул 1: Интерактивна Карта */}
        {activeTab === 'map' && <MapView billboards={defaultBillboards} />}

        {/* Модул 2: Администратор */}
        {activeTab === 'admin' && (
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
            <h2 style={{ color: '#881337', marginTop: 0 }}>📊 Администраторски панел (Kanban & Склад)</h2>
            <p style={{ color: '#64748b' }}>Управление на договори, наличности на билбордове и канбан статус на поръчките.</p>
          </div>
        )}

        {/* Модул 3: Дизайнер */}
        {activeTab === 'designer' && (
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
            <h2 style={{ color: '#881337', marginTop: 0 }}>🎨 Дизайнерски модул (Предпечат & Визии)</h2>
            <p style={{ color: '#64748b' }}>Качване на рекламните графики, валидация на резолюция и профили за печат.</p>
          </div>
        )}

        {/* Модул 4: Техник */}
        {activeTab === 'technician' && (
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
            <h2 style={{ color: '#881337', marginTop: 0 }}>🔧 Мобилен панел за Техници (Терен)</h2>
            <p style={{ color: '#64748b' }}>Маршрути за монтаж/демонтаж, качване на фото-отчети и GPS потвърждение.</p>
          </div>
        )}

        {/* Модул 5: Финанси */}
        {activeTab === 'finance' && <FinanceView />}

        {/* Модул 6: Кампании & Печат */}
        {activeTab === 'campaigns' && <CampaignsView billboards={defaultBillboards} />}

        {/* Модул 7: DB Схема */}
        {activeTab === 'schema' && (
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
            <h2 style={{ color: '#881337', marginTop: 0 }}>🗄️ База данни & Supabase Схема</h2>
            <p style={{ color: '#64748b' }}>Преглед на SQL структурите (`billboards`, `campaigns`, `work_orders`).</p>
          </div>
        )}

      </main>

      {/* 4. Модален прозорец за Дебъг ⚙️ */}
      {showDebugModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '12px', width: '100%', maxWidth: '500px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: '#881337' }}>⚙️ Дебъг & Диагностика</h3>
              <button onClick={() => setShowDebugModal(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ fontSize: '13px', color: '#334155' }}>
              🌐 Мрежово състояние: <b>{navigator.onLine ? '🟢 Онлайн' : '🔴 Офлайн'}</b><br/>
              📦 Чакащи записи: <b>{pendingQueueCount} бр.</b>
            </div>
            <button onClick={() => setShowDebugModal(false)} style={{ marginTop: '16px', backgroundColor: '#cbd5e1', border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Затвори</button>
          </div>
        </div>
      )}

    </div>
  );
}
