import { useEffect, useState } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/company';
import { itemFromBillboard, type QuoteItemState } from '../lib/quoteItems';

interface QuoteBuilderProps {
  billboards: Billboard[];
  initial?: QuoteDraft;
  readOnly?: boolean; // изглед за клиента: без редакция на цени и без запис
}

export interface QuoteDraft {
  clientName?: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  discountPercent?: number;
  number?: string; // подаден само за вече записана оферта
  date?: string;
  items?: QuoteItemState[];
}

const newNumber = () => `MM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

export function QuoteBuilder({ billboards, initial = {}, readOnly = false }: QuoteBuilderProps) {
  const [clientName, setClientName] = useState(initial.clientName ?? '');
  const [clientCompany, setClientCompany] = useState(initial.clientCompany ?? '');
  const [clientEmail, setClientEmail] = useState(initial.clientEmail ?? '');
  const [clientPhone, setClientPhone] = useState(initial.clientPhone ?? '');
  const [discountPercent, setDiscountPercent] = useState<number>(initial.discountPercent ?? 0);

  const [items, setItems] = useState<QuoteItemState[]>(initial.items ?? []);
  const [selectedBillboardId, setSelectedBillboardId] = useState<string>('');
  const [quoteNumber, setQuoteNumber] = useState(() => initial.number ?? newNumber());
  const [quoteDate] = useState(() => initial.date ?? new Date().toLocaleDateString('bg-BG'));
  const [saved, setSaved] = useState(!!initial.number);
  const [saving, setSaving] = useState(false);

  const [isDemo, setIsDemo] = useState(true);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setIsDemo(!data.session));
  }, []);

  const handleAddBillboardToQuote = () => {
    if (!selectedBillboardId) return;
    const b = billboards.find((item) => item.id === selectedBillboardId);
    if (!b) return;

    if (items.some((i) => i.billboardId === b.id)) {
      alert('Този обект вече е добавен в офертата!');
      return;
    }

    const newItem = itemFromBillboard(b);

    setItems([...items, newItem]);
    setSelectedBillboardId('');
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, updates: Partial<QuoteItemState>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const updated = { ...item, ...updates };

        if (updates.rentalPeriodDays !== undefined) {
          const b = billboards.find((x) => x.id === item.billboardId);
          const baseMonthly = b ? b.monthlyPrice : 500;
          if (updates.rentalPeriodDays === 14) {
            updated.rentalPrice = Math.round(baseMonthly / 2);
          } else if (updates.rentalPeriodDays === 28) {
            updated.rentalPrice = Math.round((baseMonthly / 30) * 28);
          } else {
            updated.rentalPrice = baseMonthly;
          }
        }
        return updated;
      })
    );
  };

  const calculateItemSubtotal = (item: QuoteItemState) => {
    const rent = item.rentalPrice || 0;
    const print = item.printRequired ? item.printSqm * item.printPricePerSqm : 0;
    const mount = item.mountingRequired ? item.mountingFee : 0;
    const design = item.designRequired ? item.designFee : 0;
    return rent + print + mount + design;
  };

  const selected = items.filter(item => item.included !== false);
  const rawSubtotal = selected.reduce((sum, item) => sum + calculateItemSubtotal(item), 0);
  const discountAmount = (rawSubtotal * discountPercent) / 100;
  const netSubtotal = rawSubtotal - discountAmount;
  const vatAmount = netSubtotal * 0.20;
  const grandTotal = netSubtotal + vatAmount;

  const handlePrintPdf = () => {
    if (!clientName) {
      alert('Моля въведете име на клиента преди генериране на PDF!');
      return;
    }
    if (selected.length === 0) {
      alert('Моля добавете поне една позиция в офертата!');
      return;
    }
    window.print();
  };

  const handleSave = async () => {
    if (!clientName.trim() || !selected.length) {
      alert('Въведете име на клиента и добавете поне една позиция.');
      return;
    }
    setSaving(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      alert('Офертата се записва само след вход.');
      setSaving(false);
      return;
    }
    const { data, error } = await supabase.from('quotes').insert([{
      quote_number: quoteNumber,
      client_name: clientName.trim(),
      client_company: clientCompany,
      client_email: clientEmail,
      client_phone: clientPhone,
      discount_percent: discountPercent,
      subtotal_amount: Number(rawSubtotal.toFixed(2)),
      total_amount: Number(grandTotal.toFixed(2)),
      created_by: auth.user.id
    }]).select('id').single();

    if (error) {
      if (error.code === '23505') setQuoteNumber(newNumber());
      alert(error.code === '23505' ? 'Номерът вече е зает. Генериран е нов, натиснете „Запиши“ отново.' : 'Офертата не беше записана.');
      setSaving(false);
      return;
    }

    const { error: itemsError } = await supabase.from('quote_items').insert(selected.map(item => ({
      quote_id: data.id,
      billboard_id: item.billboardId,
      rental_period_days: item.rentalPeriodDays,
      rental_price: item.rentalPrice,
      print_required: item.printRequired,
      print_sqm: item.printSqm,
      print_price_per_sqm: item.printPricePerSqm,
      print_total: item.printRequired ? Number((item.printSqm * item.printPricePerSqm).toFixed(2)) : 0,
      mounting_required: item.mountingRequired,
      mounting_fee: item.mountingFee,
      design_required: item.designRequired,
      design_fee: item.designFee,
      item_subtotal: Number(calculateItemSubtotal(item).toFixed(2))
    })));

    if (itemsError) {
      await supabase.from('quotes').delete().eq('id', data.id);
      alert('Офертата не беше записана.');
    } else {
      setSaved(true);
      alert(`Оферта ${quoteNumber} е записана.`);
    }
    setSaving(false);
  };

  return (
    <div style={{ backgroundColor: '#f8fafc', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0', maxWidth: '900px', margin: '0 auto' }}>
      
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-pdf-quote, #printable-pdf-quote * {
            visibility: visible;
          }
          #printable-pdf-quote {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
            background: white !important;
            font-family: Arial, sans-serif;
          }
          .leaflet-container {
            display: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div id="printable-pdf-quote">
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #881337', paddingBottom: '14px', marginBottom: '16px' }}>
          <div>
            {logoFailed
              ? <h1 style={{ margin: 0, fontSize: '22px', color: '#881337' }}>{COMPANY.name}</h1>
              : <img src={COMPANY.logo} alt={COMPANY.name} onError={() => setLogoFailed(true)} style={{ maxHeight: 60, maxWidth: 220 }} />}
            <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>{COMPANY.tagline}</div>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#0f172a' }}>{COMPANY.legalName}</div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>{COMPANY.address}</div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>{COMPANY.phone} · {COMPANY.email}</div>
            {[['ЕИК', COMPANY.eik], ['ДДС №', COMPANY.vatNumber], ['МОЛ', COMPANY.mol], ['Банка', COMPANY.bank], ['IBAN', COMPANY.iban]]
              .filter(([, value]) => value)
              .map(([label, value]) => <div key={label} style={{ fontSize: '11px', color: '#64748b' }}>{label}: {value}</div>)}
          </div>
          <div style={{ textAlign: 'right' }}>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>{readOnly ? 'ПРЕДВАРИТЕЛНА ОФЕРТА' : `ОФЕРТА № ${quoteNumber}`}</h2>
            {isDemo && <div style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '13px' }}>ДЕМО – невалидна оферта</div>}
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>Дата: {quoteDate}</div>
            <div style={{ fontSize: '12px', color: '#64748b' }}>Валидност: 14 дни</div>
          </div>
        </div>

        <div style={{ backgroundColor: '#f1f5f9', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '12px' }}>
          <div style={{ fontWeight: 'bold', color: '#881337', marginBottom: '6px' }}>КЛИЕНТ / ПОЛУЧАТЕЛ:</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div><b>Име:</b> {clientName || '—'}</div>
            <div><b>Фирма:</b> {clientCompany || '—'}</div>
            <div><b>Имейл:</b> {clientEmail || '—'}</div>
            <div><b>Телефон:</b> {clientPhone || '—'}</div>
          </div>
        </div>

        {!readOnly && (<>
        <div className="no-print" style={{ backgroundColor: 'white', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a' }}>👤 Попълване на данни за клиента</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Име и Фамилия *" style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            <input type="text" value={clientCompany} onChange={(e) => setClientCompany(e.target.value)} placeholder="Компания / Организация" style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="Имейл *" style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            <input type="text" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="Телефон" style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
        </div>

        <div className="no-print" style={{ backgroundColor: 'white', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a' }}>📍 Добавяне на локации</h4>
          <div style={{ display: 'flex', gap: '8px' }}>
            <select value={selectedBillboardId} onChange={(e) => setSelectedBillboardId(e.target.value)} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}>
              <option value="">-- Изберете съоръжение от каталога --</option>
              {billboards.map((b) => (
                <option key={b.id} value={b.id}>{b.code} | {b.title} ({b.size}) - {b.monthlyPrice} €/мес.</option>
              ))}
            </select>
            <button type="button" onClick={handleAddBillboardToQuote} style={{ backgroundColor: '#0284c7', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>+ Добави</button>
          </div>
        </div>
        </>)}

        {items.length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#0f172a' }}>📋 Избрани рекламни съоръжения & Услуги</h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {items.map((item, idx) => (
                <div key={item.billboardId} className={item.included === false ? 'no-print' : undefined} style={{ opacity: item.included === false ? 0.5 : 1, border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px', backgroundColor: 'white' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#881337' }}>
                      <input type="checkbox" className="no-print" aria-label="Включи в офертата" checked={item.included !== false}
                        onChange={(e) => updateItem(idx, { included: e.target.checked })} style={{ marginRight: 6, width: 18, height: 18, verticalAlign: 'middle' }} />
                      #{items.slice(0, idx).filter(i => i.included !== false).length + 1}. {item.billboardCode} - {item.billboardTitle} ({item.size})
                    </span>
                    {!readOnly && <button type="button" onClick={() => handleRemoveItem(idx)} className="no-print" style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px' }}>🗑️ Премахни</button>}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px', fontSize: '11px' }}>
                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                      <strong>Наем:</strong> {item.rentalPeriodDays} дни ({item.rentalPrice ? `${item.rentalPrice} €` : 'по договаряне'})
                      {!readOnly && <div className="no-print" style={{ marginTop: '4px' }}>
                        <select value={item.rentalPeriodDays} onChange={(e) => updateItem(idx, { rentalPeriodDays: Number(e.target.value) })} style={{ fontSize: '10px' }}>
                          <option value={14}>14 дни</option>
                          <option value={28}>28 дни</option>
                          <option value={30}>1 месец</option>
                          {![14, 28, 30].includes(item.rentalPeriodDays) && <option value={item.rentalPeriodDays}>{item.rentalPeriodDays} дни</option>}
                        </select>
                      </div>}
                    </div>

                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                      <strong>Печат:</strong> {item.printRequired ? `${(item.printSqm * item.printPricePerSqm).toFixed(2)} €` : 'Не'}
                      {!readOnly && <div className="no-print" style={{ marginTop: '4px' }}>
                        <label><input type="checkbox" checked={item.printRequired} onChange={(e) => updateItem(idx, { printRequired: e.target.checked })} /> Печат</label>
                      </div>}
                    </div>

                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                      <strong>Монтаж:</strong> {item.mountingRequired ? `${item.mountingFee} €` : 'Не'}
                      {!readOnly && <div className="no-print" style={{ marginTop: '4px' }}>
                        <label><input type="checkbox" checked={item.mountingRequired} onChange={(e) => updateItem(idx, { mountingRequired: e.target.checked })} /> Монтаж</label>
                      </div>}
                    </div>

                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                      <strong>Дизайн:</strong> {item.designRequired ? `${item.designFee} €` : 'Има визия'}
                      {!readOnly && <div className="no-print" style={{ marginTop: '4px' }}>
                        <label><input type="checkbox" checked={item.designRequired} onChange={(e) => updateItem(idx, { designRequired: e.target.checked })} /> Дизайн</label>
                      </div>}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', marginTop: '6px', fontSize: '12px', fontWeight: 'bold' }}>
                    Сума за позицията: <span style={{ color: '#16a34a' }}>{calculateItemSubtotal(item).toFixed(2)} €</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {items.length > 0 && (
          <div style={{ backgroundColor: 'white', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '16px' }}>
            {!readOnly && <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Отстъпка (%):</span>
              <input type="number" min="0" max="50" value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} style={{ width: '70px', padding: '4px', textAlign: 'right', fontSize: '12px' }} />
            </div>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '12px', textAlign: 'right' }}>
              <div>Междинна сума: <b>{rawSubtotal.toFixed(2)} €</b></div>
              {discountPercent > 0 && <div style={{ color: '#dc2626' }}>Отстъпка ({discountPercent}%): <b>-{discountAmount.toFixed(2)} €</b></div>}
              <div>Нето сума без ДДС: <b>{netSubtotal.toFixed(2)} €</b></div>
              <div>ДДС (20%): <b>{vatAmount.toFixed(2)} €</b></div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#881337', marginTop: '4px', borderTop: '2px solid #881337', paddingTop: '4px' }}>
                ОБЩО С ДДС: {grandTotal.toFixed(2)} €
              </div>
            </div>
          </div>
        )}

        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: 8 }}>
          {readOnly && 'Цените са ориентировъчни. Офертата се потвърждава от офиса. '}Валидност 14 дни.
        </div>

        <div style={{ borderTop: '3px solid #881337', paddingTop: 8, fontSize: '11px', textAlign: 'center' }}>
          <b>{COMPANY.name}</b> · {COMPANY.address} · {COMPANY.phone} · {COMPANY.email} · {COMPANY.website}
        </div>

      </div>

      <div className="no-print" style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
        <button
          type="button"
          onClick={handlePrintPdf}
          style={{
            flex: 1,
            backgroundColor: '#0284c7',
            color: 'white',
            border: 'none',
            padding: '12px',
            borderRadius: '10px',
            fontWeight: 'bold',
            fontSize: '14px',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)'
          }}
        >
          📄 Генерирай & Свали PDF оферта
        </button>

        {!readOnly && <button
          type="button"
          disabled={saving || saved}
          onClick={() => void handleSave()}
          style={{ flex: 1, backgroundColor: saved ? '#64748b' : '#16a34a', color: 'white', border: 'none', padding: '12px', borderRadius: '10px', fontWeight: 'bold', fontSize: '14px' }}
        >
          {saved ? '✅ Записана' : saving ? 'Записване…' : '💾 Запиши в системата'}
        </button>}
      </div>

    </div>
  );
}
