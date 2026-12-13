/**
 * Whether the reader has folded away a Learn page's pinned animation on a
 * small screen. One flag for the whole visit, so a reader who hides it on one
 * page is not handed it back on the next; it is shown again on the next launch.
 */
import { useSyncExternalStore } from "react";

let hidden = false;
const listeners = new Set<() => void>();

export function setLearnStageHidden(next: boolean): void {
  hidden = next;
  for (const listener of listeners) listener();
}

export function useLearnStageHidden(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => hidden,
    () => false,
  );
}
