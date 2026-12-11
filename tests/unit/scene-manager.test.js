import { describe, expect, it, vi } from 'vitest';
import { createSceneManager } from '../../src/scenes/scene-manager.js';

function sceneSpy(name, calls) {
  const log = (entry) => {
    calls.push(entry);
  };
  return () => ({
    enter: (payload = '') => log(`${name}:enter:${payload}`),
    update: () => log(`${name}:update`),
    exit: () => log(`${name}:exit`),
    pause: () => log(`${name}:pause`),
    resume: () => log(`${name}:resume`),
  });
}

describe('scene manager', () => {
  it('changes scenes with exit before enter', () => {
    const calls = [];
    const scenes = createSceneManager();
    scenes.register('menu', sceneSpy('menu', calls));
    scenes.register('play', sceneSpy('play', calls));
    scenes.change('menu');
    scenes.change('play', 1);
    expect(calls).toEqual(['menu:enter:', 'menu:exit', 'play:enter:1']);
  });

  it('pushes overlays and pauses the scene underneath', () => {
    const calls = [];
    const scenes = createSceneManager();
    scenes.register('play', sceneSpy('play', calls));
    scenes.register('pause', sceneSpy('pause', calls));
    scenes.change('play');
    scenes.push('pause');
    scenes.pop();
    expect(calls).toEqual([
      'play:enter:',
      'play:pause',
      'pause:enter:',
      'pause:exit',
      'play:resume',
    ]);
  });

  it('updates only the top scene', () => {
    const calls = [];
    const scenes = createSceneManager();
    scenes.register('play', sceneSpy('play', calls));
    scenes.register('pause', sceneSpy('pause', calls));
    scenes.change('play');
    scenes.push('pause');
    calls.length = 0;
    scenes.update(0.016);
    expect(calls).toEqual(['pause:update']);
  });

  it('throws for unknown scenes', () => {
    const scenes = createSceneManager();
    expect(() => scenes.change('nope')).toThrow('Unknown scene: nope');
  });

  it('supports vi spies as scene objects', () => {
    const scenes = createSceneManager();
    const enter = vi.fn();
    scenes.register('spy', () => ({ enter }));
    scenes.change('spy', 'payload');
    expect(enter).toHaveBeenCalledWith('payload');
  });
});
