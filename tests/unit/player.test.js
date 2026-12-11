import { describe, expect, it } from 'vitest';
import { createGrid } from '../../src/sim/grid.js';
import { createPlayer, movePlayer, rotatePlayer } from '../../src/sim/player.js';
import { RUN_SPEED, WALK_SPEED } from '../../src/sim/rules.js';

describe('player', () => {
  it('starts at the cell centre', () => {
    const player = createPlayer(createGrid(5, 5).at(2, 3));
    expect(player.x).toBe(2.5);
    expect(player.y).toBe(3.5);
  });

  it('walks forward in the facing direction', () => {
    const grid = createGrid(5, 1);
    grid.openAll();
    const player = createPlayer(grid.at(0, 0));
    player.angle = 0; // east
    movePlayer(player, { forward: 1, strafe: 0, run: false }, 0.1, grid);
    expect(player.x).toBeGreaterThan(0.5);
    expect(player.x - 0.5).toBeCloseTo(WALK_SPEED * 0.1, 5);
  });

  it('runs faster than it walks', () => {
    const grid = createGrid(9, 1);
    grid.openAll();
    const walker = createPlayer(grid.at(0, 0));
    const runner = createPlayer(grid.at(0, 0));
    movePlayer(walker, { forward: 1, strafe: 0, run: false }, 0.1, grid);
    movePlayer(runner, { forward: 1, strafe: 0, run: true }, 0.1, grid);
    expect(runner.x - 0.5).toBeCloseTo(RUN_SPEED * 0.1, 5);
    expect(runner.x).toBeGreaterThan(walker.x);
  });

  it('normalises diagonal input so it is not faster', () => {
    const grid = createGrid(9, 9);
    grid.openAll();
    const straight = createPlayer(grid.at(4, 4));
    const diagonal = createPlayer(grid.at(4, 4));
    movePlayer(straight, { forward: 1, strafe: 0, run: false }, 0.1, grid);
    movePlayer(diagonal, { forward: 1, strafe: 1, run: false }, 0.1, grid);
    expect(diagonal.x - 4.5).toBeLessThanOrEqual(WALK_SPEED * 0.1 + 1e-9);
  });

  it('keeps the angle in [-PI, PI]', () => {
    const player = createPlayer(createGrid(3, 3).at(1, 1));
    rotatePlayer(player, Math.PI * 3);
    expect(player.angle).toBeGreaterThanOrEqual(-Math.PI);
    expect(player.angle).toBeLessThanOrEqual(Math.PI);
  });
});
