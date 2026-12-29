import { applyPatroApiLimits as applyDomainLimits } from "@vedic-patro/domain/calendar/patro-year-axis";

/** Bootstrap until `GET /meta/capabilities` brings `offline_max_span_years`. */
const OFFLINE_MAX_SPAN_BOOTSTRAP = 90;

let offlineMaxSpan = OFFLINE_MAX_SPAN_BOOTSTRAP;

/**
 * Apply host-owned bounds from `/meta/capabilities` or a month `limits` block:
 * the year limits go to the shared axis, the offline-download span is the app's.
 */
export function applyPatroApiLimits(
  c: Parameters<typeof applyDomainLimits>[0] & { offline_max_span_years?: number },
): void {
  applyDomainLimits(c);
  offlineMaxSpan = c.offline_max_span_years ?? offlineMaxSpan;
}
