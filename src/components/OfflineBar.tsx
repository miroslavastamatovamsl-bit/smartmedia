import { useCallback, useEffect, useState } from 'react';
import { addAfterPhoto, flush, listItems, removeItem, saveItem, type OutboxItem } from '../lib/outbox';
import { PhotoField, type Photo } from './PhotoField';

const button = { padding: '10px 12px', borderRadius: 8, border: '1px solid #92400e', background: 'white', color: '#92400e', fontWeight: 'bold' } as const;

// Лента за състоянието на мрежата и чакащите записи; тя и задейства изпращането
export function OfflineBar({ userId }: { userId: string }) {
  const [online, setOnline] = useState(navigator.onLine);
  const [items, setItems] = useState<OutboxItem[]>([]);
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState<{ id: string; photo: Photo | null } | null>(null);
  const [message, setMessage] = useState('');

  const refresh = useCallback(() => {
    listItems(userId).then(setItems).catch(() => setMessage('Паметта за офлайн записи не е достъпна.'));
  }, [userId]);

  useEffect(() => {
    const send = () => { setOnline(navigator.onLine); void flush(userId).catch(() => undefined); };
    const offline = () => setOnline(false);
    const visible = () => { if (document.visibilityState === 'visible') send(); };
    window.addEventListener('online', send);
    window.addEventListener('offline', offline);
    window.addEventListener('outbox-changed', refresh);
    document.addEventListener('visibilitychange', visible);
    const timer = window.setInterval(send, 60000);
    refresh();
    send();
    return () => {
      window.removeEventListener('online', send);
      window.removeEventListener('offline', offline);
      window.removeEventListener('outbox-changed', refresh);
      document.removeEventListener('visibilitychange', visible);
      window.clearInterval(timer);
    };
  }, [userId, refresh]);

  if (online && !items.length && !message) return null;

  const retry = async (item?: OutboxItem) => {
    if (item?.error) await saveItem({ ...item, error: undefined });
    await flush(userId).catch(() => undefined);
  };

  const attach = async () => {
    if (!adding?.photo) return;
    const ok = await addAfterPhoto(userId, adding.id, adding.photo.blob);
    setMessage(ok ? '' : 'Отчетът вече е изпратен. Добавете снимката от историята на обекта.');
    setAdding(null);
    await retry();
  };

  const remove = async (item: OutboxItem) => {
    if (window.confirm(`Да се изтрие ли чакащият запис „${item.label}“? Той няма да бъде изпратен.`)) await removeItem(item.id);
  };

  return (
    <div style={{ position: 'sticky', top: 62, zIndex: 1500, maxHeight: '70vh', overflowY: 'auto', background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 10, padding: 10, marginBottom: 12, color: '#92400e' }}>
      <button type="button" onClick={() => setOpen(o => !o)}
        style={{ background: 'none', border: 'none', padding: 4, width: '100%', textAlign: 'left', fontWeight: 'bold', color: '#92400e', fontSize: 14 }}>
        {online ? '' : '📴 Без мрежа · '}⏳ Чакащи записи: {items.length}
        {items.some(i => i.error) && ' · ⚠️ има грешка'} {open ? '▲' : '▼'}
      </button>
      {message && <p style={{ margin: '6px 0', fontSize: 13 }}>{message}</p>}
      {open && items.map(item => (
        <div key={item.id} style={{ background: 'white', borderRadius: 8, padding: 10, marginTop: 8 }}>
          <b>{item.label}</b>
          <div style={{ fontSize: 12 }}>{new Date(item.createdAt).toLocaleString('bg-BG')}</div>
          {item.error && <p style={{ color: '#b91c1c', fontSize: 13, margin: '4px 0' }}>{item.error}</p>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
            {item.kind === 'report' && !item.after && !item.error && adding?.id !== item.id && (
              <button type="button" style={button} onClick={() => setAdding({ id: item.id, photo: null })}>📸 Добави СЛЕД</button>
            )}
            {online && <button type="button" style={button} onClick={() => void retry(item)}>↻ Изпрати</button>}
            <button type="button" style={{ ...button, color: '#b91c1c', borderColor: '#b91c1c' }} onClick={() => void remove(item)}>🗑️ Изтрий</button>
          </div>
          {adding?.id === item.id && (
            <div style={{ marginTop: 8 }}>
              <PhotoField label="Снимка СЛЕД" photo={adding.photo} onChange={photo => setAdding({ id: item.id, photo })} />
              <button type="button" disabled={!adding.photo} style={{ ...button, width: '100%', marginTop: 8 }} onClick={() => void attach()}>Запази снимката</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
