/**
 * Recursive division: starts fully open and inserts walls with random gaps.
 * Produces big halls and long straight walls - an architectural feel for late levels.
 */

/**
 * Removes the passage between two cells.
 * No-op when either cell is out of bounds.
 *
 * @param {import('../grid.js').Cell | null} a
 * @param {import('../grid.js').Cell | null} b
 */
function unlink(a, b) {
  if (!a || !b) return;
  a.links.delete(b);
  b.links.delete(a);
}

/**
 * Carves a maze by recursively splitting open space with walls and random gaps.
 *
 * @param {import('../grid.js').Grid} grid
 * @param {import('../../core/rng.js').Rng} rng
 */
export function carve(grid, rng) {
  grid.openAll();

  /**
   * Splits the rectangle [x1..x2] x [y1..y2] until every region is a single cell.
   *
   * @param {number} x1 inclusive
   * @param {number} y1 inclusive
   * @param {number} x2 inclusive
   * @param {number} y2 inclusive
   */
  function divideHorizontally(x1, y1, x2, y2) {
    const wallY = y1 + rng.int(y2 - y1);
    const gapX = x1 + rng.int(x2 - x1 + 1);
    for (let x = x1; x <= x2; x += 1) {
      if (x === gapX) continue;
      unlink(grid.at(x, wallY), grid.at(x, wallY + 1));
    }
    divide(x1, y1, x2, wallY);
    divide(x1, wallY + 1, x2, y2);
  }

  function divideVertically(x1, y1, x2, y2) {
    const wallX = x1 + rng.int(x2 - x1);
    const gapY = y1 + rng.int(y2 - y1 + 1);
    for (let y = y1; y <= y2; y += 1) {
      if (y === gapY) continue;
      unlink(grid.at(wallX, y), grid.at(wallX + 1, y));
    }
    divide(x1, y1, wallX, y2);
    divide(wallX + 1, y1, x2, y2);
  }

  function divide(x1, y1, x2, y2) {
    const width = x2 - x1 + 1;
    const height = y2 - y1 + 1;
    if (width < 2 || height < 2) return;
    const isHorizontal = height === width ? rng.next() < 0.5 : height > width;
    if (isHorizontal) divideHorizontally(x1, y1, x2, y2);
    else divideVertically(x1, y1, x2, y2);
  }

  divide(0, 0, grid.cols - 1, grid.rows - 1);
}
