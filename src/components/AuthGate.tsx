import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { linkError, recoveryLink, supabase } from '../lib/supabase';
import { NewPasswordForm, SignInForms } from './AuthForms';
import { box, main } from './authStyles';
import { clearCache, readCache, writeCache, type CachedUser } from '../lib/cache';
import { listItems } from '../lib/outbox';

export type AppRole = 'client' | 'admin' | 'designer' | 'technician' | 'office_manager';

export interface AppUser {
  id: string;
  role: AppRole | null; // null = разглеждане без вход
  email: string;
  exit: () => void;
  changePassword: () => void;
}


export function AuthGate({ children }: { children: (user: AppUser) => ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [guest, setGuest] = useState(false);
  // Запомненият потребител позволява работа без мрежа
  const [cached, setCached] = useState(() => readCache<CachedUser>('user'));
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [profile, setProfile] = useState<{ id: string; role: AppRole } | null>(
    () => (cached ? { id: cached.id, role: cached.role as AppRole } : null));
  const [error, setError] = useState('');
  const [newPassword, setNewPassword] = useState(recoveryLink);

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
      if (event === 'PASSWORD_RECOVERY') setNewPassword(true);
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

  const changePassword = () => setNewPassword(true);

  if (guest) return <>{children({ id: '', role: null, email: '', exit: () => setGuest(false), changePassword })}</>;
  if (!session && offline && cached) {
    return <>{children({ id: cached.id, role: cached.role as AppRole, email: cached.email, exit: () => void signOut(), changePassword })}</>;
  }

  if (!ready) return <div style={box}>Зареждане…</div>;

  if (session) {
    if (newPassword) return <NewPasswordForm onDone={() => setNewPassword(false)} />;
    if (profile?.id === userId && profile) {
      return <>{children({ id: profile.id, role: profile.role, email: userEmail, exit: () => void signOut(), changePassword })}</>;
    }
    return (
      <div style={box}>
        <p>{error || 'Зареждане на профила…'}</p>
        <button style={main} onClick={() => void signOut()}>Изход</button>
      </div>
    );
  }

  return <SignInForms onGuest={() => setGuest(true)}
    notice={linkError ? 'Връзката от писмото е изтекла или вече е използвана. Влезте или поискайте нова.' : ''} />;
}
