/**
 * Switching accounts on one device: no list of account A ever reaches account B, whether the switch is
 * straight (A → B), through sign-out, mid-save or mid-load, or with the list's screen not open.
 */
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { configureApiClient, configureAuth, type TokenPair } from "@vedic-patro/api-client";
import { registerDeviceList, settleDeviceData, deviceDataSettled, type DeviceOwnerStore } from "../src/account/device-data";
import { createWatchlist } from "../src/market/watchlist";
import { registerSkyFavourites, SKY_FAVOURITES_KEY } from "../src/sky3d/use-sky-bookmarks";

const jwt = (sub: string) => `h.${btoa(JSON.stringify({ sub }))}.s`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── A fake server holding each account's watchlist ──────────────────────────

const lists: Record<string, string[]> = {};
const puts: { account: string; items: string[] }[] = [];
let getDelayMs = 0;
let access: string | null = null;

globalThis.fetch = (async (url: string, init?: RequestInit) => {
  const bearer = ((init?.headers as Record<string, string>) ?? {}).Authorization?.replace("Bearer ", "");
  const who = bearer ? (JSON.parse(atob(bearer.split(".")[1]!)) as { sub: string }).sub : null;
  if (!who) return new Response("{}", { status: 401 });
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
  puts.length = 0;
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

test("sign-out drops the device copy; a failed save keeps it for that account only", async () => {
  const { wl, sync, disk } = newWatchlist();
  lists.A = ["share:NABIL"];
  await signIn("A", sync);
  await wait(10);
  await signIn(null, sync);
  assert.deepEqual(current(wl), []);
  assert.deepEqual(disk(), []);
  assert.equal(ownerValue, null);

  // A again, then a save that cannot go up (server unreachable for it): signing out keeps it for A.
  await signIn("A", sync);
  await wait(10);
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new TypeError("offline");
  }) as unknown as typeof fetch;
  star(wl, "HBL");
  await wait(900);
  await signIn(null, sync);
  assert.deepEqual(current(wl), ["share:HBL", "share:NABIL"], "kept on the device for A");
  assert.equal(ownerValue, "A");
  globalThis.fetch = realFetch;

  // B signs in next: A's kept copy is dropped, not merged.
  lists.B = [];
  await signIn("B", sync);
  await wait(10);
  assert.deepEqual(current(wl), []);
  assert.deepEqual(puts.filter((p) => p.account === "B"), []);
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

test("guest events left after sign-out wait for that account; another account drops them", async () => {
  let events = ["local:1"];
  const unregister = registerDeviceList({ clear: () => void (events = []), unsaved: () => events.length > 0 });
  await settleDeviceData("A", owner);
  await settleDeviceData(null, owner);
  assert.deepEqual(events, ["local:1"], "kept for A");
  await settleDeviceData("B", owner);
  assert.deepEqual(events, [], "never moved to B");
  unregister();
});
