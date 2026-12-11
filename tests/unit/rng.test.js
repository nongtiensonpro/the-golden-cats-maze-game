import { describe, expect, it } from 'vitest';
import { createRng, seedToInt } from '../../src/core/rng.js';

describe('rng', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng('lumen');
    const b = createRng('lumen');
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('differs across seeds', () => {
    const a = createRng('lumen');
    const b = createRng('other');
    expect(a.next()).not.toBe(b.next());
  });

  it('stays in [0, 1) and int() in range', () => {
    const rng = createRng(42);
    for (let index = 0; index < 1000; index += 1) {
      const value = rng.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
      const n = rng.int(7);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(7);
    }
  });

  it('shuffles without losing items', () => {
    const rng = createRng(7);
    const items = [1, 2, 3, 4, 5];
    const shuffled = rng.shuffle(items);
    expect(shuffled.toSorted((a, b) => a - b)).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  it('hashes strings to unsigned 32-bit ints', () => {
    for (const text of ['', 'a', 'lumen-2026-12-09']) {
      const h = seedToInt(text);
      expect(Number.isSafeInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(2 ** 32);
    }
  });
});
