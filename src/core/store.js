/**
 * Minimal observable store (zustand/vanilla pattern). UI and views subscribe and
 * pick only the slice they render; sim code never subscribes, it only sets state.
 *
 * @template T
 * @param {T} initial
 * @returns {{getState: () => T, setState: (patch: Partial<T> | ((state: T) => Partial<T>)) => void, subscribe: (fn: (state: T) => void) => () => void}}
 */
export function createStore(initial) {
  let state = initial;
  /** @type {Set<(state: T) => void>} */
  const subscribers = new Set();

  return {
    getState: () => state,
    setState(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...next };
      // Copy first: a subscriber may unsubscribe itself while we iterate.
      const current = [...subscribers];
      for (const subscriber of current) subscriber(state);
    },
    subscribe(subscriber) {
      subscribers.add(subscriber);
      return () => subscribers.delete(subscriber);
    },
  };
}
