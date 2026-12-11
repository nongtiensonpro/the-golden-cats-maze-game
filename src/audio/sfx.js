/**
 * Sound effects, synthesised on demand - no audio files in the repo.
 * Each effect is a tiny envelope over an oscillator or a noise burst.
 */

/**
 * @typedef {object} Sfx
 * @property {(context: AudioContext, destination: AudioNode) => void} attach
 * @property {() => void} footstep
 * @property {() => void} crystal
 * @property {() => void} oil
 * @property {() => void} gate
 * @property {() => void} win
 * @property {() => void} dispose
 */

/**
 * Creates the effect set (silent until attach()).
 *
 * @returns {Sfx}
 */
export function createSfx() {
  /** @type {AudioContext | null} */
  let context = null;
  /** @type {AudioNode | null} */
  let destination = null;

  /**
   * Plays a short tone with an exponential decay.
   *
   * @param {{frequency: number, type?: OscillatorType, duration?: number, gain?: number, endFrequency?: number}} tone
   */
  function playTone({ frequency, type = 'sine', duration = 0.15, gain = 0.2, endFrequency }) {
    if (!context || !destination) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (endFrequency)
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(gain, now);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  return {
    attach(nextContext, nextDestination) {
      context = nextContext;
      destination = nextDestination;
    },
    footstep() {
      playTone({ frequency: 90, type: 'triangle', duration: 0.06, gain: 0.06, endFrequency: 60 });
    },
    crystal() {
      playTone({ frequency: 880, type: 'sine', duration: 0.35, gain: 0.15, endFrequency: 1760 });
      playTone({ frequency: 1320, type: 'sine', duration: 0.5, gain: 0.08, endFrequency: 2200 });
    },
    oil() {
      playTone({ frequency: 440, type: 'triangle', duration: 0.2, gain: 0.12, endFrequency: 660 });
    },
    gate() {
      playTone({ frequency: 110, type: 'sawtooth', duration: 1.2, gain: 0.12, endFrequency: 880 });
    },
    win() {
      for (const [index, frequency] of [523, 659, 784, 1046].entries()) {
        setTimeout(() => playTone({ frequency, duration: 0.4, gain: 0.12 }), index * 140);
      }
    },
    dispose() {
      context = null;
      destination = null;
    },
  };
}
