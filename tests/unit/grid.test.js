import { describe, expect, it } from 'vitest';
import { createGrid, DIRECTION_OFFSETS, OPPOSITE } from '../../src/sim/grid.js';
import { assertConnected } from '../helpers/maze.js';

describe('grid', () => {
  it('indexes cells by coordinates and returns null out of bounds', () => {
    const grid = createGrid(4, 3);
    expect(grid.cells).toHaveLength(12);
    expect(grid.at(1, 2)).toBe(grid.cells[2 * 4 + 1]);
    expect(grid.at(-1, 0)).toBeNull();
    expect(grid.at(4, 0)).toBeNull();
  });

  it('links symmetrically and reports walls on both sides', () => {
    const grid = createGrid(3, 3);
    const a = grid.at(0, 0);
    const b = grid.at(1, 0);
    grid.link(a, b);
    expect(grid.hasWall(a, 'E')).toBe(false);
    expect(grid.hasWall(b, 'W')).toBe(false);
    expect(grid.hasWall(a, 'S')).toBe(true);
    expect(a.links.has(b) && b.links.has(a)).toBe(true);
  });

  it('keeps the outer border walled even after openAll', () => {
    const grid = createGrid(5, 5);
    grid.openAll();
    const borderCells = grid.cells.filter((cell) =>
      Object.keys(DIRECTION_OFFSETS).some((direction) => !grid.neighbor(cell, direction)),
    );
    const allBordered = borderCells.every((cell) =>
      Object.keys(DIRECTION_OFFSETS)
        .filter((direction) => !grid.neighbor(cell, direction))
        .every((direction) => grid.hasWall(cell, direction)),
    );
    expect(allBordered).toBe(true);
  });

  it('openAll makes the grid fully connected', () => {
    const grid = createGrid(6, 4);
    grid.openAll();
    expect(() => assertConnected(grid)).not.toThrow();
  });

  it('declares opposite directions consistently', () => {
    for (const [direction, opposite] of Object.entries(OPPOSITE)) {
      expect(OPPOSITE[opposite]).toBe(direction);
    }
  });

  it('exports a wall map with passages and walls as index pairs', () => {
    const grid = createGrid(3, 3);
    grid.link(grid.at(0, 0), grid.at(1, 0));
    const { passages, walls } = grid.toWallMap();
    expect(passages).toEqual([[0, 1]]);
    expect(walls).toHaveLength(11); // 12 internal edges - 1 passage
  });
});
