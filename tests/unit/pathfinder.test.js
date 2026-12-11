import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng.js';
import { createGrid } from '../../src/sim/grid.js';
import { generate } from '../../src/sim/generators/index.js';
import { distances, farthest, path } from '../../src/sim/pathfinder.js';

describe('pathfinder', () => {
  it('walks a tiny hand-made maze', () => {
    // 3x1 corridor: A - B - C
    const grid = createGrid(3, 1);
    const [a, b, c] = grid.cells;
    grid.link(a, b);
    grid.link(b, c);
    expect(distances(grid, a).get(c)).toBe(2);
    expect(path(grid, a, c)).toEqual([a, b, c]);
  });

  it('returns an empty path when there is no route', () => {
    const grid = createGrid(2, 1);
    const [a, b] = grid.cells;
    expect(path(grid, a, b)).toEqual([]);
    expect(distances(grid, a).size).toBe(1);
  });

  it('farthest() finds the deepest cell of a generated maze', () => {
    const grid = createGrid(21, 21);
    generate('backtracker', grid, createRng('far'));
    const start = grid.at(0, 0);
    const { cell, distance } = farthest(grid, start);
    const all = distances(grid, start).values().toArray();
    expect(distance).toBe(Math.max(...all));
    expect(distances(grid, start).get(cell)).toBe(distance);
  });

  it('path() is shortest on a braided (looping) maze', () => {
    const grid = createGrid(15, 15);
    generate('prim', grid, createRng(11));
    const start = grid.cells[0];
    const end = grid.cells.at(-1);
    const route = path(grid, start, end);
    expect(route).toHaveLength(distances(grid, start).get(end) + 1);
  });
});
