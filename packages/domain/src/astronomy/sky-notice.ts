// Whether the calendar's latest answer leaned on the approximate built-in Drik series (no bundled,
// cached or server data for its days), so a screen can say its times are approximate.
let approximate = false;
const listeners = new Set<() => void>();

export const skyNotice = {
  get: (): boolean => approximate,
  set(value: boolean): void {
    if (value === approximate) return;
    approximate = value;
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
