/**
 * Audio core: one AudioContext created lazily on the first user gesture
 * (browsers block audio before that), a master gain, and mute.
 */
import { createAmbient } from './ambient.js';
import { createSfx } from './sfx.js';

/**
 * @typedef {object} AudioSystem
 * @property {() => Promise<void>} unlock must be called from a user gesture
 * @property {() => boolean} isReady
 * @property {(isMuted: boolean) => void} setMuted
 * @property {(volume: number) => void} setVolume
 * @property {ReturnType<typeof createSfx>} sfx
 * @property {(depth: number) => void} setDepth adjusts the ambient drone to the maze depth
 * @property {() => void} dispose
 */

/**
 * Creates the audio system. Nothing starts until unlock().
 *
 * @returns {AudioSystem}
 */
export function createAudio() {
  /** @type {AudioContext | null} */
  let context = null;
  /** @type {GainNode | null} */
  let master = null;
  /** @type {ReturnType<typeof createAmbient> | null} */
  let ambient = null;
  const sfx = createSfx();

  return {
    async unlock() {
      if (context) {
        await context.resume();
        return;
      }
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      ambient = createAmbient(context, master);
      sfx.attach(context, master);
      await context.resume();
    },
    isReady() {
      return context !== null && context.state === 'running';
    },
    setMuted(isMuted) {
      if (master) master.gain.value = isMuted ? 0 : 0.5;
    },
    setVolume(volume) {
      if (master) master.gain.value = Math.min(Math.max(volume, 0), 1);
    },
    sfx,
    setDepth(depth) {
      ambient?.setDepth(depth);
    },
    dispose() {
      ambient?.dispose();
      sfx.dispose();
      context?.close();
      context = null;
      master = null;
    },
  };
}
