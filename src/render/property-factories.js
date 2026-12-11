/**
 * Interactive props: crystals, the exit gate and oil flasks. Each one is a
 * small self-contained object with update(dt, elapsed) for animation and a
 * `cell` so the level scene can remove it when collected.
 *
 * Every prop's `object` is a Group that owns its meshes and lights, so adding
 * or removing a prop is a single group.add/removeFromParent.
 */
import {
  ConeGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  OctahedronGeometry,
  PointLight,
  TorusGeometry,
} from 'three';
import { CELL_SIZE, cellToWorld } from './maze-mesh.js';

/**
 * @typedef {object} Prop
 * @property {Group} object
 * @property {import('../sim/grid.js').Cell} cell
 * @property {(dt: number, elapsed: number) => void} update
 * @property {() => void} dispose
 */

/**
 * Crystal: a spinning octahedron with a soft point light.
 *
 * @param {import('../sim/grid.js').Cell} cell
 * @param {import('./materials.js').MaterialLibrary} materials
 * @param {import('./themes.js').Theme} theme
 * @returns {Prop}
 */
export function createCrystal(cell, materials, theme) {
  const geometry = new OctahedronGeometry(0.45, 0);
  const mesh = new Mesh(geometry, materials.emissive(theme.crystal, 2.4));
  const { x, z } = cellToWorld(cell.x, cell.y);
  mesh.position.set(x, 1.4, z);
  const light = new PointLight(theme.crystal, 6, CELL_SIZE * 2.5, 2);
  light.position.set(x, 1.4, z);
  const group = new Group();
  group.add(mesh, light);

  return {
    object: group,
    cell,
    update(dt, elapsed) {
      mesh.rotation.y += dt * 1.4;
      mesh.position.y = 1.4 + Math.sin(elapsed * 2) * 0.12;
      light.intensity = 5 + Math.sin(elapsed * 3) * 1.5;
    },
    dispose() {
      geometry.dispose();
      group.removeFromParent();
    },
  };
}

/**
 * Oil flask: a small cone with an amber glow.
 *
 * @param {import('../sim/grid.js').Cell} cell
 * @param {import('./materials.js').MaterialLibrary} materials
 * @param {import('./themes.js').Theme} theme
 * @returns {Prop}
 */
export function createOilFlask(cell, materials, theme) {
  const geometry = new ConeGeometry(0.22, 0.5, 8);
  const mesh = new Mesh(geometry, materials.emissive(theme.oil, 1.6));
  const { x, z } = cellToWorld(cell.x, cell.y);
  mesh.position.set(x, 0.4, z);
  const group = new Group();
  group.add(mesh);

  return {
    object: group,
    cell,
    update(dt, elapsed) {
      mesh.rotation.y += dt * 0.8;
      mesh.position.y = 0.4 + Math.sin(elapsed * 1.5) * 0.06;
    },
    dispose() {
      geometry.dispose();
      group.removeFromParent();
    },
  };
}

/**
 * Exit gate: a torus portal. Closed = dim ring; open = bright, pulsing ring.
 *
 * @param {import('../sim/grid.js').Cell} cell
 * @param {import('./materials.js').MaterialLibrary} materials
 * @param {import('./themes.js').Theme} theme
 * @returns {Prop & {setOpen: (isOpen: boolean) => void}}
 */
export function createGate(cell, materials, theme) {
  const ringGeometry = new TorusGeometry(1, 0.12, 12, 40);
  const ring = new Mesh(ringGeometry, materials.emissive(theme.gate, 0.4));
  const coreGeometry = new IcosahedronGeometry(0.5, 1);
  const core = new Mesh(coreGeometry, materials.emissive(theme.gate, 0.2));
  const { x, z } = cellToWorld(cell.x, cell.y);
  ring.position.set(x, 1.6, z);
  ring.rotation.x = Math.PI / 2;
  core.position.set(x, 1.6, z);
  const light = new PointLight(theme.gate, 0, CELL_SIZE * 4, 2);
  light.position.set(x, 1.6, z);
  const group = new Group();
  group.add(ring, core, light);

  let isOpen = false;
  return {
    object: group,
    cell,
    setOpen(value) {
      isOpen = value;
      ring.material = materials.emissive(theme.gate, value ? 3 : 0.4);
      core.material = materials.emissive(theme.gate, value ? 2.5 : 0.2);
      light.intensity = value ? 12 : 0;
    },
    update(dt, elapsed) {
      ring.rotation.z += dt * (isOpen ? 0.9 : 0.15);
      core.rotation.y += dt * 0.5;
      if (isOpen) light.intensity = 10 + Math.sin(elapsed * 4) * 3;
    },
    dispose() {
      ringGeometry.dispose();
      coreGeometry.dispose();
      group.removeFromParent();
    },
  };
}
