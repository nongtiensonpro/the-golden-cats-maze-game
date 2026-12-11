/**
 * Randomised Prim: grows from a frontier, producing many short branches and
 * dead ends - the "busy, easy to get lost" texture.
 */
import { DIRECTION_OFFSETS } from '../grid.js';

/**
 * Carves the maze by growing a frontier from a single cell.
 *
 * @param {import('../grid.js').Grid} grid
 * @param {import('../../core/rng.js').Rng} rng
 */
export function carve(grid, rng) {
  const start = grid.cells[rng.int(grid.cells.length)];
  const inMaze = new Set([start]);
  /** @type {{cell: import('../grid.js').Cell, from: import('../grid.js').Cell}[]} */
  const frontier = [];

  const addFrontier = (cell) => {
    for (const direction of /** @type {import('../grid.js').Direction[]} */ (
      Object.keys(DIRECTION_OFFSETS)
    )) {
      const other = grid.neighbor(cell, direction);
      if (other && !inMaze.has(other)) frontier.push({ cell: other, from: cell });
    }
  };

  addFrontier(start);
  while (frontier.length > 0) {
    const index = rng.int(frontier.length);
    const { cell, from } = frontier[index];
    frontier.splice(index, 1);
    if (inMaze.has(cell)) continue;
    grid.link(from, cell);
    inMaze.add(cell);
    addFrontier(cell);
  }
}
