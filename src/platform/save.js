/**
 * Save file: progress, records and settings, versioned so future changes can
 * migrate instead of wiping the player's campaign.
 */
import { createStorage } from './storage.js';

export const SAVE_VERSION = 1;
const SAVE_KEY = 'save';

/**
 * @typedef {object} SaveData
 * @property {number} version
 * @property {string} unlockedLevel id of the latest level unlocked
 * @property {Record<string, {stars: number, bestSeconds: number | null, bestScore: number | null}>} records per level
 * @property {{quality: 'low'|'medium'|'high', volume: number, sensitivity: number, fov: number, isHeadBobEnabled: boolean}} settings
 */

/**
 * A fresh save file for a first-time player.
 *
 * @returns {SaveData}
 */
export function defaultSave() {
  return {
    version: SAVE_VERSION,
    unlockedLevel: 'l01',
    records: {},
    settings: { quality: 'high', volume: 0.5, sensitivity: 1, fov: 72, isHeadBobEnabled: true },
  };
}

/**
 * Loads the save, filling in anything a newer version added (forward-compatible).
 *
 * @param {{read: Function, write: Function}} [storage]
 * @returns {SaveData}
 */
export function loadSave(storage = createStorage()) {
  const stored = /** @type {Partial<SaveData> | null} */ (storage.read(SAVE_KEY, null));
  const defaults = defaultSave();
  if (!stored || typeof stored !== 'object') return defaults;
  return {
    ...defaults,
    ...stored,
    settings: { ...defaults.settings, ...stored.settings },
    records: stored.records ?? {},
  };
}

/**
 * Persists the save.
 *
 * @param {SaveData} save
 * @param {{write: Function}} [storage]
 */
export function writeSave(save, storage = createStorage()) {
  storage.write(SAVE_KEY, save);
}

/**
 * Records a finished run: best stars, time and score per level.
 *
 * @param {SaveData} save
 * @param {string} levelId
 * @param {{stars: number, seconds: number, score: number}} result
 * @returns {SaveData} a new save object (never mutates the input)
 */
export function recordResult(save, levelId, { stars, seconds, score }) {
  const previous = save.records[levelId] ?? { stars: 0, bestSeconds: null, bestScore: null };
  return {
    ...save,
    records: {
      ...save.records,
      [levelId]: {
        stars: Math.max(previous.stars, stars),
        bestSeconds:
          previous.bestSeconds === null ? seconds : Math.min(previous.bestSeconds, seconds),
        bestScore: previous.bestScore === null ? score : Math.max(previous.bestScore, score),
      },
    },
  };
}
