/**
 * The Sun, Earth, cloud and Moon pictures the 3D scenes wrap their bodies in.
 * Each app hands its own sources in through {@link SphereTexturesProvider}
 * (inside the Canvas): the website a URL under /sky3d, the app a bundled
 * module, which `@react-three/fiber/native` patches `TextureLoader` to accept.
 */
import { createContext, useContext } from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";

export type SphereTextureKey = "sun" | "earth" | "earthclouds" | "moon";
/** A URL (website) or a bundler module id (app). */
export type SphereTextureSources = Record<SphereTextureKey, string | number>;

const SourcesContext = createContext<SphereTextureSources | null>(null);
export const SphereTexturesProvider = SourcesContext.Provider;

/** Loads the named pictures (suspends until they are ready). */
export function useSphereTextures(keys: readonly SphereTextureKey[]): THREE.Texture[] {
  const sources = useContext(SourcesContext);
  if (!sources) throw new Error("useSphereTextures: no SphereTexturesProvider above this scene");
  // The app's sources are module ids; its patched loader takes them where a URL would go.
  return useLoader(THREE.TextureLoader, keys.map((k) => sources[k]) as string[]) as THREE.Texture[];
}
