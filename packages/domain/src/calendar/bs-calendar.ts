import { dateTimeFormat, validTimeZone } from "./zoned-time";
import drikTable from "./bs-calendar-data/drik.json"
import drikRamanTable from "./bs-calendar-data/drik.raman.json"
import drikKpTable from "./bs-calendar-data/drik.kp.json"
import drikTrueCitraTable from "./bs-calendar-data/drik.true_citra.json"
import drikTruePushyaTable from "./bs-calendar-data/drik.true_pushya.json"
import suryaSiddhantaTable from "./bs-calendar-data/surya_siddhanta.json"
import { calculationKey } from "./calculation-system"
import { civilGregorianToUtcMs, parseCivilIso, toAdStr } from "./patro-day"

export const BS_MONTH_NAMES = [
  "Baisakh", "Jestha", "Ashadh", "Shrawan", "Bhadra", "Ashwin",
  "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra",
] as const

/**
 * Three-letter BS months for tight spots (the mobile header's cross-calendar
 * reference). Ashwin is "Asw", not "Ash", so it stays distinct from Ashadh.
 * Shrawan is "Sha" (not "Shr") to pair cleanly with "Bha" in cross-era spans.
 */
export const BS_MONTHS_SHORT = [
  "Bai", "Jes", "Ash", "Sha", "Bha", "Asw",
  "Kar", "Man", "Pou", "Mag", "Fal", "Cha",
] as const

export const BS_MONTHS_NE = [
  "वैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज",
  "कात्तिक", "मंसिर", "पुष", "माघ", "फागुन", "चैत",
]

export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export const WEEKDAYS_SHORT_NE = ["आइत", "सोम", "मंगल", "बुध", "बिही", "शुक्र", "शनि"] as const

/** Full weekday names, Sunday first — the one list both apps' calendars use. */
export const WEEKDAYS_NE = ["आइतवार", "सोमवार", "मंगलवार", "बुधवार", "बिहीवार", "शुक्रवार", "शनिवार"] as const
export const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const
/** Two-letter English weekday heads (date pickers). */
export const WEEKDAYS_MIN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const

const AD_MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const

export const AD_MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const

export const AD_MONTH_NAMES_NE = [
  "जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन",
  "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर",
] as const

/** मार्च, मे and जुन are already short, so they stay whole. */
const AD_MONTHS_SHORT_NE = [
  "जन", "फेब", "मार्च", "अप्र", "मे", "जुन",
  "जुल", "अग", "सेप", "अक्टो", "नोभे", "डिसे",
] as const

export { AD_MONTHS_SHORT, AD_MONTHS_SHORT_NE }

export type BikramSambatDate = {
  year: number
  month: number
  day: number
  monthName: string
}

type BsMonthLengths = readonly [number, number, number, number, number, number, number, number, number, number, number, number]

function asMonthLengths(lengths: number[]): BsMonthLengths {
  const [a, b, c, d, e, f, g, h, i, j, k, l] = lengths
  if (lengths.length !== 12 || l === undefined) throw new Error(`BS month length row must have 12 entries, got ${lengths.length}`)
  return [a!, b!, c!, d!, e!, f!, g!, h!, i!, j!, k!, l]
}

/** Days since 1970-01-01 of a proleptic Gregorian date (astronomical years: 0 = 1 BCE). */
function daysFromCivil(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y
  const era = Math.floor(yy / 400)
  const yoe = yy - era * 400
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468
}

/** The inverse of {@link daysFromCivil}, as the table's ISO form ("-0056-03-16", "2083-04-14"). */
function isoFromDays(days: number): string {
  const z = days + 719468
  const era = Math.floor(z / 146097)
  const doe = z - era * 146097
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365)
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100))
  const mp = Math.floor((5 * doy + 2) / 153)
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1
  const m = mp < 10 ? mp + 3 : mp - 9
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0)
  const year = `${y < 0 ? "-" : ""}${String(Math.abs(y)).padStart(4, "0")}`
  return `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
}

type PackedTable = typeof drikTable

/**
 * One table per calculation, generated from the API's own months
 * (apps/api/scripts/generate_frontend_bs_calendar.py): every BS month starts on the
 * Kathmandu day of its sankranti as that calculation finds it, so the device's
 * BS ↔ AD agrees with the server's for the reader's choice.
 */
const PACKED_TABLES: Record<string, PackedTable> = {
  drik: drikTable,
  "drik.raman": drikRamanTable,
  "drik.kp": drikKpTable,
  "drik.true_citra": drikTrueCitraTable,
  "drik.true_pushya": drikTruePushyaTable,
  surya_siddhanta: suryaSiddhantaTable,
}

/** The year span and browse floors — the same in every table. */
const calendarData = drikTable

type BsMonthStart = { year: number; month: number; adMs: number }

type BsTable = {
  lengths: Record<number, BsMonthLengths>
  baisakh1: Record<number, string>
  monthStarts: BsMonthStart[]
}

/**
 * A table ships packed (see `notes_packed` in the JSON): 12 digits per year, each a
 * month's length minus 29, and Baisakh 1 only where it does not follow from the year
 * before. Unpacked once per calculation, on first use.
 */
function unpackCalendar(data: PackedTable): BsTable {
  const lengths: Record<number, BsMonthLengths> = {}
  const baisakh1: Record<number, string> = {}
  const anchors: Record<string, string> = data.baisakh_1_ad_anchors
  const packed = data.month_lengths_packed
  let day = Number.NaN
  for (let year = data.first_year; year <= data.last_year + 1; year++) {
    const anchor = anchors[String(year)]
    if (anchor) {
      const [, sign, y, m, d] = /^(-?)(\d+)-(\d\d)-(\d\d)$/.exec(anchor) ?? []
      day = daysFromCivil(Number(`${sign}${y}`), Number(m), Number(d))
    }
    baisakh1[year] = isoFromDays(day)
    if (year > data.last_year) break
    const offset = (year - data.first_year) * 12
    const row = Array.from({ length: 12 }, (_, i) => 29 + Number(packed[offset + i]))
    lengths[year] = asMonthLengths(row)
    day += row.reduce((sum, n) => sum + n, 0)
  }
  return { lengths, baisakh1, monthStarts: buildMonthStarts(lengths, baisakh1) }
}

const unpacked = new Map<string, BsTable>()

/** The reader's calculation's table (drik's when a key has none). */
function activeTable(): BsTable {
  const key = PACKED_TABLES[calculationKey()] ? calculationKey() : "drik"
  let table = unpacked.get(key)
  if (!table) {
    table = unpackCalendar(PACKED_TABLES[key]!)
    unpacked.set(key, table)
  }
  return table
}

/** First BS year with full server panchanga cache on typical deploy (browse floor may still be 60). */
export const BS_PANCHANGA_START_YEAR =
  typeof (calendarData as { panchanga_start_year?: number }).panchanga_start_year === "number"
    ? (calendarData as { panchanga_start_year: number }).panchanga_start_year
    : 60

/** Inclusive Vikram year range for month/year browse pickers (offline month grid from {@link BS_SUPPORTED_START_YEAR}). */
export const BS_SUPPORTED_START_YEAR =
  typeof (calendarData as { browse_start_year?: number }).browse_start_year === "number"
    ? (calendarData as { browse_start_year: number }).browse_start_year
    : typeof (calendarData as { panchanga_start_year?: number }).panchanga_start_year === "number"
      ? (calendarData as { panchanga_start_year: number }).panchanga_start_year
      : calendarData.start_year
export const BS_SUPPORTED_END_YEAR = calendarData.end_year

/** First BS year in the embedded tables (includes 1–59, not only browse floor). */
export const BS_OFFLINE_TABLE_START_YEAR = calendarData.first_year

function parseAdDateOnly(isoDate: string): number {
  const { year, month, day } = parseCivilIso(isoDate)
  return civilGregorianToUtcMs(year, month, day)
}

function normalizeToUtcDate(date: Date): number {
  if (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  ) {
    return civilGregorianToUtcMs(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
    )
  }
  return civilGregorianToUtcMs(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  )
}

/** Civil day at UTC midnight — do not use local `Date(y,m,d)` (years 0–99 → 1900–1999). */
function localDateFromUtcMs(ms: number): Date {
  return new Date(ms)
}

function buildMonthStarts(lengths: Record<number, BsMonthLengths>, baisakh1Of: Record<number, string>): BsMonthStart[] {
  const starts: BsMonthStart[] = []
  for (let year = calendarData.first_year; year <= calendarData.end_year; year += 1) {
    const baisakh1 = baisakh1Of[year]
    if (!baisakh1) continue
    let cursor = parseAdDateOnly(baisakh1)
    for (let month = 1; month <= 12; month += 1) {
      starts.push({ year, month, adMs: cursor })
      const days = lengths[year]?.[month - 1] ?? 30
      cursor += days * 86_400_000
    }
  }
  starts.sort((a, b) => a.adMs - b.adMs)
  return starts
}

function monthStartFor(year: number, month: number): BsMonthStart | undefined {
  // Months are in order from BS 1, twelve a year: the index is direct (checked, in case of a gap).
  const starts = activeTable().monthStarts
  const at = starts[(year - calendarData.first_year) * 12 + (month - 1)]
  return at && at.year === year && at.month === month ? at : starts.find((s) => s.year === year && s.month === month)
}

function tableFor(key: string): BsTable | null {
  const packed = PACKED_TABLES[key]
  if (!packed) return null
  let table = unpacked.get(key)
  if (!table) {
    table = unpackCalendar(packed)
    unpacked.set(key, table)
  }
  return table
}

/**
 * A BS month in one named table (not the reader's choice): its first day as days since 1970-01-01
 * (proleptic Gregorian) and its length. The festival engine reads the Surya Siddhanta table this
 * way whatever the reader chose, because the server keeps the civil month grid on it.
 */
export function bsMonthInTable(
  key: string,
  year: number,
  month: number,
): { startDays: number; length: number } | null {
  const table = tableFor(key)
  if (!table) return null
  const at = table.monthStarts[(year - calendarData.first_year) * 12 + (month - 1)]
  const start = at && at.year === year && at.month === month ? at : table.monthStarts.find((m) => m.year === year && m.month === month)
  if (!start) return null
  const length = table.lengths[year]?.[month - 1]
  if (!length) return null
  return { startDays: Math.round(start.adMs / 86_400_000), length }
}

/** The BS date of a civil day (days since 1970-01-01) in one named table, or null outside it. */
export function bsDateInTable(key: string, days: number): { year: number; month: number; day: number } | null {
  const table = tableFor(key)
  if (!table) return null
  const starts = table.monthStarts
  const ms = days * 86_400_000
  let lo = 0
  let hi = starts.length - 1
  if (hi < 0 || ms < starts[0]!.adMs) return null
  while (lo < hi) {
    const mid = (lo + hi + 1) >>> 1
    if (starts[mid]!.adMs <= ms) lo = mid
    else hi = mid - 1
  }
  const start = starts[lo]!
  const day = Math.floor((ms - start.adMs) / 86_400_000) + 1
  const length = table.lengths[start.year]?.[start.month - 1] ?? 32
  if (day > length) return null
  return { year: start.year, month: start.month, day }
}

export function getBSMonthLength(year: number, month: number): number {
  const { lengths: BS_YEAR_MONTH_LENGTHS, baisakh1: BAISAKH_1_AD } = activeTable()
  const monthLength = BS_YEAR_MONTH_LENGTHS[year]?.[month - 1]
  if (monthLength) return monthLength
  const current = monthStartFor(year, month)
  if (!current) return 30
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  const next =
    monthStartFor(nextYear, nextMonth) ??
    (nextMonth === 1 && BAISAKH_1_AD[nextYear]
      ? { year: nextYear, month: nextMonth, adMs: parseAdDateOnly(BAISAKH_1_AD[nextYear]) }
      : undefined)
  if (!next) return 30
  return Math.round((next.adMs - current.adMs) / 86_400_000)
}

/**
 * `bsToAD` that answers `null` instead of throwing when the year is outside the
 * embedded table (BBS / negative years, or past its end).
 *
 * `bsToAD` throwing is right — a wrong date is worse than none — but ~20 call
 * sites treated it as total. Reaching one with a BBS year killed the whole page
 * with "केही गडबड भयो", so anything on a browse path that a signed year can
 * reach uses this and falls back.
 */
export function bsToAdOrNull(year: number, month: number, day: number): Date | null {
  if (year < BS_OFFLINE_TABLE_START_YEAR || year > BS_SUPPORTED_END_YEAR) return null
  try {
    return bsToAD(year, month, day)
  } catch {
    return null
  }
}

/**
 * The AD day of a BS date as a Date at **UTC midnight**. Read it with `getUTC*`, `toAdStr` or `civilIsoFromDate`,
 * never `getFullYear`/`getMonth`/`getDate`/`getDay`: west of UTC those give the day before.
 */
export function bsToAD(year: number, month: number, day: number): Date {
  const { lengths: BS_YEAR_MONTH_LENGTHS, baisakh1: BAISAKH_1_AD } = activeTable()
  const monthStart = monthStartFor(year, month)
  if (!monthStart) {
    const baisakh1 = BAISAKH_1_AD[year]
    if (!baisakh1) {
      throw new Error(`No offline BS calendar table for Vikram year ${year}`)
    }
    let cursor = parseAdDateOnly(baisakh1)
    for (let m = 1; m < month; m += 1) {
      const days = BS_YEAR_MONTH_LENGTHS[year]?.[m - 1] ?? 30
      cursor += days * 86_400_000
    }
    const monthLength = getBSMonthLength(year, month)
    const safeDay = Math.min(Math.max(1, day), monthLength)
    return localDateFromUtcMs(cursor + (safeDay - 1) * 86_400_000)
  }
  const monthLength = getBSMonthLength(year, month)
  const safeDay = Math.min(Math.max(1, day), monthLength)
  return localDateFromUtcMs(monthStart.adMs + (safeDay - 1) * 86_400_000)
}

/** The Surya Siddhanta's sidereal year, whole days of it shifting a date by BS years past the table. */
/** Whole table years shifted at a time past either end of the table (its years run Baisakh to Chaitra). */
const CYCLE_YEARS = 100

export function adToBS(date: Date): BikramSambatDate {
  const adMs = normalizeToUtcDate(date)
  const { monthStarts: BS_MONTH_STARTS, lengths } = activeTable()
  const fallback = BS_MONTH_STARTS[0]
  if (!fallback) return { year: BS_SUPPORTED_START_YEAR, month: 1, day: 1, monthName: BS_MONTH_NAMES[0] }
  // Past either end of the table the old answer was BS 1 Baisakh 1, or a day count that grew without end
  // ("Chaitra 43800"). Shift the date by whole years into the table and the year back out again.
  // shortcut: month edges out there may be a day off (the sankranti drifts within a year); the server's
  // dates are exact, so screens that have them should show those.
  const last = BS_MONTH_STARTS[BS_MONTH_STARTS.length - 1]!
  const endMs = last.adMs + (lengths[last.year]?.[last.month - 1] ?? 30) * 86_400_000
  if (adMs < fallback.adMs || adMs >= endMs) {
    // Shifted by a block of CYCLE_YEARS whole table years, whose exact day count makes the last day of
    // one block run into the first of the next: consecutive days stay consecutive BS days.
    const past = adMs >= endMs
    const edgeYear = past ? last.year - CYCLE_YEARS + 1 : fallback.year + CYCLE_YEARS
    const edge = BS_MONTH_STARTS.find((m) => m.year === edgeYear && m.month === 1)
    if (edge) {
      const span = past ? endMs - edge.adMs : edge.adMs - fallback.adMs
      const blocks = past ? Math.ceil((adMs - endMs + 1) / span) : -Math.ceil((fallback.adMs - adMs) / span)
      const inside = adToBS(new Date(adMs - blocks * span))
      return { ...inside, year: inside.year + blocks * CYCLE_YEARS }
    }
    return { year: past ? last.year : fallback.year, month: past ? last.month : 1, day: 1, monthName: BS_MONTH_NAMES[(past ? last.month : 1) - 1] ?? BS_MONTH_NAMES[0] }
  }
  let match = fallback
  for (const start of BS_MONTH_STARTS) {
    if (start.adMs <= adMs) match = start
    else break
  }
  const day = Math.max(1, Math.floor((adMs - match.adMs) / 86_400_000) + 1)
  const monthName = BS_MONTH_NAMES[match.month - 1] ?? BS_MONTH_NAMES[0]
  return { year: match.year, month: match.month, day, monthName }
}

/** The BS date of an AD day, or null outside the BS table (adToBS would clamp or overrun there). */
export function adToBsOrNull(date: Date): BikramSambatDate | null {
  const adMs = normalizeToUtcDate(date)
  const { monthStarts, lengths } = activeTable()
  const first = monthStarts[0]
  const last = monthStarts[monthStarts.length - 1]
  if (!first || !last || adMs < first.adMs) return null
  const lastLength = lengths[last.year]?.[last.month - 1] ?? 30
  return adMs < last.adMs + lastLength * 86_400_000 ? adToBS(date) : null
}

/** A zoned day's civil date as a Date at UTC midnight (years 0–99 too, which `new Date(y, m, d)` puts in the 1900s). */
const civilDayOf = (z: ZonedParts): Date => new Date(civilGregorianToUtcMs(z.year, z.month, z.day))

export function formatBSDate(date: Date): string {
  const bs = adToBS(date)
  return `${bs.monthName} ${bs.day}, ${bs.year}`
}

export function formatBSMonthYear(date: Date): string {
  const bs = adToBS(date)
  return `${bs.monthName} ${bs.year}`
}

export function getBSMonthADRange(date: Date): { start: Date; end: Date } {
  const bs = adToBS(date)
  return {
    start: bsToAD(bs.year, bs.month, 1),
    end: bsToAD(bs.year, bs.month, getBSMonthLength(bs.year, bs.month)),
  }
}

export function shiftBsMonth(year: number, month: number, delta: number): { year: number; month: number } {
  let m = month + delta;
  let y = year;
  while (m < 1) {
    m += 12;
    y -= 1;
  }
  while (m > 12) {
    m -= 12;
    y += 1;
  }
  return { year: y, month: m };
}

export function getCurrentBs(): { year: number; month: number; day: number } {
  const bs = adToBS(new Date())
  return { year: bs.year, month: bs.month, day: bs.day }
}

/** Supported Gregorian bounds aligned with BS calendar tables. */
export function getSupportedAdBounds(): {
  minYear: number
  minMonth: number
  maxYear: number
  maxMonth: number
} {
  const start = bsToAD(BS_OFFLINE_TABLE_START_YEAR, 1, 1)
  const end = bsToAD(
    BS_SUPPORTED_END_YEAR,
    12,
    getBSMonthLength(BS_SUPPORTED_END_YEAR, 12),
  )
  const startCivil = parseCivilIso(toAdStr(start))
  const endCivil = parseCivilIso(toAdStr(end))
  return {
    minYear: startCivil.year,
    minMonth: startCivil.month,
    maxYear: endCivil.year,
    maxMonth: endCivil.month,
  }
}

/**
 * सोमवार → सोम, for phone-width labels. Works off the suffix rather than a
 * lookup because the API and the local lists disagree on वार vs बार.
 */
export function shortWeekdayNe(name?: string | null): string | undefined {
  if (!name) return undefined;
  const trimmed = name.trim().replace(/(वार|बार)$/u, "");
  return trimmed || name;
}

export function bsMonthLabel(month: number, lang?: string): string {
  const isEn = (lang ?? "ne").slice(0, 2) === "en";
  return isEn ? BS_MONTH_NAMES[month - 1]! : BS_MONTHS_NE[month - 1]!;
}

/** Gregorian month name, mirroring {@link bsMonthLabel}. */
export function adMonthLabel(month: number, lang?: string): string {
  const isEn = (lang ?? "ne").slice(0, 2) === "en";
  return isEn ? AD_MONTH_NAMES[month - 1]! : AD_MONTH_NAMES_NE[month - 1]!;
}

const WEEKDAY_FULL_NE = [
  "आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार",
] as const

const WEEKDAY_FULL_EN = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
] as const

type ZonedParts = {
  year: number
  month: number
  day: number
  weekday: number
  hour: string
  minute: string
}

/** Civil date + clock in an IANA timezone (for BS conversion). */
export function getZonedParts(date: Date, timeZone?: string): ZonedParts {
  const parts = dateTimeFormat("en-US", {
    timeZone: timeZone ? validTimeZone(timeZone) : undefined,
    era: "short",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ""
  const weekdayIdx = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"))
  /* Before 1 CE `Intl` prints a positive year with a `BC` era beside it, so the
     digits alone name a date ten thousand years the wrong side of the epoch.
     The astronomical year is `1 − n`. */
  const era = get("era")
  const year = Number(get("year"))
  return {
    year: era && /^b/i.test(era) ? 1 - year : year,
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: weekdayIdx >= 0 ? weekdayIdx : 0,
    hour: get("hour"),
    minute: get("minute"),
  }
}

/** Long BS date label, e.g. असार १५, २०८३ or Ashadh 15, 2083. */
export function formatBsDateLong(
  date: Date,
  lang?: string,
  digits?: (v: string | number) => string,
): string {
  const bs = adToBS(date)
  const d = digits ?? String
  const isEn = (lang ?? "ne").slice(0, 2) === "en"
  if (isEn) {
    return `${BS_MONTH_NAMES[bs.month - 1]} ${bs.day}, ${bs.year}`
  }
  return `${BS_MONTHS_NE[bs.month - 1]} ${d(bs.day)}, ${d(bs.year)}`
}

/**
 * BS parts for a calendar-only AD date (`YYYY-MM-DD`), with no timezone in the
 * middle: the string is read as civil parts and converted straight through, so
 * the same day never lands on two different Vikram dates depending on where the
 * reader is sitting.
 */
export function bsFromCivilIso(iso: string): BikramSambatDate {
  return adToBS(new Date(parseAdDateOnly(iso)))
}

/** The AD day (`YYYY-MM-DD`) of a BS date: the inverse of {@link bsFromCivilIso}. */
export function bsToCivilIso(year: number, month: number, day: number): string {
  return toAdStr(bsToAD(year, month, day))
}

/** Index (0-11) of a BS month by its English name, either spelling of Baisakh; -1 when unknown. */
export function bsMonthIndexOf(name: string): number {
  const key = name.trim().toLowerCase().replace("baishakh", "baisakh")
  return BS_MONTH_NAMES.findIndex((m) => m.toLowerCase() === key)
}

function bsMonthName(month: number, isEn: boolean): string {
  return (isEn ? BS_MONTH_NAMES[month - 1] : BS_MONTHS_NE[month - 1]) ?? ""
}

/** Long BS label for a calendar-only AD date — {@link formatBsDateLong}, timezone-free. */
export function formatBsCivilIsoLong(
  iso: string,
  lang?: string,
  digits?: (v: string | number) => string,
): string {
  const bs = bsFromCivilIso(iso)
  const d = digits ?? String
  const isEn = (lang ?? "ne").slice(0, 2) === "en"
  return `${bsMonthName(bs.month, isEn)} ${d(bs.day)}, ${d(bs.year)}`
}

/**
 * BS label for a span between two calendar-only AD dates, collapsing whatever
 * the two ends share — साउन २९ – ३२, २०८३ inside one month, साउन २९ – भदौ ४,
 * २०८३ across months, both years spelled out only when the span crosses a
 * Vikram new year.
 */
export function formatBsCivilIsoRange(
  startIso: string,
  endIso: string,
  lang?: string,
  digits?: (v: string | number) => string,
): string {
  const a = bsFromCivilIso(startIso)
  const b = bsFromCivilIso(endIso)
  const d = digits ?? String
  const isEn = (lang ?? "ne").slice(0, 2) === "en"
  const startMonth = bsMonthName(a.month, isEn)
  const endMonth = bsMonthName(b.month, isEn)
  if (a.year !== b.year) {
    return `${startMonth} ${d(a.day)}, ${d(a.year)} – ${endMonth} ${d(b.day)}, ${d(b.year)}`
  }
  if (a.month !== b.month) {
    return `${startMonth} ${d(a.day)} – ${endMonth} ${d(b.day)}, ${d(a.year)}`
  }
  return `${startMonth} ${d(a.day)} – ${d(b.day)}, ${d(a.year)}`
}

/**
 * Zoned instant as BS calendar date + weekday + clock.
 * e.g. असार ४, २०७६, सोमबार ०६:३७
 */
export function formatZonedBsMoment(
  date: Date,
  options?: {
    lang?: string
    timeZone?: string
    digits?: (v: string | number) => string
  },
): string {
  const { lang = "ne", timeZone, digits = String } = options ?? {}
  const z = getZonedParts(date, timeZone)
  const bs = adToBsOrNull(civilDayOf(z))
  if (!bs) return formatZonedAdMoment(date, options)
  const time = `${z.hour}:${z.minute}`
  const isEn = lang.slice(0, 2) === "en"

  if (isEn) {
    const monthEn = BS_MONTH_NAMES[bs.month - 1]
    const weekdayEn = WEEKDAY_FULL_EN[z.weekday] ?? ""
    return `${monthEn} ${bs.day}, ${bs.year}, ${weekdayEn} at ${time}`
  }
  const monthNe = BS_MONTHS_NE[bs.month - 1]
  const weekdayNe = WEEKDAY_FULL_NE[z.weekday] ?? ""
  return `${monthNe} ${digits(bs.day)}, ${digits(bs.year)}, ${weekdayNe} ${digits(time)}`
}

/**
 * Zoned instant as AD (Gregorian) calendar date + weekday + clock — the
 * counterpart to {@link formatZonedBsMoment} for readers who turned the AD
 * calendar on (the language does not decide the calendar).
 * e.g. December 13, 2019, Friday at 22:29
 */
export function formatZonedAdMoment(
  date: Date,
  options?: {
    lang?: string
    timeZone?: string
    digits?: (v: string | number) => string
  },
): string {
  const { lang = "ne", timeZone, digits = String } = options ?? {}
  const z = getZonedParts(date, timeZone)
  const time = `${z.hour}:${z.minute}`
  const isEn = lang.slice(0, 2) === "en"

  if (isEn) {
    const monthEn = AD_MONTH_NAMES[z.month - 1]
    const weekdayEn = WEEKDAY_FULL_EN[z.weekday] ?? ""
    return `${monthEn} ${z.day}, ${z.year}, ${weekdayEn} at ${time}`
  }
  const monthNe = AD_MONTH_NAMES_NE[z.month - 1]
  const weekdayNe = WEEKDAY_FULL_NE[z.weekday] ?? ""
  return `${monthNe} ${digits(z.day)}, ${digits(z.year)}, ${weekdayNe} ${digits(time)}`
}

export function todayAdString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Devanagari digits, always (the BS labels below are Nepali text). */
function devanagariDigits(value: string | number): string {
  const map: Record<string, string> = {
    "0": "०", "1": "१", "2": "२", "3": "३", "4": "४",
    "5": "५", "6": "६", "7": "७", "8": "८", "9": "९",
  };
  return String(value).replace(/[0-9]/g, (d) => map[d] ?? d);
}

export function formatDigits(value: string | number, lang: "ne" | "en"): string {
  return lang === "ne" ? devanagariDigits(value) : String(value);
}


/**
 * Dasha period boundary — in the reader's calendar system (BS by default, AD when
 * AD is on), named in the UI language. The language never picks the calendar.
 * Uses the chart place timezone so begin/end match the web kundali dasha view.
 */
export function formatDashaInstant(
  date: Date,
  lang: "ne" | "en",
  timeZone?: string,
  calendar: "bs" | "ad" = "bs",
): string {
  if (Number.isNaN(date.getTime())) return "";
  const z = getZonedParts(date, timeZone);
  const bs = calendar === "bs" ? adToBsOrNull(civilDayOf(z)) : null;
  if (!bs) {
    if (lang === "en") return `${AD_MONTHS_SHORT[z.month - 1]} ${z.day}, ${z.year}`;
    return `${AD_MONTH_NAMES_NE[z.month - 1]} ${devanagariDigits(z.day)}, ${devanagariDigits(z.year)}`;
  }
  if (lang === "en") return `${BS_MONTH_NAMES[bs.month - 1]} ${bs.day}, ${bs.year}`;
  return `${BS_MONTHS_NE[bs.month - 1]} ${devanagariDigits(bs.day)}, ${devanagariDigits(bs.year)}`;
}


/** Dasha begin/end line — in the calendar system chosen (BS by default), named in `lang`. */
export function formatDashaMoment(
  date: Date,
  lang: "ne" | "en",
  timeZone?: string,
  digits?: (v: string | number) => string,
  calendar: "bs" | "ad" = "bs",
): string {
  if (calendar === "ad") return formatZonedAdMoment(date, { lang, timeZone, digits });
  return formatZonedBsMoment(date, { lang, timeZone, digits });
}
