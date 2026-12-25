import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';
import { itemsFromRequest } from '../lib/quoteItems';
import { QuoteBuilder, type QuoteDraft } from './QuoteBuilder';

interface Inquiry {
  id: string;
  client_name: string;
  phone: string | null;
  email: string | null;
  request: string | null;
  budget: number | null;
  status: string;
  source: 'office' | 'web';
  created_at: string;
}

interface SavedQuote {
  id: string;
  quote_number: string;
  client_name: string;
  client_company: string | null;
  client_email: string;
  client_phone: string | null;
  discount_percent: number;
  total_amount: number;
  status: string;
  created_at: string;
}

const INQUIRY_STATUS = { new: '🆕 Ново', contacted: '📞 Свързахме се', quoted: '🧾 Изпратена оферта', won: '✅ Спечелено', lost: '❌ Отказано' };
const QUOTE_STATUS = { draft: '📝 Чернова', sent: '📤 Изпратена', accepted: '✅ Приета', rejected: '❌ Отхвърлена', expired: '⌛ Изтекла' };

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;
const danger = { ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' } as const;

const emptyForm = { client_name: '', phone: '', email: '', request: '', budget: '' };

export function OfficeSales({ billboards, loggedIn }: { billboards: Billboard[]; loggedIn: boolean }) {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [quotes, setQuotes] = useState<SavedQuote[]>([]);
  const [form, setForm] = useState<typeof emptyForm | null>(null);
  const [draft, setDraft] = useState<{ key: string; value: QuoteDraft } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from('inquiries').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('quotes').select('*').order('created_at', { ascending: false }).limit(100)
    ]);
    if (a.error || b.error) setError('Данните не могат да се заредят.');
    setInquiries((a.data ?? []) as Inquiry[]);
    setQuotes((b.data ?? []) as SavedQuote[]);
  }, []);

  useEffect(() => {
    if (loggedIn) void load();
  }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Запитванията и офертите се виждат само след вход.</div>;

  const set = (key: keyof typeof emptyForm) => (e: { target: { value: string } }) =>
    setForm(f => (f ? { ...f, [key]: e.target.value } : f));

  const change = async (action: PromiseLike<{ error: unknown; data: unknown[] | null }>) => {
    setError('');
    const { error: problem, data } = await action;
    if (problem || !data?.length) setError('Промяната не беше записана.');
    await load();
    return !problem && !!data?.length;
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const ok = await change(supabase.from('inquiries')
      .insert([{ ...form, budget: form.budget ? Number(form.budget) : null }]).select('id'));
    if (ok) setForm(null);
  };

  const openQuote = async (q: SavedQuote) => {
    setError('');
    const { data, error: readError } = await supabase.from('quote_items').select('*').eq('quote_id', q.id);
    if (readError) {
      setError('Офертата не може да се отвори.');
      return;
    }
    setDraft({
      key: q.id,
      value: {
        clientName: q.client_name,
        clientCompany: q.client_company ?? '',
        clientEmail: q.client_email,
        clientPhone: q.client_phone ?? '',
        discountPercent: Number(q.discount_percent),
        number: q.quote_number,
        date: new Date(q.created_at).toLocaleDateString('bg-BG'),
        items: data.map(i => {
          const b = billboards.find(x => x.id === i.billboard_id);
          return {
            billboardId: i.billboard_id,
            billboardCode: b?.code ?? '—',
            billboardTitle: b?.title ?? '',
            size: b?.size ?? '',
            rentalPeriodDays: i.rental_period_days,
            rentalPrice: Number(i.rental_price),
            printRequired: i.print_required,
            printSqm: Number(i.print_sqm),
            printPricePerSqm: Number(i.print_price_per_sqm),
            mountingRequired: i.mounting_required,
            mountingFee: Number(i.mounting_fee),
            designRequired: i.design_required,
            designFee: Number(i.design_fee)
          };
        })
      }
    });
  };

  if (draft) {
    return (
      <div>
        <button type="button" className="no-print" style={{ ...button, marginBottom: 8 }} onClick={() => { setDraft(null); void load(); }}>← Към списъка</button>
        <QuoteBuilder key={draft.key} billboards={billboards} initial={draft.value} />
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <button type="button" style={button} onClick={() => setForm(form ? null : emptyForm)}>➕ Ново запитване</button>
        <button type="button" style={button} onClick={() => setDraft({ key: 'new', value: {} })}>🧾 Нова оферта</button>
        <button type="button" style={{ ...button, background: '#334155' }} onClick={() => void load()}>↻</button>
      </div>

      {form && (
        <form onSubmit={create} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input required style={field} placeholder="Клиент / фирма" value={form.client_name} onChange={set('client_name')} />
          <input style={field} type="tel" placeholder="Телефон" value={form.phone} onChange={set('phone')} />
          <input style={field} type="email" placeholder="Имейл" value={form.email} onChange={set('email')} />
          <textarea style={field} rows={2} placeholder="Какво търси клиентът" value={form.request} onChange={set('request')} />
          <input style={field} type="number" min="0" placeholder="Бюджет (€)" value={form.budget} onChange={set('budget')} />
          <button type="submit" style={button}>Запиши</button>
        </form>
      )}

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      <h3 style={{ color: '#881337' }}>📞 Запитвания ({inquiries.length})</h3>
      {!inquiries.length && <p style={{ color: '#64748b' }}>Няма запитвания.</p>}
      {inquiries.map(i => (
        <div key={i.id} style={card}>
          <b>{i.client_name}</b>{i.source === 'web' && <span style={{ fontSize: 12, color: '#1d4ed8' }}> · 🌐 от сайта</span>}
          <div style={{ fontSize: 13 }}>
            {i.phone && <a href={`tel:${i.phone}`}>📞 {i.phone}</a>} {i.email && <a href={`mailto:${i.email}`}>✉️ {i.email}</a>}
          </div>
          {i.request && <p style={{ fontSize: 13, margin: '4px 0' }}>{i.request}</p>}
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {new Date(i.created_at).toLocaleDateString('bg-BG')}{i.budget !== null && ` · бюджет ${i.budget} €`}
          </div>
          <select aria-label="Статус" style={{ ...field, margin: '8px 0' }} value={i.status}
            onChange={e => void change(supabase.from('inquiries').update({ status: e.target.value }).eq('id', i.id).select('id'))}>
            {Object.entries(INQUIRY_STATUS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" style={button} onClick={() => setDraft({
              key: i.id,
              value: { clientName: i.client_name, clientPhone: i.phone ?? '', clientEmail: i.email ?? '', items: itemsFromRequest(i.request ?? '', billboards) }
            })}>🧾 Оферта</button>
            <button type="button" style={danger} onClick={() => {
              if (window.confirm(`Да се изтрие ли запитването от ${i.client_name}?`)) void change(supabase.from('inquiries').delete().eq('id', i.id).select('id'));
            }}>🗑️ Изтрий</button>
          </div>
        </div>
      ))}

      <h3 style={{ color: '#881337' }}>🧾 Записани оферти ({quotes.length})</h3>
      {!quotes.length && <p style={{ color: '#64748b' }}>Няма записани оферти.</p>}
      {quotes.map(q => (
        <div key={q.id} style={card}>
          <b>{q.quote_number} · {q.client_name}</b>
          <div style={{ fontSize: 13 }}>{Number(q.total_amount).toFixed(2)} € с ДДС · {new Date(q.created_at).toLocaleDateString('bg-BG')}</div>
          <select aria-label="Статус" style={{ ...field, margin: '8px 0' }} value={q.status}
            onChange={e => void change(supabase.from('quotes').update({ status: e.target.value }).eq('id', q.id).select('id'))}>
            {Object.entries(QUOTE_STATUS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" style={button} onClick={() => void openQuote(q)}>📄 Отвори / PDF</button>
            <button type="button" style={danger} onClick={() => {
              if (window.confirm(`Да се изтрие ли оферта ${q.quote_number}?`)) void change(supabase.from('quotes').delete().eq('id', q.id).select('id'));
            }}>🗑️ Изтрий</button>
          </div>
        </div>
      ))}
    </div>
  );
}
