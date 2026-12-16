import { describe, it, expect } from 'vitest';
import {
  STORAGE_KEYS,
  readVersioned,
  writeVersioned,
  isValidEventRecord
} from '../src/core/storage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

describe('Storage Abstraction & Corruption Recovery', () => {
  it('9. Recovers safely when localStorage contains corrupted JSON', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEYS.EVENTS, '{not-valid-json');

    const fallback = [{ id: 'EVT-1', rawTime: 1000, event: 'Safe', source: 'System', status: 'Normal' }];
    const result = readVersioned(
      STORAGE_KEYS.EVENTS,
      (p) => Array.isArray(p) && p.every(isValidEventRecord),
      fallback,
      storage
    );

    expect(result.recovered).toBe(true);
    expect(result.data).toEqual(fallback);
  });

  it('Recovers safely when schema version mismatches', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify({ version: 99, payload: [] }));

    const result = readVersioned(STORAGE_KEYS.EVENTS, Array.isArray, ['fallback'], storage);
    expect(result.recovered).toBe(true);
    expect(result.data).toEqual(['fallback']);
  });

  it('Persists and reads back valid versioned payloads', () => {
    const storage = createMemoryStorage();
    const events = [{ id: 'EVT-1', rawTime: 12345, event: 'Test', source: 'System', status: 'Normal' }];
    const writeRes = writeVersioned(STORAGE_KEYS.EVENTS, events, storage);
    expect(writeRes.ok).toBe(true);

    const readRes = readVersioned(
      STORAGE_KEYS.EVENTS,
      (p) => Array.isArray(p) && p.every(isValidEventRecord),
      [],
      storage
    );
    expect(readRes.recovered).toBe(false);
    expect(readRes.data).toEqual(events);
  });
});
