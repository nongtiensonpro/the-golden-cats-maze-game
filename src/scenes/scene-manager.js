/**
 * Scene stack with lifecycle, modelled on Phaser scenes: overlay scenes (HUD,
 * pause) can run on top of a game scene while it stays paused underneath.
 *
 * A scene is `{ enter(payload), update(dt), exit(), pause?, resume? }` - nothing else.
 */

/**
 * Creates an empty scene stack.
 *
 * @returns {{register: (name: string, factory: () => object) => void, change: (name: string, payload?: unknown) => void, push: (name: string, payload?: unknown) => void, pop: () => void, update: (dt: number) => void, top: () => object | null}}
 */
export function createSceneManager() {
  /** @type {Map<string, () => object>} */
  const factories = new Map();
  /** @type {{name: string, instance: object}[]} */
  const stack = [];

  function enter(name, payload) {
    const factory = factories.get(name);
    if (!factory) throw new Error(`Unknown scene: ${name}`);
    const instance = factory();
    stack.push({ name, instance });
    instance.enter?.(payload);
    return instance;
  }

  function leaveTop() {
    const top = stack.pop();
    top?.instance.exit?.();
    return top;
  }

  return {
    register(name, factory) {
      factories.set(name, factory);
    },
    change(name, payload) {
      while (stack.length > 0) leaveTop();
      enter(name, payload);
    },
    push(name, payload) {
      stack.at(-1)?.instance.pause?.();
      enter(name, payload);
    },
    pop() {
      leaveTop();
      stack.at(-1)?.instance.resume?.();
    },
    update(dt) {
      stack.at(-1)?.instance.update?.(dt);
    },
    top() {
      return stack.at(-1)?.instance ?? null;
    },
  };
}
