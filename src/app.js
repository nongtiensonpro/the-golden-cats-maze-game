/**
 * App: owns the game loop and the scene stack. It knows *what* the game is made of,
 * not *how* any part works. New modes/screens are added as scenes, not here.
 */
import { createClock } from './core/clock.js';
import { createEventBus } from './core/event-bus.js';
import { createSceneManager } from './scenes/scene-manager.js';
import { createRenderer } from './render/renderer.js';
import { createMaterialLibrary } from './render/materials.js';
import { createAudio } from './audio/audio.js';
import { createStorage } from './platform/storage.js';
import { loadSave, writeSave } from './platform/save.js';
import { sanitizeSettings } from './platform/settings.js';
import { LEVELS } from './sim/levels.js';
import { createMenuScene } from './scenes/menu-scene.js';
import { createPlayScene } from './scenes/play-scene.js';

/**
 * Wires the core services together and returns the app facade.
 *
 * @param {{canvas: HTMLCanvasElement, uiRoot: HTMLElement}} mounts
 * @returns {{start: () => void, stop: () => void, scenes: object, events: object, mounts: object}}
 */
export function createApp({ canvas, uiRoot }) {
  const events = createEventBus();
  const scenes = createSceneManager();
  const clock = createClock();
  const renderer = createRenderer({ canvas });
  const materials = createMaterialLibrary();
  const audio = createAudio();
  const storage = createStorage();
  let save = loadSave(storage);
  save = { ...save, settings: sanitizeSettings(save.settings) };

  renderer.setQuality(save.settings.quality);
  renderer.setFov(save.settings.fov);

  /**
   * Applies the save everywhere the game reads it.
   *
   * @param {import('./platform/save.js').SaveData} next
   */
  function applySave(next) {
    save = next;
    writeSave(save, storage);
    renderer.setQuality(save.settings.quality);
    renderer.setFov(save.settings.fov);
    audio.setVolume(save.settings.volume);
  }

  const menuScene = createMenuScene({
    scene: renderer.scene,
    materials,
    uiRoot,
    save,
    levels: LEVELS,
    onPlay: (levelId) => scenes.change('play', levelId),
    onSettings: () => {
      scenes.push('settings');
    },
  });

  const playScene = createPlayScene({
    renderer,
    materials,
    uiRoot,
    canvas,
    audio,
    save,
    levels: LEVELS,
    onLevelFinished: (nextSave) => applySave(nextSave),
    onQuit: () => scenes.change('menu'),
  });

  scenes.register('menu', () => menuScene);
  scenes.register('play', () => playScene);

  let isRunning = false;

  /**
   * One frame of the whole app.
   *
   * @param {number} now timestamp in ms
   */
  function frame(now) {
    if (!isRunning) return;
    const dt = clock.tick(now);
    scenes.update(dt);
    renderer.render(dt);
    requestAnimationFrame(frame);
  }

  return {
    scenes,
    events,
    mounts: { canvas, uiRoot },
    start() {
      // Audio may only start after a user gesture; the first click/keypress unlocks it.
      const unlock = () => {
        audio.unlock();
        removeEventListener('pointerdown', unlock);
        removeEventListener('keydown', unlock);
      };
      addEventListener('pointerdown', unlock);
      addEventListener('keydown', unlock);

      // Pointer lock is a user-gesture API: clicking the canvas is the gesture.
      canvas.addEventListener('click', () => {
        if (scenes.top() === playScene) playScene.requestLock();
      });
      // Escape while locked pauses the run.
      document.addEventListener('pointerlockchange', () => {
        if (scenes.top() !== playScene) return;
        if (!document.pointerLockElement) playScene.pause();
      });

      isRunning = true;
      scenes.change('menu');
      requestAnimationFrame(frame);
    },
    stop() {
      isRunning = false;
    },
  };
}
