import { describe, expect, it } from 'vitest';
import { createStore } from '../../src/core/store.js';

describe('store', () => {
  it('merges patches and notifies subscribers', () => {
    const store = createStore({ oil: 100, crystals: 0 });
    const seen = [];
    const unsub = store.subscribe((s) => {
      seen.push({ ...s });
    });
    store.setState({ oil: 90 });
    store.setState((s) => ({ crystals: s.crystals + 1 }));
    unsub();
    store.setState({ oil: 1 });
    expect(store.getState()).toEqual({ oil: 1, crystals: 1 });
    expect(seen).toEqual([
      { oil: 90, crystals: 0 },
      { oil: 90, crystals: 1 },
    ]);
  });
});
