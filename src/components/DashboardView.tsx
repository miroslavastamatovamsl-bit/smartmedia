import React from 'react';
import type { Billboard } from '../types/billboard';
import type { UserRole } from '../types/user';

interface DashboardViewProps {
  billboards: Billboard[];
  userRole: UserRole;
  onNavigateToMap: () => void;
  onNavigateToUrgent: () => void;
}

export function DashboardView({ billboards, userRole, onNavigateToMap, onNavigateToUrgent }: DashboardViewProps) {
  const total = billboards.length;
  const available = billboards.filter((b) => b.status === 'available').length;
  const inNegotiation = billboards.filter((b) => b.status === 'in_negotiation').length;
  const pendingMounting = billboards.filter((b) => b.status === 'pending_mounting').length;
  const occupied = billboards.filter((b) => b.status === 'occupied').length;
  const urgent = billboards.filter((b) => b.condition === 'urgent_repair').length;

  const occupancyRate = total > 0 ? Math.round(((occupied + pendingMounting) / total) * 100) : 0;
  const totalRevenue = billboards.reduce((acc, b) => acc + (b.monthlyPrice || 0), 0);

  const typeCounts = {
    pisa: billboards.filter((b) => b.type === 'pisa').length,
    megaboard: billboards.filter((b) => b.type === 'megaboard').length,
    scroller: billboards.filter((b) => b.type === 'scroller').length,
    led: billboards.filter((b) => b.type === 'led').length,
    citylight: billboards.filter((b) => b.type === 'citylight').length,
    facade: billboards.filter((b) => b.type === 'facade').length,
  };

  return (
    <div style={{ padding: '16px', maxWidth: '800px', margin: '0 auto', fontFamily: 'sans-serif', color: '#0f172a' }}>
      
      {/* 🌟 HERO BANNER С ФИРМЕНИТЕ ЦВЕТОВЕ НА MART MEDIA */}
      <div style={{
        background: 'linear-gradient(135deg, #701a31 0%, #9f1239 50%, #881337 100%)',
        color: 'white',
        borderRadius: '20px',
        padding: '24px 20px',
        marginBottom: '20px',
        boxShadow: '0 10px 25px rgba(143, 18, 57, 0.3)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'inline-block', backgroundColor: 'rgba(255, 255, 255, 0.15)', backdropFilter: 'blur(4px)', padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', letterSpacing: '0.5px', marginBottom: '8px' }}>
            MART MEDIA • НАЦИОНАЛНА OOH МРЕЖА
          </div>
          <h1 style={{ margin: '0 0 6px 0', fontSize: '22px', fontWeight: '800' }}>
            Контролно табло sMartMedia
          </h1>
          <p style={{ margin: 0, fontSize: '13px', color: '#fecdd3', opacity: 0.9 }}>
            Управление на националната мрежа от билбордове, скролери и LED екрани в реално време.
          </p>
        </div>
      </div>

      {/* 📊 KPI МЕТРИКИ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginBottom: '24px' }}>
        
        <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase' }}>Общо съоръжения</span>
          <div style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', marginTop: '4px' }}>{total}</div>
          <span style={{ fontSize: '11px', color: '#0284c7', fontWeight: 'bold' }}>📍 На картата</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase' }}>🟢 Свободни</span>
          <div style={{ fontSize: '24px', fontWeight: '800', color: '#16a34a', marginTop: '4px' }}>{available}</div>
          <span style={{ fontSize: '11px', color: '#166534' }}>Готови за наемане</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase' }}>🟡 В договаряне</span>
          <div style={{ fontSize: '24px', fontWeight: '800', color: '#ca8a04', marginTop: '4px' }}>{inNegotiation}</div>
          <span style={{ fontSize: '11px', color: '#854d0e' }}>Оферти в ход</span>
        </div>

        <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase' }}>📈 Заетост</span>
          <div style={{ fontSize: '24px', fontWeight: '800', color: '#9333ea', marginTop: '4px' }}>{occupancyRate}%</div>
          <span style={{ fontSize: '11px', color: '#6b21a8' }}>{occupied} заети / {pendingMounting} монтаж</span>
        </div>

        {userRole === 'admin' && (
          <div style={{ backgroundColor: '#f0fdf4', padding: '14px', borderRadius: '14px', border: '1px solid #bbf7d0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <span style={{ fontSize: '11px', color: '#166534', fontWeight: 'bold', textTransform: 'uppercase' }}>💰 Портфолио приход</span>
            <div style={{ fontSize: '20px', fontWeight: '800', color: '#15803d', marginTop: '4px' }}>{totalRevenue.toLocaleString()} лв.</div>
            <span style={{ fontSize: '11px', color: '#166534' }}>Месечен потенциал</span>
          </div>
        )}

      </div>

      {/* 🚀 БЪРЗ БУТОН КЪМ КАРТАТА */}
      <div style={{
        backgroundColor: '#1e293b',
        color: 'white',
        borderRadius: '16px',
        padding: '16px 20px',
        display: 'flex',
        justify: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '15px', color: 'white' }}>🗺️ Интерактивна геолокационна карта</h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#94a3b8' }}>Фиксиране на GPS позиции, филтри по магистрали и градове</p>
        </div>
        <button
          onClick={onNavigateToMap}
          style={{
            backgroundColor: '#0284c7',
            color: 'white',
            border: 'none',
            padding: '10px 16px',
            borderRadius: '10px',
            fontWeight: 'bold',
            fontSize: '13px',
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
        >
          Отвори картата ➔
        </button>
      </div>

      {/* 🏢 СТРУКТУРА ПО ТИПОВЕ СЪОРЪЖЕНИЯ */}
      <h3 style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '12px', color: '#1e293b' }}>
        🏷️ Мрежа от съоръжения по типове
      </h3>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '10px', marginBottom: '24px' }}>
        {[
          { label: 'Пиза (4x3m)', count: typeCounts.pisa, icon: '🖼️', bg: '#eff6ff', color: '#1d4ed8' },
          { label: 'Мегаборд', count: typeCounts.megaboard, icon: '🏙️', bg: '#fef3c7', color: '#b45309' },
          { label: 'Скролер', count: typeCounts.scroller, icon: '🔄', bg: '#f3e8ff', color: '#6b21a8' },
          { label: 'LED Екрани', count: typeCounts.led, icon: '💡', bg: '#ecfdf5', color: '#047857' },
          { label: 'Ситилайт', count: typeCounts.citylight, icon: '🌆', bg: '#fff7ed', color: '#c2410c' },
          { label: 'Калкани', count: typeCounts.facade, icon: '🏢', bg: '#f1f5f9', color: '#334155' },
        ].map((item, idx) => (
          <div key={idx} style={{ backgroundColor: item.bg, padding: '12px', borderRadius: '12px', textAlign: 'center', border: '1px solid rgba(0,0,0,0.05)' }}>
            <span style={{ fontSize: '20px', display: 'block', marginBottom: '4px' }}>{item.icon}</span>
            <span style={{ fontSize: '11px', fontWeight: 'bold', color: item.color, display: 'block' }}>{item.label}</span>
            <span style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', marginTop: '2px', display: 'block' }}>{item.count}</span>
          </div>
        ))}
      </div>

      {/* 🔄 4-СТЕПЕНЕН РАБОТЕН ПРОЦЕС НА MART MEDIA */}
      <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '18px', border: '1px solid #e2e8f0', marginBottom: '24px' }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 'bold', color: '#881337' }}>
          ⚡ Работен процес на рекламата (Mart Media Workflow)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', textAlign: 'center' }}>
          <div style={{ backgroundColor: '#fff1f2', padding: '8px', borderRadius: '8px' }}>
            <span style={{ fontSize: '10px', fontWeight: 'bold', color: '#9f1239', display: 'block' }}>1. Запитване</span>
            <span style={{ fontSize: '11px', color: '#475569' }}>Избор на локация</span>
          </div>
          <div style={{ backgroundColor: '#fff1f2', padding: '8px', borderRadius: '8px' }}>
            <span style={{ fontSize: '10px', fontWeight: 'bold', color: '#9f1239', display: 'block' }}>2. Резервация</span>
            <span style={{ fontSize: '11px', color: '#475569' }}>Договаряне</span>
          </div>
          <div style={{ backgroundColor: '#fff1f2', padding: '8px', borderRadius: '8px' }}>
            <span style={{ fontSize: '10px', fontWeight: 'bold', color: '#9f1239', display: 'block' }}>3. Договор</span>
            <span style={{ fontSize: '11px', color: '#475569' }}>Печат на винил</span>
          </div>
          <div style={{ backgroundColor: '#fff1f2', padding: '8px', borderRadius: '8px' }}>
            <span style={{ fontSize: '10px', fontWeight: 'bold', color: '#9f1239', display: 'block' }}>4. Монтаж</span>
            <span style={{ fontSize: '11px', color: '#475569' }}>Кампания в ход</span>
          </div>
        </div>
      </div>

      {/* 🚨 СПЕШНИ СИГНАЛИ (АКО ИМА ТАКИВА) */}
      {urgent > 0 && (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '14px',
          padding: '14px 18px',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          boxShadow: '0 4px 12px rgba(220, 38, 38, 0.1)'
        }}>
          <div>
            <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#dc2626' }}>🚨 Има {urgent} съоръжения със СПЕШЕН ремонт!</span>
            <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#7f1d1d' }}>Автоматичен имейл сигнал е изпратен към аварийния екип.</p>
          </div>
          <button
            onClick={onNavigateToUrgent}
            style={{ backgroundColor: '#dc2626', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            Преглед
          </button>
        </div>
      )}

    </div>
  );
}
