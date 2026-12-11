/**
 * Recursive backtracker (randomised DFS): long winding corridors, few dead ends.
 * Produces a perfect maze: every cell reachable, exactly one path between any two.
 */
import { DIRECTION_OFFSETS } from '../grid.js';

/**
 * Carves the maze with a randomised depth-first search.
 *
 * @param {import('../grid.js').Grid} grid
 * @param {import('../../core/rng.js').Rng} rng
 */
export function carve(grid, rng) {
  const start = grid.cells[rng.int(grid.cells.length)];
  /** @type {import('../grid.js').Cell[]} */
  const stack = [start];
  const visited = new Set([start]);

  while (stack.length > 0) {
    const current = stack.at(-1);
    const options = [];
    for (const direction of /** @type {import('../grid.js').Direction[]} */ (
      Object.keys(DIRECTION_OFFSETS)
    )) {
      const other = grid.neighbor(current, direction);
      if (other && !visited.has(other)) options.push(other);
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const next = rng.pick(options);
    grid.link(current, next);
    visited.add(next);
    stack.push(next);
  }
}
