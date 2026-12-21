/**
 * What the website hands the shared Aakash Gochar scene.
 *
 * The planet maps are plain static files under `public/sky3d`, so
 * `THREE.TextureLoader` gets the URL its DOM image loader already wants; the
 * three other plates are bundled imports.
 */

import "./hips-config";
import { SKY_TEXTURE_KEYS, type AakashGocharPlatform } from "@vedic-patro/ui/sky3d/AakashGocharScene";
import { NEBULA_SOURCES } from "./nebula-sources";
import { prepareKathmanduGround } from "./terrain";
import earthToonUrl from "@/assets/graha/earth-orig.png";
import milkyWayUrl from "@/assets/milkyway.png";
import kathmanduUrl from "@/assets/kathmandu.jpeg?url";

export const SCENE_PLATFORM: AakashGocharPlatform = {
  textureSources: SKY_TEXTURE_KEYS.map((key) => `${import.meta.env.BASE_URL}sky3d/${key}.jpg`),
  earthToonSource: earthToonUrl,
  milkyWaySource: milkyWayUrl,
  kathmanduSource: kathmanduUrl,
  prepareKathmanduGround,
  nebulaSources: NEBULA_SOURCES,
  /* A browser has the memory to keep most of the order 0–3 set once fetched. */
  hipsMaxResident: 400,
  hipsDebugAtStart: typeof window !== "undefined" && window.location.search.includes("hipsdebug"),
  cloneMoonMap: true,
};
