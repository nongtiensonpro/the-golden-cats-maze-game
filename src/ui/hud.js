/**
 * HUD: oil bar, crystal counter, level name, timer and the minimap.
 * Pure DOM on top of the canvas; it reads sim snapshots and renders them,
 * with the minimap drawn on a small 2D canvas from explored cells only.
 */
import { MAX_OIL } from '../sim/rules.js';

/**
 * Formats seconds as m:ss.
 *
 * @param {number} seconds
 * @returns {string}
 */
function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

/**
 * Colour of the oil bar: red when nearly empty, amber when low, cyan otherwise.
 *
 * @param {number} ratio 0..1
 * @returns {string}
 */
function oilColour(ratio) {
  if (ratio < 0.25) return '#f87171';
  if (ratio < 0.5) return '#fbbf24';
  return '#67e8f9';
}

/**
 * @typedef {object} Hud
 * @property {HTMLElement} element
 * @property {(state: object) => void} update snapshot from game-sim
 * @property {(text: string) => void} toast short message, fades out
 * @property {() => void} dispose
 */

/**
 * Creates the HUD inside a root element.
 *
 * @param {{root: HTMLElement, levelName: string}} options
 * @returns {Hud}
 */
export function createHud({ root, levelName }) {
  const element = document.createElement('div');
  element.className = 'hud';
  element.innerHTML = `
    <div class="hud-top">
      <span class="hud-level"></span>
      <span class="hud-timer"></span>
    </div>
    <div class="hud-bottom">
      <div class="hud-oil">
        <div class="hud-oil-bar"><div class="hud-oil-fill"></div></div>
        <span class="hud-oil-label"></span>
      </div>
      <div class="hud-crystals"></div>
      <canvas class="hud-minimap" width="160" height="160"></canvas>
    </div>
    <div class="hud-toast" role="status"></div>
  `;
  root.append(element);

  const levelLabel = /** @type {HTMLElement} */ (element.querySelector('.hud-level'));
  const timer = /** @type {HTMLElement} */ (element.querySelector('.hud-timer'));
  const oilFill = /** @type {HTMLElement} */ (element.querySelector('.hud-oil-fill'));
  const oilLabel = /** @type {HTMLElement} */ (element.querySelector('.hud-oil-label'));
  const crystals = /** @type {HTMLElement} */ (element.querySelector('.hud-crystals'));
  const minimap = /** @type {HTMLCanvasElement} */ (element.querySelector('.hud-minimap'));
  const toastElement = /** @type {HTMLElement} */ (element.querySelector('.hud-toast'));
  const context = minimap.getContext('2d');

  levelLabel.textContent = levelName;
  let toastTimer = 0;

  /**
   * Draws the fog-of-war minimap: only explored cells, the player always visible.
   *
   * @param {object} state
   */
  function drawMinimap(state) {
    if (!context) return;
    const explored = /** @type {Set<{x: number, y: number}>} */ (state.explored ?? new Set());
    const grid = /** @type {{cols: number, rows: number}} */ (state.gridSize);
    const scale = Math.floor(minimap.width / Math.max(grid.cols, grid.rows));
    context.clearRect(0, 0, minimap.width, minimap.height);
    context.fillStyle = 'rgba(103, 232, 249, 0.55)';
    for (const cell of explored) {
      context.fillRect(
        cell.x * scale,
        cell.y * scale,
        Math.max(scale - 1, 2),
        Math.max(scale - 1, 2),
      );
    }
    context.fillStyle = '#ffffff';
    context.fillRect(
      Math.floor(state.x) * scale,
      Math.floor(state.y) * scale,
      Math.max(scale - 1, 3),
      Math.max(scale - 1, 3),
    );
  }

  return {
    element,
    update(state) {
      const s = /** @type {any} */ (state);
      const oilRatio = Math.min(s.oil / MAX_OIL, 1);
      oilFill.style.width = `${oilRatio * 100}%`;
      oilFill.style.background = oilColour(oilRatio);
      oilLabel.textContent = `Dầu ${Math.ceil(Math.min(s.oil, MAX_OIL))}%`;
      crystals.textContent = `◆ ${s.crystals}/${s.crystalsTotal}`;
      timer.textContent = formatTime(s.seconds);
      drawMinimap(s);
    },
    toast(text) {
      toastElement.textContent = text;
      toastElement.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastElement.classList.remove('is-visible'), 2200);
    },
    dispose() {
      clearTimeout(toastTimer);
      element.remove();
    },
  };
}
