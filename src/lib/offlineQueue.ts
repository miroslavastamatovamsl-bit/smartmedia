import { supabase } from './supabase';

export interface PendingAction {
  id: string;
  table: string;
  data: any;
  timestamp: number;
}

const STORAGE_KEY = 'smartmedia_offline_outbox';

export function getOfflineQueue(): PendingAction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addToOfflineQueue(table: string, data: any) {
  const queue = getOfflineQueue();
  queue.push({ id: `action-${Date.now()}`, table, data, timestamp: Date.now() });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {}
}

export async function syncOfflineQueue() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  const queue = getOfflineQueue();
  if (queue.length === 0) return;

  const remaining: PendingAction[] = [];

  for (const action of queue) {
    try {
      if (action.data && action.data.id && action.data.status) {
        const { error } = await supabase.from(action.table).update({ status: action.data.status }).eq('id', action.data.id);
        if (error) remaining.push(action);
      } else {
        const { error } = await supabase.from(action.table).insert([action.data]);
        if (error) remaining.push(action);
      }
    } catch {
      remaining.push(action);
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  } catch {}
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', syncOfflineQueue);
}
