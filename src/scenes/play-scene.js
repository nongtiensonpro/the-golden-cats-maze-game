/**
 * PlayScene: one level in motion. It owns the level, the sim loop, the HUD,
 * the pause/win overlays and the transition to the next level. Input from the
 * controller/touch drives the sim; the sim's events drive audio and visuals.
 */
import { EYE_HEIGHT, createController } from '../player/controller.js';
import { createTouchControls } from '../player/touch.js';
import { createHud } from '../ui/hud.js';
import { createPauseOverlay, createSettingsOverlay, createWinOverlay } from '../ui/overlays.js';
import { createLevelScene } from './level-scene.js';
import { buildLevel } from '../sim/build-level.js';
import { nextLevel } from '../sim/levels.js';
import { scoreFor, starsFor } from '../sim/rules.js';
import { recordResult, writeSave } from '../platform/save.js';
import { sanitizeSettings } from '../platform/settings.js';

/** Audio-vs-gameplay triggers per event type. */
const SFX_FOR_EVENT = {
  'crystal:collected': 'crystal',
  'oil:collected': 'oil',
  'gate:opened': 'gate',
  'level:won': 'win',
};

/** Seconds between two footstep sounds while moving. */
const FOOTSTEP_INTERVAL = 0.55;

/**
 * @typedef {object} PlayScene
 * @property {(payload?: unknown) => void} enter
 * @property {(dt: number) => void} update
 * @property {() => void} exit
 * @property {() => void} pause
 * @property {() => void} resume
 * @property {() => void} requestLock
 */

/**
 * Creates the play scene factory.
 *
 * @param {{
 *   renderer: ReturnType<typeof import('../render/renderer.js').createRenderer>,
 *   materials: import('../render/materials.js').MaterialLibrary,
 *   uiRoot: HTMLElement,
 *   canvas: HTMLCanvasElement,
 *   audio: import('../audio/audio.js').AudioSystem,
 *   save: import('../platform/save.js').SaveData,
 *   levels: import('../sim/levels.js').LevelConfig[],
 *   onLevelFinished: (save: import('../platform/save.js').SaveData) => void,
 *   onQuit: () => void,
 * }} options
 * @returns {PlayScene}
 */
export function createPlayScene({
  renderer,
  materials,
  uiRoot,
  canvas,
  audio,
  save,
  levels,
  onLevelFinished,
  onQuit,
}) {
  /** @type {import('../sim/levels.js').LevelConfig | null} */
  let config = null;
  /** @type {import('./level-scene.js').LevelScene | null} */
  let levelScene = null;
  /** @type {import('../ui/hud.js').Hud | null} */
  let hud = null;
  /** @type {ReturnType<typeof createController> | null} */
  let controller = null;
  /** @type {ReturnType<typeof createTouchControls> | null} */
  let touch = null;
  /** @type {ReturnType<typeof createPauseOverlay> | null} */
  let pauseOverlay = null;
  /** @type {ReturnType<typeof createSettingsOverlay> | null} */
  let settingsOverlay = null;
  /** @type {ReturnType<typeof createWinOverlay> | null} */
  let winOverlay = null;
  /** @type {import('../sim/build-level.js').BuiltLevel | null} */
  let built = null;
  let isPaused = false;
  let elapsed = 0;
  let stepTimer = 0;
  let currentSave = save;

  function openSettings() {
    settingsOverlay?.dispose();
    settingsOverlay = createSettingsOverlay({
      settings: sanitizeSettings(currentSave.settings),
      onChange(next) {
        currentSave = { ...currentSave, settings: sanitizeSettings(next) };
        writeSave(currentSave);
        renderer.setQuality(currentSave.settings.quality);
        renderer.setFov(currentSave.settings.fov);
        if (levelScene) renderer.postfx.apply(currentSave.settings.quality, levelScene.theme);
        audio.setVolume(currentSave.settings.volume);
      },
      onClose() {
        settingsOverlay?.hide();
        settingsOverlay?.dispose();
        settingsOverlay = null;
      },
    });
    uiRoot.append(settingsOverlay.element);
    settingsOverlay.show();
  }

  /**
   * Rebuilds the level on screen from scratch.
   *
   * @param {string} levelId
   */
  function startLevel(levelId) {
    teardown();
    config = levels.find((level) => level.id === levelId) ?? levels[0];
    built = buildLevel(config);
    levelScene = createLevelScene({ built, config, materials, scene: renderer.scene });
    renderer.camera.position.set(built.sim.player.x * 3.2, EYE_HEIGHT, built.sim.player.y * 3.2);
    renderer.postfx.setScene(renderer.camera, renderer.scene);
    renderer.postfx.apply(currentSave.settings.quality, levelScene.theme);

    hud = createHud({ root: uiRoot, levelName: config.name });
    controller = createController({ canvas });
    if (globalThis.matchMedia?.('(pointer: coarse)').matches ?? false)
      touch = createTouchControls({ root: uiRoot });

    pauseOverlay = createPauseOverlay({
      onResume() {
        pauseOverlay?.hide();
        isPaused = false;
        controller?.requestLock();
      },
      onSettings: openSettings,
      onQuit,
    });
    uiRoot.append(pauseOverlay.element);

    winOverlay = createWinOverlay({
      onNext() {
        const upcoming = config ? nextLevel(config.id) : null;
        if (upcoming) startLevel(upcoming.id);
      },
      onMenu: onQuit,
    });
    uiRoot.append(winOverlay.element);
    elapsed = 0;
    stepTimer = 0;
    isPaused = false;
  }

  function finishLevel() {
    if (!config || !built) return;
    const state = built.sim.snapshot();
    const stars = starsFor({
      seconds: state.seconds,
      parTime: config.parTime,
      exploredRatio: state.exploredRatio,
    });
    const score = scoreFor({
      seconds: state.seconds,
      steps: state.steps,
      crystals: state.crystals,
      exploredRatio: state.exploredRatio,
    });
    currentSave = recordResult(currentSave, config.id, { stars, seconds: state.seconds, score });
    const upcoming = nextLevel(config.id);
    if (upcoming) currentSave = { ...currentSave, unlockedLevel: upcoming.id };
    writeSave(currentSave);
    onLevelFinished(currentSave);
    document.exitPointerLock?.();
    winOverlay?.showResult({
      stars,
      seconds: state.seconds,
      score,
      isLastLevel: upcoming === null,
    });
  }

  function teardown() {
    hud?.dispose();
    controller?.dispose();
    touch?.dispose();
    pauseOverlay?.dispose();
    settingsOverlay?.dispose();
    winOverlay?.dispose();
    levelScene?.dispose();
    document.exitPointerLock?.();
    hud = null;
    controller = null;
    touch = null;
    levelScene = null;
    pauseOverlay = null;
    winOverlay = null;
    settingsOverlay = null;
    built = null;
  }

  /**
   * Forwards sim events to audio + HUD + level visuals.
   *
   * @param {{type: string, [key: string]: unknown}[]} events
   */
  function handleEvents(events) {
    levelScene?.onEvents(events);
    for (const event of events) {
      const sfxName = SFX_FOR_EVENT[event.type];
      if (sfxName) audio.sfx[sfxName]();
      if (event.type === 'gate:opened') hud?.toast('Cổng đã mở — tìm lối ra!');
      else if (event.type === 'level:won') finishLevel();
    }
  }

  return {
    enter(payload) {
      startLevel(typeof payload === 'string' ? payload : save.unlockedLevel);
    },

    update(dt) {
      if (!built || !levelScene || !hud) return;
      const state = built.sim.snapshot();
      hud.update({ ...state, gridSize: { cols: built.grid.cols, rows: built.grid.rows } });

      if (isPaused || state.status !== 'playing') {
        levelScene.sync(dt, elapsed);
        return;
      }

      const look = (controller?.consumeLook() ?? 0) + (touch?.consumeLook() ?? 0);
      if (look !== 0) built.sim.rotate(look * currentSave.settings.sensitivity);

      const input = controller?.readInput() ??
        touch?.readInput() ?? { forward: 0, strafe: 0, run: false };
      handleEvents(built.sim.update(dt, input));

      const isMoving = input.forward !== 0 || input.strafe !== 0;
      stepTimer = isMoving ? stepTimer + dt : 0;
      if (stepTimer > FOOTSTEP_INTERVAL) {
        stepTimer = 0;
        audio.sfx.footstep();
      }

      const next = built.sim.snapshot();
      audio.setDepth(next.exploredRatio);
      const bob =
        currentSave.settings.isHeadBobEnabled && input.forward !== 0
          ? Math.sin(elapsed * 9) * 0.035
          : 0;
      renderer.camera.position.set(next.x * 3.2, EYE_HEIGHT + bob, next.y * 3.2);
      // Sim angle 0 faces +x; a three.js camera looks down -z, so subtract PI/2 (adding it faces backwards).
      renderer.camera.rotation.set(0, -next.angle - Math.PI / 2, 0);
      levelScene.sync(dt, elapsed);
      elapsed += dt;
    },

    pause() {
      isPaused = true;
      pauseOverlay?.show();
      document.exitPointerLock?.();
    },

    resume() {
      isPaused = false;
      pauseOverlay?.hide();
    },

    requestLock() {
      controller?.requestLock();
    },

    exit: teardown,
  };
}
