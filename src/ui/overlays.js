/**
 * Full-screen overlays: main menu, pause, level complete and settings.
 * Each overlay is a small factory returning {element, show, hide, dispose};
 * the UI root owns exactly one overlay at a time (stacked with the scene stack).
 */

/**
 * @typedef {object} Overlay
 * @property {HTMLElement} element
 * @property {() => void} show
 * @property {() => void} hide
 * @property {() => void} dispose
 */

/**
 * Creates a button.
 *
 * @param {string} label
 * @param {() => void} onClick
 * @param {string} [variant]
 * @returns {HTMLButtonElement}
 */
function createButton(label, onClick, variant = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `button ${variant}`.trim();
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

/** CSS class that makes an overlay visible. */
const VISIBLE = 'is-visible';

/**
 * Renders a 3-star rating as filled and empty stars.
 *
 * @param {number} count 0..3
 * @returns {string}
 */
function formatStars(count) {
  const clamped = Math.min(Math.max(count, 0), 3);
  return '★'.repeat(clamped) + '☆'.repeat(3 - clamped);
}

/**
 * One clickable level card in the level grid.
 *
 * @param {import('../sim/levels.js').LevelConfig} level
 * @param {number} index
 * @param {boolean} isUnlocked
 * @param {string} stars rendered star string
 * @returns {HTMLButtonElement}
 */
function createLevelCard(level, index, isUnlocked, stars) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = isUnlocked ? 'level-card' : 'level-card is-locked';
  button.disabled = !isUnlocked;
  button.innerHTML = `
    <span class="level-number">${String(index + 1).padStart(2, '0')}</span>
    <span class="level-name"></span>
    <span class="level-stars"></span>
  `;
  /** @type {HTMLElement} */ (button.querySelector('.level-name')).textContent = level.name;
  /** @type {HTMLElement} */ (button.querySelector('.level-stars')).textContent = stars;
  return button;
}

/**
 * Main menu: play, level select, settings.
 *
 * @param {{levels: import('../sim/levels.js').LevelConfig[], save: import('../platform/save.js').SaveData, onPlay: (levelId: string) => void, onSettings: () => void}} options
 * @returns {Overlay & {refresh: (save: import('../platform/save.js').SaveData) => void}}
 */
export function createMenuOverlay({ levels, save, onPlay, onSettings }) {
  const element = document.createElement('div');
  element.className = 'overlay menu';

  element.innerHTML = `
    <div class="panel">
      <h1 class="title">LUMEN</h1>
      <p class="subtitle">Mê Cung Hư Không</p>
      <div class="menu-actions"></div>
      <div class="level-grid"></div>
    </div>
  `;
  const actions = /** @type {HTMLElement} */ (element.querySelector('.menu-actions'));
  const grid = /** @type {HTMLElement} */ (element.querySelector('.level-grid'));

  /**
   * Renders the level grid (locked levels are dimmed).
   *
   * @param {import('../platform/save.js').SaveData} currentSave
   */
  function refresh(currentSave) {
    grid.replaceChildren();
    const unlockedIndex = levels.findIndex((entry) => entry.id === currentSave.unlockedLevel);
    for (const [index, level] of levels.entries()) {
      const isUnlocked = index <= unlockedIndex;
      const record = currentSave.records[level.id];
      const stars = formatStars(record?.stars ?? 0);
      grid.append(createLevelCard(level, index, isUnlocked, stars));
    }
  }

  actions.append(
    createButton('Chơi tiếp', () => onPlay(save.unlockedLevel), 'primary'),
    createButton('Cài đặt', onSettings),
  );
  refresh(save);

  return {
    element,
    refresh,
    show() {
      element.classList.add(VISIBLE);
    },
    hide() {
      element.classList.remove(VISIBLE);
    },
    dispose() {
      element.remove();
    },
  };
}

/**
 * Pause menu.
 *
 * @param {{onResume: () => void, onSettings: () => void, onQuit: () => void}} options
 * @returns {Overlay}
 */
export function createPauseOverlay({ onResume, onSettings, onQuit }) {
  const element = document.createElement('div');
  element.className = 'overlay pause';
  element.innerHTML = '<div class="panel"><h2>Tạm dừng</h2><div class="menu-actions"></div></div>';
  const actions = /** @type {HTMLElement} */ (element.querySelector('.menu-actions'));
  actions.append(
    createButton('Tiếp tục', onResume, 'primary'),
    createButton('Cài đặt', onSettings),
    createButton('Thoát màn', onQuit),
  );
  return {
    element,
    show: () => element.classList.add(VISIBLE),
    hide: () => element.classList.remove(VISIBLE),
    dispose: () => element.remove(),
  };
}

/**
 * Level complete: stars, time, score, next level.
 *
 * @param {{onNext: () => void, onMenu: () => void}} options
 * @returns {Overlay & {showResult: (result: {stars: number, seconds: number, score: number, isLastLevel: boolean}) => void}}
 */
export function createWinOverlay({ onNext, onMenu }) {
  const element = document.createElement('div');
  element.className = 'overlay win';
  element.innerHTML = `
    <div class="panel">
      <h2 class="win-title">Thoát khỏi mê cung!</h2>
      <div class="win-stars"></div>
      <p class="win-stats"></p>
      <div class="menu-actions"></div>
    </div>
  `;
  const stars = /** @type {HTMLElement} */ (element.querySelector('.win-stars'));
  const stats = /** @type {HTMLElement} */ (element.querySelector('.win-stats'));
  const actions = /** @type {HTMLElement} */ (element.querySelector('.menu-actions'));
  const nextButton = createButton('Màn tiếp', onNext, 'primary');
  actions.append(nextButton, createButton('Menu', onMenu));

  return {
    element,
    showResult({ stars: starCount, seconds, score, isLastLevel }) {
      stars.textContent = '★'.repeat(starCount) + '☆'.repeat(3 - starCount);
      stats.textContent = `${formatSeconds(seconds)} · ${score} điểm`;
      nextButton.textContent = isLastLevel ? 'Hoàn thành!' : 'Màn tiếp';
      nextButton.disabled = isLastLevel;
      element.classList.add(VISIBLE);
    },
    show: () => element.classList.add(VISIBLE),
    hide: () => element.classList.remove(VISIBLE),
    dispose: () => element.remove(),
  };
}

/**
 * Formats seconds as m:ss.
 *
 * @param {number} seconds
 * @returns {string}
 */
function formatSeconds(seconds) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

/**
 * Settings: quality, volume, sensitivity, FOV, head bob.
 *
 * @param {{settings: import('../platform/settings.js').Settings, onChange: (settings: import('../platform/settings.js').Settings) => void, onClose: () => void}} options
 * @returns {Overlay}
 */
export function createSettingsOverlay({ settings, onChange, onClose }) {
  const element = document.createElement('div');
  element.className = 'overlay settings';
  element.innerHTML = `
    <div class="panel">
      <h2>Cài đặt</h2>
      <label class="field">Chất lượng đồ hoạ
        <select name="quality">
          <option value="low">Thấp</option>
          <option value="medium">Trung bình</option>
          <option value="high">Cao</option>
        </select>
      </label>
      <label class="field">Âm lượng <input name="volume" type="range" min="0" max="1" step="0.05"></label>
      <label class="field">Độ nhạy chuột <input name="sensitivity" type="range" min="0.2" max="3" step="0.1"></label>
      <label class="field">Tầm nhìn (FOV) <input name="fov" type="range" min="55" max="90" step="1"></label>
      <label class="field field-check">Hiệu ứng nhún khi đi <input name="isHeadBobEnabled" type="checkbox"></label>
      <div class="menu-actions"></div>
    </div>
  `;
  const fields = {
    quality: /** @type {HTMLSelectElement} */ (element.querySelector('[name="quality"]')),
    volume: /** @type {HTMLInputElement} */ (element.querySelector('[name="volume"]')),
    sensitivity: /** @type {HTMLInputElement} */ (element.querySelector('[name="sensitivity"]')),
    fov: /** @type {HTMLInputElement} */ (element.querySelector('[name="fov"]')),
    isHeadBobEnabled: /** @type {HTMLInputElement} */ (
      element.querySelector('[name="isHeadBobEnabled"]')
    ),
  };
  fields.quality.value = settings.quality;
  fields.volume.value = String(settings.volume);
  fields.sensitivity.value = String(settings.sensitivity);
  fields.fov.value = String(settings.fov);
  fields.isHeadBobEnabled.checked = settings.isHeadBobEnabled;

  const read = () => ({
    quality: /** @type {'low'|'medium'|'high'} */ (fields.quality.value),
    volume: Number(fields.volume.value),
    sensitivity: Number(fields.sensitivity.value),
    fov: Number(fields.fov.value),
    isHeadBobEnabled: fields.isHeadBobEnabled.checked,
  });
  for (const field of Object.values(fields)) {
    field.addEventListener('input', () => onChange(read()));
  }
  /** @type {HTMLElement} */ (element.querySelector('.menu-actions')).append(
    createButton('Xong', onClose, 'primary'),
  );

  return {
    element,
    show: () => element.classList.add(VISIBLE),
    hide: () => element.classList.remove(VISIBLE),
    dispose: () => element.remove(),
  };
}
