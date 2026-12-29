import { useEffect, useState } from "react";

/** Longest a deferred section waits, even if the JS thread never goes idle. */
const MAX_WAIT_MS = 400;

/**
 * False on the first render, true once the screen has drawn and the JS thread
 * is idle. Use it to hold back below-the-fold sections (and the requests they
 * make) so the first screen appears sooner.
 */
export function useDeferredMount(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let frame: number | null = null;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      frame = requestAnimationFrame(() => setReady(true));
    };
    const idle = requestIdleCallback(finish, { timeout: MAX_WAIT_MS });
    return () => {
      done = true;
      cancelIdleCallback(idle);
      if (frame != null) cancelAnimationFrame(frame);
    };
  }, []);
  return ready;
}

/**
 * How many rows of a long list to draw: `first` at once, then `step` more each time the JS thread goes idle, until
 * all `total` are in. The 564-row festival list then opens at once instead of freezing the tap that opened it.
 * A new `resetKey` (another tab, a search) starts over from `first`.
 */
export function useGrowingCount(total: number, resetKey: unknown, first = 60, step = 120): number {
  const [state, setState] = useState({ key: resetKey, count: first });
  // Reset during render (React's pattern for state derived from a prop), so stale rows never flash.
  if (state.key !== resetKey) setState({ key: resetKey, count: first });
  const count = state.key === resetKey ? state.count : first;
  useEffect(() => {
    if (count >= total) return;
    const idle = requestIdleCallback(() => setState((s) => ({ ...s, count: s.count + step })), { timeout: MAX_WAIT_MS });
    return () => cancelIdleCallback(idle);
  }, [count, total, step]);
  return Math.min(count, total);
}
