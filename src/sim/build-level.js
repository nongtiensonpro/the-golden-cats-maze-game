/**
 * buildLevel: the one function that turns a level config into everything the
 * game needs - maze grid, layout, and the sim on top of them.
 */
import { createRng } from '../core/rng.js';
import { createGrid } from './grid.js';
import { generate } from './generators/index.js';
import { braid } from './braid.js';
import { createLayout } from './layout.js';
import { createGameSim } from './game-sim.js';

/**
 * @typedef {object} BuiltLevel
 * @property {import('./grid.js').Grid} grid
 * @property {import('./layout.js').Layout} layout
 * @property {ReturnType<typeof createGameSim>} sim
 * @property {string} seed
 */

/**
 * Generates and wires one level.
 *
 * @param {import('./levels.js').LevelConfig} config
 * @param {{seed?: string}} [options]
 * @returns {BuiltLevel}
 */
export function buildLevel(config, { seed = config.id } = {}) {
  const rng = createRng(seed);
  const grid = createGrid(config.cols, config.rows);
  generate(config.algorithm, grid, rng);
  braid(grid, rng, config.braid);
  const layout = createLayout(grid, rng, {
    crystals: config.crystals,
    oilPickups: config.oilPickups,
  });
  const sim = createGameSim({ grid, layout, config: { startOil: config.oil } });
  return { grid, layout, sim, seed };
}
