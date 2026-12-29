/**
 * The reader's recitation playlists, kept on their account (`GET` / `PUT /playlists` on the server,
 * whole, like the watchlist). Signed-in only: a guest has none and is asked to sign in. Both apps
 * use this one store; every change shows at once and is written back a moment later.
 */
import { useEffect, useSyncExternalStore } from "react";
import { authFetch } from "@vedic-patro/api-client";
import { deviceDataSettled, registerDeviceList } from "../account/device-data";

/** A chapter's recording, or one verse of it (`verse` is its label, "2.47"). */
export type PlaylistItem = { slug: string; chapter?: number; verse?: string; title: string };
export type Playlist = { id: string; name: string; items: PlaylistItem[] };

/** Changes wait this long before the account copy is written, so quick taps make one request. */
const SAVE_DELAY_MS = 600;
/** The server's caps (apps/rust accounts/playlists.rs): a bigger list is refused whole. */
export const PLAYLIST_LIMITS = { lists: 100, items: 500 } as const;

/** Whether the account copy is in reach: "load-failed" (retrying; nothing may be edited) or "save-failed". */
export type PlaylistSync = "ok" | "load-failed" | "save-failed";

/** `null` until the account's lists arrive (or for a guest). */
let lists: Playlist[] | null = null;
let status: PlaylistSync = "ok";
/** The signed-in account (user id) the lists are; saves go up bound to it, never with another's tokens. */
let account: string | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
/** Lists this account could not send before it last signed out, folded in once its lists load. */
let parkedLists: Playlist[] | null = null;
const listeners = new Set<() => void>();

function set(next: Playlist[] | null) {
  lists = next;
  listeners.forEach((l) => l());
}
function setStatus(next: PlaylistSync) {
  if (status === next) return;
  status = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const getLists = () => lists;
const getStatus = () => status;

function cancelSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
}

/** Writes on their way up: until one lands its lists count as unsent, so a slow sign-out flush parks them. */
let sending = 0;

// A failed write keeps the copy on screen and says so; the next change sends it all again.
const put = (owner: string, body: Playlist[]) => {
  sending += 1;
  return authFetch("/playlists", { method: "PUT", body: JSON.stringify({ playlists: body }), account: owner })
    .then(
      () => setStatus("ok"),
      () => setStatus("save-failed"),
    )
    .finally(() => (sending -= 1));
};

function change(next: Playlist[]) {
  // Before the account's lists arrive there is nothing to edit: saving now would replace them all.
  if (lists == null || account === null) return;
  set(next);
  cancelSave();
  const owner = account;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void put(owner, next);
  }, SAVE_DELAY_MS);
}

// Kept in memory only, but settled with the device's other lists: dropped when the account changes,
// and a change still waiting goes up before sign-out (features/account/device-data.ts).
registerDeviceList({
  name: "playlists",
  clear: () => {
    cancelSave();
    set(null);
    setStatus("ok");
    parkedLists = null;
  },
  unsent: () => (lists !== null && (saveTimer || sending > 0 || status === "save-failed") ? lists : parkedLists),
  restore: (parked) => {
    if (Array.isArray(parked)) parkedLists = parked as Playlist[];
  },
  flush: async () => {
    if (account === null || lists === null || !(saveTimer || status === "save-failed")) return;
    cancelSave();
    await put(account, lists);
  },
});

/** Same chapter (and the same verse, or both whole chapters). */
export const sameItem = (a: PlaylistItem, b: PlaylistItem) => a.slug === b.slug && a.chapter === b.chapter && a.verse === b.verse;

/** `/documents/gita/2` → `{ slug: "gita", chapter: 2 }`; anything else is not a recording page. */
export function playlistItemFromRoute(route: string, title: string, verse?: string): PlaylistItem | null {
  const m = /^\/documents\/([A-Za-z0-9_-]+)(?:\/(\d+))?\/?$/.exec(route);
  if (!m) return null;
  return { slug: m[1]!, ...(m[2] ? { chapter: Number(m[2]) } : {}), ...(verse ? { verse } : {}), title };
}

/** The item's page, `/documents/<slug>[/<chapter>]`. */
export const playlistItemPath = (item: PlaylistItem) => `/documents/${item.slug}${item.chapter != null ? `/${item.chapter}` : ""}`;

/** A playlist row was pressed: its page starts playing once it has loaded (`usePlayOnArrival`). */
let pendingPlay: { path: string; verse?: string } | null = null;

/** Remembers to play the item, and returns where to go: the page, and the verse to open at. */
export function playPlaylistItem(item: PlaylistItem): { path: string; verse?: string } {
  pendingPlay = { path: playlistItemPath(item), ...(item.verse ? { verse: item.verse } : {}) };
  return pendingPlay;
}

/**
 * On a document page: once its verses are loaded (`ready`), plays what a playlist row asked for
 * (`verse` is that verse's label, or none for the whole chapter). Runs once per press.
 */
export function usePlayOnArrival(path: string, ready: boolean, play: (verse: string | undefined) => void) {
  useEffect(() => {
    if (!ready || pendingPlay?.path !== path) return;
    const { verse } = pendingPlay;
    pendingPlay = null;
    play(verse);
  });
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/**
 * Loads the account's playlists once signed in and clears them on sign-out. Mount once per app,
 * next to the auth provider (as `useWatchlistSync` is).
 */
export function usePlaylistsSync(next: string | null) {
  useEffect(() => {
    // Keyed by the account, not "signed in": a straight switch from one account to another must
    // drop the first one's lists and any save still waiting to go up with the new tokens.
    cancelSave();
    set(null);
    setStatus("ok");
    account = next;
    if (next === null) return;
    let live = true;
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | null = null;
    // A failed load is not an empty account: the lists stay unknown (and uneditable) and it tries again.
    // After the device's lists are settled, so lists parked at this account's last sign-out are back.
    const load = () =>
      void Promise.all([authFetch<{ playlists: Playlist[] }>("/playlists", { account: next }), deviceDataSettled()]).then(
        ([{ playlists }]) => {
          if (!live) return;
          set(playlists);
          setStatus("ok");
          if (parkedLists) {
            // The parked copy is this account's newest: its playlists replace the same ids, others stay.
            const back = parkedLists;
            parkedLists = null;
            change([...back, ...playlists.filter((p) => !back.some((b) => b.id === p.id))].slice(0, PLAYLIST_LIMITS.lists));
          }
        },
        () => {
          if (!live) return;
          setStatus("load-failed");
          retry = setTimeout(load, Math.min(60_000, 3_000 * 2 ** attempt++));
        },
      );
    load();
    return () => {
      live = false;
      if (retry) clearTimeout(retry);
    };
  }, [next]);
}

/** The lists and every change the Save sheet and the Playlists page make. */
export function usePlaylists() {
  const all = useSyncExternalStore(subscribe, getLists, getLists);
  const sync = useSyncExternalStore(subscribe, getStatus, getStatus);
  const now = () => lists ?? [];
  const edit = (id: string, fn: (p: Playlist) => Playlist) => change(now().map((p) => (p.id === id ? fn(p) : p)));
  return {
    /** `null` while loading or signed out. */
    lists: all,
    sync,
    /** No room for another playlist. */
    full: (all?.length ?? 0) >= PLAYLIST_LIMITS.lists,
    has: (id: string, item: PlaylistItem) => Boolean(all?.find((p) => p.id === id)?.items.some((x) => sameItem(x, item))),
    /** Adds the item if missing, else takes it out (the Save sheet's ticks). False when the playlist is full. */
    toggle: (id: string, item: PlaylistItem): boolean => {
      const list = now().find((p) => p.id === id);
      const adding = list != null && !list.items.some((x) => sameItem(x, item));
      if (adding && list.items.length >= PLAYLIST_LIMITS.items) return false;
      edit(id, (p) => ({ ...p, items: adding ? [...p.items, item] : p.items.filter((x) => !sameItem(x, item)) }));
      return true;
    },
    create: (name: string, first?: PlaylistItem) => {
      const trimmed = name.trim().slice(0, 80);
      if (!trimmed || now().length >= PLAYLIST_LIMITS.lists) return;
      change([...now(), { id: newId(), name: trimmed, items: first ? [first] : [] }]);
    },
    rename: (id: string, name: string) => {
      const trimmed = name.trim().slice(0, 80);
      if (trimmed) edit(id, (p) => ({ ...p, name: trimmed }));
    },
    remove: (id: string) => change(now().filter((p) => p.id !== id)),
    removeItem: (id: string, index: number) => edit(id, (p) => ({ ...p, items: p.items.filter((_, i) => i !== index) })),
    /** Moves an item one place up (-1) or down (+1). */
    moveItem: (id: string, index: number, by: -1 | 1) =>
      edit(id, (p) => {
        const to = index + by;
        if (to < 0 || to >= p.items.length) return p;
        const items = [...p.items];
        [items[index], items[to]] = [items[to]!, items[index]!];
        return { ...p, items };
      }),
  };
}
