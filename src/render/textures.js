/**
 * Procedural textures: everything is drawn on a canvas at startup, so the repo
 * ships no binary assets. Each generator returns a THREE.CanvasTexture.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { createRng } from '../core/rng.js';

/**
 * Draws value noise by layering random grey rectangles, then a few crack lines.
 *
 * @param {CanvasRenderingContext2D} context
 * @param {number} size
 * @param {import('../core/rng.js').Rng} rng
 * @param {string} base
 */
function paintStone(context, size, rng, base) {
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);

  // Brick courses, offset every other row.
  const rows = 8;
  const rowHeight = size / rows;
  for (let row = 0; row < rows; row += 1) {
    const columns = row % 2 === 0 ? 4 : 5;
    const columnWidth = size / columns;
    for (let column = 0; column < columns; column += 1) {
      const offset = row % 2 === 0 ? 0 : -columnWidth / 2;
      const lightness = 38 + rng.int(18);
      context.fillStyle = `hsl(0 0% ${lightness}% / 0.35)`;
      context.fillRect(
        column * columnWidth + offset + 2,
        row * rowHeight + 2,
        columnWidth - 4,
        rowHeight - 4,
      );
    }
  }

  // Grain: tiny speckles.
  for (let index = 0; index < size * 6; index += 1) {
    const grey = 20 + rng.int(60);
    context.fillStyle = `hsl(0 0% ${grey}% / 0.25)`;
    context.fillRect(rng.int(size), rng.int(size), 1, 1);
  }

  // Cracks: short jagged polylines.
  context.strokeStyle = 'hsl(0 0% 10% / 0.45)';
  context.lineWidth = 1;
  for (let crack = 0; crack < 6; crack += 1) {
    let x = rng.int(size);
    let y = rng.int(size);
    context.beginPath();
    context.moveTo(x, y);
    for (let point = 0; point < 6; point += 1) {
      x += rng.int(12) - 6;
      y += rng.int(12) - 6;
      context.lineTo(x, y);
    }
    context.stroke();
  }
}

/**
 * Creates a tileable stone texture for walls.
 *
 * @param {{seed?: number|string, size?: number, repeat?: number}} [options]
 * @returns {CanvasTexture}
 */
export function createStoneTexture({ seed = 'stone', size = 256, repeat = 1 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  paintStone(context, size, createRng(seed), '#8a8f99');

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * Creates a subtle floor texture (large flagstones, less contrast than walls).
 *
 * @param {{seed?: number|string, size?: number, repeat?: number}} [options]
 * @returns {CanvasTexture}
 */
export function createFloorTexture({ seed = 'floor', size = 256, repeat = 1 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const rng = createRng(seed);
  context.fillStyle = '#6f747d';
  context.fillRect(0, 0, size, size);

  const tiles = 4;
  const tileSize = size / tiles;
  for (let y = 0; y < tiles; y += 1) {
    for (let x = 0; x < tiles; x += 1) {
      context.fillStyle = `hsl(0 0% ${30 + rng.int(14)}% / 0.5)`;
      context.fillRect(x * tileSize + 2, y * tileSize + 2, tileSize - 4, tileSize - 4);
    }
  }
  for (let index = 0; index < size * 3; index += 1) {
    context.fillStyle = `hsl(0 0% ${15 + rng.int(40)}% / 0.2)`;
    context.fillRect(rng.int(size), rng.int(size), 1, 1);
  }

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
