/**
 * Level layout: decides where the important things stand inside a generated
 * maze (entrance, exit gate, crystals, oil flasks, lanterns). Pure data
 * decisions only - the render layer turns cells into meshes.
 */
import { distances } from './pathfinder.js';

/**
 * @typedef {object} LayoutConfig
 * @property {import('./grid.js').Cell} [start]
 * @property {number} [crystals]
 * @property {number} [oilPickups]
 * @property {number} [lights]
 */

/**
 * @typedef {object} Layout
 * @property {import('./grid.js').Cell} start
 * @property {import('./grid.js').Cell} gate
 * @property {import('./grid.js').Cell[]} crystals
 * @property {import('./grid.js').Cell[]} oilPickups
 * @property {import('./grid.js').Cell[]} lights
 * @property {number} solutionLength
 */

/** Minimum Manhattan distance between two crystals. */
const CRYSTAL_SPACING = 3;

/**
 * Manhattan distance between two cells.
 *
 * @param {import('./grid.js').Cell} a
 * @param {import('./grid.js').Cell} b
 * @returns {number}
 */
function cellDistance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/**
 * The cell farthest from the entrance (BFS distance).
 *
 * @param {import('./grid.js').Grid} grid
 * @param {import('./grid.js').Cell} start
 * @returns {{cell: import('./grid.js').Cell, distance: number}}
 */
function farthestCell(grid, start) {
  let best = { cell: start, distance: 0 };
  for (const [cell, distance] of distances(grid, start)) {
    if (distance > best.distance) best = { cell, distance };
  }
  return best;
}

/**
 * Picks crystals: far cells, spread apart, never on a taken cell.
 *
 * @param {{cell: import('./grid.js').Cell, distance: number}[]} byDistance
 * @param {Set<import('./grid.js').Cell>} taken
 * @param {number} wanted
 * @param {number} minDistance
 * @returns {import('./grid.js').Cell[]}
 */
function pickCrystals(byDistance, taken, wanted, minDistance) {
  const crystals = [];
  for (const { cell, distance } of byDistance) {
    if (crystals.length >= wanted || distance < minDistance) break;
    if (
      taken.has(cell) ||
      crystals.some((crystal) => cellDistance(crystal, cell) < CRYSTAL_SPACING)
    )
      continue;
    crystals.push(cell);
    taken.add(cell);
  }
  return crystals;
}

/**
 * Decides the layout of one level.
 *
 * Rules that keep a level fair:
 * - the gate is the cell farthest from the entrance (longest possible route);
 * - crystals sit in the half of the maze farthest from the entrance and are
 *   spread apart, so they cannot all be found by accident in one corner;
 * - oil flasks prefer dead ends (a reward for exploring) and never overlap
 *   anything else;
 * - lanterns prefer junctions, where light matters most.
 *
 * @param {import('./grid.js').Grid} grid
 * @param {import('../core/rng.js').Rng} rng
 * @param {LayoutConfig} [config]
 * @returns {Layout}
 */
export function createLayout(grid, rng, config = {}) {
  const start = config.start ?? grid.at(0, 0);
  const farthest = farthestCell(grid, start);
  const gate = farthest.cell;
  const taken = new Set([start, gate]);
  const byDistance = Array.from(distances(grid, start), ([cell, distance]) => ({
    cell,
    distance,
  })).toSorted((a, b) => b.distance - a.distance);

  const crystals = pickCrystals(byDistance, taken, config.crystals ?? 3, farthest.distance * 0.5);

  // Oil flasks: dead ends first (a reward for exploring), then any remaining
  // cell, so a maze without dead ends (fully open grid) still gets flasks.
  const wantedOil = config.oilPickups ?? 4;
  const freeCells = grid.cells.filter((cell) => !taken.has(cell));
  const deadEnds = rng.shuffle(freeCells.filter((cell) => cell.links.size === 1));
  const corridors = rng.shuffle(freeCells.filter((cell) => cell.links.size > 1));
  const oilPickups = [...deadEnds, ...corridors].slice(0, wantedOil);
  for (const cell of oilPickups) taken.add(cell);

  // Lanterns: junctions first, then corners, then whatever is left.
  const lanternCandidates = rng
    .shuffle(grid.cells.filter((cell) => !taken.has(cell)))
    .toSorted((a, b) => b.links.size - a.links.size);
  const lights = lanternCandidates.slice(0, config.lights ?? 8);

  return { start, gate, crystals, oilPickups, lights, solutionLength: farthest.distance };
}
