/**
 * Game rules: what a run is worth, how oil drains, how stars are awarded.
 * Every function is pure so the whole ruleset is testable without a browser.
 */

/** Walking speed in cells per second. */
export const WALK_SPEED = 3.2;
/** Running speed: faster, but burns much more oil. */
export const RUN_SPEED = 5.6;
/** Oil drain multiplier while running (on top of the base drain). */
export const RUN_OIL_COST = 2.5;
/** Oil cost per second of walking. */
export const OIL_DRAIN_PER_SECOND = 1;
/** Minimum lamp radius when the oil is empty - dark but never pitch black. */
export const MIN_LAMP_RADIUS = 1.5;
/** Maximum lamp radius with a full tank. */
export const MAX_LAMP_RADIUS = 9;
/** Oil pickups restore this much. */
export const OIL_PICKUP_AMOUNT = 25;
/** Player can never hold more than this. */
export const MAX_OIL = 100;

/**
 * Lamp radius from remaining oil: bright when full, a candle stub when empty.
 * The exponent gives diminishing returns - the first half of the tank matters
 * more than the last.
 *
 * @param {number} oil
 * @returns {number}
 */
export function lampRadius(oil) {
  const ratio = Math.min(Math.max(oil / MAX_OIL, 0), 1);
  return MIN_LAMP_RADIUS + (MAX_LAMP_RADIUS - MIN_LAMP_RADIUS) * ratio ** 0.6;
}

/**
 * Oil burned this frame.
 *
 * @param {number} dt seconds
 * @param {boolean} isRunning
 * @returns {number}
 */
export function oilDrain(dt, isRunning) {
  return dt * OIL_DRAIN_PER_SECOND * (isRunning ? RUN_OIL_COST : 1);
}

/**
 * Stars for a finished run (1-3): always one for finishing, more for speed
 * relative to the par time of the level, or for thorough exploration.
 *
 * @param {{seconds: number, parTime: number, exploredRatio: number}} stats
 * @returns {1|2|3}
 */
export function starsFor({ seconds, parTime, exploredRatio }) {
  if (seconds <= parTime) return 3;
  if (seconds <= parTime * 1.6 || exploredRatio >= 0.9) return 2;
  return 1;
}

/**
 * Score shown at the end of a level; deterministic so runs can be compared.
 *
 * @param {{seconds: number, steps: number, crystals: number, exploredRatio: number}} stats
 * @returns {number}
 */
export function scoreFor({ seconds, steps, crystals, exploredRatio }) {
  const timeBonus = Math.max(0, Math.round(1000 - seconds * 10));
  const stepBonus = Math.max(0, Math.round(500 - steps));
  const exploreBonus = Math.round(exploredRatio * 500);
  return timeBonus + stepBonus + crystals * 250 + exploreBonus;
}
