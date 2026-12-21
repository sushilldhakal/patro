// The BS month grid with `full=true`: every row carries the day's panchanga under `panchanga`.
// Follows `patro::month::embed_for` (Rust): `build_daily_state` with the detail left out and the plain
// festival rows in, the sunrise row's `lunar_calendar` and `lunar_month` kept, and, for `slim=true`,
// the heavy blocks a month view never reads dropped (`MONTH_EMBED_SLIM_DROP_KEYS`).
import type { Sky } from "../../astronomy/sky";
import type { JsonNode } from "./blocks";
import type { PanchangaDay } from "../../api-types";
import type { SkyGregorianMonthPayload, SkyMonthPayload } from "../../astronomy/sky-month";
import { dayState } from "./day-response";
import { renderPartForEra } from "./era-render";

/** `MONTH_EMBED_SLIM_DROP_KEYS`. */
const SLIM_DROP = ["rashifal", "muhurta", "hora", "hora_day", "choghadiya", "tarabala_table", "chandrabala_table", "nivas_shool", "planets_anchor", "festivals"] as const;

const truthy = (v: JsonNode): boolean =>
  v === null || v === undefined ? false : Array.isArray(v) ? v.length > 0 : typeof v === "object" ? Object.keys(v).length > 0 : Boolean(v);

type LiteMonth = SkyMonthPayload | SkyGregorianMonthPayload;
/** The month with each row's day under `panchanga`; `era`/`language` only when the request named an era. */
export type FullMonthPayload<M extends LiteMonth = LiteMonth> = Omit<M, "calendar" | "era" | "language"> & {
  era?: M["era"];
  language?: string;
  calendar: (M["calendar"][number] & { panchanga: PanchangaDay })[];
};

export interface FullMonthOptions {
  /** `slim=true`: drop the blocks a month view does not read. */
  slim?: boolean;
  /** The request named `era=`: the embedded days are rendered for it (`date` beside each Julian Day) and `era`/`language` stay on the month. Without it neither is added. */
  era?: string;
}

/**
 * The lite month with each row's panchanga added, or null when a day cannot be made (the server answers).
 * `lite` is the grid `skyMonth` made (its `location` echo is the place every row is built for).
 */
export function fullMonth<M extends LiteMonth>(sky: Sky, surya: Sky, lite: M, options: FullMonthOptions = {}): FullMonthPayload<M> | null {
  const where = lite.location;
  const rows = lite.calendar;
  if (!where || !rows || where.lat === undefined || where.lon === undefined || where.timezone === undefined) return null;
  const place = {
    latitude: where.lat,
    longitude: where.lon,
    timeZone: where.timezone,
    name: typeof where.name === "string" && where.name !== "" ? where.name : undefined,
    cityId: typeof where.city_id === "number" ? where.city_id : undefined,
  };
  const out: FullMonthPayload<M>["calendar"] = [];
  for (const row of rows) {
    const [year, month, day] = String(row.date_ad).split("-").map(Number);
    const state = dayState(sky, { year: year!, month: month!, day: day!, ...place }, { era: "bs", detail: false, plainFestivals: true, surya });
    if (!state) return null;
    const { date_bs: _a, ...rest } = state;
    void _a;
    const embed: PanchangaDay = { date_bs: state.date_bs, ...rest };
    if (options.slim) {
      for (const key of SLIM_DROP) delete embed[key];
      if (truthy(embed.udaya_lagna)) delete embed.lagna_spans;
    }
    out.push({ ...row, panchanga: options.era ? renderPartForEra(embed, options.era) : embed });
  }
  const month: FullMonthPayload<M> = { ...lite, calendar: out };
  if (!options.era) {
    delete month.era;
    delete month.language;
  }
  return month;
}
