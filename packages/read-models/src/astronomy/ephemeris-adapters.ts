import type { PanchangaDay, PanchangaDayDetail } from "@vedic-patro/api-client";
import { getLagnaSpans } from "../panchanga/panchanga-format";

/** Ensure at-time lagna_spans are available for chart + cards (top-level and detail). */
export function normalizeEphemerisDay(raw: PanchangaDay): PanchangaDay {
  const detailIn: PanchangaDayDetail = raw.detail ?? {};
  const lagnaSpans = raw.lagna_spans ?? detailIn.lagna_spans;

  const detail: PanchangaDayDetail = {
    ...detailIn,
    lagna_spans: lagnaSpans,
    udaya_lagna: detailIn.udaya_lagna ?? lagnaSpans,
  };

  return {
    ...raw,
    mode: "ephemeris",
    date_ad: raw.panchanga_date_ad ?? raw.date_ad,
    lagna_spans: lagnaSpans,
    udaya_lagna: raw.udaya_lagna ?? detailIn.udaya_lagna ?? lagnaSpans,
    detail,
  };
}

export function isEphemerisPanchanga(p: PanchangaDay | undefined): boolean {
  return p?.mode === "ephemeris";
}

export function chartDateAd(p: PanchangaDay | undefined, fallback: string): string {
  return p?.panchanga_date_ad ?? p?.date_ad ?? fallback;
}

/** Legacy fallback when at-time lacks lagna_spans (pre-deploy API). */
export function mergeEphemerisWithDaily(
  instant: PanchangaDay,
  daily: PanchangaDay
): PanchangaDay {
  const dailyDetail: PanchangaDayDetail = daily.detail ?? {};
  const instantDetail: PanchangaDayDetail = instant.detail ?? {};
  const lagnaSpans = instant.lagna_spans ?? instantDetail.lagna_spans ?? dailyDetail.lagna_spans ?? daily.lagna_spans;

  return normalizeEphemerisDay({
    ...daily,
    ...instant,
    nivas_shool: instant.nivas_shool ?? daily.nivas_shool,
    lagna_spans: lagnaSpans,
    detail: {
      ...dailyDetail,
      ...instantDetail,
      lagna_spans: lagnaSpans,
      udaya_lagna: lagnaSpans,
      nivas_shool:
        instantDetail.nivas_shool ?? dailyDetail.nivas_shool ?? daily.nivas_shool ?? undefined,
      planets: instantDetail.planets ?? dailyDetail.planets,
      planets_anchor: instantDetail.planets_anchor ?? dailyDetail.planets_anchor,
      muhurta_now: instantDetail.muhurta_now ?? dailyDetail.muhurta_now,
      instant_lagna: instantDetail.instant_lagna ?? dailyDetail.instant_lagna,
    },
  });
}

/**
 * Combine an `/panchanga/at-time` response with the same civil day's daily
 * panchanga into the one day object the wheel and cards read. Uses the API's
 * lagna_spans directly and falls back to the daily merge only when the API
 * omits them (older deployment).
 */
export function mergeEphemerisAtTimeWithDaily(
  raw: PanchangaDay,
  daily: PanchangaDay,
): PanchangaDay {
  const normalized = normalizeEphemerisDay(raw);

  const dailyDetail: PanchangaDayDetail = daily.detail ?? {};
  const instantDetail: PanchangaDayDetail = normalized.detail ?? {};
  const instantPlanets = instantDetail.planets ?? normalized.planets ?? undefined;
  const instantPlanetsAnchor = instantDetail.planets_anchor ?? normalized.planets_anchor ?? dailyDetail.planets_anchor;

  const mergedDetail: PanchangaDayDetail = {
    ...dailyDetail,
    ...instantDetail,
    solar_corrections:
      instantDetail.solar_corrections ?? dailyDetail.solar_corrections,
    nivas_shool: instantDetail.nivas_shool ?? dailyDetail.nivas_shool ?? daily.nivas_shool ?? undefined,
    chandrabalam: dailyDetail.chandrabalam ?? instantDetail.chandrabalam,
    tarabalam: dailyDetail.tarabalam ?? instantDetail.tarabalam,
    chandrabala_table: dailyDetail.chandrabala_table ?? instantDetail.chandrabala_table,
    tarabala_table: dailyDetail.tarabala_table ?? instantDetail.tarabala_table,
    panchaka_rahita: dailyDetail.panchaka_rahita ?? instantDetail.panchaka_rahita,
    udaya_lagna: dailyDetail.udaya_lagna ?? instantDetail.udaya_lagna,
    chandra_rashi_spans: dailyDetail.chandra_rashi_spans ?? instantDetail.chandra_rashi_spans,
    nakshatra_pada_spans: dailyDetail.nakshatra_pada_spans ?? instantDetail.nakshatra_pada_spans,
    lagna_spans:
      getLagnaSpans(normalized) ?? instantDetail.lagna_spans ?? dailyDetail.lagna_spans,
    planets: instantPlanets ?? dailyDetail.planets,
    planets_anchor: instantPlanetsAnchor,
    muhurta_now: instantDetail.muhurta_now ?? dailyDetail.muhurta_now,
    instant_lagna: instantDetail.instant_lagna ?? dailyDetail.instant_lagna,
  };

  const merged: PanchangaDay = {
    ...daily,
    ...normalized,
    nivas_shool: normalized.nivas_shool ?? daily.nivas_shool,
    chandrabala_table: daily.chandrabala_table ?? normalized.chandrabala_table,
    tarabala_table: daily.tarabala_table ?? normalized.tarabala_table,
    udaya_lagna: dailyDetail.udaya_lagna ?? normalized.udaya_lagna,
    planets: instantPlanets ?? normalized.planets ?? daily.planets,
    planets_anchor: instantPlanetsAnchor,
    surya_rashi: normalized.surya_rashi ?? daily.surya_rashi,
    detail: mergedDetail,
  };
  merged.lagna_spans = getLagnaSpans(merged) ?? getLagnaSpans(normalized);

  if (getLagnaSpans(merged)?.length) {
    return normalizeEphemerisDay(merged);
  }

  return mergeEphemerisWithDaily(raw, daily);
}
