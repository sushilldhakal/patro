import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { PRODUCTION_API_BASE } from "@vedic-patro/api-client";
import type { TodayWidgetProps } from "@/widgets/today-widget-props";

/**
 * The daily Panchanga wallpaper (Android only, modules/patro-wallpaper). The app hands the native
 * side the widget snapshot of today and tomorrow on each widget refresh; the native side draws the
 * wallpaper and redraws it at local midnight with the app closed. Builds without the module (iOS,
 * web, Android builds made before it) get `null` from `wallpaperModule()` and show nothing.
 */
export type WallpaperTarget = "home" | "lock" | "both";
export type WallpaperDesign = "paper" | "dawn" | "night";
export type WallpaperSettings = { enabled: boolean; target: WallpaperTarget; design: WallpaperDesign };

export const WALLPAPER_DESIGNS: WallpaperDesign[] = ["paper", "dawn", "night"];
export const WALLPAPER_TARGETS: WallpaperTarget[] = ["both", "home", "lock"];
const DEFAULT_SETTINGS: WallpaperSettings = { enabled: false, target: "both", design: "paper" };

type NativeWallpaper = {
  saveDays(daysJson: string): Promise<void>;
  getSettings(): string;
  setSettings(json: string): Promise<void>;
  applyNow(target: WallpaperTarget, design: WallpaperDesign): Promise<boolean>;
  preview(design: WallpaperDesign): Promise<string | null>;
};

let cached: NativeWallpaper | null | undefined;
export function wallpaperModule(): NativeWallpaper | null {
  if (cached === undefined) cached = Platform.OS === "android" ? requireOptionalNativeModule<NativeWallpaper>("PatroWallpaper") : null;
  return cached;
}

export function getWallpaperSettings(): WallpaperSettings {
  const m = wallpaperModule();
  if (!m) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(m.getSettings()) as Partial<WallpaperSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function setWallpaperSettings(s: WallpaperSettings): Promise<void> {
  await wallpaperModule()?.setSettings(JSON.stringify(s));
}

/** Today's snapshot (from the start of the day) and tomorrow's (from local midnight). */
export async function saveWallpaperDays(days: { from: number; props: TodayWidgetProps }[]): Promise<void> {
  const m = wallpaperModule();
  if (!m) return;
  try {
    await m.saveDays(JSON.stringify(days));
  } catch {
    /* keep the last snapshot */
  }
}

/**
 * iPhone: the link an Apple Shortcut fetches each morning ("Get Contents of URL", then "Set
 * Wallpaper"). The server draws the day for this place, in the reader's language and calculation,
 * as a 1179 × 2556 PNG. Always the production host: the Shortcut runs on the phone, not in the app.
 */
export function wallpaperUrl(o: {
  lat: number;
  lon: number;
  timezone: string;
  place: string;
  lang: "ne" | "en";
  system: string;
  /** The lock screen keeps room for the clock and notifications; the home screen is the picture. */
  screen: "lock" | "home";
  /** Also show the AD date under the BS one. */
  ad: boolean;
}): string {
  const q = new URLSearchParams({
    lat: o.lat.toFixed(4),
    lon: o.lon.toFixed(4),
    tz: o.timezone,
    place: o.place,
    lang: o.lang,
    system: o.system,
    screen: o.screen,
  });
  if (o.ad) q.set("ad", "1");
  return `${PRODUCTION_API_BASE}/v1/wallpaper?${q.toString()}`;
}

/** An iCloud link to the ready-made "Vedic Patro wallpaper" shortcut, once one is published. */
export const WALLPAPER_SHORTCUT_LINK = "";
