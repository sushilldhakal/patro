/**
 * Favourites and recents for the sky search, shared by the website's and the
 * app's `components/sky3d/AakashGocharSky.tsx` (it replaced both apps' copies
 * of `lib/sky3d/sky-bookmarks.ts`).
 *
 * The two are stored differently on purpose, and the difference is what each
 * one is *for*.
 *
 * Recents are a convenience, they belong to the device, and nobody minds losing
 * them — so they live in this browser / device and nowhere else.
 *
 * Favourites are a decision the reader made, so a signed-in reader should find
 * them on their phone as well as their laptop. Those go to the account. Signed
 * out there is nowhere to put them but the device, so that is where they go,
 * and signing in later merges the two rather than choosing between them.
 *
 * Both are stored as bare ids from the sky catalogue, never as whole entries:
 * the catalogue is the truth about what a thing is called and where it is, and
 * a stored copy of that would go stale the moment either changed.
 *
 * The device store is the platform's (localStorage on the website, SecureStore
 * / localStorage in the app) and is passed in; it may be synchronous or async.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchSkyFavourites, putSkyFavourites } from "@vedic-patro/api-client";
import { deviceDataSettled, registerDeviceList } from "../account/device-data";

export const SKY_FAVOURITES_KEY = "vp.sky.favourites";
export const SKY_RECENTS_KEY = "vp.sky.recents";
/** Enough to be useful, few enough that the list stays scannable. */
export const SKY_RECENTS_MAX = 12;
/** The account keeps at most this many (apps/rust accounts/sky_favourites.rs); more are not starred. */
export const SKY_FAVOURITES_MAX = 200;

/** A key/value device store; each call may answer synchronously or with a promise. */
export type SkyBookmarkStorage = {
  get: (key: string) => string | null | Promise<string | null>;
  set: (key: string, value: string) => void | Promise<void>;
};

/** A stored id list, or [] for anything that isn't one (an empty list is a working search box). */
export function parseSkyIds(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/** Most recent first, no duplicates, capped. */
export function withRecentSkyId(ids: string[], id: string): string[] {
  return [id, ...ids.filter((v) => v !== id)].slice(0, SKY_RECENTS_MAX);
}

function readNow(storage: SkyBookmarkStorage, key: string): string[] {
  try {
    const raw = storage.get(key);
    return raw instanceof Promise ? [] : parseSkyIds(raw);
  } catch {
    return [];
  }
}

async function readIds(storage: SkyBookmarkStorage, key: string): Promise<string[]> {
  try {
    return parseSkyIds(await storage.get(key));
  } catch {
    return [];
  }
}

async function writeIds(storage: SkyBookmarkStorage, key: string, ids: string[]): Promise<void> {
  try {
    await storage.set(key, JSON.stringify(ids));
  } catch {
    /* Out of quota or blocked. The in-memory list is still correct for this session. */
  }
}

/**
 * Stars the signed-in account does not have yet. `loaded`: made on top of the account's own list (a
 * failed write), so it may replace it; otherwise (starred before the list came down, or parked and
 * handed back) it is folded into the account's list before going up, never put over it.
 */
let pending: { account: string; ids: string[]; loaded: boolean } | null = null;

/**
 * The device copy, and the account's when `toAccount` (signed in, and the account's list has
 * been read, so this list already holds it).
 */
export async function putFavourites(storage: SkyBookmarkStorage, ids: string[], account: string | null): Promise<void> {
  await writeIds(storage, SKY_FAVOURITES_KEY, ids);
  if (account === null) return;
  try {
    // Bound to the account it was made in: after a switch it is refused, never sent with the new tokens.
    await putSkyFavourites(ids, account);
    if (pending?.account === account) pending = null;
  } catch {
    /* Offline. The device copy is written either way, so the star stays lit; sign-out sends it again
       (or parks it for this account) and the next sync carries it up. */
    pending = { account, ids, loaded: true };
  }
}

/** Sends `pending` to its account: whole when made on the account's list, else folded into it first. */
async function sendPending(storage: SkyBookmarkStorage): Promise<void> {
  const p = pending;
  if (!p) return;
  // The account's list unread: putting this one would drop its other stars. If it cannot be read, it stays pending (and parks).
  const ids = p.loaded ? p.ids : [...new Set([...((await fetchSkyFavourites(p.account)).ids ?? []), ...p.ids])].slice(0, SKY_FAVOURITES_MAX);
  await putFavourites(storage, ids, p.account);
}

/**
 * Pull the account's favourites and fold the device's in. Union rather than
 * replace: the reader may have starred things before signing in, and losing
 * those at the moment they log in is the one outcome nobody expects.
 */
async function syncFavourites(storage: SkyBookmarkStorage, signedIn: boolean): Promise<{ ids: string[]; loaded: boolean }> {
  // The device copy is read only once it is known to be this account's (or a guest's).
  await deviceDataSettled();
  const local = await readIds(storage, SKY_FAVOURITES_KEY);
  if (!signedIn) return { ids: local, loaded: false };
  try {
    const remote = await fetchSkyFavourites();
    return { ids: [...new Set([...(remote.ids ?? []), ...local])].slice(0, SKY_FAVOURITES_MAX), loaded: true };
  } catch {
    // Not read: nothing goes up, or this device's list would replace the account's.
    return { ids: local, loaded: false };
  }
}

/** `ids` with the stars toggled meanwhile applied (true = starred, false = unstarred). */
function applyToggles(ids: string[], toggles: Map<string, boolean>): string[] {
  let next = ids;
  for (const [id, on] of toggles) next = on ? (next.includes(id) ? next : [...next, id]) : next.filter((v) => v !== id);
  return next;
}

/**
 * Lets settleDeviceData drop the device's stars when they are another account's, even while the sky
 * screen is not open. Each app calls it once with its store.
 */
let unregisterSky: (() => void) | null = null;

export function registerSkyFavourites(storage: SkyBookmarkStorage): void {
  // One store per app: registering again replaces it, so a pending star is never sent twice.
  unregisterSky?.();
  unregisterSky = registerDeviceList({
    name: "sky-favourites",
    clear: async () => {
      await writeIds(storage, SKY_FAVOURITES_KEY, []);
      pending = null;
    },
    flush: () => sendPending(storage),
    unsent: () => pending?.ids ?? null,
    // Into the device copy: the account's next sync folds it in (a union) and sends it.
    // Pending as well: if the account leaves again before the sky screen syncs, they are parked again.
    restore: async (parked, account) => {
      const back = parseSkyIds(JSON.stringify(parked ?? null));
      const here = await readIds(storage, SKY_FAVOURITES_KEY);
      const ids = [...new Set([...here, ...back])].slice(0, SKY_FAVOURITES_MAX);
      await writeIds(storage, SKY_FAVOURITES_KEY, ids);
      pending = { account, ids, loaded: false };
    },
  });
}

export function useSkyBookmarks({ account, storage }: { account: string | null; storage: SkyBookmarkStorage }) {
  const signedIn = account !== null;
  const [favourites, setFavourites] = useState<string[]>(() => readNow(storage, SKY_FAVOURITES_KEY));
  const [recentIds, setRecentIds] = useState<string[]>(() => readNow(storage, SKY_RECENTS_KEY));
  /** The account's list has been read: only then do changes go up to it. */
  const accountLoaded = useRef(false);
  /** Stars toggled before the account's list was read, replayed onto it when it arrives. */
  const toggled = useRef(new Map<string, boolean>());

  /* Load the device lists, then pull the account's favourites down and fold
     this device's in. Signing in runs it again. */
  const lastAccount = useRef<string | null>(null);
  useEffect(() => {
    let alive = true;
    accountLoaded.current = false;
    // Leaving an account (sign-out or a switch) drops its stars from the device, so the next person
    // (or account) never folds them into their own. Stars made while signed out still fold in.
    const left = lastAccount.current !== null && lastAccount.current !== account;
    lastAccount.current = account;
    if (left) {
      toggled.current.clear();
      setFavourites([]);
    }
    void readIds(storage, SKY_RECENTS_KEY).then((ids) => {
      if (alive) setRecentIds(ids);
    });
    void (left ? writeIds(storage, SKY_FAVOURITES_KEY, []) : Promise.resolve()).then(() => syncFavourites(storage, signedIn)).then(({ ids, loaded }) => {
      if (!alive) return;
      // The server refuses a list over the cap whole, so stars replayed onto a full list are dropped.
      const next = applyToggles(ids, toggled.current).slice(0, SKY_FAVOURITES_MAX);
      accountLoaded.current = loaded;
      if (loaded) toggled.current.clear();
      void putFavourites(storage, next, loaded ? account : null);
      setFavourites(next);
    });
    return () => {
      alive = false;
    };
  }, [account, signedIn, storage]);

  const toggleFavourite = useCallback(
    (id: string) => {
      setFavourites((current) => {
        const on = !current.includes(id);
        if (on && current.length >= SKY_FAVOURITES_MAX) return current;
        const next = on ? [...current, id] : current.filter((v) => v !== id);
        if (!accountLoaded.current) {
          toggled.current.set(id, on);
          if (account !== null) pending = { account, ids: next, loaded: false };
        }
        void putFavourites(storage, next, accountLoaded.current ? account : null);
        return next;
      });
    },
    [account, storage],
  );

  const pushRecent = useCallback(
    (id: string) => {
      setRecentIds((current) => {
        const next = withRecentSkyId(current, id);
        void writeIds(storage, SKY_RECENTS_KEY, next);
        return next;
      });
    },
    [storage],
  );

  return { favourites, recentIds, toggleFavourite, pushRecent };
}
