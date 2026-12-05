import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Easing, withTiming } from "react-native-reanimated";
import { useChromeValue, type ChromeScope } from "@/lib/chrome-scope";

/**
 * The top bar on a phone's inner pages, done the way home does its header: the bar floats over
 * the page (AppHeader draws it absolutely), the page's own scroll leaves room for it at the top
 * (PageScrollView's spacer), and the bar's rows move with the scroll on the UI thread. Near the
 * top both rows ride with the content; further down the second row (the date controls) pins the
 * way home's does (lib/home-sticky.ts): after a short run up it slides in on a timed animation,
 * after a short run down it slides away — never left half-shown where the finger stopped.
 * Nothing is laid out again while scrolling, so nothing on the page jumps.
 *
 * Only a focused page that scrolls with PageScrollView turns this on (`registerOverlayPage`).
 * Any other page keeps the bar in the layout, fixed, so its content is never covered.
 */

/** AppHeader reports its rows' heights (without the status bar). */
export function setOverlayHeaderHeights(scope: ChromeScope, row1: number, rows: number) {
  scope.sv.row1H.value = row1;
  scope.sv.rowsH.value = rows;
  if (rows !== scope.overlayRows) {
    scope.overlayRows = rows;
    scope.emit();
  }
}

/** A focused page with a PageScrollView: the bar floats over it. Returns the unregister. */
export function registerOverlayPage(scope: ChromeScope): () => void {
  scope.overlayPages += 1;
  scope.emit();
  return () => {
    scope.overlayPages -= 1;
    scope.emit();
  };
}

/** True while the focused page lets the bar float over it. */
export function useOverlayHeaderActive(): boolean {
  return useChromeValue((scope) => scope.overlayPages > 0);
}

/**
 * Room a fixed column (a sidebar rail) leaves at its top so the floating bar never covers it: the
 * status bar plus the bar's rows while the bar floats, else 0 (the bar then takes its own room).
 */
export function useOverlayHeaderTopInset(): number {
  const active = useOverlayHeaderActive();
  const rows = useOverlayHeaderRowsHeight();
  const { top } = useSafeAreaInsets();
  return active && rows > 0 ? top + rows : 0;
}

/** Room the page leaves at its top for the floating bar's rows (0 until measured). */
export function useOverlayHeaderRowsHeight(): number {
  return useChromeValue((scope) => scope.overlayRows);
}

type ScrollValues = ChromeScope["sv"];

/**
 * How far the rows are pushed up for offset `y` and pin progress `p`. Unpinned, the rows ride
 * with the content until both are gone; pinned, only the first row is gone (never more than
 * `y`, so no gap opens above the content). The two agree while y <= row1, which is where the
 * pin hands off to the rows riding with the content — as home's in-page row takes over there.
 */
export function headerShiftFor(sv: ScrollValues, y: number, p: number): number {
  "worklet";
  // A pinned tab bar stays: the rows never move further up than the rows above it.
  const attached = Math.min(y, Math.max(0, sv.rowsH.value - sv.pinnedH.value));
  const pinned = Math.min(y, sv.row1H.value);
  return attached - p * (attached - pinned);
}

// Same thresholds as home-sticky.ts.
const HIDE_AFTER = 28;
const SHOW_AFTER = 18;

/** A page takes over the bar at offset `y`: the second row shows (pinned) unless at the top. */
export function resetOverlayHeader(sv: ScrollValues, y: number) {
  const pinned = y > sv.row1H.value;
  sv.anchor.value = y;
  sv.last.value = y;
  sv.pinned.value = pinned;
  sv.y.value = y;
  sv.shown.value = pinned ? 1 : 0;
}

/** Feed the focused page's clamped scroll offset (UI thread). */
export function reportOverlayScroll(sv: ScrollValues, y: number) {
  "worklet";
  const prev = sv.last.value;
  sv.last.value = y;
  sv.y.value = y;
  let next = sv.pinned.value;
  const handoff = y <= sv.row1H.value;
  if (handoff) {
    sv.anchor.value = y;
    next = false;
  } else {
    const down = y > prev;
    if ((down && sv.anchor.value > y) || (!down && sv.anchor.value < y)) sv.anchor.value = prev;
    if (down && next && y - sv.anchor.value > HIDE_AFTER) next = false;
    else if (!down && !next && sv.anchor.value - y > SHOW_AFTER) next = true;
  }
  if (next === sv.pinned.value) return;
  sv.pinned.value = next;
  // Home's timings: in 220ms ease-out, away 180ms ease-in. At the handoff the two positions
  // are the same, so the switch is instant there.
  sv.shown.value = handoff
    ? 0
    : withTiming(next ? 1 : 0, { duration: next ? 220 : 180, easing: next ? Easing.out(Easing.cubic) : Easing.in(Easing.quad) });
}
