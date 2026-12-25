// Изходяща опашка в IndexedDB: записите на техника чакат тук, докато има мрежа.
// Всеки запис има собствен ключ, така че повторното изпращане не създава дубликати.
import { supabase } from './supabase';
import { uploadPhoto } from './uploadPhoto';

interface Base {
  id: string;
  userId: string;
  createdAt: string;
  label: string;
  error?: string;
}

export interface ReportItem extends Base {
  kind: 'report';
  row: { billboard_id: string; type: string; title: string; description: string; performed_by: string };
  before?: Blob;
  after?: Blob;
  material?: { id: string; quantity: number; note: string };
}

export interface SignalItem extends Base {
  kind: 'signal';
  row: { billboard_id: string; priority: string; notes: string; scheduled_date: string };
}

export interface StatusItem extends Base {
  kind: 'status';
  taskId: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export type OutboxItem = ReportItem | SignalItem | StatusItem;

const run = <T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('smartmedia', 1);
    open.onupgradeneeded = () => { open.result.createObjectStore('outbox', { keyPath: 'id' }); };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('outbox', mode);
      const request = action(tx.objectStore('outbox'));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });

const changed = () => window.dispatchEvent(new Event('outbox-changed'));

export async function listItems(userId: string): Promise<OutboxItem[]> {
  const all = await run<OutboxItem[]>('readonly', store => store.getAll());
  return all.filter(i => i.userId === userId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function saveItem(item: OutboxItem) {
  await run('readwrite', store => store.put(item));
  changed();
}

export async function removeItem(id: string) {
  await run('readwrite', store => store.delete(id));
  changed();
}

// Изпращането и редакциите на чакащ запис се изпълняват един след друг
let chain: Promise<unknown> = Promise.resolve();
const locked = <T>(job: () => Promise<T>): Promise<T> => {
  const next = chain.then(job, job);
  chain = next.catch(() => undefined);
  return next;
};

export const addAfterPhoto = (userId: string, id: string, blob: Blob) => locked(async () => {
  const item = (await listItems(userId)).find(i => i.id === id);
  if (item?.kind !== 'report') return false;
  await saveItem({ ...item, after: blob });
  return true;
});

class Rejected extends Error {}

type Problem = { message?: string; code?: string; statusCode?: string; status?: number };

// Временна грешка (няма мрежа, изтекла сесия, срив на сървъра): опитваме по-късно
const temporary = (problem: Problem) =>
  !navigator.onLine || problem.code === 'PGRST301' || (problem.status ?? 0) >= 500
  || /fetch|network|timeout|load failed|jwt expired/i.test(problem.message ?? '');

const fail = (problem: Problem, text: string) => {
  if (temporary(problem)) throw problem;
  throw new Rejected(text);
};

async function upload(item: ReportItem, name: 'before' | 'after', blob?: Blob) {
  if (!blob) return null;
  try {
    return await uploadPhoto(item.row.billboard_id, name, blob, item.id);
  } catch (problem) {
    fail(problem as Problem, 'Снимката не беше приета от сървъра.');
    return null;
  }
}

async function send(item: OutboxItem) {
  if (item.kind === 'signal') {
    const { error } = await supabase.from('maintenance_tasks')
      .insert([{ ...item.row, id: item.id, type: 'repair' }]);
    if (error && error.code !== '23505') fail(error, 'Сигналът не беше приет.');
    return;
  }
  if (item.kind === 'status') {
    const { data, error } = await supabase.from('maintenance_tasks')
      .update({ status: item.status, tech_id: item.userId }).eq('id', item.taskId).select('id');
    if (error) fail(error, 'Статусът не беше приет.');
    else if (!data.length) throw new Rejected('Задачата вече е изтрита или поета от друг.');
    return;
  }
  const before = await upload(item, 'before', item.before);
  const after = await upload(item, 'after', item.after);
  const { error } = await supabase.from('activities').insert([{
    ...item.row, id: item.id, created_at: item.createdAt, image_before_url: before, image_after_url: after
  }]);
  if (error && error.code !== '23505') fail(error, 'Отчетът не беше приет. Проверете дали обектът още съществува.');
  // Отчетът вече е записан при прекъснат опит, а снимката СЛЕД е добавена после
  if (error && after) {
    const { error: updateError } = await supabase.from('activities')
      .update({ image_after_url: after }).eq('id', item.id).is('image_after_url', null);
    if (updateError) fail(updateError, 'Снимката СЛЕД не беше записана.');
  }
  if (item.material) {
    const { error: stockError } = await supabase.rpc('move_inventory_once', {
      p_item: item.material.id, p_delta: -item.material.quantity, p_note: item.material.note, p_ref: item.id
    });
    if (stockError) fail(stockError, 'Отчетът е записан, но материалът НЕ е изписан. Проверете наличността.');
  }
}

export const flush = (userId: string) => locked(async () => {
  if (!navigator.onLine) return;
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== userId) return;
  let sent = 0;
  for (const item of await listItems(userId)) {
    if (item.error) continue;
    try {
      await send(item);
      await removeItem(item.id);
      sent++;
    } catch (problem) {
      if (!(problem instanceof Rejected)) break;
      await saveItem({ ...item, error: problem.message });
    }
  }
  if (sent) window.dispatchEvent(new Event('outbox-synced'));
});
