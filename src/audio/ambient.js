/**
 * Ambient drone: two detuned oscillators through a lowpass filter. The filter
 * opens as the player goes deeper into the maze, so the sound itself tells you
 * how far from the entrance you are.
 */

/**
 * @typedef {object} Ambient
 * @property {(depth: number) => void} setDepth 0..1
 * @property {() => void} dispose
 */

/**
 * Starts the drone.
 *
 * @param {AudioContext} context
 * @param {GainNode} destination
 * @returns {Ambient}
 */
export function createAmbient(context, destination) {
  const gain = context.createGain();
  gain.gain.value = 0.06;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  filter.Q.value = 4;

  const oscillatorA = context.createOscillator();
  oscillatorA.type = 'sine';
  oscillatorA.frequency.value = 55;
  const oscillatorB = context.createOscillator();
  oscillatorB.type = 'triangle';
  oscillatorB.frequency.value = 55 * 1.498; // a fifth up, slightly detuned

  oscillatorA.connect(filter);
  oscillatorB.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  oscillatorA.start();
  oscillatorB.start();

  return {
    setDepth(depth) {
      const clamped = Math.min(Math.max(depth, 0), 1);
      filter.frequency.setTargetAtTime(280 + clamped * 900, context.currentTime, 0.6);
      gain.gain.setTargetAtTime(0.05 + clamped * 0.05, context.currentTime, 0.8);
    },
    dispose() {
      oscillatorA.stop();
      oscillatorB.stop();
      gain.disconnect();
    },
  };
}
