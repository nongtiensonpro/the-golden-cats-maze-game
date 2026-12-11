import { describe, expect, it } from 'vitest';
import { createClock } from '../../src/core/clock.js';

describe('clock', () => {
  it('returns 0 on the first tick and clamps long deltas', () => {
    const clock = createClock();
    expect(clock.tick(1000)).toBe(0);
    expect(clock.tick(1016)).toBeGreaterThan(0.015);
    expect(clock.tick(1016)).toBeLessThan(0.017);
    const clamped = clock.tick(60_000);
    expect(clamped).toBeGreaterThan(0.049);
    expect(clamped).toBeLessThanOrEqual(0.05);
  });

  it('never returns a negative delta', () => {
    const clock = createClock();
    clock.tick(1000);
    expect(clock.tick(900)).toBe(0);
  });
});
