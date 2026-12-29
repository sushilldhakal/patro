// Calendar answers the browser already worked out (a month, a day, a festival list), kept in Cache
// Storage between visits so the same request at the same place is not worked out again.
// Scoped to the build: the bundle's own URL carries a content hash, so a new engine starts a fresh
// cache and the old one is deleted. Off in development, where that URL never changes.
import type { ResultStore } from "@vedic-patro/domain/festivals/local-calendar";

const PREFIX = "results-";
/** Entries kept per build; past it the oldest go (a month is ~60 KB, so a few tens of MB at most). */
const MAX_ENTRIES = 400;
const PRUNE_EVERY = 25;

async function digest(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes).subarray(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The store for the bundle at `bundleUrl` (`import.meta.url`, or the worker's own URL), or undefined when it cannot be kept. */
export function browserResultStore(bundleUrl: string): ResultStore | undefined {
  if (import.meta.env.DEV || typeof caches === "undefined" || typeof crypto?.subtle === "undefined") return undefined;
  const ready = digest(bundleUrl).then(async (build) => {
    const name = `${PREFIX}${build.slice(0, 12)}`;
    for (const old of await caches.keys()) if (old.startsWith(PREFIX) && old !== name) void caches.delete(old);
    return caches.open(name);
  });
  // A browser that blocks site storage rejects here before any get or put is waiting (PATRO-WEB-P);
  // those still reject, and the calendar works the answer out without a store.
  ready.catch(() => {});
  const url = async (key: string) => `/__results/${await digest(key)}`;
  let puts = 0;
  // keys() lists entries in the order they were put (a re-put moves to the end), oldest first.
  const prune = async (cache: Cache) => {
    const keys = await cache.keys();
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) await cache.delete(old);
  };
  return {
    async get(key) {
      const hit = await (await ready).match(await url(key));
      return hit ? hit.text() : null;
    },
    async put(key, value) {
      const cache = await ready;
      await cache.put(await url(key), new Response(value, { headers: { "content-type": "application/json" } }));
      puts += 1;
      if (puts % PRUNE_EVERY === 0) await prune(cache);
    },
  };
}
