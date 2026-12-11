/**
 * Growing Tree: one algorithm covering the whole texture spectrum.
 * The `select` strategy decides which active cell grows next:
 *   newest -> recursive backtracker (long corridors)
 *   random -> Prim-like (bushy)
 *   oldest -> very low river factor
 *   mix    -> 70% newest, 30% random: long corridors with occasional branchiness
 */
import { DIRECTION_OFFSETS } from '../grid.js';

/**
 * Cell-selection strategies; each one gives the maze a different texture.
 *
 * @type {Record<string, (active: import('../grid.js').Cell[], rng: import('../../core/rng.js').Rng) => number>}
 */
export const SELECT_STRATEGIES = {
  newest: (active) => active.length - 1,
  oldest: () => 0,
  random: (active, rng) => rng.int(active.length),
  mix: (active, rng) => (rng.next() < 0.7 ? active.length - 1 : rng.int(active.length)),
};

/**
 * Carves the maze with the growing-tree algorithm.
 *
 * @param {import('../grid.js').Grid} grid
 * @param {import('../../core/rng.js').Rng} rng
 * @param {'newest'|'oldest'|'random'|'mix'} [strategy]
 */
export function carve(grid, rng, strategy = 'mix') {
  const select = SELECT_STRATEGIES[strategy] ?? SELECT_STRATEGIES.mix;
  const start = grid.cells[rng.int(grid.cells.length)];
  const visited = new Set([start]);
  /** @type {import('../grid.js').Cell[]} */
  const active = [start];

  while (active.length > 0) {
    const index = select(active, rng);
    const current = active[index];
    const options = [];
    for (const direction of /** @type {import('../grid.js').Direction[]} */ (
      Object.keys(DIRECTION_OFFSETS)
    )) {
      const other = grid.neighbor(current, direction);
      if (other && !visited.has(other)) options.push(other);
    }
    if (options.length === 0) {
      active.splice(index, 1);
      continue;
    }
    const next = rng.pick(options);
    grid.link(current, next);
    visited.add(next);
    active.push(next);
  }
}
