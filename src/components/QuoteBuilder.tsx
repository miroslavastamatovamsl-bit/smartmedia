import React, { useState } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';

interface QuoteItemState {
  billboardId: string;
  billboardCode: string;
  billboardTitle: string;
  size: string;
  rentalPeriodDays: number; // 14, 28 или 30 дни
  rentalPrice: number;
  printRequired: boolean;
  printSqm: number;
  printPricePerSqm: number;
  mountingRequired: boolean;
  mountingFee: number;
  designRequired: boolean;
  designFee: number;
}

interface QuoteBuilderProps {
  billboards: Billboard[];
  onClose?: () => void;
  onQuoteSaved?: () => void;
}

export function QuoteBuilder({ billboards, onClose, onQuoteSaved }: QuoteBuilderProps) {
  // Данни за клиента
  const [clientName, setClientName] = useState('');
  const [clientCompany, setClientCompany] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);

  // Избрани позиции за офертата
  const [items, setItems] = useState<QuoteItemState[]>([]);
  const [selectedBillboardId, setSelectedBillboardId] = useState<string>('');
  const [saving, setSaving] = useState(false);

  // Функция за парсиране на размерите (напр. "400x300 cm" -> 12 кв.м)
  const parseSqmFromSize = (sizeStr: string): number => {
    try {
      const match = sizeStr.match(/(\d+)\s*x\s*(\d+)/i);
      if (match) {
        const widthM = parseFloat(match[1]) / 100;
        const heightM = parseFloat(match[2]) / 100;
        return Number((widthM * heightM).toFixed(2));
      }
    } catch {
      return 12.0; // По подразбиране за стандартна пиза 4х3м
    }
    return 12.0;
  };

  // Добавяне на съоръжение в офертата
  const handleAddBillboardToQuote = () => {
    if (!selectedBillboardId) return;
    const b = billboards.find((item) => item.id === selectedBillboardId);
    if (!b) return;

    // Проверка за вече добавен обект
    if (items.some((i) => i.billboardId === b.id)) {
      alert('Този обект вече е добавен в офертата!');
      return;
    }

    const sqm = parseSqmFromSize(b.size);

    const newItem: QuoteItemState = {
      billboardId: b.id,
      billboardCode: b.code,
      billboardTitle: b.title,
      size: b.size,
      rentalPeriodDays: 14, // По подразбиране 1 ротация (14 дни)
      rentalPrice: Math.round(b.monthlyPrice / 2), // Наем за 14 дни
      printRequired: true,
      printSqm: sqm,
      printPricePerSqm: 8.50, // Стандартна цена за кв.м винил
      mountingRequired: true,
      mountingFee: 75.0, // Фиксиран монтаж
      designRequired: false,
      designFee: 40.0,
    };

    setItems([...items, newItem]);
    setSelectedBillboardId('');
  };

  // Премахване на позиция
  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  // Промяна на параметри по дадена позиция
  const updateItem = (index: number, updates: Partial<QuoteItemState>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const updated = { ...item, ...updates };

        // Автоматично преизчисляване на наема при смяна на периода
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

  // Изчисления на сумите
  const calculateItemSubtotal = (item: QuoteItemState) => {
    const rent = item.rentalPrice || 0;
    const print = item.printRequired ? item.printSqm * item.printPricePerSqm : 0;
    const mount = item.mountingRequired ? item.mountingFee : 0;
    const design = item.designRequired ? item.designFee : 0;
    return rent + print + mount + design;
  };

  const rawSubtotal = items.reduce((sum, item) => sum + calculateItemSubtotal(item), 0);
  const discountAmount = (rawSubtotal * discountPercent) / 100;
  const netSubtotal = rawSubtotal - discountAmount;
  const vatAmount = netSubtotal * 0.20; // 20% ДДС
  const grandTotal = netSubtotal + vatAmount;

  // Запазване в Supabase (`quotes` & `quote_items`)
  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientEmail) {
      alert('Моля въведете име и имейл на клиента!');
      return;
    }
    if (items.length === 0) {
      alert('Моля добавете поне едно съоръжение в офертата!');
      return;
    }

    setSaving(true);
    try {
      const quoteNumber = `MM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      // 1. Запис в `quotes`
      const { data: quoteData, error: quoteErr } = await supabase
        .from('quotes')
        .insert([
          {
            quote_number: quoteNumber,
            client_name: clientName,
            client_company: clientCompany,
            client_email: clientEmail,
            client_phone: clientPhone,
            discount_percent: discountPercent,
            subtotal_amount: netSubtotal,
            total_amount: grandTotal,
            status: 'sent',
          },
        ])
        .select()
        .single();

      if (quoteErr || !quoteData) {
        throw new Error(quoteErr?.message || 'Грешка при създаване на офертата');
      }

      // 2. Запис на отделните редове в `quote_items`
      const quoteItemsPayload = items.map((item) => ({
        quote_id: quoteData.id,
        billboard_id: item.billboardId,
        rental_period_days: item.rentalPeriodDays,
        rental_price: item.rentalPrice,
        print_required: item.printRequired,
        print_sqm: item.printSqm,
        print_price_per_sqm: item.printPricePerSqm,
        print_total: item.printRequired ? item.printSqm * item.printPricePerSqm : 0,
        mounting_required: item.mountingRequired,
        mounting_fee: item.mountingRequired ? item.mountingFee : 0,
        design_required: item.designRequired,
        design_fee: item.designRequired ? item.designFee : 0,
        item_subtotal: calculateItemSubtotal(item),
      }));

      const { error: itemsErr } = await supabase
        .from('quote_items')
        .insert(quoteItemsPayload);

      if (itemsErr) {
        throw new Error(itemsErr.message);
      }

      alert(`✅ Оферта № ${quoteNumber} беше успешно създадена и запазена!`);
      if (onQuoteSaved) onQuoteSaved();
      if (onClose) onClose();
    } catch (err: any) {
      console.error('Грешка при запазване:', err);
      alert(`Възникна грешка: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#f8fafc', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0', maxWidth: '900px', margin: '0 auto', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}>
      {/* ХЕДЪР НА КОНСТРУКТОРА */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #881337', paddingBottom: '12px', marginBottom: '16px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '18px', color: '#881337', fontWeight: 'bold' }}>
            📜 Конструктор на Оферти (Mart Media)
          </h2>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            Индивидуално калкулиране с наем, печат, монтаж и дизайн
          </p>
        </div>
        {onClose && (
          <button onClick={onClose} style={{ backgroundColor: '#e2e8f0', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
        )}
      </div>

      <form onSubmit={handleSaveQuote}>
        {/* СЕКЦИЯ 1: ДАННИ ЗА КЛИЕНТА */}
        <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a' }}>👤 Данни за клиента</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>Име и Фамилия *</label>
              <input type="text" required value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Иван Георгиев" style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>Компания / Организация</label>
              <input type="text" value={clientCompany} onChange={(e) => setClientCompany(e.target.value)} placeholder="Маркетинг ЕООД" style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>Имейл *</label>
              <input type="email" required value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="client@example.com" style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>Телефон</label>
              <input type="text" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="0888 123 456" style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
            </div>
          </div>
        </div>

        {/* СЕКЦИЯ 2: ИЗБОР НА СЪОРЪЖЕНИЯ */}
        <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a' }}>📍 Избор на рекламни локации</h4>
          <div style={{ display: 'flex', gap: '8px' }}>
            <select
              value={selectedBillboardId}
              onChange={(e) => setSelectedBillboardId(e.target.value)}
              style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value="">-- Изберете съоръжение от каталога --</option>
              {billboards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} | {b.title} ({b.size}) - {b.monthlyPrice} €/мес.
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddBillboardToQuote}
              style={{ backgroundColor: '#0284c7', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}
            >
              + Добави в офертата
            </button>
          </div>
        </div>

        {/* СЕКЦИЯ 3: ТАБЛИЦА С РАЗДЕЛЕНИ РЕДОВЕ И КАЛКУЛАЦИЯ */}
        {items.length > 0 && (
          <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a' }}>📋 Разпределена калкулация по позиции</h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {items.map((item, idx) => (
                <div key={item.billboardId} style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px', backgroundColor: '#fafafa' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', borderBottom: '1px dashed #cbd5e1', paddingBottom: '6px' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#881337' }}>
                      #{idx + 1}. {item.billboardCode} - {item.billboardTitle} ({item.size})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                    >
                      🗑️ Премахни
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', fontSize: '11px' }}>
                    
                    {/* 1. НАЕМ */}
                    <div style={{ backgroundColor: '#f0f9ff', padding: '8px', borderRadius: '6px', border: '1px solid #bae6fd' }}>
                      <strong style={{ color: '#0369a1', display: 'block', marginBottom: '4px' }}>🏢 1. Наем площ</strong>
                      <label style={{ display: 'block', color: '#64748b' }}>Период / Ротация:</label>
                      <select
                        value={item.rentalPeriodDays}
                        onChange={(e) => updateItem(idx, { rentalPeriodDays: Number(e.target.value) })}
                        style={{ width: '100%', padding: '4px', borderRadius: '4px', border: '1px solid #7dd3fc', fontSize: '11px', marginBottom: '4px' }}
                      >
                        <option value={14}>14 дни (1 ротация)</option>
                        <option value={28}>28 дни (2 ротации)</option>
                        <option value={30}>1 месец (30 дни)</option>
                      </select>
                      <div>Сума наем: <b>{item.rentalPrice} €</b></div>
                    </div>

                    {/* 2. ПЕЧАТ */}
                    <div style={{ backgroundColor: '#f0fdf4', padding: '8px', borderRadius: '6px', border: '1px solid #bbf7d0' }}>
                      <strong style={{ color: '#15803d', display: 'block', marginBottom: '4px' }}>🖼️ 2. Широкоформатен печат</strong>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={item.printRequired}
                          onChange={(e) => updateItem(idx, { printRequired: e.target.checked })}
                        />
                        <span>Заявявам печат (винил)</span>
                      </label>
                      {item.printRequired && (
                        <div style={{ marginTop: '4px' }}>
                          <span>Квадратура: <b>{item.printSqm} кв.м</b></span><br/>
                          <span>Цена/кв.м: <b>{item.printPricePerSqm} €</b></span><br/>
                          <span>Общо печат: <b>{(item.printSqm * item.printPricePerSqm).toFixed(2)} €</b></span>
                        </div>
                      )}
                    </div>

                    {/* 3. МОНТАЖ */}
                    <div style={{ backgroundColor: '#fffbe6', padding: '8px', borderRadius: '6px', border: '1px solid #ffe58f' }}>
                      <strong style={{ color: '#d48806', display: 'block', marginBottom: '4px' }}>🛠️ 3. Монтаж / Демонтаж</strong>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={item.mountingRequired}
                          onChange={(e) => updateItem(idx, { mountingRequired: e.target.checked })}
                        />
                        <span>Включи монтаж</span>
                      </label>
                      {item.mountingRequired && (
                        <div style={{ marginTop: '4px' }}>
                          <span>Такса монтаж: <b>{item.mountingFee} €</b></span>
                        </div>
                      )}
                    </div>

                    {/* 4. ДИЗАЙН */}
                    <div style={{ backgroundColor: '#faf5ff', padding: '8px', borderRadius: '6px', border: '1px solid #e9d5ff' }}>
                      <strong style={{ color: '#7e22ce', display: 'block', marginBottom: '4px' }}>🎨 4. Графичен дизайн</strong>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={item.designRequired}
                          onChange={(e) => updateItem(idx, { designRequired: e.target.checked })}
                        />
                        <span>Заявявам нов дизайн</span>
                      </label>
                      {item.designRequired ? (
                        <div style={{ marginTop: '4px' }}>
                          <span>Предпечат/Дизайн: <b>{item.designFee} €</b></span>
                        </div>
                      ) : (
                        <div style={{ marginTop: '4px', color: '#94a3b8', fontStyle: 'italic' }}>Има готова визия</div>
                      )}
                    </div>

                  </div>

                  {/* СУМА ЗА ТАЗИ ПОЗИЦИЯ */}
                  <div style={{ textAlign: 'right', marginTop: '8px', fontSize: '12px', fontWeight: 'bold', color: '#0f172a' }}>
                    Общо за позицията: <span style={{ color: '#16a34a', fontSize: '13px' }}>{calculateItemSubtotal(item).toFixed(2)} €</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* СЕКЦИЯ 4: ФИНАНСОВО РЕЗЮМЕ И ОТСТЪПКА */}
        {items.length > 0 && (
          <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a' }}>💰 Финансово резюме</h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Търговска отстъпка (%):</span>
              <input
                type="number"
                min="0"
                max="50"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
                style={{ width: '80px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 'bold', fontSize: '12px' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', textAlign: 'right', borderTop: '1px solid #f1f5f9', paddingTop: '8px' }}>
              <div>Междинна сума: <b>{rawSubtotal.toFixed(2)} €</b></div>
              {discountPercent > 0 && <div style={{ color: '#dc2626' }}>Отстъпка ({discountPercent}%): <b>-{discountAmount.toFixed(2)} €</b></div>}
              <div>Нето сума: <b>{netSubtotal.toFixed(2)} €</b></div>
              <div>ДДС (20%): <b>{vatAmount.toFixed(2)} €</b></div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#881337', marginTop: '4px' }}>
                Крайна сума с ДДС: {grandTotal.toFixed(2)} €
              </div>
            </div>
          </div>
        )}

        {/* СЕКЦИЯ 5: КОРПОРАТИВЕН ФУТЪР НА MART MEDIA */}
        <div style={{ backgroundColor: '#0f172a', color: 'white', padding: '12px 16px', borderRadius: '10px', fontSize: '11px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '12px', color: '#fb7185' }}>MART MEDIA OUTDOOR ADVERTISING</div>
            <div>📍 гр. Бургас, ул. „Ген. Гурко“ № 40, ет. 1</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div>📞 056 / 80 15 11 | ✉️ office@martmedia.bg</div>
            <div>🌐 martmedia.bg</div>
          </div>
        </div>

        {/* БУТОН ЗА ГЕНЕРИРАНЕ */}
        <button
          type="submit"
          disabled={saving || items.length === 0}
          style={{
            width: '100%',
            backgroundColor: saving ? '#94a3b8' : '#16a34a',
            color: 'white',
            border: 'none',
            padding: '12px',
            borderRadius: '10px',
            fontWeight: 'bold',
            fontSize: '14px',
            cursor: saving ? 'wait' : 'pointer',
            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.3)'
          }}
        >
          {saving ? '⏳ Генериране на офертата...' : '💾 Запиши & Генерирай оферта за клиента'}
        </button>
      </form>
    </div>
  );
}
