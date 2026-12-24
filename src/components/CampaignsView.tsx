import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import type { Billboard } from '../types/billboard';

interface Campaign {
  id: string;
  client_name: string;
  title: string;
  billboard_code: string;
  start_date: string;
  end_date: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  print_house: string | null;
  vinyl_spec: string | null;
}

interface Material {
  id: string;
  code: string;
  name: string;
  quantity: number;
  unit: string;
}

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;

const localDate = (date = new Date()) => date.toLocaleDateString('sv-SE'); // YYYY-MM-DD в местно време
const nextMonth = () => { const d = new Date(); d.setMonth(d.getMonth() + 1); return localDate(d); };
const bg = (date: string) => date.split('-').reverse().join('.');

export function CampaignsView({ billboards }: { billboards: Billboard[] }) {
  const empty = () => ({ client_name: '', title: '', billboard_code: '', start_date: localDate(), end_date: nextMonth(), print_house: '', vinyl_spec: '' });
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [form, setForm] = useState(empty);
  const [materialId, setMaterialId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [showDone, setShowDone] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [list, stock] = await Promise.all([
      supabase.from('campaigns').select('*').order('start_date', { ascending: false }),
      supabase.from('inventory').select('id, code, name, quantity, unit').order('name')
    ]);
    if (list.error) setMessage('Кампаниите не могат да се заредят.');
    else setCampaigns(list.data as Campaign[]);
    setMaterials((stock.data ?? []) as Material[]);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const set = (key: keyof ReturnType<typeof empty>) => (e: { target: { value: string } }) =>
    setForm(f => ({ ...f, [key]: e.target.value }));

  // Предлага винила според размера на билборда; може да се смени
  const chooseBillboard = (code: string) => {
    setForm(f => ({ ...f, billboard_code: code }));
    const b = billboards.find(x => x.code === code);
    if (!b) return;
    const vinyl = b.size === '8x3' || b.type === 'megaboard' ? 'MAT-83-N' : 'MAT-43-N';
    setMaterialId(materials.find(m => m.code === vinyl)?.id ?? '');
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (form.end_date < form.start_date) {
      setMessage('Крайната дата е преди началната.');
      return;
    }
    const material = materials.find(m => m.id === materialId);
    if (material && quantity > material.quantity) {
      setMessage(`Няма достатъчна наличност: ${material.quantity} ${material.unit}.`);
      return;
    }
    setBusy(true);
    setMessage('');
    const { error } = await supabase.from('campaigns').insert([{
      ...form,
      id: crypto.randomUUID(),
      client_name: form.client_name.trim(),
      title: form.title.trim(),
      status: form.start_date > localDate() ? 'planned' : 'active'
    }]);
    if (error) {
      setMessage(error.code === '23P01'
        ? 'Билбордът вече е зает от друга кампания в този период.'
        : 'Кампанията не беше записана. Проверете връзката и правата си.');
      setBusy(false);
      return;
    }
    let result = '✅ Кампанията е записана.';
    if (material) {
      const { data: left, error: stockError } = await supabase.rpc('move_inventory', {
        p_item: material.id, p_delta: -quantity,
        p_note: `Кампания „${form.title.trim()}“ · ${form.billboard_code}`
      });
      result += stockError
        ? ' Материалът НЕ беше изписан – направете го от меню „Склад“.'
        : ` Изписани ${quantity} ${material.unit} ${material.name}, остават ${left}.`;
    }
    setForm(empty());
    setMaterialId('');
    setQuantity(1);
    await load();
    setMessage(result);
    setBusy(false);
  };

  const finish = async (c: Campaign, status: 'completed' | 'cancelled') => {
    const question = status === 'completed' ? 'Да се приключи ли кампанията' : 'Да се откаже ли кампанията';
    if (!window.confirm(`${question} „${c.title}“?`)) return;
    setBusy(true);
    setMessage('');
    const { data, error } = await supabase.from('campaigns').update(
      // Предсрочно приключване освобождава билборда за следващи дати
      status === 'completed' && c.end_date > localDate() ? { status, end_date: localDate() } : { status }
    ).eq('id', c.id).select('id');
    if (error || !data?.length) setMessage('Статусът не беше сменен.');
    await load();
    setBusy(false);
  };

  const open = (c: Campaign) => c.status === 'planned' || c.status === 'active';
  const shown = campaigns.filter(c => showDone || open(c));
  const label = (c: Campaign) => {
    if (c.status === 'completed') return '✅ Приключена';
    if (c.status === 'cancelled') return '✖ Отказана';
    if (c.end_date < localDate()) return '⚠️ Изтекъл срок';
    return c.start_date > localDate() ? '🗓️ Планирана' : '🟢 Активна';
  };
  // Подсказки от вече въведените стойности
  const suggestions = (key: 'client_name' | 'print_house' | 'vinyl_spec') =>
    [...new Set(campaigns.map(c => c[key]).filter((v): v is string => !!v))].map(v => <option key={v} value={v} />);

  return (
    <div>
      <h2 style={{ color: '#881337', fontSize: 18, marginTop: 0 }}>🖨️ Кампании и печат</h2>

      <form onSubmit={create} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <b>➕ Нова кампания</b>
        <input required style={field} placeholder="Клиент / фирма" list="camp-clients" value={form.client_name} onChange={set('client_name')} />
        <datalist id="camp-clients">{suggestions('client_name')}</datalist>
        <input required style={field} placeholder="Заглавие на визията" value={form.title} onChange={set('title')} />
        <select required aria-label="Билборд" style={field} value={form.billboard_code} onChange={e => chooseBillboard(e.target.value)}>
          <option value="">— Изберете билборд —</option>
          {billboards.map(b => <option key={b.id} value={b.code}>{b.code} ({b.size}) · {b.address}</option>)}
        </select>
        <label>Начало <input required type="date" style={field} value={form.start_date} onChange={set('start_date')} /></label>
        <label>Край <input required type="date" style={field} min={form.start_date} value={form.end_date} onChange={set('end_date')} /></label>
        <input style={field} placeholder="Печатница" list="camp-print" value={form.print_house} onChange={set('print_house')} />
        <datalist id="camp-print">{suggestions('print_house')}</datalist>
        <input style={field} placeholder="Спецификация на винила (напр. 510g Frontlit)" list="camp-vinyl" value={form.vinyl_spec} onChange={set('vinyl_spec')} />
        <datalist id="camp-vinyl">{suggestions('vinyl_spec')}</datalist>
        <label>Изписване от склада
          <select style={field} value={materialId} onChange={e => setMaterialId(e.target.value)}>
            <option value="">Без изписване</option>
            {materials.map(m => <option key={m.id} value={m.id}>{m.name} ({m.quantity} {m.unit})</option>)}
          </select>
        </label>
        {materialId && (
          <label>Количество <input type="number" min="1" style={field} value={quantity} onChange={e => setQuantity(Math.max(1, Math.round(Number(e.target.value))))} /></label>
        )}
        <button type="submit" disabled={busy} style={button}>{busy ? 'Записване…' : 'Запиши кампанията'}</button>
      </form>

      {message && <p role="status">{message}</p>}

      <b style={{ color: '#881337' }}>📋 Кампании ({shown.length})</b>
      <label style={{ display: 'block', fontSize: 13, margin: '6px 0 10px' }}>
        <input type="checkbox" checked={showDone} onChange={e => setShowDone(e.target.checked)} /> Покажи и приключените и отказаните
      </label>
      {!shown.length && <p style={{ color: '#64748b' }}>Няма кампании.</p>}
      {shown.map(c => (
        <div key={c.id} style={card}>
          <b>{c.title}</b> · {label(c)}
          <div style={{ fontSize: 13, marginTop: 4 }}>{c.client_name} · {c.billboard_code}</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
            {bg(c.start_date)} – {bg(c.end_date)}{c.print_house && ` · ${c.print_house}`}{c.vinyl_spec && ` · ${c.vinyl_spec}`}
          </div>
          {open(c) && (
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              {c.start_date <= localDate() && (
                <button type="button" disabled={busy} style={{ ...button, background: '#166534' }} onClick={() => void finish(c, 'completed')}>Приключи</button>
              )}
              <button type="button" disabled={busy} style={{ ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' }} onClick={() => void finish(c, 'cancelled')}>Откажи</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
