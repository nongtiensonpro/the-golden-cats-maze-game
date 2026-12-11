import { describe, expect, it } from 'vitest';
import { createGrid } from '../../src/sim/grid.js';
import { resolveMove, wallDistances } from '../../src/sim/collision.js';

const RADIUS = 0.3;

/**
 * Distance from the circle centre to the nearest wall segment, minus radius.
 * Positive means the circle overlaps a wall by that much.
 *
 * @param {import('../../src/sim/grid.js').Grid} grid
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
function penetration(grid, x, y) {
  let worst = 0;
  for (let cy = Math.floor(y - RADIUS); cy <= Math.floor(y + RADIUS); cy += 1) {
    for (let cx = Math.floor(x - RADIUS); cx <= Math.floor(x + RADIUS); cx += 1) {
      const cell = grid.at(cx, cy);
      if (cell) worst = Math.max(worst, penetrationInCell(grid, cell, x, y));
    }
  }
  return worst;
}

/**
 * Deepest overlap of the circle with one cell's wall segments.
 *
 * @param {import('../../src/sim/grid.js').Grid} grid
 * @param {import('../../src/sim/grid.js').Cell} cell
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
function penetrationInCell(grid, cell, x, y) {
  /** @type {[number, number, number, number][]} */
  const segments = [];
  const { x: cx, y: cy } = cell;
  if (grid.hasWall(cell, 'E')) segments.push([cx + 1, cy, cx + 1, cy + 1]);
  if (grid.hasWall(cell, 'W')) segments.push([cx, cy, cx, cy + 1]);
  if (grid.hasWall(cell, 'S')) segments.push([cx, cy + 1, cx + 1, cy + 1]);
  if (grid.hasWall(cell, 'N')) segments.push([cx, cy, cx + 1, cy]);
  let worst = 0;
  for (const [x1, y1, x2, y2] of segments) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
    worst = Math.max(worst, RADIUS - Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)));
  }
  return worst;
}

/**
 * Randomly linked grid for the fuzz test.
 *
 * @param {() => number} rng
 * @returns {import('../../src/sim/grid.js').Grid}
 */
function randomGrid(rng) {
  const size = 6;
  const grid = createGrid(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const cell = grid.at(x, y);
      if (x < size - 1 && rng() < 0.5) grid.link(cell, grid.at(x + 1, y));
      if (y < size - 1 && rng() < 0.5) grid.link(cell, grid.at(x, y + 1));
    }
  }
  return grid;
}

/**
 * Walks a random path through one grid and returns the deepest penetration.
 *
 * @param {import('../../src/sim/grid.js').Grid} grid
 * @param {() => number} rng
 * @returns {number}
 */
function deepestPenetrationAlongPath(grid, rng) {
  let position = { x: 2.5, y: 2.5 };
  let deepest = 0;
  for (let step = 0; step < 100; step += 1) {
    const angle = rng() * Math.PI * 2;
    const distance = 0.01 + rng() * 0.9;
    const result = resolveMove(
      position,
      Math.cos(angle) * distance,
      Math.sin(angle) * distance,
      RADIUS,
      grid,
    );
    position = { x: result.x, y: result.y };
    deepest = Math.max(deepest, penetration(grid, position.x, position.y));
  }
  return deepest;
}

/**
 * Deterministic pseudo-random generator for the fuzz test.
 *
 * @param {number} seedValue
 * @returns {() => number}
 */
function seededRandom(seedValue) {
  let seed = seedValue;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe('collision', () => {
  it('blocks walking through a wall', () => {
    const grid = createGrid(3, 1); // 3 cells in a row, no links = walls between
    // Start in cell 0, walk east into the wall at x = 1.
    const result = resolveMove({ x: 0.5, y: 0.5 }, 0.6, 0, RADIUS, grid);
    expect(result.isBlockedX).toBe(true);
    expect(result.x).toBeLessThanOrEqual(1 - RADIUS);
  });

  it('passes through an open passage', () => {
    const grid = createGrid(3, 1);
    grid.link(grid.at(0, 0), grid.at(1, 0));
    const result = resolveMove({ x: 0.5, y: 0.5 }, 0.6, 0, RADIUS, grid);
    expect(result.isBlockedX).toBe(false);
    expect(result.x).toBeCloseTo(1.1, 5);
  });

  it('slides along a wall instead of sticking', () => {
    const grid = createGrid(3, 3);
    // Corridor along y in column 0: link (0,0)-(0,1)-(0,2), walls east.
    grid.link(grid.at(0, 0), grid.at(0, 1));
    grid.link(grid.at(0, 1), grid.at(0, 2));
    const result = resolveMove({ x: 0.5, y: 0.5 }, 0.5, 0.4, RADIUS, grid);
    expect(result.isBlockedX).toBe(true); // pushed into the east wall
    expect(result.isBlockedY).toBe(false); // but still moved south
    expect(result.y).toBeCloseTo(0.9, 5);
  });

  it('never tunnels through a corner', () => {
    const grid = createGrid(2, 2); // fully walled
    const result = resolveMove({ x: 0.5, y: 0.5 }, 0.9, 0.9, RADIUS, grid);
    expect(result.x).toBeLessThanOrEqual(1 - RADIUS);
    expect(result.y).toBeLessThanOrEqual(1 - RADIUS);
  });

  it('never ends a move overlapping a wall corner (seeded fuzz)', () => {
    const rng = seededRandom(12345);
    let deepest = 0;
    for (let trial = 0; trial < 40; trial += 1) {
      deepest = Math.max(deepest, deepestPenetrationAlongPath(randomGrid(rng), rng));
    }
    // Only the EPSILON tolerance may remain, never a visible clip.
    expect(deepest).toBeLessThan(1e-6);
  });

  it('treats the outside of the grid as solid', () => {
    const grid = createGrid(1, 1);
    const result = resolveMove({ x: 0.5, y: 0.5 }, -0.6, 0, RADIUS, grid);
    expect(result.isBlockedX).toBe(true);
    expect(result.x).toBeGreaterThanOrEqual(RADIUS);
  });

  it('measures wall distances in all four directions', () => {
    const grid = createGrid(4, 4);
    grid.openAll();
    const distances = wallDistances(grid, 1.5, 1.5);
    for (const direction of ['N', 'E', 'S', 'W']) {
      expect(distances[direction]).toBeGreaterThan(1);
    }
    // With every wall removed except the border, west from x=1.5 hits x=0.
    expect(distances.W).toBeLessThan(1.6);
  });
});
