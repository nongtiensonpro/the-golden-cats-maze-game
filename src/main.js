/**
 * Composition root: the only place that wires concrete implementations together.
 * Everything below this file depends on contracts, never on each other directly.
 */
import { createApp } from './app.js';
import './ui/styles.css';

const canvas = /** @type {HTMLCanvasElement} */ (document.querySelector('#game-canvas'));
const uiRoot = /** @type {HTMLElement} */ (document.querySelector('#ui-root'));

const app = createApp({ canvas, uiRoot });
app.start();
