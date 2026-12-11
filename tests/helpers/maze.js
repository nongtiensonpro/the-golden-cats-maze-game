/**
 * Shared invariants for every maze generator, so each algorithm's test file is
 * three lines. A "perfect maze" is a spanning tree of the grid graph.
 */
import { createGrid, countPassages } from '../../src/sim/grid.js';
import { distances } from '../../src/sim/pathfinder.js';

/**
 * @param {import('../../src/sim/grid.js').Grid} grid
 */
export function assertConnected(grid) {
  const reached = distances(grid, grid.cells[0]);
  if (reached.size !== grid.cells.length) {
    throw new Error(`Maze is disconnected: reached ${reached.size}/${grid.cells.length} cells`);
  }
}

/**
 * Perfect maze = connected + passages === cells - 1 (a tree, no loops).
 *
 * @param {import('../../src/sim/grid.js').Grid} grid
 */
export function assertPerfect(grid) {
  assertConnected(grid);
  const expected = grid.cells.length - 1;
  const actual = countPassages(grid);
  if (actual !== expected) {
    throw new Error(`Not a perfect maze: ${actual} passages, expected ${expected}`);
  }
}

/**
 * Builds a grid and runs a generator across many seeds.
 *
 * @param {(grid: import('../../src/sim/grid.js').Grid, rng: import('../../src/core/rng.js').Rng) => void} carve
 * @param {import('../../src/core/rng.js').Rng} rng
 * @param {number} [cols]
 * @param {number} [rows]
 */
export function generateWith(carve, rng, cols = 21, rows = 15) {
  const grid = createGrid(cols, rows);
  carve(grid, rng);
  return grid;
}
