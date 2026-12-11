/**
 * Ambient dust motes: a few hundred points drifting slowly through the maze.
 * Pure GPU-side animation (positions updated on the CPU for this small count),
 * toggled off on the low quality preset.
 */
import { BufferGeometry, Float32BufferAttribute, Points, PointsMaterial } from 'three';
import { createRng } from '../core/rng.js';

/**
 * @typedef {object} Dust
 * @property {Points} points
 * @property {(dt: number) => void} update
 * @property {(isVisible: boolean) => void} setVisible
 * @property {() => void} dispose
 */

/**
 * Creates drifting dust motes filling the maze volume.
 *
 * @param {{width: number, depth: number, height: number, count?: number, colour?: string}} options
 * @returns {Dust}
 */
export function createDust({ width, depth, height, count = 350, colour = '#8899aa' }) {
  const rng = createRng('dust');
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = rng.next() * width;
    positions[index * 3 + 1] = rng.next() * height;
    positions[index * 3 + 2] = rng.next() * depth;
    speeds[index] = 0.05 + rng.next() * 0.1;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  const material = new PointsMaterial({
    color: colour,
    size: 0.06,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const points = new Points(geometry, material);

  return {
    points,
    update(dt) {
      const attribute = geometry.getAttribute('position');
      for (let index = 0; index < count; index += 1) {
        const y = attribute.getY(index) + speeds[index] * dt;
        attribute.setY(index, y > height ? 0 : y);
      }
      attribute.needsUpdate = true;
    },
    setVisible(isVisible) {
      points.visible = isVisible;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
