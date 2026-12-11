import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng.js';
import { createGrid } from '../../src/sim/grid.js';
import { generate } from '../../src/sim/generators/index.js';
import { createLayout } from '../../src/sim/layout.js';
import { distances } from '../../src/sim/pathfinder.js';

const coords = (cells) => cells.map((c) => `${c.x},${c.y}`);

function sampleLayout(seed = 1) {
  const grid = createGrid(21, 21);
  generate('backtracker', grid, createRng(seed));
  const layout = createLayout(grid, createRng(seed + 100), {
    crystals: 3,
    oilPickups: 4,
    lights: 6,
  });
  return { grid, layout };
}

describe('layout', () => {
  it('puts the gate at the farthest cell from the start', () => {
    const { grid, layout } = sampleLayout();
    const maxDistance = Math.max(...distances(grid, layout.start).values());
    expect(distances(grid, layout.start).get(layout.gate)).toBe(maxDistance);
    expect(layout.solutionLength).toBe(maxDistance);
  });

  it('places exactly the requested number of crystals and flasks', () => {
    const { layout } = sampleLayout();
    expect(layout.crystals).toHaveLength(3);
    expect(layout.oilPickups).toHaveLength(4);
    expect(layout.lights).toHaveLength(6);
  });

  it('never overlaps two objectives', () => {
    const { layout } = sampleLayout(7);
    const all = [
      layout.start,
      layout.gate,
      ...layout.crystals,
      ...layout.oilPickups,
      ...layout.lights,
    ];
    expect(new Set(all).size).toBe(all.length);
  });

  it('keeps crystals far from the entrance and apart from each other', () => {
    const { grid, layout } = sampleLayout(3);
    const fromStart = distances(grid, layout.start);
    const half = layout.solutionLength * 0.5;
    for (const crystal of layout.crystals)
      expect(fromStart.get(crystal)).toBeGreaterThanOrEqual(half);
    const pairs = layout.crystals.flatMap((crystal, index) =>
      layout.crystals
        .slice(index + 1)
        .map((other) => Math.abs(crystal.x - other.x) + Math.abs(crystal.y - other.y)),
    );
    expect(pairs.length).toBeGreaterThan(0);
    expect(Math.min(...pairs)).toBeGreaterThanOrEqual(3);
  });

  it('is deterministic for the same seed', () => {
    const a = sampleLayout(42);
    const b = sampleLayout(42);
    expect(coords(a.layout.crystals)).toEqual(coords(b.layout.crystals));
    expect(coords([a.layout.gate])).toEqual(coords([b.layout.gate]));
    expect(coords(a.layout.oilPickups)).toEqual(coords(b.layout.oilPickups));
  });
});
