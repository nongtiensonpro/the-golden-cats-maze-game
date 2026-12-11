/**
 * Level definitions: the whole campaign is data, not code.
 * Each entry names a maze algorithm from sim/generators, a size, a braid factor
 * and a theme from the render palette. Adding a level = adding one object.
 */

/**
 * @typedef {object} LevelConfig
 * @property {string} id
 * @property {string} name Vietnamese display name
 * @property {number} cols
 * @property {number} rows
 * @property {string} algorithm key in sim/generators GENERATORS
 * @property {number} braid 0..1 dead-end opening probability
 * @property {string} theme key in render/themes
 * @property {number} oil starting oil
 * @property {number} parTime seconds for a 3-star run
 * @property {number} crystals
 * @property {number} oilPickups
 */

/** @type {LevelConfig[]} */
export const LEVELS = [
  {
    id: 'l01',
    name: 'Đá Cổ',
    cols: 15,
    rows: 15,
    algorithm: 'backtracker',
    braid: 0,
    theme: 'da-co',
    oil: 120,
    parTime: 90,
    crystals: 3,
    oilPickups: 3,
  },
  {
    id: 'l02',
    name: 'Rêu Xanh',
    cols: 17,
    rows: 17,
    algorithm: 'prim',
    braid: 0.1,
    theme: 'reu',
    oil: 115,
    parTime: 110,
    crystals: 3,
    oilPickups: 4,
  },
  {
    id: 'l03',
    name: 'Tím Huyền',
    cols: 17,
    rows: 17,
    algorithm: 'kruskal',
    braid: 0.15,
    theme: 'tim',
    oil: 110,
    parTime: 120,
    crystals: 3,
    oilPickups: 4,
  },
  {
    id: 'l04',
    name: 'Đỏ Son',
    cols: 19,
    rows: 19,
    algorithm: 'growing-tree',
    braid: 0.15,
    theme: 'do',
    oil: 105,
    parTime: 130,
    crystals: 4,
    oilPickups: 4,
  },
  {
    id: 'l05',
    name: 'Hổ Phách',
    cols: 21,
    rows: 21,
    algorithm: 'prim',
    braid: 0.2,
    theme: 'ho-phach',
    oil: 100,
    parTime: 150,
    crystals: 4,
    oilPickups: 5,
  },
  {
    id: 'l06',
    name: 'Trắng Băng',
    cols: 21,
    rows: 21,
    algorithm: 'kruskal',
    braid: 0.2,
    theme: 'trang-bang',
    oil: 95,
    parTime: 160,
    crystals: 4,
    oilPickups: 5,
  },
  {
    id: 'l07',
    name: 'Đen Huyền Bí',
    cols: 25,
    rows: 25,
    algorithm: 'growing-tree',
    braid: 0.25,
    theme: 'den',
    oil: 90,
    parTime: 180,
    crystals: 5,
    oilPickups: 6,
  },
  {
    id: 'l08',
    name: 'Hư Không',
    cols: 29,
    rows: 29,
    algorithm: 'recursive-division',
    braid: 0.2,
    theme: 'hu-khong',
    oil: 85,
    parTime: 200,
    crystals: 5,
    oilPickups: 6,
  },
];

/**
 * Level by id, with a clear error for typos.
 *
 * @param {string} id
 * @returns {LevelConfig}
 */
export function levelById(id) {
  const level = LEVELS.find((entry) => entry.id === id);
  if (!level)
    throw new Error(
      `Unknown level "${id}". Available: ${LEVELS.map((entry) => entry.id).join(', ')}`,
    );
  return level;
}

/**
 * Next level in the campaign (null after the last one).
 *
 * @param {string} id
 * @returns {LevelConfig | null}
 */
export function nextLevel(id) {
  const index = LEVELS.findIndex((entry) => entry.id === id);
  return index === -1 || index === LEVELS.length - 1 ? null : LEVELS[index + 1];
}

/**
 * Daily challenge seed: the same maze for everyone on the same day.
 *
 * @param {Date} [date]
 * @returns {string}
 */
export function dailySeed(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `lumen-daily-${yyyy}-${mm}-${dd}`;
}
