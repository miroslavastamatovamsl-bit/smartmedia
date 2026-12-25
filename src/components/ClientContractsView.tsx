import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/company';

interface Contract {
  id: string;
  contract_number: string;
  client_name: string;
  client_eik: string | null;
  client_address: string | null;
  client_mol: string | null;
  client_phone: string | null;
  start_date: string;
  end_date: string;
  monthly_amount: number;
  billboard_codes: string[];
  status: string;
  artwork_status: string;
  notes: string | null;
  created_at: string;
}

const STATUS: Record<string, string> = { draft: '📝 Чернова', sent: '✍️ Изпратен за подпис', signed: '🟢 Подписан', cancelled: '❌ Прекратен' };
const ARTWORK: Record<string, string> = {
  pending_file: '🟡 Очаква файл от клиента', in_print: '🔵 В печатница',
  ready_for_mount: '🟠 В график за монтаж', completed: '🟢 Монтиран и приет'
};

const emptyForm = {
  contract_number: '', client_name: '', client_eik: '', client_address: '', client_mol: '', client_phone: '',
  start_date: '', end_date: '', monthly_amount: '', billboard_codes: [] as string[], notes: ''
};

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;
const danger = { ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' } as const;

const bgDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');
const pad = (n: number) => String(n).padStart(2, '0');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const nextNumber = (list: Contract[]) => {
  const prefix = `ДОГ-${new Date().getFullYear()}-`;
  const max = Math.max(0, ...list.filter(c => c.contract_number.startsWith(prefix)).map(c => Number(c.contract_number.slice(prefix.length)) || 0));
  return prefix + String(max + 1).padStart(3, '0');
};

function ContractDocument({ contract, kind, onBack }: { contract: Contract; kind: 'contract' | 'protocol'; onBack: () => void }) {
  const line = <div style={{ marginTop: 40 }}>..............................</div>;
  const landlord = `${COMPANY.legalName}, ЕИК ${COMPANY.eik}, ${COMPANY.address}, представлявано от ${COMPANY.mol}`;
  const tenant = [
    contract.client_name,
    contract.client_eik && `ЕИК ${contract.client_eik}`,
    contract.client_address,
    contract.client_mol && `представлявано от ${contract.client_mol}`
  ].filter(Boolean).join(', ');
  const codes = contract.billboard_codes.join(', ');

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-contract, #printable-contract * { visibility: visible; }
          #printable-contract { position: absolute; left: 0; top: 0; width: 100%; box-sizing: border-box; border: none !important; }
        }
      `}</style>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button type="button" style={button} onClick={onBack}>← Към списъка</button>
        <button type="button" style={{ ...button, background: '#0284c7' }} onClick={() => window.print()}>🖨️ Печат / PDF</button>
      </div>
      <div id="printable-contract" style={{ ...card, padding: 24, fontSize: 13, lineHeight: 1.6 }}>
        <div style={{ borderBottom: '3px solid #881337', paddingBottom: 8, marginBottom: 16 }}>
          <b style={{ fontSize: 20, color: '#881337' }}>{COMPANY.name}</b>
          <div>{COMPANY.address} · {COMPANY.phone} · {COMPANY.email}</div>
        </div>
        {kind === 'contract' ? (
          <>
            <h3 style={{ textAlign: 'center' }}>ДОГОВОР ЗА НАЕМ НА РЕКЛАМНИ ПЛОЩИ № {contract.contract_number}</h3>
            <p>Днес, {bgDate(todayIso())} г., в гр. Бургас се сключи настоящият договор между:</p>
            <p>1. <b>{landlord}</b> (НАЕМОДАТЕЛ), и<br />2. <b>{tenant}</b> (НАЕМАТЕЛ).</p>
            <h4>I. ПРЕДМЕТ И СРОК</h4>
            <p>1.1. НАЕМОДАТЕЛЯТ предоставя за ползване рекламните съоръжения: <b>{codes}</b>.<br />
              1.2. Срок на договора: от {bgDate(contract.start_date)} г. до {bgDate(contract.end_date)} г.</p>
            <h4>II. НАЕМНА ЦЕНА</h4>
            <p>2.1. Месечният наем възлиза на <b>{Number(contract.monthly_amount).toFixed(2)} € без ДДС</b>.</p>
            {contract.notes && (<><h4>III. ДОПЪЛНИТЕЛНИ УСЛОВИЯ</h4><p style={{ whiteSpace: 'pre-wrap' }}>{contract.notes}</p></>)}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 40 }}>
              <div><b>НАЕМОДАТЕЛ:</b>{line}</div>
              <div><b>НАЕМАТЕЛ:</b>{line}</div>
            </div>
          </>
        ) : (
          <>
            <h3 style={{ textAlign: 'center' }}>ПРИЕМО-ПРЕДАВАТЕЛЕН ПРОТОКОЛ</h3>
            <p style={{ textAlign: 'center' }}>към Договор № {contract.contract_number}</p>
            <p>Днес, {bgDate(todayIso())} г., <b>{COMPANY.legalName}</b> предаде, а <b>{contract.client_name}</b> прие рекламните визии, монтирани на съоръжения: <b>{codes}</b>.</p>
            <p>Забележки: .............................................................................</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 40 }}>
              <div><b>ПРЕДАЛ:</b>{line}</div>
              <div><b>ПРИЕЛ:</b>{line}</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ClientContractsView({ billboards, loggedIn }: { billboards: Billboard[]; loggedIn: boolean }) {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [form, setForm] = useState<typeof emptyForm | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [doc, setDoc] = useState<{ contract: Contract; kind: 'contract' | 'protocol' } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: problem } = await supabase.from('contracts').select('*').order('created_at', { ascending: false });
    if (problem) setError('Договорите не могат да се заредят.');
    setContracts((data ?? []) as Contract[]);
  }, []);

  useEffect(() => {
    if (loggedIn) void load();
  }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Договорите се виждат само след вход.</div>;
  if (doc) return <ContractDocument contract={doc.contract} kind={doc.kind} onBack={() => setDoc(null)} />;

  const set = (key: Exclude<keyof typeof emptyForm, 'billboard_codes'>) => (e: { target: { value: string } }) =>
    setForm(f => (f ? { ...f, [key]: e.target.value } : f));

  const open = (c?: Contract) => {
    setError('');
    setEditId(c?.id ?? null);
    setForm(c ? {
      contract_number: c.contract_number, client_name: c.client_name, client_eik: c.client_eik ?? '',
      client_address: c.client_address ?? '', client_mol: c.client_mol ?? '', client_phone: c.client_phone ?? '',
      start_date: c.start_date, end_date: c.end_date, monthly_amount: String(c.monthly_amount),
      billboard_codes: c.billboard_codes, notes: c.notes ?? ''
    } : { ...emptyForm, contract_number: nextNumber(contracts) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const change = async (query: PromiseLike<{ error: { code?: string } | null; data: unknown[] | null }>) => {
    const { error: problem, data } = await query;
    const ok = !problem && !!data?.length;
    setError(ok ? '' : problem?.code === '23505' ? 'Вече има договор с този номер.' : 'Промяната не беше записана.');
    await load();
    return ok;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.billboard_codes.length) return setError('Изберете поне един обект.');
    if (form.end_date < form.start_date) return setError('Крайната дата е преди началната.');
    const row = { ...form, monthly_amount: Number(form.monthly_amount) || 0 };
    const table = supabase.from('contracts');
    if (await change((editId ? table.update(row).eq('id', editId) : table.insert([row])).select('id'))) setForm(null);
  };

  const catalogPrice = billboards.filter(b => form?.billboard_codes.includes(b.code)).reduce((sum, b) => sum + b.monthlyPrice, 0);

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <h2 style={{ color: '#881337' }}>📄 Договори с клиенти</h2>
      <button type="button" style={{ ...button, marginBottom: 12 }} onClick={() => (form ? setForm(null) : open())}>
        {form ? '✕ Затвори' : '➕ Нов договор'}
      </button>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      {form && (
        <form onSubmit={submit} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <b>{editId ? 'Редакция' : 'Нов договор'}</b>
          <label>Номер<input required style={field} value={form.contract_number} onChange={set('contract_number')} /></label>
          <input required style={field} placeholder="Клиент / фирма" value={form.client_name} onChange={set('client_name')} />
          <input style={field} placeholder="ЕИК" value={form.client_eik} onChange={set('client_eik')} />
          <input style={field} placeholder="МОЛ" value={form.client_mol} onChange={set('client_mol')} />
          <input style={field} placeholder="Адрес по регистрация" value={form.client_address} onChange={set('client_address')} />
          <input style={field} type="tel" placeholder="Телефон" value={form.client_phone} onChange={set('client_phone')} />
          <label>Начална дата<input required style={field} type="date" value={form.start_date} onChange={set('start_date')} /></label>
          <label>Крайна дата<input required style={field} type="date" value={form.end_date} onChange={set('end_date')} /></label>
          <fieldset style={{ border: '1px solid #cbd5e1', borderRadius: 8, maxHeight: 180, overflowY: 'auto', minWidth: 0 }}>
            <legend>Обекти</legend>
            {billboards.map(b => (
              <label key={b.id} style={{ display: 'block', padding: '4px 0' }}>
                <input type="checkbox" checked={form.billboard_codes.includes(b.code)} onChange={e => setForm({
                  ...form,
                  billboard_codes: e.target.checked ? [...form.billboard_codes, b.code] : form.billboard_codes.filter(c => c !== b.code)
                })} /> <b>{b.code}</b> — {b.address}
              </label>
            ))}
          </fieldset>
          <label>Месечен наем (€ без ДДС)<input required style={field} type="number" min="0" step="0.01" value={form.monthly_amount} onChange={set('monthly_amount')} /></label>
          {catalogPrice > 0 && <small>По каталог за избраните обекти: {catalogPrice} €</small>}
          <textarea style={field} rows={3} placeholder="Допълнителни условия (отпечатват се в договора)" value={form.notes} onChange={set('notes')} />
          <button type="submit" style={button}>Запиши</button>
        </form>
      )}

      {!contracts.length && <p style={{ color: '#64748b' }}>Няма договори.</p>}
      {contracts.map(c => {
        const ended = c.status !== 'cancelled' && c.end_date < todayIso();
        return (
          <div key={c.id} style={card}>
            <b>{c.contract_number} · {c.client_name}</b>
            {ended && <span style={{ color: '#dc2626', fontWeight: 'bold' }}> · 🔴 Изтекъл</span>}
            <div style={{ fontSize: 13 }}>{bgDate(c.start_date)} – {bgDate(c.end_date)} · {Number(c.monthly_amount).toFixed(2)} €/мес.</div>
            <div style={{ fontSize: 13 }}>Обекти: {c.billboard_codes.join(', ')}</div>
            {c.client_phone && <div><a href={`tel:${c.client_phone}`}>📞 {c.client_phone}</a></div>}
            <select aria-label="Статус на договора" style={{ ...field, marginTop: 8 }} value={c.status}
              onChange={e => void change(supabase.from('contracts').update({ status: e.target.value }).eq('id', c.id).select('id'))}>
              {Object.entries(STATUS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
            <select aria-label="Статус на визията" style={{ ...field, margin: '8px 0' }} value={c.artwork_status}
              onChange={e => void change(supabase.from('contracts').update({ artwork_status: e.target.value }).eq('id', c.id).select('id'))}>
              {Object.entries(ARTWORK).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" style={button} onClick={() => setDoc({ contract: c, kind: 'contract' })}>🖨️ Договор</button>
              <button type="button" style={{ ...button, background: '#16a34a' }} onClick={() => setDoc({ contract: c, kind: 'protocol' })}>📜 ППП</button>
              <button type="button" style={{ ...button, background: '#334155' }} onClick={() => open(c)}>✏️ Редакция</button>
              <button type="button" style={danger} onClick={() => {
                if (window.confirm(`Да се изтрие ли договор ${c.contract_number}?`)) void change(supabase.from('contracts').delete().eq('id', c.id).select('id'));
              }}>🗑️ Изтрий</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
