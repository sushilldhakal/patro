/**
 * Which account the lists kept on this device belong to: the market watchlist, saved places, sky stars,
 * playlists and guest events still waiting to move to an account. The owner is persisted, so neither a
 * restart, a kill mid sign-out nor a screen that was not open can hand one account's lists to the next.
 *
 * Each list registers how to drop its device copy and how to send changes still waiting. Sign-out first
 * sends them (`flushDeviceData`, with the account's own tokens), then drops every copy: nothing an
 * account made stays on screen for whoever uses the device next. What could not be sent (offline) is
 * parked under that account's id, out of every list's sight, and handed back to the lists when that
 * account signs in again; their syncs then send it. The auth provider calls
 * `settleDeviceData` every time the signed-in account is known (restore, sign-in, switch, sign-out);
 * list syncs await `deviceDataSettled()` before they merge the device copy into an account.
 */

export type DeviceList = {
  /** Drop the device copy: storage and anything held in memory. */
  clear: () => void | Promise<void>;
  /** Send changes the account does not have yet, bound to that account (called before sign-out). */
  flush?: () => Promise<unknown>;
  /** A stable name; what this list could not send is parked under it. Needed with `unsent`. */
  name?: string;
  /** After `flush`: what the leaving account does not have yet (JSON-able), or null when nothing. */
  unsent?: () => unknown | Promise<unknown>;
  /** `account` is back: fold what was parked into the device copy, and mark it as that account's unsent. */
  restore?: (parked: unknown, account: string) => void | Promise<void>;
};

/** Where the owner (a user id) is kept: the device store in the app, localStorage on the website. */
export type DeviceOwnerStore = {
  get: () => string | null | Promise<string | null>;
  set: (owner: string | null) => void | Promise<void>;
  /** Changes an account could not send before it left, by account id (JSON text; null removes). */
  parked: {
    get: (account: string) => string | null | Promise<string | null>;
    set: (account: string, value: string | null) => void | Promise<void>;
  };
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

function parse(raw: string | null): Record<string, unknown> {
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** What each list has not sent, by list name. */
async function collectUnsent(): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  for (const l of lists) {
    if (!l.name || !l.unsent) continue;
    const u = await Promise.resolve(l.unsent()).catch(() => null);
    if (u != null) out[l.name] = u;
  }
  return out;
}

/** Taken right after the sign-out flush, while the lists still hold the leaving account's state; only that account's. */
let leaving: { account: string | null; unsent: Record<string, unknown> } | null = null;

/** Parked changes older than this are dropped: an account that never signs in here again leaves nothing behind for good. */
export const PARKED_TTL_MS = 30 * 24 * 3600 * 1000;
/** The parked store's own entry listing which accounts have parked changes, and when (`{account: ms}`). */
const INDEX = "_index";

/** `{at, lists}`; a bare list map (written before `at` existed) counts as parked now. */
function readParked(raw: string | null): { at: number; lists: Record<string, unknown> } {
  const v = parse(raw);
  if (typeof v.at === "number" && v.lists && typeof v.lists === "object") return { at: v.at, lists: v.lists as Record<string, unknown> };
  return { at: Date.now(), lists: v };
}

async function setIndex(owner: DeviceOwnerStore, account: string, at: number | null): Promise<void> {
  const index = parse(await owner.parked.get(INDEX)) as Record<string, number>;
  if (at === null) delete index[account];
  else index[account] = at;
  await owner.parked.set(INDEX, Object.keys(index).length ? JSON.stringify(index) : null);
}

async function forget(account: string, owner: DeviceOwnerStore): Promise<void> {
  await owner.parked.set(account, null);
  await setIndex(owner, account, null);
}

/** Drops parked changes past `PARKED_TTL_MS`. */
async function sweep(owner: DeviceOwnerStore, now = Date.now()): Promise<void> {
  const index = parse(await owner.parked.get(INDEX)) as Record<string, number>;
  for (const [account, at] of Object.entries(index)) if (!(now - at < PARKED_TTL_MS)) await forget(account, owner);
}

/** Keeps what each list could not send for `account`, before the copies are dropped. A list's newer state wins. */
async function park(account: string, owner: DeviceOwnerStore): Promise<void> {
  // The sign-out snapshot is used only for the account it was taken for; any other leaves by its lists' state now.
  const out = leaving?.account === account ? leaving.unsent : await collectUnsent();
  leaving = null;
  if (Object.keys(out).length === 0) return;
  const kept = readParked(await owner.parked.get(account)).lists;
  const at = Date.now();
  await owner.parked.set(account, JSON.stringify({ at, lists: { ...kept, ...out } }));
  await setIndex(owner, account, at);
}

/** `account` signed in: hands its parked changes back to the lists, then forgets them. */
async function unpark(account: string, owner: DeviceOwnerStore): Promise<void> {
  const kept = readParked(await owner.parked.get(account));
  if (Object.keys(kept.lists).length === 0) return;
  if (Date.now() - kept.at < PARKED_TTL_MS) {
    for (const l of lists) {
      if (l.name && l.restore && kept.lists[l.name] != null) await Promise.resolve(l.restore(kept.lists[l.name], account)).catch(() => undefined);
    }
  }
  await forget(account, owner);
}

/** Accounts deleted here: nothing of theirs is parked, and what was parked goes. */
const discarded = new Set<string>();

/** `account` was deleted: its device copies are dropped at the next settle and nothing is parked for it. */
export function discardDeviceData(account: string): void {
  discarded.add(account);
}

/** How long sign-out waits for waiting changes to go up; a slow network never holds it longer. */
export const FLUSH_TIMEOUT_MS = 5_000;

/**
 * Before sign-out: every list sends what its account does not have yet, while the tokens still work.
 * Whatever has not gone up within `FLUSH_TIMEOUT_MS` (offline) is parked for that account at sign-out.
 */
export async function flushDeviceData(account: string | null, timeoutMs = FLUSH_TIMEOUT_MS): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const sent = Promise.all([...lists].map((l) => l.flush?.().catch(() => undefined)));
  await Promise.race([sent, new Promise((resolve) => (timer = setTimeout(resolve, timeoutMs)))]);
  clearTimeout(timer);
  // Read now: once the app shows the signed-out state, a list's own sync may already have reset itself.
  leaving = { account, unsent: await collectUnsent() };
}

/**
 * The signed-in account is now `account` (null: signed out). Another account's copies are dropped, and
 * so are an account's own on sign-out (`flushDeviceData` ran first); what either could not send is parked
 * for it first. A guest's copies (no owner) are kept and fold into the account that signs in next, with
 * that account's parked changes. Calls run in order.
 */
export function settleDeviceData(account: string | null, owner: DeviceOwnerStore): Promise<void> {
  chain = chain.then(async () => {
    const was = await owner.get();
    for (const gone of discarded) await forget(gone, owner).catch(() => undefined);
    if (was !== null && was !== account) {
      if (discarded.has(was)) leaving = null;
      else await park(was, owner).catch(() => undefined);
      await clearAll();
    }
    discarded.clear();
    await sweep(owner).catch(() => undefined);
    if (account !== null) {
      if (was !== account) {
        await owner.set(account);
        await unpark(account, owner).catch(() => undefined);
      }
      return;
    }
    if (was !== null) await owner.set(null);
  }).catch(() => undefined);
  return chain;
}

/** Resolves once every `settleDeviceData` call so far has finished. */
export const deviceDataSettled = (): Promise<void> => chain;
