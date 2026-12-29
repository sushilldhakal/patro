/**
 * Switching accounts on one device: no list of account A ever reaches account B, whether the switch is
 * straight (A → B), through sign-out, mid-save or mid-load, or with the list's screen not open.
 */
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { configureApiClient, configureAuth, type TokenPair } from "@vedic-patro/api-client";
import { registerDeviceList, settleDeviceData, deviceDataSettled, flushDeviceData, discardDeviceData, PARKED_TTL_MS, type DeviceOwnerStore } from "../src/account/device-data";
import { registerDevicePlaces } from "../src/weather/device-places";
import { PLACES_STORAGE_KEY } from "../src/weather/use-weather-places";
import { usePlaylists, usePlaylistsSync, type Playlist } from "../src/documents/playlists";
import { createWatchlist } from "../src/market/watchlist";
import { registerSkyFavourites, SKY_FAVOURITES_KEY, putFavourites } from "../src/sky3d/use-sky-bookmarks";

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
const parked = new Map<string, string>();
const owner: DeviceOwnerStore = {
  get: () => ownerValue,
  set: (v) => void (ownerValue = v),
  parked: { get: (a) => parked.get(a) ?? null, set: (a, v) => void (v === null ? parked.delete(a) : parked.set(a, v)) },
};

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
  parked.clear();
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
  await flushDeviceData(ownerValue, 200);
  await signIn(null, sync);
}

/** Every request fails, as with no network, until the returned call puts the network back. */
function offline(): () => void {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new TypeError("offline");
  }) as unknown as typeof fetch;
  return () => void (globalThis.fetch = realFetch);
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

test("an unsent change at sign-out is parked for its account: hidden from the next one, sent when it is back", async () => {
  const { wl, sync, disk } = newWatchlist();
  lists.A = ["share:NABIL"];
  lists.B = ["share:HBL"];
  await signIn("A", sync);
  await wait(10);
  const online = offline();
  star(wl, "ADBL");
  await wait(900);
  await signOut(sync);
  online();
  assert.deepEqual(current(wl), [], "off the screen");
  assert.deepEqual(disk(), [], "not in the device list either");
  assert.ok(parked.get("A")?.includes("share:ADBL"), "parked under A");

  // B on the same device never sees it, and it never reaches B's account.
  await signIn("B", sync);
  await wait(10);
  assert.deepEqual(current(wl), ["share:HBL"]);
  await wait(900);
  assert.deepEqual(lists.B, ["share:HBL"]);
  await signOut(sync);

  // A is back: the star comes back and goes up to A.
  await signIn("A", sync);
  await wait(10);
  assert.deepEqual(current(wl), ["share:NABIL", "share:ADBL"]);
  await wait(900);
  assert.deepEqual(lists.A, ["share:NABIL", "share:ADBL"]);
  assert.equal(parked.has("A"), false, "handed back once");
  await signOut(sync);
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

test("sky stars: an unsent star goes up at sign-out, or is parked for that account and restored", async () => {
  const disk = new Map<string, string>();
  const skyStore = { get: (k: string) => disk.get(k) ?? null, set: (k: string, v: string) => void disk.set(k, v) };
  registerSkyFavourites(skyStore);
  const skyPuts: { account: string; ids: string[] }[] = [];
  const realFetch = globalThis.fetch;
  let up = false;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (!String(url).includes("sky")) return realFetch(url, init);
    if (!up) throw new TypeError("offline");
    const bearer = ((init?.headers as Record<string, string>) ?? {}).Authorization?.replace("Bearer ", "") ?? "";
    const who = (JSON.parse(atob(bearer.split(".")[1]!)) as { sub: string }).sub;
    if (init?.method === "PUT") skyPuts.push({ account: who, ids: (JSON.parse(String(init.body)) as { ids: string[] }).ids });
    return new Response(JSON.stringify({ ids: [] }));
  }) as unknown as typeof fetch;
  try {
    access = jwt("A");
    await settleDeviceData("A", owner);
    await putFavourites(skyStore, ["star:sirius"], "A"); // offline: fails
    up = true;
    await flushDeviceData(ownerValue, 200); // back online at sign-out: it goes up to A
    assert.deepEqual(skyPuts, [{ account: "A", ids: ["star:sirius"] }]);
    await settleDeviceData(null, owner);
    assert.equal(disk.get(SKY_FAVOURITES_KEY), "[]");

    await settleDeviceData("A", owner);
    up = false;
    await putFavourites(skyStore, ["star:vega"], "A");
    await flushDeviceData(ownerValue, 200);
    access = null;
    await settleDeviceData(null, owner);
    assert.equal(disk.get(SKY_FAVOURITES_KEY), "[]", "hidden from the next reader");
    assert.ok(parked.get("A")?.includes("star:vega"));
    await settleDeviceData("B", owner);
    assert.equal(disk.get(SKY_FAVOURITES_KEY), "[]", "B never gets it");
    await settleDeviceData(null, owner);
    await settleDeviceData("A", owner);
    assert.deepEqual(JSON.parse(disk.get(SKY_FAVOURITES_KEY) ?? "[]"), ["star:vega"], "back for A's sync to send");
  } finally {
    globalThis.fetch = realFetch;
    access = null;
  }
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
  await flushDeviceData(ownerValue, 200);
  await settleDeviceData(null, owner);
  assert.deepEqual(sent, ["local:1"]);
  assert.deepEqual(events, [], "not left for the next person");
  unregister();
});

test("sign-out never waits on a stuck flush longer than its bound", async () => {
  const unregister = registerDeviceList({ clear: () => undefined, flush: () => new Promise(() => undefined) });
  const started = Date.now();
  await flushDeviceData(null, 50);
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

test("playlists: a list that cannot go up at sign-out is parked for its account and sent when it is back", async () => {
  playlistsOf.A = [{ id: "a1", name: "Old", items: [] }];
  playlistsOf.B = [];
  await signIn("A", playlistSync);
  await wait(10);
  const online = offline();
  playlists().create("Offline");
  await wait(800);
  await signOut(playlistSync);
  online();
  assert.equal(playlists().lists, null);
  await signIn("B", playlistSync);
  await wait(10);
  assert.deepEqual(playlists().lists, [], "B sees none of A's");
  await signOut(playlistSync);
  await signIn("A", playlistSync);
  await wait(800);
  assert.deepEqual(playlists().lists?.map((p) => p.name).sort(), ["Offline", "Old"]);
  assert.deepEqual(playlistsOf.A?.map((p) => p.name).sort(), ["Offline", "Old"], "sent to A");
  assert.equal(playlistPuts.some((p) => p.account === "B"), false);
  await signOut(playlistSync);
});

test("playlists: a write still on its way when sign-out stops waiting is parked, not lost", async () => {
  playlistsOf.A = [];
  await signIn("A", playlistSync);
  await wait(10);
  const realFetch = globalThis.fetch;
  // The PUT hangs past the flush bound, then fails.
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (String(url).endsWith("/playlists") && init?.method === "PUT") {
      await wait(400);
      throw new TypeError("offline");
    }
    return realFetch(url, init);
  }) as unknown as typeof fetch;
  try {
    playlists().create("Slow");
    await signOut(playlistSync);
    assert.ok(parked.get("A")?.includes("Slow"), "parked for A while its write was in flight");
  } finally {
    await wait(450);
    globalThis.fetch = realFetch;
  }
  await signIn("A", playlistSync);
  await wait(800);
  assert.deepEqual(playlistsOf.A?.map((p) => p.name), ["Slow"], "sent when A is back");
  await signOut(playlistSync);
});

test("sky stars: handed back, then signed out again before the sky screen opened, they are parked again", async () => {
  const disk = new Map<string, string>();
  const skyStore = { get: (k: string) => disk.get(k) ?? null, set: (k: string, v: string) => void disk.set(k, v) };
  registerSkyFavourites(skyStore);
  const server: Record<string, string[]> = { A: ["star:rigel"] };
  const realFetch = globalThis.fetch;
  let up = false;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (!String(url).includes("sky")) return realFetch(url, init);
    if (!up) throw new TypeError("offline");
    const bearer = ((init?.headers as Record<string, string>) ?? {}).Authorization?.replace("Bearer ", "") ?? "";
    const who = (JSON.parse(atob(bearer.split(".")[1]!)) as { sub: string }).sub;
    if (init?.method === "PUT") server[who] = (JSON.parse(String(init.body)) as { ids: string[] }).ids;
    return new Response(JSON.stringify({ ids: server[who] ?? [] }));
  }) as unknown as typeof fetch;
  try {
    access = jwt("A");
    await settleDeviceData("A", owner);
    await putFavourites(skyStore, ["star:vega"], "A"); // offline
    await flushDeviceData("A", 200);
    await settleDeviceData(null, owner);
    assert.ok(parked.get("A")?.includes("star:vega"));

    // A is back but the sky screen never opens; still offline at the second sign-out.
    await settleDeviceData("A", owner);
    await flushDeviceData("A", 200);
    await settleDeviceData(null, owner);
    assert.ok(parked.get("A")?.includes("star:vega"), "parked again, not lost");
    assert.equal(disk.get(SKY_FAVOURITES_KEY), "[]");

    // Third time online: the sign-out flush folds it into A's list (rigel kept), never puts over it.
    await settleDeviceData("A", owner);
    up = true;
    await flushDeviceData("A", 200);
    await settleDeviceData(null, owner);
    assert.deepEqual(server.A?.sort(), ["star:rigel", "star:vega"]);
    assert.equal(parked.has("A"), false);
  } finally {
    globalThis.fetch = realFetch;
    access = null;
  }
});

test("device places: parked under the leaving account, hidden from the next, back for it; a guest's stay", async () => {
  const disk = new Map<string, string>();
  const storage = registerDevicePlaces({ get: (k) => disk.get(k) ?? null, set: (k, v) => void disk.set(k, v), remove: (k) => void disk.delete(k) });
  let redraws = 0;
  const unsubscribe = storage.subscribe!(() => (redraws += 1));
  const saved = (...ids: string[]) => JSON.stringify({ places: ids.map((id) => ({ id })), primaryId: ids[0] ?? "" });
  const ids = () => (JSON.parse(disk.get(PLACES_STORAGE_KEY) ?? "null") as { places: { id: string }[] } | null)?.places.map((p) => p.id);

  disk.set(PLACES_STORAGE_KEY, saved("guest-pokhara"));
  await settleDeviceData("A", owner);
  assert.deepEqual(ids(), ["guest-pokhara"], "a guest's places fold into A");
  storage.write(PLACES_STORAGE_KEY, saved("guest-pokhara", "a-sydney"));
  await flushDeviceData("A", 200);
  await settleDeviceData(null, owner);
  assert.equal(ids(), undefined, "nothing left for the next reader");
  assert.ok(redraws > 0, "an open page redraws");
  await settleDeviceData("B", owner);
  assert.equal(ids(), undefined, "B never sees A's places");
  storage.write(PLACES_STORAGE_KEY, saved("b-delhi"));
  await flushDeviceData("B", 200);
  await settleDeviceData(null, owner);
  await settleDeviceData("A", owner);
  assert.deepEqual(ids(), ["guest-pokhara", "a-sydney"], "A's places are back");
  await flushDeviceData("A", 200);
  await settleDeviceData(null, owner);
  unsubscribe();
  parked.clear();
});

test("guest parking: a guest's list folds into A; A's unsent part parks, expires, and goes when A is deleted", async () => {
  let items: string[] = ["guest:1"];
  const restored: string[][] = [];
  const unregister = registerDeviceList({
    name: "guest-list",
    clear: () => void (items = []),
    unsent: () => (items.length ? items : null),
    restore: (back) => void restored.push(back as string[]),
  });
  await settleDeviceData(null, owner);
  await settleDeviceData("A", owner);
  assert.deepEqual(items, ["guest:1"], "kept for the account that signs in");
  await flushDeviceData("A", 200);
  await settleDeviceData(null, owner);
  assert.deepEqual(items, []);
  assert.ok(parked.get("A")?.includes("guest:1"));

  // Expired: older than the TTL, it is not handed back and goes.
  const entry = JSON.parse(parked.get("A")!) as { at: number };
  parked.set("A", JSON.stringify({ ...entry, at: Date.now() - PARKED_TTL_MS - 1 }));
  parked.set("_index", JSON.stringify({ A: Date.now() - PARKED_TTL_MS - 1 }));
  await settleDeviceData("B", owner);
  assert.equal(parked.has("A"), false, "swept");
  await settleDeviceData("A", owner);
  assert.deepEqual(restored, [], "an expired park is never handed back");

  // Deleted: what it has is neither parked nor kept.
  items = ["a:2"];
  discardDeviceData("A");
  await settleDeviceData(null, owner);
  assert.equal(parked.has("A"), false, "nothing parked for a deleted account");
  assert.deepEqual(items, []);
  unregister();
  parked.clear();
});

test("the sign-out snapshot parks only for the account it was taken for", async () => {
  let state = "a-data";
  const unregister = registerDeviceList({ name: "tagged", clear: () => undefined, unsent: () => state });
  ownerValue = "C"; // the device's lists are C's (a restart restored C) while sign-out was started as A
  await flushDeviceData("A", 200);
  state = "c-data";
  await settleDeviceData(null, owner);
  assert.ok(parked.get("C")?.includes("c-data"));
  assert.equal(parked.get("C")?.includes("a-data"), false);
  unregister();
  parked.clear();
});
