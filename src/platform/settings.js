/**
 * Runtime settings: a validated view over the saved settings object.
 * Every consumer reads from here, so invalid values can never reach render or input.
 */

/**
 * @typedef {object} Settings
 * @property {'low'|'medium'|'high'} quality
 * @property {number} volume 0..1
 * @property {number} sensitivity 0.2..3
 * @property {number} fov 55..90
 * @property {boolean} isHeadBobEnabled
 */

const QUALITIES = new Set(['low', 'medium', 'high']);
const clamp = (value, min, max, fallback) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(Math.max(value, min), max)
    : fallback;

/**
 * Validates raw settings (from storage or a form) into a safe object.
 *
 * @param {Partial<Settings>} [raw]
 * @returns {Settings}
 */
export function sanitizeSettings(raw = {}) {
  return {
    quality: QUALITIES.has(raw.quality) ? raw.quality : 'high',
    volume: clamp(raw.volume, 0, 1, 0.5),
    sensitivity: clamp(raw.sensitivity, 0.2, 3, 1),
    fov: clamp(raw.fov, 55, 90, 72),
    isHeadBobEnabled: raw.isHeadBobEnabled !== false,
  };
}
