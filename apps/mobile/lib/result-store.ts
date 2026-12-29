// Calendar answers the phone already worked out (a month, a day, a festival list), kept in the cache
// folder between launches so the same request at the same place is not worked out again.
// Scoped to the running bundle (the OTA update id, or the store build): a new engine starts a fresh
// folder and the old ones are deleted. The OS may clear the cache folder at any time; that only means
// the answer is worked out again. Off in development builds.
import * as Application from "expo-application";
import * as Crypto from "expo-crypto";
import * as FileSystem from "expo-file-system/legacy";
import * as Updates from "expo-updates";

import type { ResultStore } from "@vedic-patro/domain/festivals/local-calendar";

/** Entries kept per bundle; past it the oldest go (a month is ~60 KB, so a few tens of MB at most). */
const MAX_ENTRIES = 400;
const PRUNE_EVERY = 25;

function makeStore(): ResultStore | undefined {
  const root = FileSystem.cacheDirectory;
  if (__DEV__ || !root) return undefined;
  const build = (Updates.updateId ?? `embedded-${Application.nativeBuildVersion ?? "0"}`).replace(/[^A-Za-z0-9-]/g, "");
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

/** The phone's result store, or undefined in development and where there is no cache folder. */
export const phoneResultStore = makeStore();
