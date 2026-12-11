/**
 * First-person controls: keyboard (WASD / arrows), pointer-lock mouse look, and
 * an input object the sim consumes each frame. This module owns *devices*,
 * never gameplay: it only reports "forward 0.7, strafe -0.2, running".
 */

/** Mouse sensitivity per pixel of movement. */
export const LOOK_SENSITIVITY = 0.0022;
/** Where the camera eye sits relative to the player's ground position. */
export const EYE_HEIGHT = 1.6;

export { PLAYER_RADIUS } from '../sim/player.js';

/**
 * @typedef {object} MoveInput
 * @property {number} forward -1..1
 * @property {number} strafe -1..1
 * @property {boolean} run
 */

/**
 * @typedef {object} Controller
 * @property {() => MoveInput} readInput
 * @property {() => number} consumeLook returns and resets accumulated yaw in radians
 * @property {() => boolean} isPointerLocked
 * @property {() => void} requestLock
 * @property {() => void} dispose
 */

/**
 * Creates keyboard + mouse controls bound to a canvas.
 *
 * @param {{canvas: HTMLCanvasElement, sensitivity?: number}} options
 * @returns {Controller}
 */
export function createController({ canvas, sensitivity = LOOK_SENSITIVITY }) {
  const pressed = new Set();
  let lookDelta = 0;
  // Drag-to-look fallback: some browsers/embeds refuse pointer lock, so while
  // the left button is held on the canvas the mouse still turns the view.
  let isDragging = false;
  let lastClientX = null;

  const FORWARD_KEYS = new Set(['KeyW', 'ArrowUp']);
  const BACK_KEYS = new Set(['KeyS', 'ArrowDown']);
  const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft']);
  const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight']);

  /**
   * Records a pressed key and stops the page from scrolling on game keys.
   *
   * @param {KeyboardEvent} event
   */
  function onKeyDown(event) {
    pressed.add(event.code);
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  }

  /**
   * Records a released key.
   *
   * @param {KeyboardEvent} event
   */
  function onKeyUp(event) {
    pressed.delete(event.code);
  }

  /**
   * Accumulates mouse-look while the pointer is locked.
   *
   * @param {MouseEvent} event
   */
  function onMouseMove(event) {
    const isLocked = document.pointerLockElement === canvas;
    if (!isLocked && !isDragging) return;
    // movementX is the reliable value under pointer lock; drags fall back to
    // the client-coordinate delta because browsers zero movementX when unlocked.
    const deltaX = event.movementX || (lastClientX === null ? 0 : event.clientX - lastClientX);
    lastClientX = event.clientX;
    lookDelta += deltaX * sensitivity;
  }

  /**
   * Starts drag-look when pointer lock is unavailable.
   *
   * @param {MouseEvent} event
   */
  function onMouseDown(event) {
    if (event.button !== 0) return;
    isDragging = true;
    lastClientX = event.clientX;
  }

  /** Ends drag-look. */
  function onMouseUp() {
    isDragging = false;
    lastClientX = null;
  }

  /**
   * Drops every pressed key (window lost focus: keyup will never arrive).
   */
  function onBlur() {
    pressed.clear();
  }

  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  addEventListener('mouseup', onMouseUp);

  const axis = (positive, negative) =>
    (positive.some((key) => pressed.has(key)) ? 1 : 0) -
    (negative.some((key) => pressed.has(key)) ? 1 : 0);

  return {
    readInput() {
      return {
        forward: axis([...FORWARD_KEYS], [...BACK_KEYS]),
        strafe: axis([...RIGHT_KEYS], [...LEFT_KEYS]),
        run: pressed.has('ShiftLeft') || pressed.has('ShiftRight'),
      };
    },
    consumeLook() {
      const delta = lookDelta;
      lookDelta = 0;
      return delta;
    },
    isPointerLocked() {
      return document.pointerLockElement === canvas;
    },
    requestLock() {
      canvas.requestPointerLock();
    },
    dispose() {
      removeEventListener('keydown', onKeyDown);
      removeEventListener('keyup', onKeyUp);
      removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      removeEventListener('mouseup', onMouseUp);
    },
  };
}
