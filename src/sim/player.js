/**
 * Player state in the maze plane: position, facing angle, lamp oil.
 * Pure data + pure updates - no DOM, no three.js - so it is unit-testable.
 */
import { resolveMove } from './collision.js';
import { RUN_SPEED, WALK_SPEED } from './rules.js';

/** Facing is an angle in radians; 0 = east (+x), PI/2 = south (+y). */
export const PLAYER_RADIUS = 0.3;

/**
 * @typedef {object} Player
 * @property {number} x
 * @property {number} y
 * @property {number} angle
 * @property {number} radius
 */

/**
 * Creates a player standing at a cell centre.
 *
 * @param {import('./grid.js').Cell} cell
 * @returns {Player}
 */
export function createPlayer(cell) {
  return { x: cell.x + 0.5, y: cell.y + 0.5, angle: 0, radius: PLAYER_RADIUS };
}

/**
 * Moves the player in its facing plane with wall sliding.
 *
 * @param {Player} player
 * @param {{forward: number, strafe: number, run: boolean}} input -1..1 axes
 * @param {number} dt seconds
 * @param {import('./grid.js').Grid} grid
 * @returns {{x: number, y: number, hitX: boolean, hitY: boolean, moved: number}}
 */
export function movePlayer(player, input, dt, grid) {
  const speed = input.run ? RUN_SPEED : WALK_SPEED;
  const sin = Math.sin(player.angle);
  const cos = Math.cos(player.angle);
  const forwardX = cos * input.forward;
  const forwardY = sin * input.forward;
  const strafeX = -sin * input.strafe;
  const strafeY = cos * input.strafe;
  const length = Math.hypot(forwardX + strafeX, forwardY + strafeY) || 1;
  const dx = ((forwardX + strafeX) / length) * speed * dt;
  const dy = ((forwardY + strafeY) / length) * speed * dt;

  const previousX = player.x;
  const previousY = player.y;
  const result = resolveMove({ x: player.x, y: player.y }, dx, dy, player.radius, grid);
  player.x = result.x;
  player.y = result.y;
  return {
    ...result,
    moved: Math.hypot(player.x - previousX, player.y - previousY),
  };
}

/**
 * Rotates the player; angle is kept in [-PI, PI].
 *
 * @param {Player} player
 * @param {number} delta radians
 */
export function rotatePlayer(player, delta) {
  const angle = player.angle + delta;
  player.angle = Math.atan2(Math.sin(angle), Math.cos(angle));
}
