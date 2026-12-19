/**
 * Switching accounts on one device: no list of account A ever reaches account B, whether the switch is
 * straight (A → B), through sign-out, mid-save or mid-load, or with the list's screen not open.
 */
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { configureApiClient, configureAuth, type TokenPair } from "@vedic-patro/api-client";
import { registerDeviceList, settleDeviceData, deviceDataSettled, flushDeviceData, type DeviceOwnerStore } from "../src/account/device-data";
import { usePlaylists, usePlaylistsSync, type Playlist } from "../src/documents/playlists";
import { createWatchlist } from "../src/market/watchlist";
import { registerSkyFavourites, SKY_FAVOURITES_KEY } from "../src/sky3d/use-sky-bookmarks";

const jwt = (sub: string) => `h.${btoa(JSON.stringify({ sub }))}.s`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── A fake server holding each account's watchlist and playlists ────────────

const lists: Record<string, string[]> = {};
const puts: { account: string; items: string[] }[] = [];
const playlistsOf: Record<string, Playlist[]> = {};
const playlistPuts: { account: string; names: string[] }[] = [];
let getDelayMs = 0;
let access: string | null = null;

globalThis.fetch = (async (url: string, init?: RequestInit) => {
  const bearer = ((init?.headers as Record<string, string>) ?? {}).Authorization?.replace("Bearer ", "");
  const who = bearer ? (JSON.parse(atob(bearer.split(".")[1]!)) as { sub: string }).sub : null;
  if (!who) return new Response("{}", { status: 401 });
  if (String(url).endsWith("/playlists")) {
    if (init?.method === "PUT") {
      const body = (JSON.parse(String(init.body)) as { playlists: Playlist[] }).playlists;
      playlistPuts.push({ account: who, names: body.map((p) => p.name) });
      playlistsOf[who] = body;
    }
    if (getDelayMs) await wait(getDelayMs);
    return new Response(JSON.stringify({ playlists: playlistsOf[who] ?? [] }));
  }
  if (init?.method === "PUT") {
    const items = (JSON.parse(String(init.body)) as { items: string[] }).items;
    puts.push({ account: who, items });
    lists[who] = items;
    return new Response(JSON.stringify({ items }));
  }
  if (getDelayMs) await wait(getDelayMs);
  return new Response(JSON.stringify({ items: lists[who] ?? [] }));
}) as unknown as typeof fetch;

configureApiClient({
  baseUrl: "https://x/api",
  dataBaseUrl: "https://x/api/v1",
  get: async () => ({}) as never,
  appendLocation: (p) => p,
  locationKey: () => "",
});
configureAuth({
  tokens: {
    get access() {
      return access;
    },
    get refresh() {
      return null;
    },
    set: (t: TokenPair) => void (access = t.access_token),
    clear: () => void (access = null),
  },
});

let ownerValue: string | null = null;
const owner: DeviceOwnerStore = { get: () => ownerValue, set: (v) => void (ownerValue = v) };

/** Runs a hook's effects the way React does: the old cleanup, then the new effect, when deps change. */
function effectsOf(hook: (arg: string | null) => void) {
  const internals = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!;
  let cleanup: (() => void) | void;
  return (arg: string | null) => {
    const previous = internals.H;
    internals.H = {
      useEffect: (fn: () => (() => void) | void) => {
        cleanup?.();
        cleanup = fn();
      },
    };
    try {
      hook(arg);
    } finally {
      internals.H = previous;
    }
  };
}

/** What the auth provider does: settle the device lists, then the syncs see the new account. */
async function signIn(account: string | null, sync: (a: string | null) => void) {
  access = account ? jwt(account) : null;
  void settleDeviceData(account, owner);
  sync(account);
  await deviceDataSettled();
}

function newWatchlist() {
  let disk: string[] = [];
  const wl = createWatchlist({ read: () => disk, write: (ids) => void (disk = ids) });
  return { wl, sync: effectsOf(wl.useWatchlistSync), disk: () => disk };
}

/** The store's current list, read through its own hook. */
function current(wl: ReturnType<typeof createWatchlist>): string[] {
  const internals = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!;
  const previous = internals.H;
  internals.H = { useSyncExternalStore: (_s: unknown, get: () => string[]) => get() };
  try {
    return wl.useWatchlistAll();
  } finally {
    internals.H = previous;
  }
}

/** Stars a share the way a screen does (the toggle comes from the store's hook). */
function star(wl: ReturnType<typeof createWatchlist>, id: string) {
  const internals = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!;
  const previous = internals.H;
  internals.H = { useSyncExternalStore: (_s: unknown, get: () => string[]) => get() };
  try {
    wl.useWatchlist("share").toggle(id);
  } finally {
    internals.H = previous;
  }
}

beforeEach(async () => {
  // Lists registered by earlier tests stay registered: a switch to a fresh account resets them all.
  ownerValue = "earlier";
  await settleDeviceData("fresh", owner);
  for (const k of Object.keys(lists)) delete lists[k];
  for (const k of Object.keys(playlistsOf)) delete playlistsOf[k];
  puts.length = 0;
  playlistPuts.length = 0;
  getDelayMs = 0;
  ownerValue = null;
  access = null;
});

test("a straight switch A → B: an edit during B's load is not saved over B's list, and A's list is gone", async () => {
  const { wl, sync } = newWatchlist();
  lists.A = ["share:NABIL"];
  lists.B = ["share:HBL"];
  await signIn("A", sync);
  await wait(10);
  assert.deepEqual(current(wl), ["share:NABIL"]);

  getDelayMs = 1200; // B's list is slow to come down
  await signIn("B", sync);
  star(wl, "ADBL"); // edited while B's list is loading
  await wait(1000); // past the save delay
  assert.deepEqual(puts, [], "nothing is saved before B's list arrives");
  await wait(400);
  assert.deepEqual(current(wl), ["share:HBL", "share:ADBL"], "B's list plus the star made on it, none of A's");
  await wait(900);
  assert.deepEqual(puts, [{ account: "B", items: ["share:HBL", "share:ADBL"] }]);
  assert.deepEqual(lists.A, ["share:NABIL"], "A's account is untouched");
  await signIn(null, sync);
});

test("a save waiting when the tokens change to B is never sent with B's tokens", async () => {
  const { wl, sync } = newWatchlist();
  lists.A = [];
  await signIn("A", sync);
  await wait(10);
  star(wl, "NABIL");
  access = jwt("B"); // tokens swapped before the auth provider (and the sync) know about B
  await wait(900);
  assert.equal(puts.filter((p) => p.account === "B").length, 0);
  assert.deepEqual(lists.B, undefined);
  await signIn(null, sync);
});

/** What the auth provider's sign-out does: waiting changes go up with the account's tokens, then it ends. */
async function signOut(sync: (a: string | null) => void) {
  await flushDeviceData(200);
  await signIn(null, sync);
}

test("sign-out sends a waiting save with the account's tokens, then drops the device copy even offline", async () => {
  const { wl, sync, disk } = newWatchlist();
  lists.A = ["share:NABIL"];
  await signIn("A", sync);
  await wait(10);
  await signIn(null, sync);
  assert.deepEqual(current(wl), []);
  assert.deepEqual(disk(), []);
  assert.equal(ownerValue, null);

  // A star made just before signing out goes up to A first.
  await signIn("A", sync);
  await wait(10);
  star(wl, "HBL");
  await signOut(sync);
  assert.deepEqual(lists.A, ["share:HBL", "share:NABIL"], "sent to A before the tokens went");
  assert.deepEqual(current(wl), []);

  // Offline: the save cannot go up, and the list still leaves the screen for the next person.
  await signIn("A", sync);
  await wait(10);
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new TypeError("offline");
  }) as unknown as typeof fetch;
  star(wl, "ADBL");
  await wait(900);
  await signOut(sync);
  globalThis.fetch = realFetch;
  assert.deepEqual(current(wl), [], "never shown to whoever uses the device next");
  assert.deepEqual(disk(), []);
  assert.equal(ownerValue, null);
  assert.deepEqual(puts.filter((p) => p.account !== "A"), []);
  await signIn(null, sync);
});

test("sky stars are dropped on sign-out even with the sky screen closed, and on a restart as another account", async () => {
  const disk = new Map<string, string>();
  registerSkyFavourites({ get: (k) => disk.get(k) ?? null, set: (k, v) => void disk.set(k, v) });
  await settleDeviceData("A", owner);
  disk.set(SKY_FAVOURITES_KEY, JSON.stringify(["star:sirius"]));
  await settleDeviceData(null, owner);
  assert.equal(disk.get(SKY_FAVOURITES_KEY), "[]");

  // A restart restores B's session while the device still holds A's stars (killed mid sign-out).
  ownerValue = "A";
  disk.set(SKY_FAVOURITES_KEY, JSON.stringify(["star:vega"]));
  await settleDeviceData("B", owner);
  assert.equal(disk.get(SKY_FAVOURITES_KEY), "[]");
  assert.equal(ownerValue, "B");
});

test("stars made signed out fold into the account that signs in next", async () => {
  const kept: string[] = [];
  const unregister = registerDeviceList({ clear: () => void kept.push("cleared") });
  await settleDeviceData(null, owner);
  await settleDeviceData("A", owner);
  assert.deepEqual(kept, [], "a guest's copy is not another account's");
  unregister();
});

test("guest events still waiting at sign-out are sent to that account, then dropped", async () => {
  let events = ["local:1"];
  const sent: string[] = [];
  const unregister = registerDeviceList({
    clear: () => void (events = []),
    flush: async () => void sent.push(...events),
  });
  await settleDeviceData("A", owner);
  await flushDeviceData(200);
  await settleDeviceData(null, owner);
  assert.deepEqual(sent, ["local:1"]);
  assert.deepEqual(events, [], "not left for the next person");
  unregister();
});

test("sign-out never waits on a stuck flush longer than its bound", async () => {
  const unregister = registerDeviceList({ clear: () => undefined, flush: () => new Promise(() => undefined) });
  const started = Date.now();
  await flushDeviceData(50);
  assert.ok(Date.now() - started < 500);
  unregister();
});

// ─── Playlists ───────────────────────────────────────────────────────────────

const playlistSync = effectsOf(usePlaylistsSync);

/** The playlists store, read through its own hook. */
function playlists() {
  const internals = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!;
  const previous = internals.H;
  internals.H = { useSyncExternalStore: (_s: unknown, get: () => unknown) => get() };
  try {
    return usePlaylists();
  } finally {
    internals.H = previous;
  }
}

test("playlists: a straight switch A → B shows only B's lists, and A's are never written to B", async () => {
  playlistsOf.A = [{ id: "a1", name: "A's list", items: [] }];
  playlistsOf.B = [{ id: "b1", name: "B's list", items: [] }];
  await signIn("A", playlistSync);
  await wait(10);
  assert.deepEqual(playlists().lists?.map((p) => p.name), ["A's list"]);
  await signIn("B", playlistSync);
  await wait(10);
  assert.deepEqual(playlists().lists?.map((p) => p.name), ["B's list"]);
  assert.deepEqual(playlistPuts, []);
  await signIn(null, playlistSync);
});

test("playlists: a save waiting when the tokens change to B is never sent with B's tokens", async () => {
  playlistsOf.A = [];
  await signIn("A", playlistSync);
  await wait(10);
  playlists().create("Morning");
  access = jwt("B"); // tokens swapped before the auth provider (and the sync) know about B
  await wait(800);
  assert.deepEqual(playlistPuts, []);
  assert.equal(playlistsOf.B, undefined);
  await signIn(null, playlistSync);
});

test("playlists: an unsaved list goes up to its account at sign-out and is not shown after", async () => {
  playlistsOf.A = [];
  await signIn("A", playlistSync);
  await wait(10);
  playlists().create("Evening");
  await signOut(playlistSync);
  assert.deepEqual(playlistPuts, [{ account: "A", names: ["Evening"] }]);
  assert.equal(playlists().lists, null, "nothing left for the next signed-out reader");
});
