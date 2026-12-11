/**
 * Seeded PRNG (mulberry32). Determinism is a hard rule: sim code must never call
 * Math.random, so every run can be replayed from its seed.
 */

/**
 * Hash a human-readable seed ("lumen-2026-12-09") into a 32-bit integer.
 *
 * @param {string} text
 * @returns {number}
 */
export function seedToInt(text) {
  let hash = 2166136261;
  for (const char of text) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Creates a deterministic random number generator.
 *
 * @param {number|string} seed
 * @returns {{next: () => number, int: (maxExclusive: number) => number, pick: <T>(items: T[]) => T, shuffle: <T>(items: T[]) => T[]}}
 */
export function createRng(seed) {
  let state = typeof seed === 'string' ? seedToInt(seed) : seed >>> 0;

  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(maxExclusive) {
    return Math.floor(next() * maxExclusive);
  }

  function pick(items) {
    return items[int(items.length)];
  }

  function shuffle(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swapWith = int(index + 1);
      const temporary = copy[index];
      copy[index] = copy[swapWith];
      copy[swapWith] = temporary;
    }
    return copy;
  }

  return { next, int, pick, shuffle };
}
