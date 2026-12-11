import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng.js';
import { createGrid } from '../../src/sim/grid.js';
import { createLayout } from '../../src/sim/layout.js';
import { createGameSim } from '../../src/sim/game-sim.js';
import { MAX_OIL } from '../../src/sim/rules.js';

const IDLE = { forward: 0, strafe: 0, run: false };

function makeSim() {
  const grid = createGrid(5, 5);
  grid.openAll();
  const layout = createLayout(grid, createRng(1), { crystals: 1, oilPickups: 1, lights: 1 });
  return { grid, layout, sim: createGameSim({ grid, layout }) };
}

describe('game sim', () => {
  it('starts playing with full oil and no crystals', () => {
    const { sim } = makeSim();
    const state = sim.snapshot();
    expect(state.status).toBe('playing');
    expect(state.oil).toBe(MAX_OIL);
    expect(state.crystals).toBe(0);
    expect(state.gateOpen).toBe(false);
  });

  it('drains oil over time and never below zero', () => {
    const { sim } = makeSim();
    sim.update(1, IDLE);
    expect(sim.snapshot().oil).toBeCloseTo(MAX_OIL - 1, 5);
    for (let second = 0; second < 200; second += 1)
      sim.update(1, { forward: 1, strafe: 0, run: true });
    expect(sim.snapshot().oil).toBe(0);
  });

  it('collects a crystal when standing on it, and opens the gate with all of them', () => {
    const { sim, layout } = makeSim();
    const crystal = layout.crystals[0];
    sim.player.x = crystal.x + 0.5;
    sim.player.y = crystal.y + 0.5;
    const events = sim.update(0.016, IDLE);
    expect(events.map((event) => event.type)).toContain('crystal:collected');
    expect(events.map((event) => event.type)).toContain('gate:opened');
    expect(sim.snapshot().gateOpen).toBe(true);
  });

  it('does not collect the same crystal twice', () => {
    const { sim, layout } = makeSim();
    const crystal = layout.crystals[0];
    sim.player.x = crystal.x + 0.5;
    sim.player.y = crystal.y + 0.5;
    sim.update(0.016, IDLE);
    const second = sim.update(0.016, IDLE);
    expect(second.map((event) => event.type)).not.toContain('crystal:collected');
  });

  it('refills oil from a flask, capped at the maximum', () => {
    const { sim, layout } = makeSim();
    sim.update(20, IDLE); // burn some oil
    const flask = layout.oilPickups[0];
    sim.player.x = flask.x + 0.5;
    sim.player.y = flask.y + 0.5;
    sim.update(0.016, IDLE);
    expect(sim.snapshot().oil).toBeGreaterThan(MAX_OIL - 20);
    expect(sim.snapshot().oil).toBeLessThanOrEqual(MAX_OIL);
  });

  it('wins only when the gate is open and the player reaches it', () => {
    const { sim, layout } = makeSim();
    sim.player.x = layout.gate.x + 0.5;
    sim.player.y = layout.gate.y + 0.5;
    let events = sim.update(0.016, IDLE);
    expect(events.map((event) => event.type)).not.toContain('level:won'); // gate still closed
    const crystal = layout.crystals[0];
    sim.player.x = crystal.x + 0.5;
    sim.player.y = crystal.y + 0.5;
    sim.update(0.016, IDLE);
    sim.player.x = layout.gate.x + 0.5;
    sim.player.y = layout.gate.y + 0.5;
    events = sim.update(0.016, IDLE);
    expect(events.map((event) => event.type)).toContain('level:won');
    expect(sim.snapshot().status).toBe('won');
  });

  it('stops updating after winning', () => {
    const { sim, layout } = makeSim();
    const crystal = layout.crystals[0];
    sim.player.x = crystal.x + 0.5;
    sim.player.y = crystal.y + 0.5;
    sim.update(0.016, IDLE);
    sim.player.x = layout.gate.x + 0.5;
    sim.player.y = layout.gate.y + 0.5;
    sim.update(0.016, IDLE);
    const frozen = sim.snapshot();
    const events = sim.update(1, { forward: 1, strafe: 0, run: true });
    expect(events).toEqual([]);
    expect(sim.snapshot().seconds).toBe(frozen.seconds);
  });

  it('tracks exploration and steps', () => {
    const { sim } = makeSim();
    const start = sim.snapshot().exploredRatio;
    sim.update(1, { forward: 1, strafe: 0, run: false });
    const after = sim.snapshot();
    expect(after.exploredRatio).toBeGreaterThanOrEqual(start);
    expect(after.steps).toBeGreaterThanOrEqual(1);
  });

  it('rotates the player', () => {
    const { sim } = makeSim();
    sim.rotate(Math.PI / 2);
    expect(sim.snapshot().angle).toBeCloseTo(Math.PI / 2, 5);
  });
});
