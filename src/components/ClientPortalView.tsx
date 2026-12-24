import { useState } from 'react';
import type { Billboard } from '../types/billboard';
import type { Lead } from './OfficeManagerView';
import { QuoteBuilder, type QuoteDraft } from './QuoteBuilder';
import { describeServices, itemFromBillboard } from '../lib/quoteItems';
import { COMPANY } from '../lib/company';

interface ClientPortalViewProps {
  billboards: Billboard[];
  onAddLead: (lead: Lead) => Promise<boolean>;
  publicOnly: boolean; // посетител или клиент: без примерните договори и фактури
}

export function ClientPortalView({ billboards, onAddLead, publicOnly }: ClientPortalViewProps) {
  const [activeTab, setActiveTab] = useState<'my_rentals' | 'available' | 'notifications'>(publicOnly ? 'available' : 'my_rentals');
  const [selectedBillboard, setSelectedBillboard] = useState<Billboard | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [budget, setBudget] = useState<number | ''>('');
  const [periodMonths, setPeriodMonths] = useState(3);
  const [sent, setSent] = useState<boolean | null>(null);
  const [services, setServices] = useState({ print: true, mounting: true, design: false });
  const [offer, setOffer] = useState<QuoteDraft | null>(null);

  const myBillboards = billboards.filter(b => b.counterparty === 'Телеком България' || b.status === 'occupied');
  const availableBillboards = billboards.filter(b => b.status === 'available');

  const notifications = [
    {
      id: 'notif-1',
      type: 'warning',
      title: '⏳ Изтичащ договор след 45 дни',
      message: 'Договор №1042 за съоръжение BS-002 (бул. Стефан Стамболов) изтича на 15.10.2026 г.',
      date: '2026-12-20'
    },
    {
      id: 'notif-2',
      type: 'info',
      title: '💳 Предстояща фактура',
      message: 'Фактура №2026-1284 за месечен наем на BS-002 (1 400 € без ДДС) е издадена с падеж 30.12.2026 г.',
      date: '2026-12-21'
    },
    {
      id: 'notif-3',
      type: 'success',
      title: '🎨 Одобрена рекламната визия',
      message: 'Печатният файл megaboard_telecom_v3_print.pdf е одобрен и изпратен към печатницата.',
      date: '2026-12-21'
    }
  ];

  const handleOpenRequest = (b: Billboard) => {
    setSelectedBillboard(b);
    setBudget(b.monthlyPrice * 3);
    setIsModalOpen(true);
    setSent(null);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !phone || !selectedBillboard) return;

    const newLead: Lead = {
      id: `lead-${Date.now()}`,
      clientName: clientName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      requestedLocations: `${selectedBillboard.code} (${selectedBillboard.title}) - ${periodMonths} мес. ${describeServices(services)}`,
      budgetBgn: Number(budget) || (selectedBillboard.monthlyPrice * periodMonths),
      status: 'new',
      assignedSales: 'Георги Димитров',
      createdAt: new Date().toISOString().split('T')[0]
    };

    const ok = await onAddLead(newLead);
    setSent(ok);
    setOffer({
      clientName: newLead.clientName,
      clientPhone: newLead.phone,
      clientEmail: newLead.email,
      items: [itemFromBillboard(selectedBillboard, periodMonths, services)]
    });
    setIsModalOpen(false);
  };

  if (offer) {
    return (
      <div>
        <div className="no-print" style={{ padding: 12, borderRadius: 8, marginBottom: 12, fontWeight: 'bold', background: sent ? '#dcfce7' : '#fef3c7', color: sent ? '#15803d' : '#92400e' }}>
          {sent
            ? '✅ Заявката е изпратена. Офис мениджърът ще се свърже с вас.'
            : '⚠️ Заявката НЕ е изпратена към офиса (изисква се вход). Офертата по-долу е само за преглед.'}
        </div>
        <button type="button" className="no-print" onClick={() => setOffer(null)} style={{ padding: '10px 14px', marginBottom: 8, borderRadius: 8 }}>← Назад</button>
        <QuoteBuilder billboards={billboards} initial={offer} readOnly />
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      
      {publicOnly ? (
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 20 }}>
          <h2 style={{ margin: 0, color: '#881337' }}>{COMPANY.name}</h2>
          <p style={{ margin: '6px 0' }}>{COMPANY.tagline}</p>
          <div>📍 {COMPANY.address}</div>
          <div><a href={`tel:${COMPANY.phone.replace(/[^\d+]/g, '')}`}>📞 {COMPANY.phone}</a></div>
          <div><a href={`https://${COMPANY.website}`} target="_blank" rel="noreferrer">🌐 {COMPANY.website}</a></div>
          <h3 style={{ margin: '16px 0 0', fontSize: 16 }}>Свободни съоръжения ({availableBillboards.length})</h3>
        </div>
      ) : (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ margin: 0, color: '#881337', display: 'flex', alignItems: 'center', gap: '8px' }}>
              👤 Портал на Наемателя (Клиентски Кабинет)
            </h2>
            <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
              Проследяване на състоянието на вашите наети съоръжения, известия за договори/плащания и резервация на нови локации.
            </div>
          </div>
          <div style={{ backgroundColor: '#fff1f2', color: '#881337', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold' }}>
            Клиент: Телеком България АД
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginTop: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', overflowX: 'auto' }}>
          <button
            onClick={() => setActiveTab('my_rentals')}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'my_rentals' ? '#881337' : '#f1f5f9',
              color: activeTab === 'my_rentals' ? 'white' : '#334155',
              fontWeight: 'bold',
              fontSize: '12px',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            📌 Моите Наети Билбордове ({myBillboards.length})
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'notifications' ? '#881337' : '#f1f5f9',
              color: activeTab === 'notifications' ? 'white' : '#334155',
              fontWeight: 'bold',
              fontSize: '12px',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            🔔 Напомняния & Фактури ({notifications.length})
          </button>
          <button
            onClick={() => setActiveTab('available')}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'available' ? '#881337' : '#f1f5f9',
              color: activeTab === 'available' ? 'white' : '#334155',
              fontWeight: 'bold',
              fontSize: '12px',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            ➕ Резервирай Нов Билборд ({availableBillboards.length})
          </button>
        </div>
      </div>
      )}

      {activeTab === 'my_rentals' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
          {myBillboards.map((b) => (
            <div key={b.id} style={{ backgroundColor: 'white', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#881337', backgroundColor: '#fff1f2', padding: '2px 8px', borderRadius: '4px' }}>
                    📍 {b.code} ({b.size}m)
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '2px 8px', borderRadius: '4px', backgroundColor: b.condition === 'excellent' ? '#dcfce7' : '#fef3c7', color: b.condition === 'excellent' ? '#15803d' : '#b45309' }}>
                    {b.condition === 'excellent' ? '🟢 Отлично състояние' : '🟡 Наблюдение'}
                  </span>
                </div>

                <h3 style={{ margin: '0 0 6px 0', fontSize: '15px', color: '#0f172a' }}>{b.title}</h3>
                <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>{b.address}</div>

                <div style={{ backgroundColor: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '12px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ color: '#64748b' }}>Месечен наем:</span>
                    <b style={{ color: '#881337' }}>{b.monthlyPrice} €</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ color: '#64748b' }}>Краен срок на договора:</span>
                    <b>{b.contractEndDate || '2026-10-15'}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Визия / Кампания:</span>
                    <span style={{ color: '#16a34a', fontWeight: 'bold' }}>5G Unlimited (Монтиран)</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => alert(`📸 Фотоотчет от последна инспекция на ${b.code}:\n• Монтиран на 01.12.2026 г.\n• Осветление: Изправно (LED 2x100W)\n• Винил: Отлично опънат`)}
                  style={{ flex: 1, backgroundColor: '#0f172a', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  📸 Преглед на Фотоотчета
                </button>
                <button
                  onClick={() => handleOpenRequest(b)}
                  style={{ flex: 1, backgroundColor: '#881337', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  🔄 Удължи Договора
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
          <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '15px', marginBottom: '14px' }}>
            🔔 Системни Известия & Напомняния за Плащания
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  borderLeft: `4px solid ${n.type === 'warning' ? '#d97706' : n.type === 'info' ? '#2563eb' : '#16a34a'}`,
                  backgroundColor: n.type === 'warning' ? '#fffbeb' : n.type === 'info' ? '#eff6ff' : '#f0fdf4'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#0f172a' }}>{n.title}</span>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>{n.date}</span>
                </div>
                <div style={{ fontSize: '12px', color: '#334155' }}>{n.message}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'available' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
          {availableBillboards.map((b) => (
            <div key={b.id} style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#881337', backgroundColor: '#fff1f2', padding: '2px 8px', borderRadius: '4px' }}>
                    📍 {b.code} ({b.size}m)
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '2px 8px', borderRadius: '4px', backgroundColor: '#dcfce7', color: '#15803d' }}>
                    🟢 Свободен за наем
                  </span>
                </div>
                <h3 style={{ margin: '0 0 6px 0', fontSize: '15px', color: '#0f172a' }}>{b.title}</h3>
                <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '10px' }}>{b.address}</div>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#881337', marginBottom: '12px' }}>
                  {b.monthlyPrice} € <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'normal' }}>/ месец (без ДДС)</span>
                </div>
              </div>

              <button
                onClick={() => handleOpenRequest(b)}
                style={{
                  width: '100%',
                  backgroundColor: '#881337',
                  color: 'white',
                  border: 'none',
                  padding: '10px',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                📩 Изпрати Заявка за Наем
              </button>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && selectedBillboard && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '420px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            <h3 style={{ marginTop: 0, color: '#881337', fontSize: '16px' }}>
              📩 Заявка за Наем / Удължаване: {selectedBillboard.code}
            </h3>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '14px' }}>
              {selectedBillboard.title} ({selectedBillboard.monthlyPrice} €/мес.)
            </div>

              <form onSubmit={handleSubmitRequest} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Име на фирма / Клиент *</label>
                  <input required placeholder="напр. 'Телеком България АД'" value={clientName} onChange={e => setClientName(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }} />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Телефон за връзка *</label>
                  <input required placeholder="напр. 0888 123 456" value={phone} onChange={e => setPhone(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }} />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Имейл</label>
                  <input type="email" placeholder="office@telecom.bg" value={email} onChange={e => setEmail(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Период (месеци)</label>
                    <input type="number" min="1" max="24" value={periodMonths} onChange={e => {
                      const m = Number(e.target.value);
                      setPeriodMonths(m);
                      setBudget(selectedBillboard.monthlyPrice * m);
                    }} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }} />
                  </div>

                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Очакван Бюджет (€)</label>
                    <input type="number" value={budget} onChange={e => setBudget(Number(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '13px' }}>
                  {([['print', 'Печат'], ['mounting', 'Монтаж'], ['design', 'Дизайн']] as const).map(([key, label]) => (
                    <label key={key}><input type="checkbox" checked={services[key]} onChange={e => setServices({ ...services, [key]: e.target.checked })} /> {label}</label>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                  <button type="button" onClick={() => setIsModalOpen(false)} style={{ padding: '8px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer', fontSize: '12px' }}>Отказ</button>
                  <button type="submit" style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>Изпрати Заявката</button>
                </div>
              </form>
          </div>
        </div>
      )}

    </div>
  );
}
