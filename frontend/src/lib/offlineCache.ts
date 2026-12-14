export interface OfflineSnapshot<T> {
  items: T;
  updatedAt: string;
}

const PREFIX = 'dp_offline_v1_';

export function saveOfflineSnapshot<T>(key: string, items: T): OfflineSnapshot<T> {
  const snapshot: OfflineSnapshot<T> = {
    items,
    updatedAt: new Date().toISOString(),
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(snapshot));
    }
  } catch {
    // Storage quota full or unavailable
  }
  return snapshot;
}

export function readOfflineSnapshot<T>(key: string): OfflineSnapshot<T> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(`${PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineSnapshot<T>;
    if (!parsed || typeof parsed.updatedAt !== 'string' || !('items' in parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function formatOfflineTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Not yet synced';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
