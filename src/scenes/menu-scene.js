/**
 * MenuScene: the front screen. It owns the menu overlay and the ambient
 * background (a slowly turning crystal field) shown behind it.
 */
import { Group, Mesh, OctahedronGeometry, PointLight, AmbientLight } from 'three';
import { createMenuOverlay } from '../ui/overlays.js';
import { themeByKey } from '../render/themes.js';

/**
 * @typedef {object} MenuScene
 * @property {() => void} enter
 * @property {(dt: number) => void} update
 * @property {() => void} exit
 */

/**
 * Builds the menu scene.
 *
 * @param {{scene: import('three').Scene, materials: import('../render/materials.js').MaterialLibrary, uiRoot: HTMLElement, save: import('../platform/save.js').SaveData, levels: import('../sim/levels.js').LevelConfig[], onPlay: (levelId: string) => void, onSettings: () => void}} options
 * @returns {MenuScene}
 */
export function createMenuScene({ scene, materials, uiRoot, save, levels, onPlay, onSettings }) {
  const theme = themeByKey('da-co');
  const group = new Group();
  const geometry = new OctahedronGeometry(0.6, 0);
  const shards = Array.from({ length: 7 }, (_, index) => {
    const shard = new Mesh(geometry, materials.emissive(theme.crystal, 1.6 + index * 0.1));
    const angle = (index / 7) * Math.PI * 2;
    shard.position.set(
      Math.cos(angle) * (4 + index),
      1.5 + (index % 3),
      Math.sin(angle) * (4 + index),
    );
    group.add(shard);
    return shard;
  });
  group.add(new AmbientLight(theme.ambient, 0.5));
  const glow = new PointLight(theme.crystal, 12, 40, 2);
  glow.position.set(0, 3, 4);
  group.add(glow);

  const overlay = createMenuOverlay({ levels, save, onPlay, onSettings });
  uiRoot.append(overlay.element);
  let elapsed = 0;

  return {
    enter() {
      scene.add(group);
      overlay.show();
    },
    update(dt) {
      elapsed += dt;
      for (const [index, shard] of shards.entries()) {
        shard.rotation.y += dt * (0.2 + index * 0.05);
        shard.position.y = 1.5 + (index % 3) + Math.sin(elapsed + index) * 0.2;
      }
    },
    exit() {
      overlay.hide();
      overlay.dispose();
      scene.remove(group);
      geometry.dispose();
    },
  };
}
