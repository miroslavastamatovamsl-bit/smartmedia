import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { clearCache, readCache, writeCache, type CachedUser } from '../lib/cache';
import { listItems } from '../lib/outbox';

export type AppRole = 'client' | 'admin' | 'designer' | 'technician' | 'office_manager';

export interface AppUser {
  id: string;
  role: AppRole | null; // null = разглеждане без вход
  email: string;
  exit: () => void;
}

const box = { maxWidth: 360, margin: '48px auto', padding: 20, background: 'white', color: '#0f172a', borderRadius: 12, fontFamily: 'sans-serif' } as const;
const field = { display: 'block', width: '100%', boxSizing: 'border-box', padding: 12, marginBottom: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16 } as const;
const main = { ...field, background: '#881337', color: 'white', border: 'none', fontWeight: 'bold' } as const;

export function AuthGate({ children }: { children: (user: AppUser) => ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [guest, setGuest] = useState(false);
  // Запомненият потребител позволява работа без мрежа
  const [cached, setCached] = useState(() => readCache<CachedUser>('user'));
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [profile, setProfile] = useState<{ id: string; role: AppRole } | null>(
    () => (cached ? { id: cached.id, role: cached.role as AppRole } : null));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error: problem }) => {
      if (problem?.name === 'AuthRetryableFetchError') setOffline(true);
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_OUT') {
        clearCache();
        setCached(null);
      }
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;

  const userEmail = session?.user.email ?? '';

  useEffect(() => {
    if (!userId) return;
    supabase.from('profiles').select('role').eq('id', userId).single().then(({ data }) => {
      if (data) {
        const next = { id: userId, email: userEmail, role: data.role as AppRole };
        setProfile(next);
        setCached(next);
        writeCache('user', next);
      } else setError('Профилът не може да се зареди. Проверете връзката.');
    });
  }, [userId, userEmail]);

  const signOut = async () => {
    const id = userId ?? cached?.id;
    const waiting = id ? await listItems(id).catch(() => []) : [];
    if (waiting.length && !window.confirm(`Има ${waiting.length} неизпратени записа. Те ще останат в телефона до следващия ви вход. Изход?`)) return;
    setError('');
    setProfile(null);
    setCached(null);
    clearCache();
    void supabase.auth.signOut({ scope: 'local' });
  };

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (authError) setError('Неуспешен вход. Проверете имейла, паролата и връзката.');
    setPassword('');
    setBusy(false);
  };

  if (guest) return <>{children({ id: '', role: null, email: '', exit: () => setGuest(false) })}</>;
  if (!session && offline && cached) {
    return <>{children({ id: cached.id, role: cached.role as AppRole, email: cached.email, exit: () => void signOut() })}</>;
  }

  if (!ready) return <div style={box}>Зареждане…</div>;

  if (session) {
    if (profile?.id === userId && profile) {
      return <>{children({ id: profile.id, role: profile.role, email: userEmail, exit: () => void signOut() })}</>;
    }
    return (
      <div style={box}>
        <p>{error || 'Зареждане на профила…'}</p>
        <button style={main} onClick={() => void signOut()}>Изход</button>
      </div>
    );
  }

  return (
    <form style={box} onSubmit={login}>
      <h2 style={{ marginTop: 0, color: '#881337' }}>SmartMedia ERP</h2>
      <input style={field} type="email" autoComplete="username" placeholder="Имейл" value={email} onChange={e => setEmail(e.target.value)} required />
      <input style={field} type="password" autoComplete="current-password" placeholder="Парола" value={password} onChange={e => setPassword(e.target.value)} required />
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      <button style={main} type="submit" disabled={busy}>{busy ? 'Влизане…' : 'Вход'}</button>
      <button style={field} type="button" onClick={() => setGuest(true)}>Разгледай без вход</button>
    </form>
  );
}
