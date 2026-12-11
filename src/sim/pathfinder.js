/**
 * Breadth-first search over the maze graph. BFS is enough because every passage
 * costs the same; it yields shortest paths and distance fields for free.
 */

/**
 * Distance (in cells) from start to every reachable cell.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {import('./grid.js').Cell} start
 * @returns {Map<import('./grid.js').Cell, number>}
 */
export function distances(grid, start) {
  const distanceTo = new Map([[start, 0]]);
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const cell = queue[head];
    head += 1;
    for (const next of cell.links) {
      if (distanceTo.has(next)) continue;
      distanceTo.set(next, distanceTo.get(cell) + 1);
      queue.push(next);
    }
  }
  return distanceTo;
}

/**
 * Cell farthest from start (used to place the exit gate).
 *
 * @param {import('./grid.js').Grid} grid
 * @param {import('./grid.js').Cell} start
 * @returns {{cell: import('./grid.js').Cell, distance: number}}
 */
export function farthest(grid, start) {
  let best = { cell: start, distance: 0 };
  for (const [cell, distance] of distances(grid, start)) {
    if (distance > best.distance) best = { cell, distance };
  }
  return best;
}

/**
 * Shortest path start -> end, inclusive, or [] when unreachable.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {import('./grid.js').Cell} start
 * @param {import('./grid.js').Cell} end
 * @returns {import('./grid.js').Cell[]}
 */
export function path(grid, start, end) {
  const previous = new Map([[start, null]]);
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const cell = queue[head];
    head += 1;
    if (cell === end) break;
    for (const next of cell.links) {
      if (previous.has(next)) continue;
      previous.set(next, cell);
      queue.push(next);
    }
  }
  if (!previous.has(end)) return [];
  const route = [];
  let current = end;
  while (current) {
    route.push(current);
    current = previous.get(current);
  }
  return route.toReversed();
}
