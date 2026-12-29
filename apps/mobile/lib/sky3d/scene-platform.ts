/**
 * What the app hands the shared Aakash Gochar scene.
 *
 * On native, `@react-three/fiber/native` patches `THREE.TextureLoader` to accept
 * a bundler module ref directly, so the `require` is handed straight through.
 * On web there is no such patch and a plain URL is what the DOM image loader
 * wants, so the module is resolved through expo-asset first.
 *
 * `kathmandu-ground.png` is the pre-alpha'd build of the web app's
 * `kathmandu.jpeg` — see `scripts/bake-kathmandu-ground.mjs`.
 */

import "./hips-config";
import { Platform } from "react-native";
import { IS_LOW_MEMORY_DEVICE } from "@/lib/device-memory";
import { Asset } from "expo-asset";
import { SKY_TEXTURE_KEYS, type AakashGocharPlatform, type SkyTextureKey } from "@vedic-patro/ui/sky3d/AakashGocharScene";
import { liveGrahaLabels } from "./graha-label-live";
import { NEBULA_SOURCES } from "./nebula-sources";
import { prepareKathmanduGround } from "./terrain";

const MODULES: Record<SkyTextureKey, number> = {
  sun: require("@/assets/sky3d/sun.jpg"),
  moon: require("@/assets/sky3d/moon.jpg"),
  mercury: require("@/assets/sky3d/mercury.jpg"),
  venus: require("@/assets/sky3d/venus.jpg"),
  earth: require("@/assets/sky3d/earth.jpg"),
  earthclouds: require("@/assets/sky3d/earthclouds.jpg"),
  mars: require("@/assets/sky3d/mars.jpg"),
  jupiter: require("@/assets/sky3d/jupiter.jpg"),
  saturn: require("@/assets/sky3d/saturn.jpg"),
  saturnring: require("@/assets/sky3d/saturnring.jpg"),
};

function source(mod: number): string | number {
  return Platform.OS === "web" ? Asset.fromModule(mod).uri : mod;
}

export const SCENE_PLATFORM: AakashGocharPlatform = {
  textureSources: SKY_TEXTURE_KEYS.map((key) => source(MODULES[key])),
  earthToonSource: source(require("@/assets/graha/earth-orig.jpg")),
  milkyWaySource: source(require("@/assets/sky3d/milkyway.jpg")),
  kathmanduSource: source(require("@/assets/sky3d/kathmandu-ground.png")),
  prepareKathmanduGround,
  nebulaSources: NEBULA_SOURCES,
  /*
   * expo-gl decodes each 512² tile to RGBA8 with mipmaps, ~1.33 MiB apiece:
   * 160 idle tiles ≈ 213 MiB of texture memory, against ~530 MiB at the web's 400.
   * Low-memory Androids (under 4.5 GB, the ANR cohort) keep 48 ≈ 64 MiB.
   */
  hipsMaxResident: IS_LOW_MEMORY_DEVICE && Platform.OS === "android" ? 48 : 160,
  hipsDebugAtStart: false,
  cloneMoonMap: false,
  liveGrahaLabels,
};
