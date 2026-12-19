/**
 * Which account the lists kept on this device belong to: the market watchlist, saved places, sky stars,
 * playlists and guest events still waiting to move to an account. The owner is persisted, so neither a
 * restart, a kill mid sign-out nor a screen that was not open can hand one account's lists to the next.
 *
 * Each list registers how to drop its device copy and how to send changes still waiting. Sign-out first
 * sends them (`flushDeviceData`, with the account's own tokens), then drops every copy: nothing an
 * account made stays on screen for whoever uses the device next. The auth provider calls
 * `settleDeviceData` every time the signed-in account is known (restore, sign-in, switch, sign-out);
 * list syncs await `deviceDataSettled()` before they merge the device copy into an account.
 */

export type DeviceList = {
  /** Drop the device copy: storage and anything held in memory. */
  clear: () => void | Promise<void>;
  /** Send changes the account does not have yet, bound to that account (called before sign-out). */
  flush?: () => Promise<unknown>;
};

/** Where the owner (a user id) is kept: the device store in the app, localStorage on the website. */
export type DeviceOwnerStore = {
  get: () => string | null | Promise<string | null>;
  set: (owner: string | null) => void | Promise<void>;
};

const lists = new Set<DeviceList>();
let chain: Promise<void> = Promise.resolve();

/** Registers a device list; returns the unregister call. */
export function registerDeviceList(list: DeviceList): () => void {
  lists.add(list);
  return () => void lists.delete(list);
}

async function clearAll(): Promise<void> {
  await Promise.all([...lists].map(async (l) => l.clear()));
}

/** How long sign-out waits for waiting changes to go up; a slow network never holds it longer. */
export const FLUSH_TIMEOUT_MS = 5_000;

/**
 * Before sign-out: every list sends what its account does not have yet, while the tokens still work.
 * Whatever has not gone up within `FLUSH_TIMEOUT_MS` (offline) is dropped with the rest at sign-out.
 */
export async function flushDeviceData(timeoutMs = FLUSH_TIMEOUT_MS): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const sent = Promise.all([...lists].map((l) => l.flush?.().catch(() => undefined)));
  await Promise.race([sent, new Promise((resolve) => (timer = setTimeout(resolve, timeoutMs)))]);
  clearTimeout(timer);
}

/**
 * The signed-in account is now `account` (null: signed out). Another account's copies are dropped, and
 * so are an account's own on sign-out (`flushDeviceData` ran first). A guest's copies (no owner) are
 * kept and fold into the account that signs in next. Calls run in order.
 */
export function settleDeviceData(account: string | null, owner: DeviceOwnerStore): Promise<void> {
  chain = chain.then(async () => {
    const was = await owner.get();
    if (account !== null) {
      if (was !== null && was !== account) await clearAll();
      if (was !== account) await owner.set(account);
      return;
    }
    if (was === null) return;
    await clearAll();
    await owner.set(null);
  }).catch(() => undefined);
  return chain;
}

/** Resolves once every `settleDeviceData` call so far has finished. */
export const deviceDataSettled = (): Promise<void> => chain;
