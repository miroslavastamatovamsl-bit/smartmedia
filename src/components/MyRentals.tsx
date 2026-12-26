import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/company';

interface Rental {
  contract_number: string;
  start_date: string;
  end_date: string;
  monthly_amount: number;
  billboard_codes: string[];
  status: string;
  artwork_status: string;
}

const STATUS: Record<string, string> = { sent: '✍️ Изпратен за подпис', signed: '🟢 Подписан' };
const ARTWORK: Record<string, string> = {
  pending_file: '🟡 Очакваме файл с визията', in_print: '🔵 В печатница',
  ready_for_mount: '🟠 В график за монтаж', completed: '🟢 Монтиран'
};

const bgDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');
const card = { border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 12, background: 'white' } as const;

// Наемател вижда само договорите, които офисът е свързал с акаунта му
export function MyRentals() {
  const [rentals, setRentals] = useState<Rental[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.rpc('my_rentals').then(({ data, error: problem }) => {
      if (problem) setError('Наемите не могат да се заредят. Проверете връзката.');
      else setRentals((data ?? []) as Rental[]);
    });
  }, []);

  return (
    <div style={card}>
      <h2 style={{ marginTop: 0, color: '#881337' }}>🔑 Моите наеми</h2>
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      {!error && !rentals && <p>Зареждане…</p>}
      {rentals?.length === 0 && (
        <p>Още няма договори, свързани с този акаунт. Ако вече наемате обект, обадете се на {COMPANY.phone}, за да го свържем.</p>
      )}
      {rentals?.map(r => (
        <div key={r.contract_number} style={{ borderTop: '1px solid #e2e8f0', padding: '8px 0' }}>
          <b>{r.billboard_codes.join(', ')}</b> · {STATUS[r.status] ?? r.status}
          <div>Договор № {r.contract_number}: {bgDate(r.start_date)} – {bgDate(r.end_date)} г.</div>
          <div>{Number(r.monthly_amount).toFixed(2)} € на месец без ДДС · {ARTWORK[r.artwork_status] ?? r.artwork_status}</div>
        </div>
      ))}
    </div>
  );
}
