type CacheEntry<T> = {
  ts: number;
  data: T;
  version?: string;
};

export function getCache<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as CacheEntry<T>;
  } catch {
    return null;
  }
}

export function setCache<T>(key: string, data: T, version?: string) {
  try {
    const entry: CacheEntry<T> = { ts: Date.now(), data, version };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {}
}

export function isFresh(entry: { ts: number } | null, ttlMs: number) {
  if (!entry) return false;
  return Date.now() - entry.ts < ttlMs;
}