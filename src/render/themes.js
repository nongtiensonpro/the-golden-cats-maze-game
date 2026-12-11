/**
 * Visual themes: one palette per level. Every colour the 3D scene uses comes
 * from here, so a new look = one object, and nothing in render hardcodes a hex.
 *
 * Colours are [h, s, l] in HSL space (0-360, 0-1, 0-1) so the stone-texture
 * generator can derive shades by shifting lightness instead of hand-picking.
 */

/**
 * @typedef {object} Theme
 * @property {string} name Vietnamese display name
 * @property {string} fog hex colour of the mist
 * @property {number} fogDensity exponential fog density
 * @property {string} wall base wall colour
 * @property {string} floor floor colour
 * @property {string} ceiling ceiling/mist cover colour
 * @property {string} lamp colour of the player's lantern
 * @property {string} crystal colour of collectible crystals
 * @property {string} gate colour of the exit gate
 * @property {string} oil colour of oil flasks
 * @property {string} ambient hemisphere light colour
 * @property {string} accent UI accent colour
 * @property {number} bloomStrength post-processing bloom strength
 */

/** @type {Record<string, Theme>} */
export const THEMES = {
  'da-co': {
    name: 'Đá Cổ',
    fog: '#0b1420',
    fogDensity: 0.05,
    wall: '#4a5568',
    floor: '#2b3240',
    ceiling: '#0b1420',
    lamp: '#ffd9a0',
    crystal: '#67e8f9',
    gate: '#a78bfa',
    oil: '#fbbf24',
    ambient: '#4c6a92',
    accent: '#67e8f9',
    bloomStrength: 0.55,
  },
  reu: {
    name: 'Rêu Xanh',
    fog: '#0a160f',
    fogDensity: 0.055,
    wall: '#3d5243',
    floor: '#22301f',
    ceiling: '#0a160f',
    lamp: '#d9ffb0',
    crystal: '#86efac',
    gate: '#f0abfc',
    oil: '#fde047',
    ambient: '#3f6b4a',
    accent: '#86efac',
    bloomStrength: 0.5,
  },
  tim: {
    name: 'Tím Huyền',
    fog: '#120b1e',
    fogDensity: 0.055,
    wall: '#4a3d63',
    floor: '#2a2038',
    ceiling: '#120b1e',
    lamp: '#e9d5ff',
    crystal: '#c084fc',
    gate: '#5eead4',
    oil: '#fb923c',
    ambient: '#5b4a86',
    accent: '#c084fc',
    bloomStrength: 0.6,
  },
  do: {
    name: 'Đỏ Son',
    fog: '#1e0a0a',
    fogDensity: 0.055,
    wall: '#5c3030',
    floor: '#331a1a',
    ceiling: '#1e0a0a',
    lamp: '#ffe0c2',
    crystal: '#fca5a5',
    gate: '#fcd34d',
    oil: '#a3e635',
    ambient: '#7a3b3b',
    accent: '#fca5a5',
    bloomStrength: 0.55,
  },
  'ho-phach': {
    name: 'Hổ Phách',
    fog: '#1a1206',
    fogDensity: 0.05,
    wall: '#5e4a2a',
    floor: '#362a16',
    ceiling: '#1a1206',
    lamp: '#fff1c9',
    crystal: '#fdba74',
    gate: '#93c5fd',
    oil: '#fef08a',
    ambient: '#8a6a35',
    accent: '#fdba74',
    bloomStrength: 0.6,
  },
  'trang-bang': {
    name: 'Trắng Băng',
    fog: '#0d1621',
    fogDensity: 0.045,
    wall: '#5b7083',
    floor: '#36485a',
    ceiling: '#0d1621',
    lamp: '#e0f2fe',
    crystal: '#7dd3fc',
    gate: '#fda4af',
    oil: '#fbbf24',
    ambient: '#6b8fae',
    accent: '#7dd3fc',
    bloomStrength: 0.65,
  },
  den: {
    name: 'Đen Huyền Bí',
    fog: '#050507',
    fogDensity: 0.07,
    wall: '#2d2d35',
    floor: '#17171c',
    ceiling: '#050507',
    lamp: '#fde68a',
    crystal: '#f0abfc',
    gate: '#22d3ee',
    oil: '#facc15',
    ambient: '#3d3d52',
    accent: '#f0abfc',
    bloomStrength: 0.7,
  },
  'hu-khong': {
    name: 'Hư Không',
    fog: '#010103',
    fogDensity: 0.08,
    wall: '#26262e',
    floor: '#101014',
    ceiling: '#010103',
    lamp: '#ffffff',
    crystal: '#a5f3fc',
    gate: '#f5d0fe',
    oil: '#fde68a',
    ambient: '#46465e',
    accent: '#a5f3fc',
    bloomStrength: 0.75,
  },
};

/**
 * Theme by key, falling back to the first theme for unknown keys (a level
 * should never crash the game because of a typo in its data).
 *
 * @param {string} key
 * @returns {Theme}
 */
export function themeByKey(key) {
  return THEMES[key] ?? THEMES['da-co'];
}
