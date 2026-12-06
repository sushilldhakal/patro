import { requireOptionalNativeModule } from "expo";
import type { ComponentType } from "react";
import { Platform } from "react-native";
import type { ObserveModule } from "expo-observe";

/*
 * iOS Expo Go does not ship expo-observe or expo-app-metrics. A static import throws
 * "Cannot find native module 'ExpoAppMetrics'" while the root layout is still evaluating,
 * so Expo Router never sees the default export. Android Expo Go includes those modules.
 * Load the package only when the native side is actually there; otherwise the calls below
 * are no-ops and a development or store build still records metrics.
 */
const observeAvailable =
  Platform.OS === "web" ||
  (requireOptionalNativeModule("ExpoAppMetrics") != null &&
    requireOptionalNativeModule("ExpoObserve") != null);

type ObserveRootLike = {
  wrap<P extends Record<string, unknown>>(Component: ComponentType<P>): ComponentType<P>; // expo-observe's own bound
};

/** What the app calls on Observe; a build without the native module gets no-ops. */
type ObserveApi = Pick<ObserveModule, "configure" | "markInteractive" | "reportError">;

const unavailableObserve: ObserveApi = {
  configure() {},
  markInteractive() {},
  reportError() {},
};

function loadObserve(): { Observe: ObserveApi; ObserveRoot: ObserveRootLike } {
  const observe: typeof import("expo-observe") = require("expo-observe");
  return { Observe: observe.Observe, ObserveRoot: observe.ObserveRoot };
}

const loaded = observeAvailable ? loadObserve() : null;

export const Observe: ObserveApi = loaded?.Observe ?? unavailableObserve;

export const ObserveRoot: ObserveRootLike = loaded?.ObserveRoot ?? {
  wrap: (Component) => Component,
};
