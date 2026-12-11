/**
 * Explicit finite state machine for game flow (`idle -> playing -> won/lost`).
 * Illegal transitions throw, which turns "impossible UI state" bugs into
 * immediate, named errors instead of silent weirdness.
 *
 * @param {{initial: string, transitions: Record<string, string[]>, onChange?: (from: string, to: string) => void}} spec
 * @returns {{get: () => string, can: (to: string) => boolean, go: (to: string) => void}}
 */
export function createMachine({ initial, transitions, onChange }) {
  let current = initial;
  const allowedByState = new Map(Object.entries(transitions));
  const allowed = () => allowedByState.get(current) ?? [];

  return {
    get: () => current,
    can: (to) => allowed().includes(to),
    go(to) {
      if (!allowed().includes(to)) {
        throw new Error(`Illegal transition: ${current} -> ${to}`);
      }
      const from = current;
      current = to;
      onChange?.(from, to);
    },
  };
}
