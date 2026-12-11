/**
 * GameSim: the whole playable level as pure state + update(dt, input).
 * It returns a list of events instead of calling the event bus, so the sim
 * never depends on UI, audio or the DOM - the scene forwards them.
 *
 * One level = { grid, layout } from buildLevel(). The sim owns the player,
 * oil, crystals, the gate and the run statistics.
 */
import { createPlayer, movePlayer, rotatePlayer } from './player.js';
import { MAX_OIL, OIL_PICKUP_AMOUNT, lampRadius, oilDrain } from './rules.js';

/** How close (in cells) the player must be to collect something. */
export const PICKUP_RADIUS = 0.5;
/** How close the player must be to the gate to finish the level. */
export const GATE_RADIUS = 0.5;

/**
 * @typedef {'playing'|'won'} GameStatus
 * @typedef {{type: string, [key: string]: unknown}} GameEvent
 * @typedef {{forward: number, strafe: number, run: boolean}} MoveInput
 */

/**
 * Creates the mutable state of one run.
 *
 * @param {{grid: import('./grid.js').Grid, layout: import('./layout.js').Layout, config?: {startOil?: number}}} options
 * @returns {object} the sim facade
 */
export function createGameSim({ grid, layout, config = {} }) {
  const player = createPlayer(layout.start);
  const collected = new Set();
  const oilTaken = new Set();
  const explored = new Set([layout.start]);
  const state = {
    oil: Math.min(config.startOil ?? MAX_OIL, MAX_OIL),
    gateOpen: false,
    status: /** @type {GameStatus} */ ('playing'),
    seconds: 0,
    steps: 0,
    lastCell: layout.start,
  };

  const cellOf = () => grid.at(Math.floor(player.x), Math.floor(player.y));
  const isWithin = (cell, radius) =>
    Math.hypot(player.x - (cell.x + 0.5), player.y - (cell.y + 0.5)) < radius;

  /**
   * Collects crystals and oil the player is standing on.
   *
   * @param {GameEvent[]} events
   */
  function collectPickups(events) {
    for (const crystal of layout.crystals) {
      if (collected.has(crystal) || !isWithin(crystal, PICKUP_RADIUS)) continue;
      collected.add(crystal);
      events.push({ type: 'crystal:collected', cell: crystal });
      if (collected.size !== layout.crystals.length) continue;
      state.gateOpen = true;
      events.push({ type: 'gate:opened', cell: layout.gate });
    }
    for (const flask of layout.oilPickups) {
      if (oilTaken.has(flask) || !isWithin(flask, PICKUP_RADIUS)) continue;
      oilTaken.add(flask);
      state.oil = Math.min(MAX_OIL, state.oil + OIL_PICKUP_AMOUNT);
      events.push({ type: 'oil:collected', cell: flask });
    }
  }

  /**
   * Records the cell the player just entered (steps + fog of war).
   *
   * @param {GameEvent[]} events
   */
  function trackCell(events) {
    const cell = cellOf();
    if (!cell || cell === state.lastCell) return;
    state.lastCell = cell;
    state.steps += 1;
    if (explored.has(cell)) return;
    explored.add(cell);
    events.push({ type: 'cell:explored', cell });
  }

  /**
   * Advances the run by dt seconds.
   *
   * @param {number} dt
   * @param {MoveInput} input
   * @returns {GameEvent[]}
   */
  function update(dt, input) {
    const events = [];
    if (state.status !== 'playing') return events;

    state.seconds += dt;
    const result = movePlayer(player, input, dt, grid);
    state.oil = Math.max(0, state.oil - oilDrain(dt, input.run && result.moved > 0));

    trackCell(events);

    collectPickups(events);

    if (state.gateOpen && isWithin(layout.gate, GATE_RADIUS)) {
      state.status = 'won';
      events.push({ type: 'level:won', seconds: state.seconds, steps: state.steps });
    }
    return events;
  }

  /**
   * Read-only view for HUD, render and tests.
   *
   * @returns {object}
   */
  function snapshot() {
    return {
      x: player.x,
      y: player.y,
      angle: player.angle,
      oil: state.oil,
      lampRadius: lampRadius(state.oil),
      crystals: collected.size,
      crystalsTotal: layout.crystals.length,
      gateOpen: state.gateOpen,
      status: state.status,
      seconds: state.seconds,
      steps: state.steps,
      exploredRatio: explored.size / grid.cells.length,
      explored,
    };
  }

  return {
    update,
    snapshot,
    player,
    layout,
    grid,
    /**
     * Rotates the player (mouse / touch look).
     *
     * @param {number} delta radians
     * @returns {void}
     */
    rotate(delta) {
      rotatePlayer(player, delta);
    },
    /**
     * Cells already visited, for the minimap.
     *
     * @returns {Set<import('./grid.js').Cell>}
     */
    exploredCells: () => explored,
    collectedCrystals: () => collected,
    takenOil: () => oilTaken,
  };
}
