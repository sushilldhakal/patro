// The phone's sky: BS 1950 to 2150 for both systems is inside the app, read straight from
// `@vedic-patro/domain/sky-data/` with no network. Outside those years the built-in fallback answers; only Drik
// days past 3000 BCE to 3000 CE take a nine-year batch from the server, kept in the cache folder and
// read like the bundled file (see `@vedic-patro/domain/astronomy/sky`).
import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";

import { getBytes } from "@vedic-patro/api-client";
import { Sky, type SkyIo, type SkySystem } from "@vedic-patro/domain/astronomy/sky";

import { IS_LOW_MEMORY_DEVICE } from "@/lib/device-memory";

/** Metro asset ids of the shipped files, by the names the module asks for (one copy, shared with the website). */
const BUNDLED: Record<string, number> = {
  "surya.cheb": require("@vedic-patro/domain/sky-data/surya.cheb.bin"),
  "drik.cheb": require("@vedic-patro/domain/sky-data/drik.cheb.bin"),
};

const CACHE_DIR = `${FileSystem.cacheDirectory}sky/`;

/** The new file API's byte calls (absent from its web typings, and from older binaries). */
interface ByteFile {
  exists: boolean;
  bytes(): Promise<Uint8Array>;
  write(content: Uint8Array): Promise<void>;
}
function isByteFile(file: unknown): file is ByteFile {
  return typeof file === "object" && file !== null && "bytes" in file && typeof file.bytes === "function" && "write" in file && typeof file.write === "function";
}
/** The file at `uri` with native byte reads and writes, or null on a binary without them. */
function byteFile(uri: string): ByteFile | null {
  const file: unknown = new File(uri);
  return isByteFile(file) ? file : null;
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * A file's bytes, read natively: a base64 string decoded on the JS thread blocked it for seconds.
 * A binary without the new file API falls back to the legacy base64 read.
 */
async function readBytes(uri: string): Promise<Uint8Array | null> {
  const file = byteFile(uri);
  if (file) return file.exists ? await file.bytes() : null;
  {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) return null;
    return fromBase64(await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 }));
  }
}

const io: SkyIo = {
  async bundled(name) {
    const id = BUNDLED[name];
    if (id === undefined) return null;
    try {
      const asset = Asset.fromModule(id);
      if (!asset.localUri) await asset.downloadAsync();
      if (!asset.localUri) return null;
      return await readBytes(asset.localUri);
    } catch {
      return null;
    }
  },
  async readCache(name) {
    try {
      return await readBytes(`${CACHE_DIR}${name}`);
    } catch {
      return null;
    }
  },
  async writeCache(name, bytes) {
    const info = await FileSystem.getInfoAsync(CACHE_DIR);
    if (!info.exists) await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
    const uri = `${CACHE_DIR}${name}`;
    const file = byteFile(uri);
    if (file) await file.write(bytes);
    else {
      await FileSystem.writeAsStringAsync(uri, toBase64(bytes), { encoding: FileSystem.EncodingType.Base64 });
    }
  },
  fetchBytes: getBytes,
};

const opened = new Map<SkySystem, Promise<Sky>>();

/** The sky of one system, opened once. Never rejects: a missing file only means the fallback answers. */
export function getSky(system: SkySystem): Promise<Sky> {
  let sky = opened.get(system);
  if (!sky) {
    // Low-memory phones load no bundled sky file: the fallback answers (see `lean`).
    const created = new Sky(system, io, { lean: IS_LOW_MEMORY_DEVICE });
    sky = created.open().then(
      () => created,
      () => created,
    );
    opened.set(system, sky);
  }
  return sky;
}
