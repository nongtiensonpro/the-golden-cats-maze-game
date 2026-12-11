/**
 * Tracks every WebGL resource (geometry, material, texture, render target) created
 * for one scope and disposes them together. three.js never frees these on its own;
 * forgetting a dispose leaks GPU memory on every level change.
 *
 * Based on the official three.js manual "Cleanup" example, extended to Object3D.
 *
 * @returns {{track: <T>(resource: T) => T, untrack: (resource: object) => void, disposeAll: () => void, size: () => number}}
 */
export function createResourceTracker() {
  /** @type {Set<object>} */
  const resources = new Set();

  return {
    track(resource) {
      if (resource && (typeof resource.dispose === 'function' || resource.isObject3D)) {
        resources.add(resource);
      }
      return resource;
    },
    untrack(resource) {
      resources.delete(resource);
    },
    disposeAll() {
      for (const resource of resources) {
        if (resource.isObject3D) {
          resource.removeFromParent();
          continue;
        }
        resource.dispose?.();
      }
      resources.clear();
    },
    size: () => resources.size,
  };
}
