import { useEffect, useState } from 'react';
import type { Billboard } from '../types/billboard';
import { supabase } from '../lib/supabase';
import { OfficeReports } from './OfficeReports';

const card = { border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, background: 'white' } as const;

export function ActivityDashboard({ billboards, loggedIn }: { billboards: Billboard[]; loggedIn: boolean }) {
  const [counts, setCounts] = useState<(number | null)[]>([null, null, null]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!loggedIn) return;
    let cancelled = false;
    const now = new Date();
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const month = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const count = () => supabase.from('activities').select('id', { count: 'exact', head: true });
    void Promise.all([
      count().gte('created_at', day),
      count().gte('created_at', month),
      // Отворен отчет: има снимка ПРЕДИ, но няма СЛЕД
      count().not('image_before_url', 'is', null).is('image_after_url', null)
    ]).then(results => {
      if (!cancelled) setCounts(results.map(r => (r.error ? null : r.count)));
    });
    return () => { cancelled = true; };
  }, [loggedIn, version]);

  const kpis: [string, string][] = [['Отчети днес', '#0f172a'], ['Отчети този месец', '#0284c7'], ['Отворени отчети', '#b45309']];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <h2 style={{ flex: 1, margin: 0, color: '#881337', fontSize: 18 }}>📈 Табло и дейности</h2>
        {loggedIn && (
          <button type="button" onClick={() => setVersion(v => v + 1)} aria-label="Обнови"
            style={{ padding: '10px 14px', borderRadius: 8, border: 'none', background: '#334155', color: 'white' }}>↻</button>
        )}
      </div>
      {loggedIn && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
          {kpis.map(([label, color], i) => (
            <div key={label} style={card}>
              <div style={{ fontSize: 12, color: '#64748b' }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 'bold', color }}>{counts[i] ?? '—'}</div>
            </div>
          ))}
        </div>
      )}
      <OfficeReports key={version} billboards={billboards} loggedIn={loggedIn} />
    </div>
  );
}
