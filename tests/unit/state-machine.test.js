import { describe, expect, it } from 'vitest';
import { createMachine } from '../../src/core/state-machine.js';

describe('state machine', () => {
  const spec = {
    initial: 'idle',
    transitions: { idle: ['playing'], playing: ['won', 'lost'], won: [], lost: ['playing'] },
  };

  it('allows declared transitions', () => {
    const m = createMachine(spec);
    expect(m.can('playing')).toBe(true);
    m.go('playing');
    expect(m.get()).toBe('playing');
  });

  it('throws on illegal transitions', () => {
    const m = createMachine(spec);
    expect(() => m.go('won')).toThrow('Illegal transition: idle -> won');
  });

  it('reports changes', () => {
    const changes = [];
    const m = createMachine({
      ...spec,
      onChange: (from, to) => {
        changes.push([from, to]);
      },
    });
    m.go('playing');
    m.go('lost');
    expect(changes).toEqual([
      ['idle', 'playing'],
      ['playing', 'lost'],
    ]);
  });
});
