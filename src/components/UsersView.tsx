import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import type { AppRole } from './AuthGate';

interface Account {
  id: string;
  email: string;
  role: AppRole;
  company_name: string | null;
  phone: string | null;
  confirmed: boolean;
}

interface ContractLink {
  id: string;
  contract_number: string;
  client_name: string;
  client_user_id: string | null;
}

const ROLES: Record<AppRole, string> = {
  client: 'Клиент', office_manager: 'Офис мениджър', designer: 'Дизайнер', technician: 'Техник', admin: 'Администратор'
};

const field = { padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;
const button = { padding: '10px 12px', borderRadius: 8, border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', cursor: 'pointer' } as const;

const randomPassword = () => {
  const abc = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint32Array(14)), n => abc[n % abc.length]).join('');
};

export function UsersView({ userId }: { userId: string }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contracts, setContracts] = useState<ContractLink[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AppRole>('office_manager');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [users, list] = await Promise.all([
      supabase.rpc('admin_list_users'),
      supabase.from('contracts').select('id, contract_number, client_name, client_user_id').neq('status', 'cancelled').order('contract_number')
    ]);
    if (users.error || list.error) setError('Потребителите не могат да се заредят.');
    setAccounts((users.data ?? []) as Account[]);
    setContracts((list.data ?? []) as ContractLink[]);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    const address = email.trim().toLowerCase();
    const { error: problem } = await supabase.functions.invoke('create-staff', { body: { email: address, password, role } });
    setBusy(false);
    if (problem) {
      const status = (problem as { context?: { status?: number } }).context?.status;
      return setError(status === 409 ? 'Вече има акаунт с този имейл. Сменете ролята му от списъка по-долу.' : 'Акаунтът не беше създаден.');
    }
    setInfo(`Създаден: ${address}. Предайте временната парола „${password}“ лично и помолете да я смени с бутона 🔑.`);
    setEmail('');
    setPassword('');
    await load();
  };

  const setAccountRole = async (account: Account, next: AppRole) => {
    if (!window.confirm(`Ролята на ${account.email} да стане „${ROLES[next]}“?`)) return;
    const { error: problem } = await supabase.rpc('admin_set_role', { p_user: account.id, p_role: next });
    setError(!problem ? '' : problem.message.includes('unconfirmed')
      ? 'Имейлът не е потвърден. Служебна роля се дава само на потвърден акаунт.'
      : 'Ролята не беше сменена.');
    await load();
  };

  const link = async (contractId: string, clientId: string | null) => {
    const { data, error: problem } = await supabase.from('contracts').update({ client_user_id: clientId }).eq('id', contractId).select('id');
    setError(!problem && data?.length ? '' : 'Договорът не беше свързан.');
    await load();
  };

  const needle = search.trim().toLowerCase();
  const shown = accounts.filter(a => !needle || `${a.email} ${a.company_name ?? ''} ${a.phone ?? ''}`.toLowerCase().includes(needle));
  const free = contracts.filter(c => !c.client_user_id);

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <h2 style={{ color: '#881337' }}>👥 Потребители и достъп</h2>

      <form onSubmit={create} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <b>Нов служебен акаунт</b>
        <input required style={field} type="email" autoComplete="off" placeholder="Имейл на служителя" value={email} onChange={e => setEmail(e.target.value)} />
        <select style={field} value={role} onChange={e => setRole(e.target.value as AppRole)}>
          {(['office_manager', 'designer', 'technician'] as const).map(r => <option key={r} value={r}>{ROLES[r]}</option>)}
        </select>
        <div style={{ display: 'flex', gap: 8 }}>
          <input required style={field} autoComplete="off" minLength={10} maxLength={72} placeholder="Временна парола (поне 10 знака)" value={password} onChange={e => setPassword(e.target.value)} />
          <button type="button" style={button} onClick={() => setPassword(randomPassword())}>Генерирай</button>
        </div>
        <button type="submit" style={button} disabled={busy}>{busy ? 'Създаване…' : 'Създай акаунт'}</button>
      </form>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      {info && <p style={{ color: '#15803d', overflowWrap: 'anywhere' }}>{info}</p>}

      <input style={{ ...field, marginBottom: 12 }} placeholder="Търсене по имейл, фирма или телефон" value={search} onChange={e => setSearch(e.target.value)} />
      {shown.map(a => (
        <div key={a.id} style={card}>
          <b style={{ overflowWrap: 'anywhere' }}>{a.email}</b>
          <div>{[a.company_name, a.phone].filter(Boolean).join(' · ')}</div>
          <div style={{ fontSize: 13, color: a.confirmed ? '#15803d' : '#92400e' }}>{a.confirmed ? '✅ Потвърден имейл' : '⏳ Непотвърден имейл'}</div>
          <select style={{ ...field, marginTop: 6 }} value={a.role} disabled={a.id === userId}
            onChange={e => void setAccountRole(a, e.target.value as AppRole)}>
            {Object.entries(ROLES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          {a.role === 'client' && (
            <div style={{ marginTop: 8 }}>
              {contracts.filter(c => c.client_user_id === a.id).map(c => (
                <div key={c.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ flex: 1 }}>📄 {c.contract_number} · {c.client_name}</span>
                  <button type="button" style={{ ...button, background: 'white', color: '#b91c1c', border: '1px solid #b91c1c' }} onClick={() => void link(c.id, null)}>Откачи</button>
                </div>
              ))}
              <select style={field} value="" disabled={!free.length} onChange={e => {
                const chosen = free.find(c => c.id === e.target.value);
                if (chosen && window.confirm(`${a.email} да вижда договор ${chosen.contract_number} (${chosen.client_name})?`)) void link(chosen.id, a.id);
              }}>
                <option value="">{free.length ? '➕ Свържи договор…' : 'Няма несвързани договори'}</option>
                {free.map(c => <option key={c.id} value={c.id}>{c.contract_number} · {c.client_name}</option>)}
              </select>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
