import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStorage } from '../../src/platform/storage.js';

function fakeLocalStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('storage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', fakeLocalStorage());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('round-trips JSON values', () => {
    const storage = createStorage();
    storage.write('save', { level: 2, stars: [1, 3] });
    expect(storage.read('save', null)).toEqual({ level: 2, stars: [1, 3] });
  });

  it('returns fallback for missing or corrupt entries', () => {
    const storage = createStorage();
    expect(storage.read('missing', 42)).toBe(42);
    localStorage.setItem('lumen:bad', '{not json');
    expect(storage.read('bad', 'fallback')).toBe('fallback');
  });

  it('falls back to memory when localStorage throws', () => {
    vi.stubGlobal('localStorage', {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
      removeItem() {
        throw new Error('blocked');
      },
    });
    const storage = createStorage();
    storage.write('k', { ok: true });
    expect(storage.read('k', null)).toEqual({ ok: true });
  });
});
