/** The floating bar's More asks the header to open the menu (the header owns the drawer). */
const listeners = new Set<() => void>();

export function requestOpenMenu() {
  listeners.forEach((fn) => fn());
}

/** Subscribe; returns the unsubscribe (an effect's cleanup). */
export function onMenuRequest(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
