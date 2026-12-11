/**
 * Turns a sim Grid into three.js geometry. This is the only bridge between the
 * pure maze data and the 3D world: walls become one InstancedMesh (a single
 * draw call for the whole maze), the floor and ceiling are two big planes.
 *
 * The sim works in "cell units" (1 unit per cell); the render world scales
 * everything by CELL_SIZE metres, so gameplay maths stays independent of looks.
 */
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { createRng } from '../core/rng.js';

/** Size of one maze cell in world metres. */
export const CELL_SIZE = 3.2;
/** Base wall height in metres; walls vary slightly for an uneven ruin look. */
export const WALL_HEIGHT = 3.4;
/** Thickness of wall boxes. */
const WALL_THICKNESS = 0.35;
/** Half-cell offsets that put each wall on its cell edge. */
const OFFSET_X = { N: 0, S: 0, E: 0.5, W: -0.5 };
const OFFSET_Y = { N: -0.5, S: 0.5, E: 0, W: 0 };

/**
 * Deterministic pseudo-random height for a wall, from its position only.
 * Position-based (not order-based) so the same maze always looks the same.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} variant
 * @returns {number}
 */
function heightAt(x, y, variant) {
  const rng = createRng(`height:${x}:${y}:${variant}`);
  return WALL_HEIGHT + rng.next() * 0.9;
}

/**
 * Longest wall side (north-south or east-west) in metres.
 *
 * @param {'N'|'E'|'S'|'W'} direction
 * @returns {number}
 */
function wallLengthAlong(direction) {
  return direction === 'N' || direction === 'S' ? CELL_SIZE + WALL_THICKNESS : WALL_THICKNESS;
}

/**
 * Wall thickness across the passage.
 *
 * @param {'N'|'E'|'S'|'W'} direction
 * @returns {number}
 */
function wallThicknessAcross(direction) {
  return direction === 'N' || direction === 'S' ? WALL_THICKNESS : CELL_SIZE + WALL_THICKNESS;
}

/**
 * @typedef {object} MazeMesh
 * @property {import('three').Group} group
 * @property {InstancedMesh} walls
 * @property {Mesh} floor
 * @property {Mesh} ceiling
 * @property {number} wallCount
 * @property {() => void} dispose
 */

/**
 * Builds the static geometry of one maze.
 *
 * @param {import('../sim/grid.js').Grid} grid
 * @param {{wallMaterial: import('three').Material, floorMaterial: import('three').Material, ceilingMaterial: import('three').Material}} materials
 * @returns {MazeMesh}
 */
export function createMazeMesh(grid, materials) {
  // ---- count walls first: InstancedMesh needs its capacity up front ----
  /** @type {{x: number, y: number, direction: 'N'|'W', variant: number}[]} */
  const wallSpecs = [];
  for (const cell of grid.cells) {
    // Only north and west: every wall is reported once, from its lower cell.
    if (grid.hasWall(cell, 'N'))
      wallSpecs.push({ x: cell.x, y: cell.y, direction: 'N', variant: 0 });
    if (grid.hasWall(cell, 'W'))
      wallSpecs.push({ x: cell.x, y: cell.y, direction: 'W', variant: 1 });
    // Outer border: south edge of the last row and east edge of the last column.
    if (cell.y === grid.rows - 1 && grid.hasWall(cell, 'S')) {
      wallSpecs.push({ x: cell.x, y: cell.y, direction: 'S', variant: 2 });
    }
    if (cell.x === grid.cols - 1 && grid.hasWall(cell, 'E')) {
      wallSpecs.push({ x: cell.x, y: cell.y, direction: 'E', variant: 3 });
    }
  }

  const geometry = new BoxGeometry(1, 1, 1);
  const walls = new InstancedMesh(geometry, materials.wallMaterial, wallSpecs.length);
  const matrix = new Matrix4();
  const position = new Vector3();
  const scale = new Vector3();
  const quaternion = new Quaternion();

  for (const [index, spec] of wallSpecs.entries()) {
    const height = heightAt(spec.x, spec.y, spec.variant);
    // Wall lies on the cell edge: offset by half a cell along its normal.
    const offsetX = OFFSET_X[spec.direction];
    const offsetY = OFFSET_Y[spec.direction];
    position.set(
      (spec.x + 0.5 + offsetX) * CELL_SIZE,
      height / 2,
      (spec.y + 0.5 + offsetY) * CELL_SIZE,
    );
    scale.set(wallLengthAlong(spec.direction), height, wallThicknessAcross(spec.direction));
    matrix.compose(position, quaternion, scale);
    walls.setMatrixAt(index, matrix);
  }
  walls.instanceMatrix.needsUpdate = true;
  walls.castShadow = false;
  walls.receiveShadow = false;

  // ---- floor and ceiling ----
  const width = grid.cols * CELL_SIZE;
  const depth = grid.rows * CELL_SIZE;
  const floor = new Mesh(new PlaneGeometry(width, depth), materials.floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(width / 2, 0, depth / 2);
  const ceiling = new Mesh(new PlaneGeometry(width, depth), materials.ceilingMaterial);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(width / 2, WALL_HEIGHT + 0.6, depth / 2);

  const group = new Group();
  group.add(walls, floor, ceiling);

  return {
    group,
    walls,
    floor,
    ceiling,
    wallCount: wallSpecs.length,
    dispose() {
      geometry.dispose();
      floor.geometry.dispose();
      ceiling.geometry.dispose();
      group.removeFromParent();
    },
  };
}

/**
 * Converts a sim cell coordinate to world metres (cell centre).
 *
 * @param {number} x
 * @param {number} y
 * @returns {{x: number, z: number}}
 */
export function cellToWorld(x, y) {
  return { x: (x + 0.5) * CELL_SIZE, z: (y + 0.5) * CELL_SIZE };
}
