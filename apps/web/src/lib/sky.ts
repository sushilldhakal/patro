// The browser's sky: BS 1950 to 2150 for both systems is fetched once (hashed static files,
// kept by the browser cache), and only for the system the page uses. Outside those years the built-in
// fallback answers; only Drik days past 3000 BCE to 3000 CE take a nine-year batch from the server,
// kept in Cache Storage (see `@vedic-patro/domain/astronomy/sky`).
import { Sky, SKY_DATA_VERSION, type SkyIo, type SkySystem } from "@vedic-patro/domain/astronomy/sky";

import { fetchWithDeadline, getBytes } from "@vedic-patro/api-client";
import drikUrl from "@vedic-patro/domain/sky-data/drik.cheb.bin?url";
import suryaUrl from "@vedic-patro/domain/sky-data/surya.cheb.bin?url";

/** The shipped files, by the names the module asks for (one copy, shared with the phone app). */
const BUNDLED: Record<string, string> = { "surya.cheb": suryaUrl, "drik.cheb": drikUrl };

/** Browsers that report 2 GB or less (`navigator.deviceMemory`, in GB, capped at 8) load no sky files. */
const LEAN = typeof navigator !== "undefined" && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2;

const CACHE_NAME = `sky-${SKY_DATA_VERSION}`;

async function bytesOf(response: Response): Promise<Uint8Array> {
  return new Uint8Array(await response.arrayBuffer());
}

const io: SkyIo = {
  async bundled(name) {
    try {
      const url = BUNDLED[name];
      if (!url) return null;
      // 2.3 MB at most; a stalled download gives up and the built-in fallback answers.
      return await fetchWithDeadline(url, 60_000, async (response) => (response.ok ? await bytesOf(response) : null));
    } catch {
      return null;
    }
  },
  async readCache(name) {
    try {
      const hit = await (await caches.open(CACHE_NAME)).match(`/__sky/${name}`);
      return hit ? await bytesOf(hit) : null;
    } catch {
      return null;
    }
  },
  async writeCache(name, bytes) {
    await (await caches.open(CACHE_NAME)).put(`/__sky/${name}`, new Response(bytes.slice().buffer as ArrayBuffer));
  },
  fetchBytes: getBytes,
};

const opened = new Map<SkySystem, Promise<Sky>>();

/** The sky of one system, opened once. Never rejects: a missing file only means the fallback answers. */
export function getSky(system: SkySystem): Promise<Sky> {
  let sky = opened.get(system);
  if (!sky) {
    const created = new Sky(system, io, { lean: LEAN });
    sky = created.open().then(
      () => created,
      () => created,
    );
    opened.set(system, sky);
  }
  return sky;
}
