import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng.js';
import { createGrid } from '../../src/sim/grid.js';
import { GENERATORS, generate } from '../../src/sim/generators/index.js';
import { braid } from '../../src/sim/braid.js';
import { countPassages } from '../../src/sim/grid.js';
import { assertConnected, assertPerfect, generateWith } from '../helpers/maze.js';

const SEEDS = 50;
const NAMES = Object.keys(GENERATORS);

/**
 * Serialises a maze into a comparable string (determinism checks).
 *
 * @param {import('../../src/sim/grid.js').Grid} grid
 * @returns {string}
 */
function signature(grid) {
  const sortedLinks = (cell) =>
    [...cell.links]
      .map((l) => l.y * grid.cols + l.x)
      .toSorted((a, b) => a - b)
      .join(',');
  return grid.cells.map(sortedLinks).join('|');
}

describe('maze generators', () => {
  it('registers all five algorithms', () => {
    expect(NAMES).toEqual(['backtracker', 'prim', 'kruskal', 'recursive-division', 'growing-tree']);
  });

  it.each(NAMES)('%s produces a perfect maze on %i seeds', (name) => {
    for (let seed = 0; seed < SEEDS; seed += 1) {
      const rng = createRng(`seed-${seed}`);
      const grid = generateWith((g, r) => generate(name, g, r), rng);
      expect(() => assertPerfect(grid)).not.toThrow();
    }
  });

  it.each(NAMES)('%s is deterministic for the same seed', (name) => {
    const a = generateWith((g, r) => generate(name, g, r), createRng(1234));
    const b = generateWith((g, r) => generate(name, g, r), createRng(1234));
    expect(signature(a)).toBe(signature(b));
  });

  it('throws a helpful error for unknown algorithms', () => {
    expect(() => generate('nope', createGrid(3, 3), createRng(1))).toThrow(
      /Unknown maze algorithm "nope"/,
    );
  });

  it('braid opens dead ends with probability 1', () => {
    const grid = createGrid(21, 21);
    generate('backtracker', grid, createRng(7));
    const before = countPassages(grid);
    braid(grid, createRng(9), 1);
    const deadEnds = grid.cells.filter((c) => c.links.size === 1).length;
    expect(deadEnds).toBe(0);
    expect(countPassages(grid)).toBeGreaterThan(before);
    assertConnected(grid);
  });

  it('braid at probability 0 leaves a perfect maze untouched', () => {
    const grid = createGrid(15, 15);
    generate('prim', grid, createRng(3));
    const signature = grid.cells.map((c) => c.links.size).join(',');
    braid(grid, createRng(4), 0);
    expect(grid.cells.map((c) => c.links.size).join(',')).toBe(signature);
    assertPerfect(grid);
  });

  it('handles degenerate grids (1x1 and 2x1)', () => {
    for (const [cols, rows] of [
      [1, 1],
      [2, 1],
      [1, 3],
    ]) {
      const grid = createGrid(cols, rows);
      generate('backtracker', grid, createRng(5));
      expect(() => assertConnected(grid)).not.toThrow();
    }
  });
});
