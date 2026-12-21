/**
 * The market watchlist (`share:NABIL`, `forex:USD`, `metal:gold`) shared by the website and the app:
 * kept on the device and, once signed in, on the account. Each app passes how it stores the list
 * (localStorage, the device store).
 */
// React Compiler would lift `() => ids` out of createWatchlist to module scope, where `ids` does not exist.
"use no memo";

import { useEffect, useSyncExternalStore } from "react";
import { authFetch } from "@vedic-patro/api-client";
import { deviceDataSettled, registerDeviceList } from "../account/device-data";

export type WatchKind = "share" | "forex" | "metal";

export interface WatchlistPlatform {
  /** The list saved on this device (may resolve later). */
  read: () => string[] | Promise<string[]>;
  write: (ids: string[]) => void;
}

/** Changes wait this long before the account copy is written, so quick taps make one request. */
const SAVE_DELAY_MS = 800;
/** The server's cap (apps/rust accounts/watchlist.rs): a longer list is refused whole. */
export const WATCHLIST_MAX = 300;
const EMPTY: string[] = [];

export function createWatchlist(platform: WatchlistPlatform) {
  let ids: string[] = [];
  /** The signed-in account (user id): saves go up bound to it, never with another account's tokens. */
  let account: string | null = null;
  /** The account's list has come down: only then may this device's list replace it. */
  let accountLoaded = false;
  /** The last write to the account failed: the next change, sign-in or sign-out sends it again. */
  let saveFailed = false;
  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  /** The signed-in account lacks changes on this device; parked at sign-out if still so. */
  let pending = false;
  const listeners = new Set<() => void>();

  const set = (next: string[]) => {
    ids = next;
    listeners.forEach((l) => l());
    platform.write(ids);
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  };
  const cancelSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = null;
  };
  // Bound to the account it was made in: after a switch it is refused, never sent with the new tokens.
  const put = (owner: string) =>
    authFetch("/watchlist", { method: "PUT", body: JSON.stringify({ items: ids }), account: owner }).then(
      () => void ((saveFailed = false), (pending = false)),
      () => void (saveFailed = true),
    );
  const saveToAccount = () => {
    if (account !== null) pending = true;
    if (account === null || !accountLoaded) return;
    cancelSave();
    const owner = account;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      void put(owner);
    }, SAVE_DELAY_MS);
  };
  // Which account the device copy belongs to is settled centrally (account/device-data.ts).
  let dropped = false;
  registerDeviceList({
    name: "watchlist",
    clear: () => {
      dropped = true;
      cancelSave();
      saveFailed = false;
      pending = false;
      set([]);
    },
    unsent: () => (pending ? ids : null),
    // Folded into the device list; the account's load adds what it lacks and saves. shortcut: a removal
    // made offline comes back with the account's copy (a union), until lists carry per-item change times.
    restore: (parked) => {
      if (!Array.isArray(parked)) return;
      set([...ids, ...parked.filter((x): x is string => typeof x === "string" && !ids.includes(x))].slice(0, WATCHLIST_MAX));
      pending = true;
    },
    flush: async () => {
      if (account === null || !accountLoaded || !(saveFailed || saveTimer)) return;
      cancelSave();
      await put(account);
    },
  });
  // A copy read before it was dropped (another account's) never comes back.
  const restored = Promise.resolve(platform.read()).then((saved) => {
    if (!dropped && Array.isArray(saved) && saved.length && !ids.length) {
      ids = saved.filter((x): x is string => typeof x === "string");
      listeners.forEach((l) => l());
    }
  }, () => undefined);

  const useWatchlistAll = (): string[] => useSyncExternalStore(subscribe, () => ids, () => EMPTY);
  const removeWatched = (entry: string) => {
    set(ids.filter((x) => x !== entry));
    saveToAccount();
  };

  return {
    /**
     * Keeps the list on the signed-in account: on sign-in the account's list comes down (items starred
     * here beforehand are added after it), and every change goes back up. Leaving an account drops the
     * device copy (settleDeviceData), so the next person or account starts with their own list.
     */
    useWatchlistSync(next: string | null) {
      useEffect(() => {
        // A save still waiting belongs to the account it was made in; never send it with another's tokens.
        cancelSave();
        saveFailed = false;
        account = next;
        // Until this account's list arrives nothing is written back, or this device's list would replace it.
        accountLoaded = false;
        if (next === null) return;
        let live = true;
        let attempt = 0;
        let retry: ReturnType<typeof setTimeout> | null = null;
        const load = () =>
          // The device copy is merged only once it is known to be this account's (or a guest's).
          void Promise.all([authFetch<{ items: string[] }>("/watchlist", { account: next }), deviceDataSettled(), restored]).then(
            ([{ items }]) => {
              if (!live) return;
              accountLoaded = true;
              const merged = [...items, ...ids.filter((x) => !items.includes(x))].slice(0, WATCHLIST_MAX);
              set(merged);
              if (merged.length !== items.length) saveToAccount();
              else pending = false;
            },
            () => {
              if (live) retry = setTimeout(load, Math.min(60_000, 3_000 * 2 ** attempt++));
            },
          );
        load();
        return () => {
          live = false;
          if (retry) clearTimeout(retry);
        };
      }, [next]);
    },
    /** Starred items of one kind (scrips, currencies, metals), newest first. */
    useWatchlist(kind: WatchKind) {
      const prefix = `${kind}:`;
      const mine = useWatchlistAll()
        .filter((x) => x.startsWith(prefix))
        .map((x) => x.slice(prefix.length));
      return {
        ids: mine,
        has: (id: string) => mine.includes(id),
        /** Stars or unstars; false when the list is full (nothing changes). */
        toggle: (id: string): boolean => {
          const full = prefix + id;
          if (!ids.includes(full) && ids.length >= WATCHLIST_MAX) return false;
          set(ids.includes(full) ? ids.filter((x) => x !== full) : [full, ...ids]);
          saveToAccount();
          return true;
        },
        remove: (id: string) => removeWatched(prefix + id),
      };
    },
    /** Every starred item, newest first, as `kind:id`. */
    useWatchlistAll,
    /** Removes one `kind:id` entry. */
    removeWatched,
  };
}
