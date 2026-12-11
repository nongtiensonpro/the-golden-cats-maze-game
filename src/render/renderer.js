/**
 * Renderer setup: owns the WebGLRenderer, camera, resize handling and quality
 * presets. One renderer for the whole app - levels only swap their scene.
 */
import {
  ACESFilmicToneMapping,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { createPostFx } from './postfx.js';

/** Camera field of view; tunable from settings for motion-sickness comfort. */
export const DEFAULT_FOV = 72;
const NEAR = 0.1;
const FAR = 120;

/**
 * @typedef {object} RenderApp
 * @property {WebGLRenderer} renderer
 * @property {Scene} scene
 * @property {PerspectiveCamera} camera
 * @property {ReturnType<typeof createPostFx>} postfx
 * @property {(quality: 'low'|'medium'|'high') => void} setQuality
 * @property {(fov: number) => void} setFov
 * @property {(dt: number) => void} render
 * @property {() => void} dispose
 */

/**
 * Creates the renderer and its scene/camera.
 *
 * @param {{canvas: HTMLCanvasElement, fov?: number}} options
 * @returns {RenderApp}
 */
export function createRenderer({ canvas, fov = DEFAULT_FOV }) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio ?? 1, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, NEAR, FAR);
  const postfx = createPostFx(renderer);
  // RenderPass needs a real camera/scene from the first frame on: rendering
  // with null throws inside three.js and kills the animation loop for good.
  postfx.setScene(camera, scene);

  /** @type {'low'|'medium'|'high'} */
  let quality = 'high';

  function resize() {
    const width = canvas.clientWidth || globalThis.innerWidth;
    const height = canvas.clientHeight || globalThis.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    postfx.setSize(width, height, renderer.getPixelRatio());
  }

  const onResize = () => resize();
  addEventListener('resize', onResize);
  resize();

  return {
    renderer,
    scene,
    camera,
    postfx,
    setQuality(nextQuality) {
      quality = nextQuality;
      renderer.setPixelRatio(
        Math.min(globalThis.devicePixelRatio ?? 1, quality === 'high' ? 2 : 1),
      );
      resize();
    },
    setFov(nextFov) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    },
    render(dt) {
      postfx.render(dt);
    },
    dispose() {
      removeEventListener('resize', onResize);
      postfx.dispose();
      renderer.dispose();
    },
  };
}
