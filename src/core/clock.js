/**
 * Frame clock with delta clamping. Long deltas (tab switch, GC pause) are capped
 * so a returning tab never teleports the player through a wall.
 */
const MAX_DELTA_SECONDS = 0.05;

/**
 * Creates a frame clock.
 *
 * @returns {{tick: (now?: number) => number, reset: () => void}}
 */
export function createClock() {
  let last = null;

  return {
    /**
     * Returns the clamped delta since the previous tick.
     *
     * @param {number} [now] high-resolution timestamp in ms
     * @returns {number} clamped delta in seconds
     */
    tick(now = performance.now()) {
      if (last === null) {
        last = now;
        return 0;
      }
      const dt = (now - last) / 1000;
      last = now;
      return Math.min(Math.max(dt, 0), MAX_DELTA_SECONDS);
    },
    reset() {
      last = null;
    },
  };
}
