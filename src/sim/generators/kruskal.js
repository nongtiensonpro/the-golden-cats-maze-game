/**
 * Randomised Kruskal: joins random regions with a disjoint-set structure.
 * Uniform texture with no growth origin - good for variety between levels.
 */

/**
 * Union-find with path halving and union by size.
 *
 * @param {number} size
 * @returns {{find: (x: number) => number, union: (a: number, b: number) => boolean}}
 */
function createDisjointSet(size) {
  const parent = Array.from({ length: size }, (_, index) => index);
  const rank = Array.from({ length: size }, () => 0);

  function find(start) {
    let root = start;
    while (parent[root] !== root) root = parent[root];
    let node = start;
    while (parent[node] !== root) {
      const next = parent[node];
      parent[node] = root;
      node = next;
    }
    return root;
  }

  return {
    find,
    union(a, b) {
      const rootA = find(a);
      const rootB = find(b);
      if (rootA === rootB) return false;
      if (rank[rootA] < rank[rootB]) parent[rootA] = rootB;
      else if (rank[rootA] > rank[rootB]) parent[rootB] = rootA;
      else {
        parent[rootB] = rootA;
        rank[rootA] += 1;
      }
      return true;
    },
  };
}

/**
 * Carves a maze by joining random regions until one spanning tree remains.
 *
 * @param {import('../grid.js').Grid} grid
 * @param {import('../../core/rng.js').Rng} rng
 */
export function carve(grid, rng) {
  /** @type {[import('../grid.js').Cell, import('../grid.js').Cell][]} */
  const edges = [];
  for (const cell of grid.cells) {
    for (const direction of /** @type {import('../grid.js').Direction[]} */ (['E', 'S'])) {
      const other = grid.neighbor(cell, direction);
      if (other) edges.push([cell, other]);
    }
  }
  const sets = createDisjointSet(grid.cells.length);
  const indexOf = (cell) => cell.y * grid.cols + cell.x;

  for (const [a, b] of rng.shuffle(edges)) {
    if (sets.union(indexOf(a), indexOf(b))) grid.link(a, b);
  }
}
