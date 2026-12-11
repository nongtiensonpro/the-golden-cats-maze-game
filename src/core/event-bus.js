/**
 * Tiny synchronous event bus for discrete signals (`crystal:collected`).
 * A throwing listener never blocks the others; its error is reported to the
 * console instead of escaping the emit call.
 *
 * @returns {{on: (type: string, listener: Function) => () => void, off: (type: string, listener: Function) => void, emit: (type: string, payload?: unknown) => void}}
 */
export function createEventBus() {
  /** @type {Map<string, Set<Function>>} */
  const listeners = new Map();

  function off(type, listener) {
    listeners.get(type)?.delete(listener);
  }

  return {
    /**
     * Subscribes to an event type.
     *
     * @param {string} type
     * @param {Function} listener
     * @returns {() => void} unsubscribe
     */
    on(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
      return () => off(type, listener);
    },
    off,
    emit(type, payload) {
      // Copy first: a listener may unsubscribe itself while we iterate.
      const current = [...(listeners.get(type) ?? [])];
      for (const listener of current) {
        try {
          listener(payload);
        } catch (error) {
          console.error(`[event-bus] listener for "${type}" failed`, error);
        }
      }
    },
  };
}
