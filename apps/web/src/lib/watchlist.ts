import { useEffect, useSyncExternalStore } from "react";
import { authFetch } from "@/lib/auth/client";
import { getLocalStorageItem, setLocalStorageItem } from "@/lib/browser";

/** `share:NABIL`, `forex:USD`, `metal:gold` (the app's lib/watchlist.ts, kept in this browser). */
export type WatchKind = "share" | "forex" | "metal";

const KEY = "market.watchlist";
/** Changes wait this long before the account copy is written, so quick clicks make one request. */
const SAVE_DELAY_MS = 800;

function readSaved(): string[] {
  try {
    const saved: unknown = JSON.parse(getLocalStorageItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

let ids: string[] = typeof window === "undefined" ? [] : readSaved();
let signedIn = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const EMPTY: string[] = [];

function set(next: string[]) {
  ids = next;
  listeners.forEach((l) => l());
  setLocalStorageItem(KEY, JSON.stringify(ids));
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function saveToAccount() {
  if (!signedIn) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    // A failed write keeps the browser copy; the next change or sign-in sends it again.
    void authFetch("/watchlist", { method: "PUT", body: JSON.stringify({ items: ids }) }).catch(() => {});
  }, SAVE_DELAY_MS);
}

/** Keeps the list on the signed-in account: the account's list comes down on sign-in, every change goes up. */
export function useWatchlistSync(isAuthenticated: boolean) {
  useEffect(() => {
    if (!isAuthenticated) {
      if (signedIn) set([]);
      signedIn = false;
      return;
    }
    signedIn = true;
    let live = true;
    void authFetch<{ items: string[] }>("/watchlist")
      .then(({ items }) => {
        if (!live) return;
        const merged = [...items, ...ids.filter((x) => !items.includes(x))];
        set(merged);
        if (merged.length !== items.length) saveToAccount();
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [isAuthenticated]);
}

/** Every starred item, newest first, as `kind:id`. */
export function useWatchlistAll(): string[] {
  return useSyncExternalStore(subscribe, () => ids, () => EMPTY);
}

/** Starred items of one kind (scrips, currencies, metals), newest first. */
export function useWatchlist(kind: WatchKind) {
  const all = useWatchlistAll();
  const prefix = `${kind}:`;
  const mine = all.filter((x) => x.startsWith(prefix)).map((x) => x.slice(prefix.length));
  return {
    ids: mine,
    has: (id: string) => mine.includes(id),
    toggle: (id: string) => {
      const full = prefix + id;
      set(ids.includes(full) ? ids.filter((x) => x !== full) : [full, ...ids]);
      saveToAccount();
    },
  };
}

/** Removes one `kind:id` entry. */
export function removeWatched(entry: string) {
  set(ids.filter((x) => x !== entry));
  saveToAccount();
}
