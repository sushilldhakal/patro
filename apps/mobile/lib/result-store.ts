// Calendar answers the phone already worked out (a month, a day, a festival list), kept in the cache
// folder between launches so the same request at the same place is not worked out again.
// Scoped to the calculation versions (the cache versions every engine change bumps) and the store build, not
// the OTA update id: a fresh folder per update meant every page was worked out again after each update, seconds
// of frozen taps per month on a phone. A new engine version starts a fresh folder and the old ones are deleted. The OS may clear the cache folder at any time; that only means
// the answer is worked out again. In memory only in development builds.
import * as Application from "expo-application";
import * as Crypto from "expo-crypto";
import * as FileSystem from "expo-file-system/legacy";

import { GRAHA_CACHE_VERSION, KUNDALI_ENGINE_VERSION, PANCHANGA_CACHE_VERSION, SAIT_CACHE_VERSION } from "@vedic-patro/api-client";
import type { ResultStore } from "@vedic-patro/domain/festivals/local-calendar";

/** Entries kept per bundle; past it the oldest go (a month is ~60 KB, so a few tens of MB at most). */
const MAX_ENTRIES = 400;
const PRUNE_EVERY = 25;

function makeStore(): ResultStore | undefined {
  // Development (Expo Go): kept in memory only, so a reload always runs the engine being edited, but moving
  // between pages no longer works the same month out again on every visit (it made Expo Go feel frozen).
  if (__DEV__) {
    const memory = new Map<string, string>();
    return {
      get: async (key) => memory.get(key) ?? null,
      put: async (key, value) => {
        memory.set(key, value);
      },
    };
  }
  const root = FileSystem.cacheDirectory;
  if (!root) return undefined;
  const versions = `cv${PANCHANGA_CACHE_VERSION}-sv${SAIT_CACHE_VERSION}-gv${GRAHA_CACHE_VERSION}-kv${KUNDALI_ENGINE_VERSION}`;
  const build = `${versions}-b${Application.nativeBuildVersion ?? "0"}`.replace(/[^A-Za-z0-9-]/g, "");
  const parent = `${root}results/`;
  const dir = `${parent}${build}/`;
  const ready = (async () => {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    for (const name of await FileSystem.readDirectoryAsync(parent)) {
      if (name !== build) void FileSystem.deleteAsync(`${parent}${name}`, { idempotent: true });
    }
  })();
  const file = async (key: string) => `${dir}${await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, key)}.json`;
  let puts = 0;
  const prune = async () => {
    const names = await FileSystem.readDirectoryAsync(dir);
    if (names.length <= MAX_ENTRIES) return;
    const dated = await Promise.all(
      names.map(async (name) => {
        const info = await FileSystem.getInfoAsync(`${dir}${name}`);
        return { name, at: info.exists ? info.modificationTime : 0 };
      }),
    );
    dated.sort((a, b) => a.at - b.at);
    for (const { name } of dated.slice(0, names.length - MAX_ENTRIES)) {
      await FileSystem.deleteAsync(`${dir}${name}`, { idempotent: true });
    }
  };
  return {
    async get(key) {
      await ready;
      const path = await file(key);
      const info = await FileSystem.getInfoAsync(path);
      return info.exists ? FileSystem.readAsStringAsync(path) : null;
    },
    async put(key, value) {
      await ready;
      await FileSystem.writeAsStringAsync(await file(key), value);
      puts += 1;
      if (puts % PRUNE_EVERY === 0) await prune();
    },
  };
}

/** The phone's result store (in memory in development), or undefined where there is no cache folder. */
export const phoneResultStore = makeStore();
