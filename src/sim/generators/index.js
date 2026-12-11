/**
 * Generator registry: adding a maze algorithm = one file + one line here.
 * Levels reference algorithms by name from levels.json, never by import path.
 */
import { carve as backtracker } from './backtracker.js';
import { carve as prim } from './prim.js';
import { carve as kruskal } from './kruskal.js';
import { carve as recursiveDivision } from './recursive-division.js';
import { carve as growingTree } from './growing-tree.js';

/** @type {Record<string, (grid: import('../grid.js').Grid, rng: import('../../core/rng.js').Rng) => void>} */
export const GENERATORS = {
  backtracker,
  prim,
  kruskal,
  'recursive-division': recursiveDivision,
  'growing-tree': growingTree,
};

/**
 * Builds a maze with the named algorithm.
 *
 * @param {string} name
 * @param {import('../grid.js').Grid} grid
 * @param {import('../../core/rng.js').Rng} rng
 * @returns {import('../grid.js').Grid}
 */
export function generate(name, grid, rng) {
  const generator = GENERATORS[name];
  if (!generator) {
    throw new Error(
      `Unknown maze algorithm "${name}". Available: ${Object.keys(GENERATORS).join(', ')}`,
    );
  }
  generator(grid, rng);
  return grid;
}
