import { describe, expect, it } from 'vitest';
import {
  MAX_LAMP_RADIUS,
  MIN_LAMP_RADIUS,
  OIL_DRAIN_PER_SECOND,
  RUN_OIL_COST,
  lampRadius,
  oilDrain,
  scoreFor,
  starsFor,
} from '../../src/sim/rules.js';

describe('rules', () => {
  it('scales the lamp from a stub to full brightness', () => {
    expect(lampRadius(0)).toBeCloseTo(MIN_LAMP_RADIUS, 5);
    expect(lampRadius(100)).toBeCloseTo(MAX_LAMP_RADIUS, 5);
    const half = lampRadius(50);
    expect(half).toBeGreaterThan(MIN_LAMP_RADIUS);
    expect(half).toBeLessThan(MAX_LAMP_RADIUS);
    // Diminishing returns: the first half of the tank is worth more than the last.
    expect(half - MIN_LAMP_RADIUS).toBeGreaterThan(MAX_LAMP_RADIUS - half);
  });

  it('clamps oil outside 0..100', () => {
    expect(lampRadius(-20)).toBe(lampRadius(0));
    expect(lampRadius(250)).toBe(lampRadius(100));
  });

  it('burns more oil while running', () => {
    expect(oilDrain(1, false)).toBeCloseTo(OIL_DRAIN_PER_SECOND, 5);
    expect(oilDrain(1, true)).toBeCloseTo(OIL_DRAIN_PER_SECOND * RUN_OIL_COST, 5);
    expect(oilDrain(0.5, true)).toBeLessThan(oilDrain(1, true));
  });

  it('awards stars by par time and exploration', () => {
    expect(starsFor({ seconds: 40, parTime: 60, exploredRatio: 0.5 })).toBe(3);
    expect(starsFor({ seconds: 90, parTime: 60, exploredRatio: 0.5 })).toBe(2);
    expect(starsFor({ seconds: 200, parTime: 60, exploredRatio: 0.2 })).toBe(1);
    expect(starsFor({ seconds: 200, parTime: 60, exploredRatio: 0.95 })).toBe(2);
  });

  it('scores deterministically and never negatively', () => {
    const fast = scoreFor({ seconds: 30, steps: 100, crystals: 3, exploredRatio: 0.8 });
    const slow = scoreFor({ seconds: 200, steps: 900, crystals: 3, exploredRatio: 0.8 });
    expect(fast).toBeGreaterThan(slow);
    expect(
      scoreFor({ seconds: 9999, steps: 9999, crystals: 0, exploredRatio: 0 }),
    ).toBeGreaterThanOrEqual(0);
  });
});
