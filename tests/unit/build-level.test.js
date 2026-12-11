import { describe, expect, it } from 'vitest';
import { LEVELS, dailySeed, levelById, nextLevel } from '../../src/sim/levels.js';
import { buildLevel } from '../../src/sim/build-level.js';
import { assertConnected } from '../helpers/maze.js';

describe('levels', () => {
  it('defines a full campaign with unique ids', () => {
    expect(LEVELS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(LEVELS.map((level) => level.id)).size).toBe(LEVELS.length);
    for (const level of LEVELS) {
      expect(level.cols).toBeGreaterThan(4);
      expect(level.rows).toBeGreaterThan(4);
      expect(level.braid).toBeGreaterThanOrEqual(0);
      expect(level.braid).toBeLessThan(1);
    }
  });

  it('difficulty grows: size never shrinks across the campaign', () => {
    for (let index = 1; index < LEVELS.length; index += 1) {
      expect(LEVELS[index].cols).toBeGreaterThanOrEqual(LEVELS[index - 1].cols);
    }
  });

  it('looks up levels and the next one', () => {
    expect(levelById('l01')).toBe(LEVELS[0]);
    expect(nextLevel('l01')).toBe(LEVELS[1]);
    expect(nextLevel(LEVELS.at(-1).id)).toBeNull();
    expect(() => levelById('nope')).toThrow(/Unknown level/);
  });

  it('daily seed changes per day', () => {
    const a = dailySeed(new Date(2026, 11, 9));
    const b = dailySeed(new Date(2026, 11, 10));
    expect(a).not.toBe(b);
    expect(a).toMatch(/^lumen-daily-\d{4}-\d{2}-\d{2}$/);
  });

  it.each(LEVELS.map((level) => level.id))('%s builds a connected, playable level', (id) => {
    const level = levelById(id);
    const built = buildLevel(level);
    expect(() => assertConnected(built.grid)).not.toThrow();
    expect(built.sim.snapshot().status).toBe('playing');
    expect(built.layout.crystals).toHaveLength(level.crystals);
    expect(built.seed).toBe(id);
  });

  it('rebuilds identically from the same seed (shareable mazes)', () => {
    const level = levelById('l03');
    const a = buildLevel(level, { seed: 'share-me' });
    const b = buildLevel(level, { seed: 'share-me' });
    expect(`${a.layout.gate.x},${a.layout.gate.y}`).toBe(`${b.layout.gate.x},${b.layout.gate.y}`);
    expect(a.grid.cells.map((c) => c.links.size)).toEqual(b.grid.cells.map((c) => c.links.size));
    expect(a.layout.crystals.map((c) => `${c.x},${c.y}`)).toEqual(
      b.layout.crystals.map((c) => `${c.x},${c.y}`),
    );
  });
});
