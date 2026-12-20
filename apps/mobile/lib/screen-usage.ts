import { useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { usePathname, useSegments } from "expo-router";

/**
 * Which screens are opened, how often and for how long, since the last ping (lib/install-analytics.ts
 * sends and clears it). Only a route's template is kept, so no profile or event id leaves the phone;
 * the names in KEEP are public pages (tithi, vivah, a guide).
 * shortcut: kept in memory only, so use since the last ping is lost if the app is killed.
 */
export type ScreenUse = { screen: string; views: number; seconds: number };

const KEEP = new Set(["[name]", "[category]", "[slug]", "[kind]", "[metal]", "[code]"]);
/** What one ping may carry (the server reads no more). */
const MAX_SCREENS = 40;

let used = new Map<string, ScreenUse>();
let current: { screen: string; since: number } | null = null;

/** Settings → Account → "Share the pages I open"; off: no page names are kept, so the ping carries none. */
const SHARE_KEY = "usage:share_screens";
let sharing = true;
void AsyncStorage.getItem(SHARE_KEY)
  .then((v) => {
    if (v === "0") setScreenSharing(false);
  })
  .catch(() => {});
export const screenSharing = (): boolean => sharing;
export function setScreenSharing(on: boolean): void {
  sharing = on;
  if (!on) used = new Map();
  void AsyncStorage.setItem(SHARE_KEY, on ? "1" : "0").catch(() => {});
}

/** `/panchanga/element/tithi` from its segments; `/kundali/[profileId]` keeps its placeholder. */
function screenName(segments: readonly string[], pathname: string): string {
  const parts = segments.filter((s) => !/^\(.*\)$/.test(s) && s !== "index");
  const values = pathname.split("/").filter(Boolean);
  const name = parts.map((s, i) => (KEEP.has(s) && /^[A-Za-z0-9._-]+$/.test(values[i] ?? "") ? values[i]! : s)).join("/");
  return `/${name}`.slice(0, 64);
}

function add(screen: string, views: number, seconds: number): void {
  if (!sharing) return;
  const row = used.get(screen);
  if (row) {
    row.views += views;
    row.seconds += seconds;
  } else if (used.size < MAX_SCREENS) {
    used.set(screen, { screen, views, seconds });
  }
}

/** Counts the time on the current screen up to now. */
function settle(): void {
  if (!current) return;
  const now = Date.now();
  const seconds = Math.round((now - current.since) / 1000);
  // A clock change, or JS paused in the background: not time on screen.
  if (seconds > 0 && seconds <= 3600) add(current.screen, 0, seconds);
  current.since = now;
}

/** Takes what was used since the last call. */
export function takeScreenUse(): ScreenUse[] {
  settle();
  const out = [...used.values()];
  used = new Map();
  return out;
}

/** Puts back what could not be sent. */
export function returnScreenUse(rows: ScreenUse[]): void {
  for (const r of rows) add(r.screen, r.views, r.seconds);
}

/** The app left the screen: what follows is not time spent. */
export function pauseScreenUse(): void {
  settle();
  current = null;
}

let last: string | null = null;

/** The app is back: the screen it was on counts again. */
export function resumeScreenUse(): void {
  if (last && !current) current = { screen: last, since: Date.now() };
}

/** Mounted once at the root: counts each screen as it opens. */
export function ScreenUseTracker() {
  const name = screenName(useSegments() as string[], usePathname());
  useEffect(() => {
    settle();
    last = name;
    current = { screen: name, since: Date.now() };
    add(name, 1, 0);
  }, [name]);
  return null;
}
