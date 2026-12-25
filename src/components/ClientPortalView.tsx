import { useState } from 'react';
import type { Billboard } from '../types/billboard';
import type { Lead } from './OfficeManagerView';
import { QuoteBuilder, type QuoteDraft } from './QuoteBuilder';
import { describeServices, itemFromBillboard } from '../lib/quoteItems';
import { COMPANY } from '../lib/company';

interface ClientPortalViewProps {
  billboards: Billboard[];
  onAddLead: (lead: Lead) => Promise<boolean>;
}

export function ClientPortalView({ billboards, onAddLead }: ClientPortalViewProps) {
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

  const availableBillboards = billboards.filter(b => b.status === 'available');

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
            : `⚠️ Заявката НЕ е изпратена към офиса. Офертата по-долу е само за преглед; обадете се на ${COMPANY.phone}.`}
        </div>
        <button type="button" className="no-print" onClick={() => setOffer(null)} style={{ padding: '10px 14px', marginBottom: 8, borderRadius: 8 }}>← Назад</button>
        <QuoteBuilder billboards={billboards} initial={offer} readOnly />
      </div>
    );
  }

  return (
    <div>
      
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginBottom: 16 }}>
        <h2 style={{ margin: 0, color: '#881337' }}>{COMPANY.name}</h2>
        <p style={{ margin: '6px 0' }}>{COMPANY.tagline}</p>
        <div>📍 {COMPANY.address}</div>
        <div><a href={`tel:${COMPANY.phone.replace(/[^\d+]/g, '')}`}>📞 {COMPANY.phone}</a></div>
        <div><a href={`https://${COMPANY.website}`} target="_blank" rel="noreferrer">🌐 {COMPANY.website}</a></div>
        <h3 style={{ margin: '16px 0 0', fontSize: 16 }}>Свободни съоръжения ({availableBillboards.length})</h3>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 12 }}>
        {availableBillboards.map(b => (
          <div key={b.id} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
            <b style={{ color: '#881337' }}>📍 {b.code}</b> · {b.size} м
            <div style={{ fontSize: 13, color: '#64748b', margin: '6px 0' }}>{b.address}, {b.city}</div>
            <div style={{ fontWeight: 'bold', marginBottom: 10 }}>
              {b.monthlyPrice > 0 ? <>{b.monthlyPrice} € <span style={{ fontSize: 12, fontWeight: 'normal' }}>/ месец без ДДС</span></> : 'Цена по запитване'}
            </div>
            <button type="button" onClick={() => handleOpenRequest(b)}
              style={{ width: '100%', background: '#881337', color: 'white', border: 'none', padding: 12, borderRadius: 8, fontWeight: 'bold' }}>
              📩 Заявка за наем
            </button>
          </div>
        ))}
      </div>

      {isModalOpen && selectedBillboard && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '420px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            <h3 style={{ marginTop: 0, color: '#881337', fontSize: '16px' }}>
              📩 Заявка за наем: {selectedBillboard.code}
            </h3>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '14px' }}>
              {selectedBillboard.title} ({selectedBillboard.monthlyPrice} €/мес.)
            </div>

              <form onSubmit={handleSubmitRequest} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Име на фирма / Клиент *</label>
                  <input required placeholder="Име или фирма" value={clientName} onChange={e => setClientName(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '16px', marginTop: '4px', boxSizing: 'border-box' }} />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Телефон за връзка *</label>
                  <input required type="tel" placeholder="напр. 0888 123 456" value={phone} onChange={e => setPhone(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '16px', marginTop: '4px', boxSizing: 'border-box' }} />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Имейл</label>
                  <input type="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '16px', marginTop: '4px', boxSizing: 'border-box' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Период (месеци)</label>
                    <input type="number" min="1" max="24" value={periodMonths} onChange={e => {
                      const m = Number(e.target.value);
                      setPeriodMonths(m);
                      setBudget(selectedBillboard.monthlyPrice * m);
                    }} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '16px', marginTop: '4px', boxSizing: 'border-box' }} />
                  </div>

                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Очакван Бюджет (€)</label>
                    <input type="number" value={budget} onChange={e => setBudget(Number(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '16px', marginTop: '4px', boxSizing: 'border-box' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '13px' }}>
                  {([['print', 'Печат'], ['mounting', 'Монтаж'], ['design', 'Дизайн']] as const).map(([key, label]) => (
                    <label key={key}><input type="checkbox" checked={services[key]} onChange={e => setServices({ ...services, [key]: e.target.checked })} /> {label}</label>
                  ))}
                </div>

                <label style={{ fontSize: 13 }}>
                  <input type="checkbox" required /> Съгласен съм „МАРТ МЕДИЯ“ ЕООД да ползва тези данни, за да отговори на заявката.
                </label>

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
