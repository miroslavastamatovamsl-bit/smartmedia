import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/company';
import { box, field, link, main } from './authStyles';

type Mode = 'login' | 'register' | 'forgot';

// Адресът, към който водят връзките от писмата
const appUrl = () => window.location.origin + import.meta.env.BASE_URL;

const problemText = (code: string | undefined, fallback: string) =>
  code === 'signup_disabled' ? `Регистрацията още не е отворена. Свържете се с нас на ${COMPANY.phone}.`
    : code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' ? 'Твърде много опити. Опитайте отново по-късно.'
      : code === 'email_address_not_authorized' ? `В момента не можем да изпратим писмо до този адрес. Свържете се с нас на ${COMPANY.phone}.`
        : code === 'weak_password' ? 'Паролата е твърде слаба. Изберете по-дълга.'
          : fallback;

export function SignInForms({ onGuest, notice }: { onGuest: () => void; notice: string }) {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState(notice);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const open = (next: Mode) => {
    setMode(next);
    setError('');
    setInfo('');
    setPassword('');
    setRepeat('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (mode === 'register' && password !== repeat) return setError('Двете пароли не съвпадат.');
    setBusy(true);
    const address = email.trim();
    if (mode === 'login') {
      const { error: problem } = await supabase.auth.signInWithPassword({ email: address, password });
      if (problem) setError(problem.code === 'email_not_confirmed'
        ? 'Имейлът още не е потвърден. Отворете връзката в писмото, което получихте.'
        : 'Неуспешен вход. Проверете имейла, паролата и връзката.');
      setPassword('');
    } else if (mode === 'register') {
      const { error: problem } = await supabase.auth.signUp({
        email: address, password,
        options: { emailRedirectTo: appUrl(), data: { company_name: name.trim().slice(0, 200), phone: phone.trim().slice(0, 50) } }
      });
      if (problem) setError(problemText(problem.code, 'Регистрацията не беше успешна. Проверете данните и връзката.'));
      else {
        open('login');
        setInfo(`Проверете пощата на ${address} (и папка „Спам“) и потвърдете от връзката в писмото. Ако вече имате акаунт, използвайте „Забравена парола“.`);
      }
    } else {
      const { error: problem } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: appUrl() });
      if (problem) setError(problemText(problem.code, 'Писмото не беше изпратено. Проверете връзката.'));
      else setInfo('Ако има акаунт с този имейл, ще получите писмо с връзка за нова парола.');
    }
    setBusy(false);
  };

  return (
    <form style={box} onSubmit={submit}>
      <h2 style={{ marginTop: 0, color: '#881337' }}>SmartMedia ERP</h2>
      {mode === 'register' && <b style={{ display: 'block', marginBottom: 10 }}>Регистрация за клиенти (наематели)</b>}
      {mode === 'forgot' && <b style={{ display: 'block', marginBottom: 10 }}>Забравена парола</b>}
      {mode === 'register' && (
        <>
          <input style={field} autoComplete="organization" placeholder="Фирма или име" value={name} maxLength={200} onChange={e => setName(e.target.value)} required />
          <input style={field} type="tel" autoComplete="tel" placeholder="Телефон" value={phone} maxLength={50} onChange={e => setPhone(e.target.value)} required />
        </>
      )}
      <input style={field} type="email" autoComplete="username" placeholder="Имейл" value={email} onChange={e => setEmail(e.target.value)} required />
      {mode !== 'forgot' && (
        <input style={field} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          placeholder={mode === 'login' ? 'Парола' : 'Парола (поне 8 знака)'} minLength={mode === 'register' ? 8 : undefined}
          value={password} onChange={e => setPassword(e.target.value)} required />
      )}
      {mode === 'register' && (
        <>
          <input style={field} type="password" autoComplete="new-password" placeholder="Повторете паролата" value={repeat} onChange={e => setRepeat(e.target.value)} required />
          <label style={{ display: 'block', fontSize: 13, marginBottom: 10 }}>
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} required />{' '}
            Съгласен/на съм {COMPANY.legalName} да обработва посочените данни за създаване на акаунт и обслужване на наемите ми. Мога да поискам изтриване на {COMPANY.email}.
          </label>
        </>
      )}
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      {info && <p style={{ color: '#15803d' }}>{info}</p>}
      <button style={main} type="submit" disabled={busy}>
        {busy ? 'Изчакайте…' : mode === 'login' ? 'Вход' : mode === 'register' ? 'Регистрирай ме' : 'Изпрати ми връзка'}
      </button>
      {mode === 'login' ? (
        <>
          <button style={field} type="button" onClick={() => open('register')}>Нямате акаунт? Регистрация за клиенти</button>
          <button style={field} type="button" onClick={onGuest}>Разгледай без вход</button>
          <button style={link} type="button" onClick={() => open('forgot')}>Забравена парола?</button>
        </>
      ) : (
        <button style={link} type="button" onClick={() => open('login')}>← Към входа</button>
      )}
    </form>
  );
}

export function NewPasswordForm({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== repeat) return setError('Двете пароли не съвпадат.');
    setBusy(true);
    setError('');
    const { error: problem } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (problem) return setError(problem.code === 'same_password'
      ? 'Новата парола трябва да е различна от старата.'
      : problemText(problem.code, 'Паролата не беше сменена. Проверете връзката.'));
    window.alert('Паролата е сменена.');
    onDone();
  };

  return (
    <form style={box} onSubmit={submit}>
      <h2 style={{ marginTop: 0, color: '#881337' }}>Нова парола</h2>
      <input style={field} type="password" autoComplete="new-password" placeholder="Нова парола (поне 8 знака)" minLength={8} value={password} onChange={e => setPassword(e.target.value)} required />
      <input style={field} type="password" autoComplete="new-password" placeholder="Повторете паролата" value={repeat} onChange={e => setRepeat(e.target.value)} required />
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      <button style={main} type="submit" disabled={busy}>{busy ? 'Запис…' : 'Запази паролата'}</button>
      <button style={link} type="button" onClick={onDone}>Отказ</button>
    </form>
  );
}
