/**
 * Braiding: opens some dead ends to create loops. A perfect maze has exactly one
 * path everywhere; braiding trades uniqueness for alternate routes and removes
 * the frustration of long cul-de-sacs (or adds it, with probability 0).
 */
import { DIRECTION_OFFSETS } from './grid.js';

/**
 * Lists the cells a dead end could connect to.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {import('./grid.js').Cell} cell
 * @returns {import('./grid.js').Cell[]}
 */
function openNeighbors(grid, cell) {
  const candidates = [];
  for (const direction of /** @type {import('./grid.js').Direction[]} */ (
    Object.keys(DIRECTION_OFFSETS)
  )) {
    const other = grid.neighbor(cell, direction);
    if (other && !cell.links.has(other)) candidates.push(other);
  }
  return candidates;
}

/**
 * Opens dead ends with the given probability, turning some into loops.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {import('../core/rng.js').Rng} rng
 * @param {number} probability 0 = perfect maze, 1 = every dead end opened
 */
export function braid(grid, rng, probability) {
  if (probability <= 0) return;
  for (const cell of grid.cells) {
    const isDeadEnd = cell.links.size === 1;
    if (!isDeadEnd || rng.next() >= probability) continue;
    const candidates = openNeighbors(grid, cell);
    if (candidates.length === 0) continue;
    grid.link(cell, rng.pick(candidates));
  }
}
