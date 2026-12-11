/**
 * Post-processing: bloom is what makes the crystals and gate glow. The chain is
 * RenderPass -> UnrealBloomPass -> OutputPass (tone mapping + colour space).
 * Quality presets decide whether bloom runs at all and at which resolution.
 */
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Vector2 } from 'three';

/**
 * @typedef {'low'|'medium'|'high'} Quality
 */

/**
 * @typedef {object} PostFx
 * @property {(quality: Quality, theme: import('./themes.js').Theme) => void} apply
 * @property {(camera: import('three').Camera, scene: import('three').Scene) => void} setScene
 * @property {(dt: number) => void} render
 * @property {(width: number, height: number, pixelRatio: number) => void} setSize
 * @property {() => void} dispose
 */

/**
 * Creates the post-processing chain for a renderer.
 *
 * @param {import('three').WebGLRenderer} renderer
 * @returns {PostFx}
 */
export function createPostFx(renderer) {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(
    /** @type {import('three').Scene} */ (null),
    /** @type {import('three').Camera} */ (null),
  );
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.55, 0.4, 0.85);
  const output = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloom);
  composer.addPass(output);

  /** @type {Quality} */
  let quality = 'high';

  return {
    setScene(camera, scene) {
      renderPass.camera = camera;
      renderPass.scene = scene;
    },
    apply(nextQuality, theme) {
      quality = nextQuality;
      bloom.enabled = quality !== 'low';
      bloom.strength = theme.bloomStrength;
      bloom.threshold = quality === 'high' ? 0.85 : 1;
    },
    render(dt) {
      if (quality === 'low') {
        renderer.render(renderPass.scene, renderPass.camera);
        return;
      }
      composer.render(dt);
    },
    setSize(width, height, pixelRatio) {
      composer.setPixelRatio(Math.min(pixelRatio, quality === 'high' ? 2 : 1.5));
      composer.setSize(width, height);
      bloom.setSize(width, height);
    },
    dispose() {
      composer.dispose();
    },
  };
}
