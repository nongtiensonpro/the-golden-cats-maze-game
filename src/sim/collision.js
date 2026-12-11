/**
 * Circle vs maze walls. The player is a circle on the plane and walls are unit
 * lines between cells; this module is pure maths so the same code runs in the
 * browser and in Node tests.
 *
 * Coordinates are "world units": cell (x, y) spans [x, x+1] x [y, y+1].
 */
const EPSILON = 1e-6;

/**
 * @typedef {object} MoveResult
 * @property {number} x resolved x
 * @property {number} y resolved y
 * @property {boolean} isBlockedX true when the x axis was blocked
 * @property {boolean} isBlockedY true when the y axis was blocked
 */

/**
 * Tests whether a wall exists on the given side of the cell under (x, y).
 * Outside the grid counts as a wall.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {number} x
 * @param {number} y
 * @param {import('./grid.js').Direction} direction
 * @returns {boolean}
 */
function hasWallAt(grid, x, y, direction) {
  const cell = grid.at(Math.floor(x), Math.floor(y));
  return cell ? grid.hasWall(cell, direction) : true;
}

/**
 * The side of the cell a boundary line separates, for a movement direction.
 *
 * @param {'x'|'y'} axis
 * @param {1|-1} direction
 * @returns {import('./grid.js').Direction}
 */
function sideFor(axis, direction) {
  if (axis === 'x') return direction > 0 ? 'E' : 'W';
  return direction > 0 ? 'S' : 'N';
}

/**
 * Tests one boundary line for a wall across the circle's extent.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {number} perpendicular circle centre on the other axis
 * @param {number} radius
 * @param {'x'|'y'} axis
 * @param {1|-1} direction
 * @param {number} boundary coordinate of the line on the movement axis
 * @returns {boolean}
 */
function hasWallOnBoundary(grid, perpendicular, radius, axis, direction, boundary) {
  const side = sideFor(axis, direction);
  // The boundary separates two cells: sample each side's extent of the circle.
  const cellCoordinate = direction > 0 ? boundary - 0.5 : boundary + 0.5;
  const samples = [perpendicular - radius + EPSILON, perpendicular + radius - EPSILON];
  return samples.some((value) =>
    axis === 'x'
      ? hasWallAt(grid, cellCoordinate, value, side)
      : hasWallAt(grid, value, cellCoordinate, side),
  );
}

/**
 * Coordinate of the first wall line the circle would touch when moving along
 * one axis, or ±Infinity when the way is clear to the edge of the grid.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {number} x centre x
 * @param {number} y centre y
 * @param {number} radius
 * @param {'x'|'y'} axis
 * @param {1|-1} direction
 * @returns {number}
 */
function nearestWall(grid, x, y, radius, axis, direction) {
  const centre = axis === 'x' ? x : y;
  const perpendicular = axis === 'x' ? y : x;
  const leading = centre + direction * radius;
  let boundary = direction > 0 ? Math.floor(leading) + 1 : Math.ceil(leading) - 1;

  // A frame moves at most a fraction of a cell, so one or two lines are enough.
  for (let step = 0; step < 2; step += 1) {
    if (hasWallOnBoundary(grid, perpendicular, radius, axis, direction, boundary)) return boundary;
    boundary += direction;
  }
  return direction > 0 ? Infinity : -Infinity;
}

/**
 * Distance from a point to a segment.
 *
 * @param {number} px
 * @param {number} py
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {number}
 */
function segmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lengthSquared));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/** Wall segments of one cell, as [x1, y1, x2, y2] tuples. */
const CELL_EDGES = {
  E: (cx, cy) => [cx + 1, cy, cx + 1, cy + 1],
  W: (cx, cy) => [cx, cy, cx, cy + 1],
  S: (cx, cy) => [cx, cy + 1, cx + 1, cy + 1],
  N: (cx, cy) => [cx, cy, cx + 1, cy],
};

/**
 * True when the circle at (x, y) overlaps any wall segment. Axis-separated
 * resolution can pass each axis on its own yet still land the circle on a wall
 * corner, so every resolved position is validated with this test.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 * @returns {boolean}
 */
function isOverlappingWall(grid, x, y, radius) {
  const limit = radius - EPSILON;
  const minX = Math.floor(x - radius);
  const maxX = Math.floor(x + radius);
  const minY = Math.floor(y - radius);
  const maxY = Math.floor(y + radius);
  for (let cy = minY; cy <= maxY; cy += 1) {
    for (let cx = minX; cx <= maxX; cx += 1) {
      const cell = grid.at(cx, cy);
      if (cell && isOverlappingCell(grid, cell, x, y, limit)) return true;
    }
  }
  return false;
}

/**
 * True when the circle overlaps one of a cell's wall segments.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {import('./grid.js').Cell} cell
 * @param {number} x
 * @param {number} y
 * @param {number} limit overlap threshold (radius minus tolerance)
 * @returns {boolean}
 */
function isOverlappingCell(grid, cell, x, y, limit) {
  for (const [direction, edge] of Object.entries(CELL_EDGES)) {
    if (!grid.hasWall(cell, /** @type {import('./grid.js').Direction} */ (direction))) continue;
    const [x1, y1, x2, y2] = edge(cell.x, cell.y);
    if (segmentDistance(x, y, x1, y1, x2, y2) < limit) return true;
  }
  return false;
}

/**
 * Last position along the move that does not overlap a wall (binary search;
 * the start position is assumed free).
 *
 * @param {{x: number, y: number}} position
 * @param {number} dx
 * @param {number} dy
 * @param {number} radius
 * @param {import('./grid.js').Grid} grid
 * @returns {{x: number, y: number}}
 */
function clampToFreePath(position, dx, dy, radius, grid) {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 12; step += 1) {
    const middle = (low + high) / 2;
    if (isOverlappingWall(grid, position.x + dx * middle, position.y + dy * middle, radius))
      high = middle;
    else low = middle;
  }
  return { x: position.x + dx * low, y: position.y + dy * low };
}

/**
 * Moves a circle by (dx, dy), sliding along walls instead of sticking.
 * Axis-separated resolution (x first, then y) is the classic FPS approach:
 * cheap, stable, and it makes walking along a corridor smooth. Each axis can
 * still be clear on its own while the combined position clips a wall corner,
 * so the result is validated and, when it overlaps, the opposite order is
 * tried and finally the move is clamped to the last free point.
 *
 * @param {{x: number, y: number}} position
 * @param {number} dx
 * @param {number} dy
 * @param {number} radius
 * @param {import('./grid.js').Grid} grid
 * @returns {MoveResult}
 */
export function resolveMove(position, dx, dy, radius, grid) {
  const xFirst = resolveAxis(position.x, dx, grid, radius, 'x', position.y);
  const ySecond = resolveAxis(position.y, dy, grid, radius, 'y', xFirst.value);
  if (!isOverlappingWall(grid, xFirst.value, ySecond.value, radius)) {
    return {
      x: xFirst.value,
      y: ySecond.value,
      isBlockedX: xFirst.isBlocked,
      isBlockedY: ySecond.isBlocked,
    };
  }
  const yFirst = resolveAxis(position.y, dy, grid, radius, 'y', position.x);
  const xSecond = resolveAxis(position.x, dx, grid, radius, 'x', yFirst.value);
  if (!isOverlappingWall(grid, xSecond.value, yFirst.value, radius)) {
    return {
      x: xSecond.value,
      y: yFirst.value,
      isBlockedX: xSecond.isBlocked,
      isBlockedY: yFirst.isBlocked,
    };
  }
  const safe = clampToFreePath(position, dx, dy, radius, grid);
  return { x: safe.x, y: safe.y, isBlockedX: true, isBlockedY: true };
}

/**
 * Resolves movement on one axis, clamped by the nearest wall.
 *
 * @param {number} current
 * @param {number} delta
 * @param {import('./grid.js').Grid} grid
 * @param {number} radius
 * @param {'x'|'y'} axis
 * @param {number} other the already-resolved coordinate on the other axis
 * @returns {{value: number, isBlocked: boolean}}
 */
function resolveAxis(current, delta, grid, radius, axis, other) {
  if (delta === 0) return { value: current, isBlocked: false };
  const direction = delta > 0 ? 1 : -1;
  const x = axis === 'x' ? current : other;
  const y = axis === 'x' ? other : current;
  const wall = nearestWall(grid, x, y, radius, axis, direction);
  const limit = direction > 0 ? wall - radius - EPSILON : wall + radius + EPSILON;
  const target = current + delta;
  const isBlocked = direction > 0 ? target > limit : target < limit;
  return { value: isBlocked ? limit : target, isBlocked };
}

/**
 * Distance in world units to the nearest wall in each direction.
 * The lamp radius uses it to avoid glowing through walls.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {number} x
 * @param {number} y
 * @returns {{N: number, E: number, S: number, W: number}}
 */
export function wallDistances(grid, x, y) {
  return {
    N: distanceToWall(grid, x, y, 'N'),
    E: distanceToWall(grid, x, y, 'E'),
    S: distanceToWall(grid, x, y, 'S'),
    W: distanceToWall(grid, x, y, 'W'),
  };
}

/** Ray-marching step for wall distances (fine enough for a lamp radius). */
const RAY_STEP = 0.05;

/**
 * Walks a ray until it hits a wall and returns the exact distance to the wall
 * line (not to the last sample).
 *
 * @param {import('./grid.js').Grid} grid
 * @param {number} x
 * @param {number} y
 * @param {import('./grid.js').Direction} direction
 * @returns {number}
 */
function distanceToWall(grid, x, y, direction) {
  const { stepX, stepY } = STEP_FOR[direction];
  for (let travelled = RAY_STEP; travelled <= 50; travelled += RAY_STEP) {
    const px = x + stepX * travelled;
    const py = y + stepY * travelled;
    if (!hasWallAt(grid, px, py, direction)) continue;
    // The wall sits on the cell edge: add the leftover distance to that edge.
    const overshootX = stepX > 0 ? Math.floor(px) + 1 - px : px - Math.floor(px);
    const overshootY = stepY > 0 ? Math.floor(py) + 1 - py : py - Math.floor(py);
    return travelled + (stepX === 0 ? overshootY : overshootX);
  }
  return 50;
}

/** Unit step per direction for ray marching. */
const STEP_FOR = {
  N: { stepX: 0, stepY: -1 },
  E: { stepX: 1, stepY: 0 },
  S: { stepX: 0, stepY: 1 },
  W: { stepX: -1, stepY: 0 },
};
