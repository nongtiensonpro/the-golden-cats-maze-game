import { describe, expect, it, vi } from 'vitest';
import { createEventBus } from '../../src/core/event-bus.js';

describe('event bus', () => {
  it('delivers payloads and supports unsubscribe', () => {
    const bus = createEventBus();
    const received = [];
    const off = bus.on('ping', (v) => {
      received.push(v);
    });
    bus.emit('ping', 1);
    off();
    bus.emit('ping', 2);
    expect(received).toEqual([1]);
  });

  it('keeps other listeners alive when one throws', () => {
    const bus = createEventBus();
    const ok = vi.fn();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    bus.on('boom', () => {
      throw new Error('listener failed');
    });
    bus.on('boom', ok);
    bus.emit('boom');
    expect(ok).toHaveBeenCalledOnce();
    expect(errorSpy).toHaveBeenCalledOnce();
    errorSpy.mockRestore();
  });

  it('tolerates emitting an event nobody listens to', () => {
    const bus = createEventBus();
    expect(() => bus.emit('nobody')).not.toThrow();
  });
});
