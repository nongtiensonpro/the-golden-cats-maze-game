/**
 * Grid: the single source of truth for maze topology.
 * A cell stores its open passages as links to neighbours; walls are derived.
 * This is plain data - no three.js, no DOM - so it runs in Node tests.
 */

/** @typedef {{x: number, y: number, links: Set<Cell>}} Cell */
/** @typedef {'N'|'E'|'S'|'W'} Direction */
/** @typedef {[dx: number, dy: number]} Offset */

/** @type {Record<Direction, Offset>} */
export const DIRECTION_OFFSETS = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

/** Opposite direction, used to keep both cells' walls consistent. */
export const OPPOSITE = { N: 'S', S: 'N', E: 'W', W: 'E' };

/**
 * @typedef {object} Grid
 * @property {number} cols
 * @property {number} rows
 * @property {Cell[]} cells
 * @property {(x: number, y: number) => Cell | null} at
 * @property {(cell: Cell, direction: Direction) => Cell | null} neighbor
 * @property {(a: Cell, b: Cell) => void} link
 * @property {(cell: Cell, direction: Direction) => boolean} hasWall
 * @property {(cell: Cell) => Cell[]} unvisitedNeighbors
 * @property {() => void} openAll
 * @property {() => {passages: number[], walls: number[]}} toWallMap
 */

/**
 * Creates a fully walled grid.
 *
 * @param {number} cols
 * @param {number} rows
 * @returns {Grid}
 */
export function createGrid(cols, rows) {
  /** @type {Cell[]} */
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) cells.push({ x, y, links: new Set() });
  }

  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);
  const neighbor = (cell, direction) => {
    const [dx, dy] = DIRECTION_OFFSETS[direction];
    return at(cell.x + dx, cell.y + dy);
  };

  return {
    cols,
    rows,
    cells,
    at,
    neighbor,
    link(a, b) {
      a.links.add(b);
      b.links.add(a);
    },
    hasWall(cell, direction) {
      const other = neighbor(cell, direction);
      // The outer border is always a wall.
      return other === null || !cell.links.has(other);
    },
    unvisitedNeighbors(cell) {
      const out = [];
      for (const direction of /** @type {Direction[]} */ (Object.keys(DIRECTION_OFFSETS))) {
        const other = neighbor(cell, direction);
        if (other && other.links.size === 0 && !out.includes(other)) out.push(other);
      }
      // A cell with no links is "unvisited", but the start cell counts as visited:
      // callers pass a visited predicate when they need a different rule.
      return out;
    },
    openAll() {
      for (const cell of cells) {
        for (const direction of /** @type {Direction[]} */ (['E', 'S'])) {
          const other = neighbor(cell, direction);
          if (!other) continue;
          cell.links.add(other);
          other.links.add(cell);
        }
      }
    },
    toWallMap() {
      const passages = [];
      const walls = [];
      for (const cell of cells) {
        for (const direction of /** @type {Direction[]} */ (['E', 'S'])) {
          const other = neighbor(cell, direction);
          if (!other) continue;
          const index = cell.y * cols + cell.x;
          const otherIndex = other.y * cols + other.x;
          const pair = [index, otherIndex];
          if (cell.links.has(other)) passages.push(pair);
          else walls.push(pair);
        }
      }
      return { passages, walls };
    },
  };
}

/**
 * Counts passages (edges) in the maze.
 *
 * @param {Grid} grid
 * @returns {number}
 */
export function countPassages(grid) {
  let total = 0;
  for (const cell of grid.cells) total += cell.links.size;
  return total / 2;
}
