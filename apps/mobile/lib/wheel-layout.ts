import { floatingNavBottomPadding } from "@/lib/mobile-nav";

/** AppHeader inner bar (`h-16`) — safe-area top is added separately. */
const APP_HEADER_BAR_HEIGHT = 64;

function appHeaderTotalHeight(safeAreaTop: number): number {
  return safeAreaTop + APP_HEADER_BAR_HEIGHT;
}

const YEAR_WHEEL_MIN_HEIGHT = 500;
/** Page padding above the date nav + gap under it + window-label strip. */
const YEAR_WHEEL_CHROME_GAP = 48;

/**
 * Year-page inline stage: remaining viewport after the app header, date nav,
 * and floating tab bar. Never shorter than 500px so landscape does not crush it.
 */
export function computeYearWheelStageHeight({
  screenH,
  safeAreaTop,
  dateNavHeight,
  isTablet,
}: {
  screenH: number;
  safeAreaTop: number;
  dateNavHeight: number;
  isTablet: boolean;
}): number {
  const leftover =
    screenH -
    appHeaderTotalHeight(safeAreaTop) -
    Math.max(dateNavHeight, 72) -
    floatingNavBottomPadding(isTablet) -
    YEAR_WHEEL_CHROME_GAP;
  return Math.max(YEAR_WHEEL_MIN_HEIGHT, leftover);
}
