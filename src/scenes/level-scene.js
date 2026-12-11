/**
 * LevelScene: brings one built level to life - maze mesh, props, lights, dust -
 * and keeps the 3D world in sync with the sim each frame. It only *reads* sim
 * state; all mutation happens in the sim, which the scene forwards input to.
 */
import { AmbientLight, FogExp2, Group, HemisphereLight, PointLight } from 'three';
import { CELL_SIZE, WALL_HEIGHT, createMazeMesh } from '../render/maze-mesh.js';
import { createCrystal, createGate, createOilFlask } from '../render/property-factories.js';
import { createDust } from '../render/particles.js';
import { themeByKey } from '../render/themes.js';

/**
 * Removes and disposes one prop from a map by cell.
 *
 * @param {Map<import('../sim/grid.js').Cell, import('../render/property-factories.js').Prop>} properties
 * @param {import('../sim/grid.js').Cell} cell
 */
function removeProperty(properties, cell) {
  const property = properties.get(cell);
  if (!property) return;
  property.dispose();
  properties.delete(cell);
}

/**
 * @typedef {object} LevelScene
 * @property {Group} group
 * @property {import('../render/themes.js').Theme} theme
 * @property {(dt: number, elapsed: number) => void} sync
 * @property {(events: {type: string, [key: string]: unknown}[]) => void} onEvents
 * @property {() => void} dispose
 */

/**
 * Builds the 3D representation of a level.
 *
 * @param {{built: import('../sim/build-level.js').BuiltLevel, config: import('../sim/levels.js').LevelConfig, materials: import('../render/materials.js').MaterialLibrary, scene: import('three').Scene}} options
 * @returns {LevelScene}
 */
export function createLevelScene({ built, config, materials, scene }) {
  const theme = themeByKey(config.theme);
  const group = new Group();

  // Fog is the whole atmosphere: short sight is the game.
  scene.fog = new FogExp2(theme.fog, theme.fogDensity);

  const maze = createMazeMesh(built.grid, {
    wallMaterial: materials.walls(theme),
    floorMaterial: materials.floor(theme),
    ceilingMaterial: materials.ceiling(theme),
  });
  group.add(maze.group);

  group.add(new HemisphereLight(theme.ambient, theme.floor, 0.7));
  group.add(new AmbientLight(theme.ambient, 0.35));

  // The player's lantern: a warm point light that follows the player.
  const lamp = new PointLight(theme.lamp, 20, 0, 1.6);
  group.add(lamp);

  /** @type {Map<import('../sim/grid.js').Cell, import('../render/property-factories.js').Prop>} */
  const crystals = new Map();
  for (const cell of built.layout.crystals) {
    const crystal = createCrystal(cell, materials, theme);
    group.add(crystal.object);
    crystals.set(cell, crystal);
  }
  /** @type {Map<import('../sim/grid.js').Cell, import('../render/property-factories.js').Prop>} */
  const oilFlasks = new Map();
  for (const cell of built.layout.oilPickups) {
    const flask = createOilFlask(cell, materials, theme);
    group.add(flask.object);
    oilFlasks.set(cell, flask);
  }
  const gate = createGate(built.layout.gate, materials, theme);
  group.add(gate.object);

  const dust = createDust({
    width: built.grid.cols * CELL_SIZE,
    depth: built.grid.rows * CELL_SIZE,
    height: WALL_HEIGHT,
    colour: theme.accent,
  });
  group.add(dust.points);

  scene.add(group);

  return {
    group,
    theme,
    sync(dt, elapsed) {
      const state = built.sim.snapshot();
      lamp.position.set(state.x * CELL_SIZE, 1.5, state.y * CELL_SIZE);
      lamp.intensity = 8 + (state.lampRadius / 9) * 22;
      for (const crystal of crystals.values()) crystal.update(dt, elapsed);
      for (const flask of oilFlasks.values()) flask.update(dt, elapsed);
      gate.update(dt, elapsed);
      dust.update(dt);
      dust.setVisible(true);
    },
    onEvents(events) {
      /** @type {Record<string, (cell: import('../sim/grid.js').Cell) => void>} */
      const handlers = {
        'crystal:collected': (cell) => removeProperty(crystals, cell),
        'oil:collected': (cell) => removeProperty(oilFlasks, cell),
        'gate:opened': () => gate.setOpen(true),
      };
      for (const event of events)
        handlers[event.type]?.(/** @type {import('../sim/grid.js').Cell} */ (event.cell));
    },
    dispose() {
      for (const crystal of crystals.values()) crystal.dispose();
      for (const flask of oilFlasks.values()) flask.dispose();
      gate.dispose();
      dust.dispose();
      maze.dispose();
      scene.remove(group);
      scene.fog = null;
    },
  };
}
