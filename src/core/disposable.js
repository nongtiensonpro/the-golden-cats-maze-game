/**
 * Dispose everything under an Object3D subtree exactly once and detach it.
 * Shared resources (same geometry used by several meshes) are disposed once
 * thanks to the Set, but ownership is still the caller's responsibility:
 * only use this on a subtree that owns its resources.
 */

/**
 * Disposes every geometry, material and texture under the subtree, then detaches it.
 *
 * @param {import('three').Object3D | null | undefined} root
 */
export function disposeObjectTree(root) {
  if (!root) return;
  /** @type {Set<object>} */
  const seen = new Set();
  root.traverse((object) => {
    if (object.geometry && !seen.has(object.geometry)) {
      seen.add(object.geometry);
      object.geometry.dispose();
    }
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material || seen.has(material)) continue;
      seen.add(material);
      for (const value of Object.values(material)) {
        if (!value?.isTexture || seen.has(value)) continue;
        seen.add(value);
        value.dispose();
      }
      material.dispose();
    }
  });
  root.removeFromParent();
}
