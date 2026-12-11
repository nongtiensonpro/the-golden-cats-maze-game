/**
 * Material library: one place that creates (and owns) every material the game
 * uses. Materials are cached by key so repeated levels reuse GPU programs
 * instead of recompiling shaders every time.
 */
import { MeshStandardMaterial } from 'three';
import { createStoneTexture, createFloorTexture } from './textures.js';

/**
 * @typedef {object} MaterialLibrary
 * @property {(theme: import('./themes.js').Theme) => import('three').MeshStandardMaterial} walls
 * @property {(theme: import('./themes.js').Theme) => import('three').MeshStandardMaterial} floor
 * @property {(theme: import('./themes.js').Theme) => import('three').MeshStandardMaterial} ceiling
 * @property {(colour: string, intensity?: number) => import('three').MeshStandardMaterial} emissive
 * @property {() => void} dispose
 */

/**
 * Creates a material library with its own texture cache.
 *
 * @returns {MaterialLibrary}
 */
export function createMaterialLibrary() {
  /** @type {Map<string, import('three').Material>} */
  const cache = new Map();
  const stone = createStoneTexture({ seed: 'lumen-stone', repeat: 2 });
  const floorTexture = createFloorTexture({ seed: 'lumen-floor', repeat: 8 });

  /**
   * Returns the cached material for a key, creating it on first use.
   *
   * @param {string} key
   * @param {() => import('three').Material} factory
   * @returns {import('three').Material}
   */
  function cached(key, factory) {
    if (!cache.has(key)) cache.set(key, factory());
    return cache.get(key);
  }

  return {
    walls: (theme) =>
      cached(
        `walls:${theme.name}`,
        () =>
          new MeshStandardMaterial({
            map: stone,
            color: theme.wall,
            roughness: 0.92,
            metalness: 0.02,
          }),
      ),
    floor: (theme) =>
      cached(
        `floor:${theme.name}`,
        () =>
          new MeshStandardMaterial({
            map: floorTexture,
            color: theme.floor,
            roughness: 0.85,
            metalness: 0.05,
          }),
      ),
    ceiling: (theme) =>
      cached(
        `ceiling:${theme.name}`,
        () => new MeshStandardMaterial({ color: theme.ceiling, roughness: 1, metalness: 0 }),
      ),
    emissive: (colour, intensity = 2) =>
      cached(`emissive:${colour}:${intensity}`, () => {
        const material = new MeshStandardMaterial({
          color: colour,
          emissive: colour,
          emissiveIntensity: intensity,
          roughness: 0.3,
          metalness: 0.1,
        });
        // Unlit glow: keep the colour out of tone mapping so bloom picks it up.
        material.toneMapped = false;
        return material;
      }),
    dispose() {
      for (const material of cache.values()) material.dispose();
      cache.clear();
      stone.dispose();
      floorTexture.dispose();
    },
  };
}
