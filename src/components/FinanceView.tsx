import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/company';

interface Client {
  id: string;
  company_name: string;
  eik: string | null;
  vat_number: string | null;
  mol: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
}

interface Item {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

interface Invoice {
  id: string;
  number: string;
  date: string;
  due_date: string;
  client_id: string | null;
  items: Item[];
  status: string;
}

interface Protocol {
  id: string;
  ppp_number: string;
  date: string;
  client_name: string | null;
  client_eik: string | null;
  billboard_code: string | null;
  billboard_address: string | null;
  campaign_title: string | null;
  condition: string | null;
  technician_name: string | null;
}

interface Contract {
  id: string;
  contract_number: string;
  client_name: string;
  client_eik: string | null;
  monthly_amount: number;
  billboard_codes: string[];
}

const STATUS: Record<string, string> = { sent: '📤 Очаква плащане', paid: '✅ Платена', cancelled: '❌ Анулирана' };

const emptyClient = { company_name: '', eik: '', vat_number: '', mol: '', address: '', phone: '', email: '' };
const CLIENT_LABELS: Record<keyof typeof emptyClient, string> = {
  company_name: 'Име на фирмата / клиента', eik: 'ЕИК', vat_number: 'ДДС №', mol: 'МОЛ', address: 'Адрес', phone: 'Телефон', email: 'Имейл'
};

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const column = { ...card, display: 'flex', flexDirection: 'column', gap: 8 } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;
const danger = { ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' } as const;
const cell = { border: '1px solid #cbd5e1', padding: 6, textAlign: 'right' } as const;

const isoDate = (addDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const bgDate = (iso: string) => iso.split('-').reverse().join('.');
const net = (items: Item[]) => items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
const gross = (items: Item[]) => net(items) * 1.2;
const euro = (n: number) => `${n.toFixed(2)} €`;

const PRINT_CSS = `
  @media print {
    body * { visibility: hidden; }
    #printable-finance, #printable-finance * { visibility: visible; }
    #printable-finance { position: absolute; left: 0; top: 0; width: 100%; box-sizing: border-box; border: none !important; }
  }
`;

type Doc = { kind: 'invoice'; value: Invoice } | { kind: 'protocol'; value: Protocol };

function PrintDocument({ doc, client, onBack }: { doc: Doc; client?: Client; onBack: () => void }) {
  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <style>{PRINT_CSS}</style>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button type="button" style={button} onClick={onBack}>← Към списъка</button>
        <button type="button" style={{ ...button, background: '#0284c7' }} onClick={() => window.print()}>🖨️ Печат / PDF</button>
      </div>
      <div id="printable-finance" style={{ ...card, padding: 20, fontSize: 13, lineHeight: 1.6 }}>
        <div style={{ borderBottom: '3px solid #881337', paddingBottom: 8, marginBottom: 12 }}>
          <b style={{ fontSize: 20, color: '#881337' }}>{COMPANY.name}</b>
          <div><b>{COMPANY.legalName}</b> · ЕИК {COMPANY.eik} · ДДС № {COMPANY.vatNumber}</div>
          <div>{COMPANY.address} · МОЛ: {COMPANY.mol}</div>
          <div>{COMPANY.phone} · {COMPANY.email}</div>
        </div>

        {doc.kind === 'invoice' ? (
          <>
            <h3 style={{ textAlign: 'center', marginBottom: 4 }}>ПРОФОРМА ФАКТУРА № {doc.value.number}</h3>
            <p style={{ textAlign: 'center', marginTop: 0 }}>Дата: {bgDate(doc.value.date)} · Падеж: {bgDate(doc.value.due_date)}</p>
            <p><b>Получател:</b> {client?.company_name ?? '—'}
              {client?.eik && <> · ЕИК {client.eik}</>}{client?.vat_number && <> · ДДС № {client.vat_number}</>}
              {client?.address && <><br />{client.address}</>}{client?.mol && <><br />МОЛ: {client.mol}</>}
            </p>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr><th style={{ ...cell, textAlign: 'left' }}>Описание</th><th style={cell}>К-во</th><th style={cell}>Ед. цена</th><th style={cell}>Сума</th></tr>
              </thead>
              <tbody>
                {doc.value.items.map(i => (
                  <tr key={i.id}>
                    <td style={{ ...cell, textAlign: 'left' }}>{i.description}</td>
                    <td style={cell}>{i.quantity}</td>
                    <td style={cell}>{euro(i.unitPrice)}</td>
                    <td style={cell}>{euro(i.quantity * i.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ textAlign: 'right', marginTop: 8 }}>
              <div>Данъчна основа: {euro(net(doc.value.items))}</div>
              <div>ДДС 20%: {euro(gross(doc.value.items) - net(doc.value.items))}</div>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#881337' }}>Общо за плащане: {euro(gross(doc.value.items))}</div>
            </div>
            {COMPANY.iban && <p>Банка: {COMPANY.bank} · IBAN: {COMPANY.iban}</p>}
            <p style={{ color: '#64748b' }}>Проформа фактурата не е данъчен документ.</p>
          </>
        ) : (
          <>
            <h3 style={{ textAlign: 'center' }}>ПРИЕМО-ПРЕДАВАТЕЛЕН ПРОТОКОЛ № {doc.value.ppp_number}</h3>
            <p>Днес, {bgDate(doc.value.date)} г., <b>{COMPANY.legalName}</b> предаде, а <b>{doc.value.client_name}</b>
              {doc.value.client_eik && <> (ЕИК {doc.value.client_eik})</>} прие извършената услуга:</p>
            <p>
              <b>Обект:</b> {doc.value.billboard_code} — {doc.value.billboard_address}<br />
              <b>Кампания / визия:</b> {doc.value.campaign_title || '—'}<br />
              <b>Състояние:</b> {doc.value.condition || '—'}<br />
              <b>Изпълнител:</b> {doc.value.technician_name || '—'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 40 }}>
              <div><b>ПРЕДАЛ:</b><br /><br />..............................</div>
              <div><b>ПРИЕЛ:</b><br /><br />..............................</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function FinanceView({ billboards, loggedIn }: { billboards: Billboard[]; loggedIn: boolean }) {
  const [tab, setTab] = useState<'new' | 'invoices' | 'ppp' | 'clients'>('invoices');
  const [clients, setClients] = useState<Client[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [protocols, setProtocols] = useState<Protocol[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [clientForm, setClientForm] = useState<typeof emptyClient | null>(null);
  const [editClientId, setEditClientId] = useState<string | null>(null);

  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState(() => isoDate());
  const [dueDate, setDueDate] = useState(() => isoDate(7));
  const [items, setItems] = useState<Item[]>([]);
  const [line, setLine] = useState({ description: '', quantity: '1', unitPrice: '' });

  const [ppp, setPpp] = useState({ clientId: '', billboardId: '', campaign: '', condition: 'Изправно', technician: '' });

  const load = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      supabase.from('clients').select('*').order('company_name'),
      supabase.from('proforma_invoices').select('*').order('created_at', { ascending: false }),
      supabase.from('ppp_records').select('*').order('created_at', { ascending: false }),
      supabase.from('contracts').select('*').neq('status', 'cancelled').order('created_at', { ascending: false })
    ]);
    if (a.error || b.error || c.error || d.error) setError('Част от данните не могат да се заредят.');
    setClients((a.data ?? []) as Client[]);
    setInvoices((b.data ?? []) as Invoice[]);
    setProtocols((c.data ?? []) as Protocol[]);
    setContracts((d.data ?? []) as Contract[]);
  }, []);

  useEffect(() => {
    if (loggedIn) void load();
  }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Финансовите данни се виждат само след вход.</div>;

  const clientOf = (id: string | null) => clients.find(c => c.id === id);
  if (doc) {
    return <PrintDocument doc={doc} client={doc.kind === 'invoice' ? clientOf(doc.value.client_id) : undefined} onBack={() => setDoc(null)} />;
  }

  const change = async (query: PromiseLike<{ error: unknown; data: unknown[] | null }>) => {
    setBusy(true);
    const { error: problem, data } = await query;
    const ok = !problem && !!data?.length;
    setError(ok ? '' : 'Промяната не беше записана.');
    await load();
    setBusy(false);
    return ok;
  };

  const saveClient = async (e: FormEvent) => {
    e.preventDefault();
    if (!clientForm) return;
    const table = supabase.from('clients');
    const id = editClientId ?? crypto.randomUUID();
    const ok = await change((editClientId ? table.update(clientForm).eq('id', id) : table.insert([{ id, ...clientForm }])).select('id'));
    if (ok) {
      setClientForm(null);
      setClientId(id);
    }
  };

  const removeClient = (c: Client) => {
    if (invoices.some(i => i.client_id === c.id)) {
      setError(`${c.company_name} има проформи и не може да бъде изтрит.`);
      return;
    }
    if (window.confirm(`Да се изтрие ли клиентът ${c.company_name}?`)) void change(supabase.from('clients').delete().eq('id', c.id).select('id'));
  };

  const addItem = (description: string, quantity: number, unitPrice: number) =>
    setItems(list => [...list, { id: crypto.randomUUID(), description, quantity, unitPrice }]);

  const addLine = (e: FormEvent) => {
    e.preventDefault();
    const quantity = Number(line.quantity);
    const price = Number(line.unitPrice);
    if (!line.description.trim() || !(quantity > 0) || !(price > 0)) return;
    addItem(line.description.trim(), quantity, price);
    setLine({ description: '', quantity: '1', unitPrice: '' });
  };

  const fromContract = (id: string) => {
    const k = contracts.find(x => x.id === id);
    if (!k) return;
    addItem(`Наем на рекламни съоръжения ${k.billboard_codes.join(', ')} по Договор № ${k.contract_number} (1 месец)`, 1, Number(k.monthly_amount));
    const match = clients.find(c => (k.client_eik && c.eik === k.client_eik) || c.company_name === k.client_name);
    if (match) setClientId(match.id);
    else setError(`Клиентът „${k.client_name}“ от договора не е в базата клиенти. Добавете го в „Клиенти“.`);
  };

  const saveInvoice = async () => {
    if (!clientOf(clientId) || !items.length) {
      setError('Изберете клиент и добавете поне един ред.');
      return;
    }
    // Поредни 10-цифрени номера
    const max = Math.max(0, ...invoices.filter(i => /^\d{10}$/.test(i.number)).map(i => Number(i.number)));
    const ok = await change(supabase.from('proforma_invoices').insert([{
      id: crypto.randomUUID(), number: String(max + 1).padStart(10, '0'), date, due_date: dueDate,
      client_id: clientId, items, status: 'sent'
    }]).select('id'));
    if (ok) {
      setItems([]);
      setTab('invoices');
    }
  };

  const saveProtocol = async (e: FormEvent) => {
    e.preventDefault();
    const client = clientOf(ppp.clientId);
    const billboard = billboards.find(b => b.id === ppp.billboardId);
    if (!client || !billboard) return;
    const prefix = `ППП-${new Date().getFullYear()}-`;
    const max = Math.max(0, ...protocols.filter(p => p.ppp_number.startsWith(prefix)).map(p => Number(p.ppp_number.slice(prefix.length)) || 0));
    const ok = await change(supabase.from('ppp_records').insert([{
      id: crypto.randomUUID(), ppp_number: prefix + String(max + 1).padStart(3, '0'), date: isoDate(),
      client_id: client.id, client_name: client.company_name, client_eik: client.eik,
      billboard_code: billboard.code, billboard_address: billboard.address,
      campaign_title: ppp.campaign, condition: ppp.condition, technician_name: ppp.technician
    }]).select('id'));
    if (ok) setPpp({ ...ppp, billboardId: '', campaign: '' });
  };

  const today = isoDate();
  const unpaid = invoices.filter(i => i.status === 'sent');
  const overdue = unpaid.filter(i => i.due_date < today);
  const total = (list: Invoice[]) => list.reduce((sum, i) => sum + gross(i.items), 0);

  const clientSelect = (value: string, onChange: (id: string) => void) => (
    <select required style={field} aria-label="Клиент" value={value} onChange={e => onChange(e.target.value)}>
      <option value="">-- Изберете клиент --</option>
      {clients.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
    </select>
  );

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <h2 style={{ color: '#881337' }}>💳 Финанси и клиенти</h2>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {([['invoices', `📜 Проформи (${invoices.length})`], ['new', '➕ Нова проформа'], ['ppp', `📋 ППП (${protocols.length})`], ['clients', `🏢 Клиенти (${clients.length})`]] as const).map(([key, label]) => (
          <button key={key} type="button" style={{ ...button, background: tab === key ? '#881337' : '#64748b' }} onClick={() => { setTab(key); setError(''); }}>{label}</button>
        ))}
      </div>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      {tab === 'invoices' && (
        <>
          <div style={card}>
            <div>Очаквани плащания: <b>{euro(total(unpaid))}</b> ({unpaid.length})</div>
            <div style={{ color: '#dc2626' }}>От тях просрочени: <b>{euro(total(overdue))}</b> ({overdue.length})</div>
          </div>
          {!invoices.length && <p style={{ color: '#64748b' }}>Няма проформи.</p>}
          {invoices.map(i => (
            <div key={i.id} style={card}>
              <b>№ {i.number} · {clientOf(i.client_id)?.company_name ?? '—'}</b>
              <div style={{ fontSize: 13 }}>{euro(gross(i.items))} с ДДС · издадена {bgDate(i.date)} · падеж {bgDate(i.due_date)}</div>
              {i.status === 'sent' && i.due_date < today && <div style={{ color: '#dc2626', fontWeight: 'bold' }}>🔴 Просрочена</div>}
              <select aria-label="Статус" style={{ ...field, margin: '8px 0' }} value={i.status}
                onChange={e => void change(supabase.from('proforma_invoices').update({ status: e.target.value }).eq('id', i.id).select('id'))}>
                {Object.entries(STATUS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
              <button type="button" style={button} onClick={() => setDoc({ kind: 'invoice', value: i })}>🖨️ Отвори / PDF</button>
            </div>
          ))}
        </>
      )}

      {tab === 'new' && (
        <>
          <div style={column}>
            {clientSelect(clientId, setClientId)}
            <label>Дата<input style={field} type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
            <label>Падеж<input style={field} type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} /></label>
            {contracts.length > 0 && (
              <select style={field} aria-label="Добави от договор" value="" onChange={e => fromContract(e.target.value)}>
                <option value="">➕ Добави наем от договор…</option>
                {contracts.map(k => <option key={k.id} value={k.id}>{k.contract_number} · {k.client_name}</option>)}
              </select>
            )}
          </div>

          <form onSubmit={addLine} style={column}>
            <input required style={field} placeholder="Описание (напр. печат на винил 8×3)" value={line.description} onChange={e => setLine({ ...line, description: e.target.value })} />
            <label>Количество<input required style={field} type="number" min="0.01" step="0.01" value={line.quantity} onChange={e => setLine({ ...line, quantity: e.target.value })} /></label>
            <input required style={field} type="number" min="0.01" step="0.01" placeholder="Единична цена (€ без ДДС)" value={line.unitPrice} onChange={e => setLine({ ...line, unitPrice: e.target.value })} />
            <button type="submit" style={{ ...button, background: '#334155' }}>➕ Добави ред</button>
          </form>

          <div style={card}>
            {!items.length && <p style={{ color: '#64748b' }}>Още няма редове.</p>}
            {items.map(i => (
              <div key={i.id} style={{ display: 'flex', gap: 8, alignItems: 'center', borderBottom: '1px solid #e2e8f0', padding: '6px 0' }}>
                <span style={{ flex: 1 }}>{i.description} — {i.quantity} × {euro(i.unitPrice)}</span>
                <button type="button" aria-label="Премахни реда" style={danger} onClick={() => setItems(items.filter(x => x.id !== i.id))}>✕</button>
              </div>
            ))}
            <p>Без ДДС: {euro(net(items))} · <b>Общо с ДДС: {euro(gross(items))}</b></p>
            <button type="button" disabled={busy} style={{ ...button, width: '100%' }} onClick={() => void saveInvoice()}>💾 Запази проформата</button>
          </div>
        </>
      )}

      {tab === 'ppp' && (
        <>
          <form onSubmit={saveProtocol} style={column}>
            <b>Нов протокол</b>
            {clientSelect(ppp.clientId, id => setPpp({ ...ppp, clientId: id }))}
            <select required style={field} aria-label="Обект" value={ppp.billboardId} onChange={e => setPpp({ ...ppp, billboardId: e.target.value })}>
              <option value="">-- Изберете обект --</option>
              {billboards.map(b => <option key={b.id} value={b.id}>{b.code} — {b.address}</option>)}
            </select>
            <input style={field} placeholder="Кампания / визия" value={ppp.campaign} onChange={e => setPpp({ ...ppp, campaign: e.target.value })} />
            <input style={field} placeholder="Състояние" value={ppp.condition} onChange={e => setPpp({ ...ppp, condition: e.target.value })} />
            <input style={field} placeholder="Изпълнител (техник)" value={ppp.technician} onChange={e => setPpp({ ...ppp, technician: e.target.value })} />
            <button type="submit" disabled={busy} style={button}>💾 Запази протокола</button>
          </form>
          {!protocols.length && <p style={{ color: '#64748b' }}>Няма протоколи.</p>}
          {protocols.map(p => (
            <div key={p.id} style={card}>
              <b>{p.ppp_number} · {p.client_name}</b>
              <div style={{ fontSize: 13, marginBottom: 8 }}>{bgDate(p.date)} · {p.billboard_code} {p.campaign_title}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" style={button} onClick={() => setDoc({ kind: 'protocol', value: p })}>🖨️ Отвори / PDF</button>
                <button type="button" style={danger} onClick={() => {
                  if (window.confirm(`Да се изтрие ли ${p.ppp_number}?`)) void change(supabase.from('ppp_records').delete().eq('id', p.id).select('id'));
                }}>🗑️ Изтрий</button>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === 'clients' && (
        <>
          <button type="button" style={{ ...button, marginBottom: 12 }} onClick={() => { setEditClientId(null); setClientForm(clientForm ? null : emptyClient); }}>
            {clientForm ? '✕ Затвори' : '➕ Нов клиент'}
          </button>
          {clientForm && (
            <form onSubmit={saveClient} style={column}>
              {(Object.keys(emptyClient) as (keyof typeof emptyClient)[]).map(key => (
                <input key={key} required={key === 'company_name'} style={field} placeholder={CLIENT_LABELS[key]} value={clientForm[key]}
                  onChange={e => setClientForm({ ...clientForm, [key]: e.target.value })} />
              ))}
              <button type="submit" disabled={busy} style={button}>💾 Запази клиента</button>
            </form>
          )}
          {!clients.length && <p style={{ color: '#64748b' }}>Няма клиенти.</p>}
          {clients.map(c => (
            <div key={c.id} style={card}>
              <b>{c.company_name}</b>
              <div style={{ fontSize: 13 }}>{[c.eik && `ЕИК ${c.eik}`, c.mol && `МОЛ: ${c.mol}`, c.email].filter(Boolean).join(' · ')}</div>
              {c.phone && <div><a href={`tel:${c.phone}`}>📞 {c.phone}</a></div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" style={{ ...button, background: '#334155' }} onClick={() => {
                  setEditClientId(c.id);
                  setClientForm({
                    company_name: c.company_name, eik: c.eik ?? '', vat_number: c.vat_number ?? '', mol: c.mol ?? '',
                    address: c.address ?? '', phone: c.phone ?? '', email: c.email ?? ''
                  });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}>✏️ Редакция</button>
                <button type="button" style={danger} onClick={() => removeClient(c)}>🗑️ Изтрий</button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
