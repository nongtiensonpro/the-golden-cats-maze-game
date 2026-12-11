/**
 * Touch controls for phones: a left virtual joystick for movement and a drag
 * area on the right half of the screen for looking around.
 */
import { LOOK_SENSITIVITY } from './controller.js';

/**
 * @typedef {object} TouchControls
 * @property {() => import('./controller.js').MoveInput} readInput
 * @property {() => number} consumeLook
 * @property {HTMLElement} element
 * @property {() => void} dispose
 */

/** Radius of the joystick knob in CSS pixels. */
const JOYSTICK_RADIUS = 56;

/**
 * Creates the touch overlay (joystick + look area).
 *
 * @param {{root: HTMLElement}} options
 * @returns {TouchControls}
 */
export function createTouchControls({ root }) {
  const element = document.createElement('div');
  element.className = 'touch-controls';
  element.innerHTML = `
    <div class="joystick" aria-hidden="true"><div class="joystick-knob"></div></div>
    <div class="look-area" aria-hidden="true"></div>
  `;
  root.append(element);

  const joystick = /** @type {HTMLElement} */ (element.querySelector('.joystick'));
  const knob = /** @type {HTMLElement} */ (element.querySelector('.joystick-knob'));
  const lookArea = /** @type {HTMLElement} */ (element.querySelector('.look-area'));

  /** @type {{forward: number, strafe: number}} */
  const input = { forward: 0, strafe: 0 };
  let lookDelta = 0;

  /**
   * Normalises joystick offset into -1..1 axes (screen y grows downward).
   *
   * @param {number} offsetX
   * @param {number} offsetY
   */
  function setJoystick(offsetX, offsetY) {
    const length = Math.hypot(offsetX, offsetY) || 1;
    const clamped = Math.min(length, JOYSTICK_RADIUS);
    const scale = clamped / length;
    knob.style.transform = `translate(${offsetX * scale}px, ${offsetY * scale}px)`;
    input.strafe = (offsetX * scale) / JOYSTICK_RADIUS;
    input.forward = -(offsetY * scale) / JOYSTICK_RADIUS;
  }

  let joystickPointer = null;
  let lookPointer = null;
  let lastLookX = 0;

  joystick.addEventListener('pointerdown', (event) => {
    joystickPointer = event.pointerId;
    joystick.setPointerCapture(event.pointerId);
  });
  joystick.addEventListener('pointermove', (event) => {
    if (event.pointerId !== joystickPointer) return;
    const bounds = joystick.getBoundingClientRect();
    setJoystick(
      event.clientX - (bounds.left + bounds.width / 2),
      event.clientY - (bounds.top + bounds.height / 2),
    );
  });
  const releaseJoystick = (event) => {
    if (event.pointerId !== joystickPointer) return;
    joystickPointer = null;
    knob.style.transform = '';
    input.forward = 0;
    input.strafe = 0;
  };
  joystick.addEventListener('pointerup', releaseJoystick);
  joystick.addEventListener('pointercancel', releaseJoystick);

  lookArea.addEventListener('pointerdown', (event) => {
    lookPointer = event.pointerId;
    lastLookX = event.clientX;
    lookArea.setPointerCapture(event.pointerId);
  });
  lookArea.addEventListener('pointermove', (event) => {
    if (event.pointerId !== lookPointer) return;
    lookDelta += (event.clientX - lastLookX) * LOOK_SENSITIVITY * 1.6;
    lastLookX = event.clientX;
  });
  lookArea.addEventListener('pointerup', (event) => {
    if (event.pointerId === lookPointer) lookPointer = null;
  });

  return {
    element,
    readInput() {
      return { ...input, run: Math.hypot(input.forward, input.strafe) > 0.9 };
    },
    consumeLook() {
      const delta = lookDelta;
      lookDelta = 0;
      return delta;
    },
    dispose() {
      element.remove();
    },
  };
}
