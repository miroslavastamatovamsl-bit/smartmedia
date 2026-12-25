import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';

interface Item {
  id: string;
  code: string;
  name: string;
  category: string;
  size: string | null;
  quantity: number;
  unit: string;
  condition: string | null;
  location: string | null;
  assigned_to: string | null;
  notes: string | null;
}

interface Movement {
  id: string;
  item_id: string;
  delta: number;
  note: string | null;
  user_email: string | null;
  created_at: string;
}

interface Vehicle {
  id: string;
  plate: string;
  name: string;
  assigned_to: string | null;
  mileage_km: number;
  insurance_expiry: string | null;
  mot_expiry: string | null;
  vignette_expiry: string | null;
  casco_expiry: string | null;
  notes: string | null;
}

interface VehicleLog {
  id: string;
  vehicle_id: string;
  log_date: string;
  mileage_km: number;
  type: string;
  description: string;
  cost: number;
  next_service_km: number | null;
  performer: string | null;
}

const CATEGORIES: Record<string, string> = {
  material: '📦 Материали', fastener: '🔩 Крепежи', tool: '🛠️ Инструменти', chemical: '🧪 Химия', equipment: '🪜 Оборудване'
};
const CONDITIONS: Record<string, string> = { new: '🟢 Нов', used: '🔵 Използван', scrapped: '🔴 Бракуван' };
const LOG_TYPES: Record<string, string> = {
  trip: '🛣️ Курс', fuel: '⛽ Зареждане', damage: '⚠️ Повреда', oil: '🛢️ Масло и филтри', repair: '🛠️ Ремонт',
  tires: '🛞 Гуми', inspection: '🔍 Преглед', other: '📦 Друго'
};
const DOCS = [['insurance_expiry', 'Гражданска отговорност'], ['mot_expiry', 'Технически преглед'], ['vignette_expiry', 'Винетка'], ['casco_expiry', 'Каско']] as const;

const emptyItem = { code: '', name: '', category: 'material', size: '', quantity: '0', unit: 'бр.', condition: 'new', location: '', assigned_to: '', notes: '' };
const emptyVehicle = { plate: '', name: '', assigned_to: '', mileage_km: '0', insurance_expiry: '', mot_expiry: '', vignette_expiry: '', casco_expiry: '', notes: '' };
const emptyLog = { type: 'trip', mileage_km: '', description: '', cost: '', next_service_km: '', performer: '' };

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const column = { ...card, display: 'flex', flexDirection: 'column', gap: 8 } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;
const grey = { ...button, background: '#334155' } as const;
const danger = { ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' } as const;

const bgDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');
const docState = (iso: string | null) => {
  if (!iso) return { text: 'няма данни', color: '#64748b' };
  const days = Math.ceil((new Date(`${iso}T23:59:59`).getTime() - Date.now()) / 86400000) - 1;
  if (days < 0) return { text: `🔴 изтекла на ${bgDate(iso)}`, color: '#dc2626' };
  if (days <= 30) return { text: `⚠️ до ${bgDate(iso)} (${days} дни)`, color: '#d97706' };
  return { text: `🟢 до ${bgDate(iso)}`, color: '#16a34a' };
};

export function InventoryView({ loggedIn, canManage, canEditItems }: { loggedIn: boolean; canManage: boolean; canEditItems: boolean }) {
  const [tab, setTab] = useState<'stock' | 'vehicles' | 'history'>('stock');
  const [items, setItems] = useState<Item[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [logs, setLogs] = useState<VehicleLog[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [itemForm, setItemForm] = useState<typeof emptyItem | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const [vehicleForm, setVehicleForm] = useState<typeof emptyVehicle | null>(null);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [logFor, setLogFor] = useState<string | null>(null);
  const [log, setLog] = useState(emptyLog);
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      supabase.from('inventory').select('*').order('name'),
      supabase.from('inventory_movements').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('vehicles').select('*').order('plate'),
      supabase.from('vehicle_logs').select('*').order('log_date', { ascending: false }).order('created_at', { ascending: false }).limit(300)
    ]);
    if (a.error || b.error || c.error || d.error) setError('Част от данните не могат да се заредят.');
    setItems((a.data ?? []) as Item[]);
    setMovements((b.data ?? []) as Movement[]);
    setVehicles((c.data ?? []) as Vehicle[]);
    setLogs((d.data ?? []) as VehicleLog[]);
  }, []);

  useEffect(() => {
    if (loggedIn) void load();
  }, [loggedIn, load]);

  if (!loggedIn) return <div style={card}>Складът и автомобилите се виждат само след вход.</div>;

  const change = async (query: PromiseLike<{ error: { code?: string } | null; data: unknown }>) => {
    setBusy(true);
    const { error: problem, data } = await query;
    const ok = !problem && !(Array.isArray(data) && !data.length);
    setError(ok ? '' : problem?.code === '23505' ? 'Вече има запис с този код или номер.' : 'Промяната не беше записана.');
    await load();
    setBusy(false);
    return ok;
  };

  const move = async (item: Item, sign: 1 | -1) => {
    const amount = Math.floor(Number(amounts[item.id] ?? '1'));
    if (!(amount > 0)) return setError('Въведете количество, по-голямо от 0.');
    if (sign < 0 && amount > item.quantity) return setError(`Няма достатъчно от „${item.name}“.`);
    const ok = await change(supabase.rpc('move_inventory', { p_item: item.id, p_delta: sign * amount, p_note: sign < 0 ? 'Взето от склада' : 'Върнато / доставено' }));
    if (ok) setAmounts(a => ({ ...a, [item.id]: '1' }));
  };

  const saveItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!itemForm) return;
    const { quantity, ...rest } = itemForm;
    const table = supabase.from('inventory');
    const query = itemId
      ? table.update({ ...rest, updated_at: new Date().toISOString() }).eq('id', itemId)
      : table.insert([{ ...rest, id: crypto.randomUUID(), quantity: Math.max(0, Math.floor(Number(quantity) || 0)) }]);
    if (await change(query.select('id'))) setItemForm(null);
  };

  const saveVehicle = async (e: FormEvent) => {
    e.preventDefault();
    if (!vehicleForm) return;
    const row = {
      ...vehicleForm,
      plate: vehicleForm.plate.trim().toUpperCase(),
      mileage_km: Math.floor(Number(vehicleForm.mileage_km) || 0),
      insurance_expiry: vehicleForm.insurance_expiry || null,
      mot_expiry: vehicleForm.mot_expiry || null,
      vignette_expiry: vehicleForm.vignette_expiry || null,
      casco_expiry: vehicleForm.casco_expiry || null
    };
    const table = supabase.from('vehicles');
    if (await change((vehicleId ? table.update(row).eq('id', vehicleId) : table.insert([row])).select('id'))) setVehicleForm(null);
  };

  const saveLog = async (e: FormEvent) => {
    e.preventDefault();
    if (!logFor) return;
    const ok = await change(supabase.from('vehicle_logs').insert([{
      vehicle_id: logFor, type: log.type, description: log.description, performer: log.performer,
      mileage_km: Math.floor(Number(log.mileage_km) || 0), cost: Number(log.cost) || 0,
      next_service_km: log.next_service_km ? Math.floor(Number(log.next_service_km)) : null
    }]).select('id'));
    if (ok) {
      setLogFor(null);
      setLog(emptyLog);
    }
  };

  const query = search.trim().toLowerCase();
  const shown = items.filter(i => !query || [i.name, i.code, i.size, i.location, i.assigned_to].some(v => v?.toLowerCase().includes(query)));
  const setI = (key: keyof typeof emptyItem) => (e: { target: { value: string } }) => setItemForm(f => (f ? { ...f, [key]: e.target.value } : f));
  const setV = (key: keyof typeof emptyVehicle) => (e: { target: { value: string } }) => setVehicleForm(f => (f ? { ...f, [key]: e.target.value } : f));
  const setL = (key: keyof typeof emptyLog) => (e: { target: { value: string } }) => setLog(l => ({ ...l, [key]: e.target.value }));
  const top = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <h2 style={{ color: '#881337' }}>📦 Склад и автомобили</h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {([['stock', `📦 Склад (${items.length})`], ['vehicles', `🚗 Автомобили (${vehicles.length})`], ['history', '📜 Движения']] as const).map(([key, label]) => (
          <button key={key} type="button" style={{ ...button, background: tab === key ? '#881337' : '#64748b' }} onClick={() => { setTab(key); setError(''); }}>{label}</button>
        ))}
      </div>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      {tab === 'stock' && (
        <>
          <input style={{ ...field, marginBottom: 8 }} placeholder="🔍 Търсене" value={search} onChange={e => setSearch(e.target.value)} />
          {canManage && (
            <button type="button" style={{ ...button, marginBottom: 12 }} onClick={() => { setItemId(null); setItemForm(itemForm ? null : emptyItem); }}>
              {itemForm ? '✕ Затвори' : '➕ Нов артикул'}
            </button>
          )}
          {itemForm && (
            <form onSubmit={saveItem} style={column}>
              <input required style={field} placeholder="Код" value={itemForm.code} onChange={setI('code')} />
              <input required style={field} placeholder="Наименование" value={itemForm.name} onChange={setI('name')} />
              <select style={field} aria-label="Категория" value={itemForm.category} onChange={setI('category')}>
                {Object.entries(CATEGORIES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
              <input style={field} placeholder="Размер" value={itemForm.size} onChange={setI('size')} />
              {!itemId && <label>Начална наличност<input style={field} type="number" min="0" value={itemForm.quantity} onChange={setI('quantity')} /></label>}
              <input required style={field} placeholder="Мярка" value={itemForm.unit} onChange={setI('unit')} />
              <select style={field} aria-label="Състояние" value={itemForm.condition} onChange={setI('condition')}>
                {Object.entries(CONDITIONS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
              <input style={field} placeholder="Склад / място" value={itemForm.location} onChange={setI('location')} />
              <input style={field} placeholder="Зачислен на" value={itemForm.assigned_to} onChange={setI('assigned_to')} />
              <textarea style={field} rows={2} placeholder="Бележки" value={itemForm.notes} onChange={setI('notes')} />
              <button type="submit" disabled={busy} style={button}>Запиши</button>
            </form>
          )}
          {!shown.length && <p style={{ color: '#64748b' }}>Няма артикули.</p>}
          {shown.map(i => (
            <div key={i.id} style={card}>
              <b>{i.name}</b>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                {[i.code, CATEGORIES[i.category], i.size, CONDITIONS[i.condition ?? 'new']].filter(Boolean).join(' · ')}
              </div>
              <div style={{ fontSize: 13 }}>{i.assigned_to ? `👤 ${i.assigned_to}` : `📍 ${i.location || 'Склад'}`}{i.notes && ` · ${i.notes}`}</div>
              <div style={{ fontSize: 20, fontWeight: 'bold', color: i.quantity ? '#0f172a' : '#dc2626' }}>{i.quantity} {i.unit}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input aria-label="Количество" style={{ ...field, width: 80 }} type="number" min="1" value={amounts[i.id] ?? '1'} onChange={e => setAmounts(a => ({ ...a, [i.id]: e.target.value }))} />
                <button type="button" disabled={busy} style={button} onClick={() => void move(i, -1)}>➖ Вземи</button>
                <button type="button" disabled={busy} style={grey} onClick={() => void move(i, 1)}>➕ Върни</button>
              </div>
              {canEditItems && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button type="button" style={grey} onClick={() => {
                    setItemId(i.id);
                    setItemForm({
                      code: i.code, name: i.name, category: i.category, size: i.size ?? '', quantity: String(i.quantity), unit: i.unit,
                      condition: i.condition ?? 'new', location: i.location ?? '', assigned_to: i.assigned_to ?? '', notes: i.notes ?? ''
                    });
                    top();
                  }}>✏️ Редакция</button>
                  {canManage && <button type="button" style={danger} onClick={() => {
                    if (window.confirm(`Да се изтрие ли „${i.name}“ заедно с историята му?`)) void change(supabase.from('inventory').delete().eq('id', i.id).select('id'));
                  }}>🗑️ Изтрий</button>}
                </div>
              )}
            </div>
          ))}
        </>
      )}

      {tab === 'vehicles' && (
        <>
          {canManage && (
            <button type="button" style={{ ...button, marginBottom: 12 }} onClick={() => { setVehicleId(null); setVehicleForm(vehicleForm ? null : emptyVehicle); }}>
              {vehicleForm ? '✕ Затвори' : '➕ Нов автомобил'}
            </button>
          )}
          {vehicleForm && (
            <form onSubmit={saveVehicle} style={column}>
              <input required style={field} placeholder="Регистрационен номер" value={vehicleForm.plate} onChange={setV('plate')} />
              <input required style={field} placeholder="Марка и модел" value={vehicleForm.name} onChange={setV('name')} />
              <input style={field} placeholder="Зачислен на" value={vehicleForm.assigned_to} onChange={setV('assigned_to')} />
              <label>Километраж<input style={field} type="number" min="0" value={vehicleForm.mileage_km} onChange={setV('mileage_km')} /></label>
              {DOCS.map(([key, label]) => (
                <label key={key}>{label} – валидност до<input style={field} type="date" value={vehicleForm[key]} onChange={setV(key)} /></label>
              ))}
              <textarea style={field} rows={2} placeholder="Бележки" value={vehicleForm.notes} onChange={setV('notes')} />
              <button type="submit" disabled={busy} style={button}>Запиши</button>
            </form>
          )}
          {!vehicles.length && <p style={{ color: '#64748b' }}>Няма въведени автомобили.</p>}
          {vehicles.map(v => {
            const history = logs.filter(l => l.vehicle_id === v.id);
            const nextService = history.find(l => l.next_service_km)?.next_service_km;
            return (
              <div key={v.id} style={card}>
                <b>{v.plate} · {v.name}</b>
                <div style={{ fontSize: 13 }}>{v.mileage_km.toLocaleString('bg-BG')} км{v.assigned_to && ` · 👤 ${v.assigned_to}`}</div>
                {nextService && (
                  <div style={{ fontSize: 13, color: v.mileage_km >= nextService ? '#dc2626' : '#0f172a' }}>
                    Следващо обслужване: {nextService.toLocaleString('bg-BG')} км
                  </div>
                )}
                {DOCS.map(([key, label]) => (
                  <div key={key} style={{ fontSize: 13, color: docState(v[key]).color }}>{label}: {docState(v[key]).text}</div>
                ))}
                {v.notes && <p style={{ fontSize: 13, margin: '4px 0' }}>{v.notes}</p>}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  <button type="button" style={button} onClick={() => { setLogFor(logFor === v.id ? null : v.id); setLog({ ...emptyLog, mileage_km: String(v.mileage_km) }); }}>
                    {logFor === v.id ? '✕ Затвори' : '📝 Нов запис'}
                  </button>
                  {canManage && (
                    <>
                      <button type="button" style={grey} onClick={() => {
                        setVehicleId(v.id);
                        setVehicleForm({
                          plate: v.plate, name: v.name, assigned_to: v.assigned_to ?? '', mileage_km: String(v.mileage_km),
                          insurance_expiry: v.insurance_expiry ?? '', mot_expiry: v.mot_expiry ?? '', vignette_expiry: v.vignette_expiry ?? '',
                          casco_expiry: v.casco_expiry ?? '', notes: v.notes ?? ''
                        });
                        top();
                      }}>✏️ Редакция</button>
                      <button type="button" style={danger} onClick={() => {
                        if (window.confirm(`Да се изтрие ли ${v.plate} заедно с дневника?`)) void change(supabase.from('vehicles').delete().eq('id', v.id).select('id'));
                      }}>🗑️ Изтрий</button>
                    </>
                  )}
                </div>
                {logFor === v.id && (
                  <form onSubmit={saveLog} style={{ ...column, marginTop: 8, marginBottom: 0 }}>
                    <select style={field} aria-label="Вид запис" value={log.type} onChange={setL('type')}>
                      {Object.entries(LOG_TYPES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                    </select>
                    <label>Километраж<input required style={field} type="number" min="0" value={log.mileage_km} onChange={setL('mileage_km')} /></label>
                    <input required style={field} placeholder="Описание (маршрут, литри, повреда…)" value={log.description} onChange={setL('description')} />
                    <input style={field} type="number" min="0" step="0.01" placeholder="Разход (€)" value={log.cost} onChange={setL('cost')} />
                    <input style={field} type="number" min="0" placeholder="Следващо обслужване при (км)" value={log.next_service_km} onChange={setL('next_service_km')} />
                    <input style={field} placeholder="Изпълнител / шофьор" value={log.performer} onChange={setL('performer')} />
                    <button type="submit" disabled={busy} style={button}>Запиши</button>
                  </form>
                )}
                {history.length > 0 && (
                  <details style={{ marginTop: 8 }}>
                    <summary>Дневник ({history.length})</summary>
                    {history.map(l => (
                      <div key={l.id} style={{ fontSize: 13, borderBottom: '1px solid #e2e8f0', padding: '6px 0' }}>
                        <b>{bgDate(l.log_date)} · {LOG_TYPES[l.type]}</b> · {l.mileage_km.toLocaleString('bg-BG')} км
                        {Number(l.cost) > 0 && ` · ${Number(l.cost).toFixed(2)} €`}
                        <div>{l.description}{l.performer && ` — ${l.performer}`}</div>
                      </div>
                    ))}
                  </details>
                )}
              </div>
            );
          })}
        </>
      )}

      {tab === 'history' && (
        <>
          {!movements.length && <p style={{ color: '#64748b' }}>Няма движения.</p>}
          {movements.map(m => (
            <div key={m.id} style={card}>
              <b style={{ color: m.delta < 0 ? '#b91c1c' : '#16a34a' }}>{m.delta > 0 ? `+${m.delta}` : m.delta}</b> {items.find(i => i.id === m.item_id)?.name ?? m.item_id}
              <div style={{ fontSize: 13, color: '#64748b' }}>
                {new Date(m.created_at).toLocaleString('bg-BG')} · {m.user_email}{m.note && ` · ${m.note}`}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
