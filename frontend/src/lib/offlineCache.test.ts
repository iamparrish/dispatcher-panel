import { describe, it, expect, beforeEach } from 'vitest';
import { formatOfflineTimestamp, readOfflineSnapshot, saveOfflineSnapshot } from './offlineCache';

describe('offlineCache helpers', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    (globalThis as any).window = {
      localStorage: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
      },
    };
  });

  it('Saves and restores an offline snapshot with updatedAt timestamp', () => {
    const saved = saveOfflineSnapshot('contacts', [{ phonePrimary: '112' }]);
    expect(saved.items.length).toBe(1);
    expect(typeof saved.updatedAt).toBe('string');

    const loaded = readOfflineSnapshot<Array<{ phonePrimary: string }>>('contacts');
    expect(loaded).not.toBeNull();
    expect(loaded?.items[0].phonePrimary).toBe('112');
    expect(formatOfflineTimestamp(loaded?.updatedAt)).not.toBe('Not yet synced');
  });

  it('Returns friendly fallback for missing timestamps', () => {
    expect(formatOfflineTimestamp(null)).toBe('Not yet synced');
  });
});
