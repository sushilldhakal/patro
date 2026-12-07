/**
 * The reader's recitation playlists, kept on their account (`GET` / `PUT /playlists` on the server,
 * whole, like the watchlist). Signed-in only: a guest has none and is asked to sign in. Both apps
 * use this one store; every change shows at once and is written back a moment later.
 */
import { useEffect, useSyncExternalStore } from "react";
import { authFetch } from "@vedic-patro/api-client";

/** A chapter's recording, or one verse of it (`verse` is its label, "2.47"). */
export type PlaylistItem = { slug: string; chapter?: number; verse?: string; title: string };
export type Playlist = { id: string; name: string; items: PlaylistItem[] };

/** Changes wait this long before the account copy is written, so quick taps make one request. */
const SAVE_DELAY_MS = 600;

/** `null` until the account's lists arrive (or for a guest). */
let lists: Playlist[] | null = null;
let signedIn = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function set(next: Playlist[] | null) {
  lists = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const getLists = () => lists;

function change(next: Playlist[]) {
  set(next);
  if (!signedIn) return;
  if (saveTimer) clearTimeout(saveTimer);
  // A failed write keeps the copy on screen; the next change sends it all again.
  // A failed PUT is dropped: the next change sends the whole list again.
  saveTimer = setTimeout(() => void authFetch("/playlists", { method: "PUT", body: JSON.stringify({ playlists: lists ?? [] }) }).catch(() => {}), SAVE_DELAY_MS);
}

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
export function usePlaylistsSync(isAuthenticated: boolean) {
  useEffect(() => {
    signedIn = isAuthenticated;
    if (!isAuthenticated) {
      set(null);
      return;
    }
    let live = true;
    void authFetch<{ playlists: Playlist[] }>("/playlists")
      .then(({ playlists }) => {
        if (live) set(playlists);
      })
      .catch(() => {
        if (live && lists == null) set([]);
      });
    return () => {
      live = false;
    };
  }, [isAuthenticated]);
}

/** The lists and every change the Save sheet and the Playlists page make. */
export function usePlaylists() {
  const all = useSyncExternalStore(subscribe, getLists, getLists);
  const now = () => lists ?? [];
  const edit = (id: string, fn: (p: Playlist) => Playlist) => change(now().map((p) => (p.id === id ? fn(p) : p)));
  return {
    /** `null` while loading or signed out. */
    lists: all,
    has: (id: string, item: PlaylistItem) => Boolean(all?.find((p) => p.id === id)?.items.some((x) => sameItem(x, item))),
    /** Adds the item if missing, else takes it out (the Save sheet's ticks). */
    toggle: (id: string, item: PlaylistItem) =>
      edit(id, (p) => ({ ...p, items: p.items.some((x) => sameItem(x, item)) ? p.items.filter((x) => !sameItem(x, item)) : [...p.items, item] })),
    create: (name: string, first?: PlaylistItem) => {
      const trimmed = name.trim().slice(0, 80);
      if (!trimmed) return;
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
