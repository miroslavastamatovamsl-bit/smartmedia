// Последно заредените данни, за да работи приложението без мрежа
const PREFIX = 'sm-';

export interface CachedUser { id: string; email: string; role: string }

export function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeCache(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch { /* пълна или изключена памет: работим без кеш */ }
}

export function clearCache() {
  try {
    Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k));
  } catch { /* няма какво да се чисти */ }
}
