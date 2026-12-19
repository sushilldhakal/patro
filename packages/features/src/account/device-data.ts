/**
 * Which account the lists kept on this device belong to: the market watchlist, saved places, sky stars
 * and guest events still waiting to move to an account. The owner is persisted, so neither a restart, a
 * kill mid sign-out nor a screen that was not open can hand one account's lists to the next.
 *
 * Each list registers how to drop its device copy. The auth provider calls `settleDeviceData` every time
 * the signed-in account is known (restore, sign-in, switch, sign-out); list syncs await
 * `deviceDataSettled()` before they merge the device copy into an account.
 */

export type DeviceList = {
  /** Drop the device copy: storage and anything held in memory. */
  clear: () => void | Promise<void>;
  /** Changes the account does not have yet: on sign-out every copy is kept for that account instead. */
  unsaved?: () => boolean | Promise<boolean>;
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

async function anyUnsaved(): Promise<boolean> {
  const answers = await Promise.all([...lists].map(async (l) => (l.unsaved ? l.unsaved() : false)));
  return answers.some(Boolean);
}

/**
 * The signed-in account is now `account` (null: signed out). Another account's copies are dropped; on
 * sign-out they are dropped too, unless one has changes not yet on the account (then they all wait for
 * that account, and any other account that signs in first drops them). Calls run in order.
 */
export function settleDeviceData(account: string | null, owner: DeviceOwnerStore): Promise<void> {
  chain = chain.then(async () => {
    const was = await owner.get();
    if (account !== null) {
      if (was !== null && was !== account) await clearAll();
      if (was !== account) await owner.set(account);
      return;
    }
    if (was === null || (await anyUnsaved())) return;
    await clearAll();
    await owner.set(null);
  }).catch(() => undefined);
  return chain;
}

/** Resolves once every `settleDeviceData` call so far has finished. */
export const deviceDataSettled = (): Promise<void> => chain;
