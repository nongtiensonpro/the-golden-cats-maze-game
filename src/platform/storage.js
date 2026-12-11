/**
 * Safe storage adapter. Private-mode browsers throw on localStorage access, so
 * everything degrades to an in-memory map for the session instead of crashing.
 */

/**
 * Creates a JSON storage adapter with graceful degradation.
 *
 * @param {{namespace?: string}} [options]
 * @returns {{read: <T>(key: string, fallback: T) => T, write: (key: string, value: unknown) => void, remove: (key: string) => void}}
 */
export function createStorage({ namespace = 'lumen' } = {}) {
  /** @type {Map<string, string>} */
  const memory = new Map();
  let backend = null;

  try {
    const probeKey = `${namespace}:probe`;
    localStorage.setItem(probeKey, '1');
    localStorage.removeItem(probeKey);
    backend = localStorage;
  } catch {
    backend = null;
  }

  const fullKey = (key) => `${namespace}:${key}`;
  const getRaw = (key) =>
    backend ? backend.getItem(fullKey(key)) : (memory.get(fullKey(key)) ?? null);
  const setRaw = (key, value) => {
    if (backend) backend.setItem(fullKey(key), value);
    else memory.set(fullKey(key), value);
  };

  return {
    read(key, fallback) {
      const raw = getRaw(key);
      if (raw === null) return fallback;
      try {
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    write(key, value) {
      setRaw(key, JSON.stringify(value));
    },
    remove(key) {
      if (backend) backend.removeItem(fullKey(key));
      else memory.delete(fullKey(key));
    },
  };
}
