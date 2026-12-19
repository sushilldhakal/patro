import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { illustration, mobileRoles } from "@vedic-patro/design-tokens";
import { stripToneFill } from "@vedic-patro/design-tokens/classes/strip-tones";
import { weatherClasses as wc } from "@vedic-patro/design-tokens/classes/weather-classes";
import { formatBsDate } from "@vedic-patro/domain/calendar/bs-date-format";
import { formatClockNepali } from "@vedic-patro/domain/panchanga/panchanga-format";
import {
  bandDetail,
  bandLength,
  buildStripRows,
  DAY_W,
  GHATI_W,
  HOUR_ROW_H,
  LANE_H,
  nameSize,
  REACH_MAX,
  STICKY_MIN_W,
  stripHourLabel,
  stripDayData,
  stripNightBands,
  stripNow,
  stripSkyEvents,
  type Band,
  type BandDetail,
  type StripDay,
  type StripMode,
  type StripReadyDay,
  type Tone,
} from "@vedic-patro/read-models/panchanga/day-strip";
import { formatPakshaLabel } from "@vedic-patro/read-models/panchanga/panchanga-format";
import { FactIcon } from "@vedic-patro/ui/kit/weather";
import { Sheet } from "@vedic-patro/ui";
import { useLocale } from "@vedic-patro/i18n/react";

const INK: Partial<Record<Tone, string>> = { good: "var(--color-success)", bad: "var(--color-danger)" };
const ink = (tone: Tone) => INK[tone] ?? "var(--foreground)";
const textWidth = (text: string, size: number) => text.length * size * 0.7 + 6;

/**
 * A band's name (and end time when it fits). In a long band it is centred while the whole band is on
 * screen and, when the band runs past an edge, stays at that edge inside its own band (CSS sticky, so it
 * moves with the scroll itself, never a frame behind) until the band's end pushes it off.
 */
function BandName({ band, height, lang }: { band: Band; height: number; lang: string }) {
  const size = nameSize(lang);
  const width = band.w - 4;
  const nameW = textWidth(band.name, size);
  const time =
    band.time && nameW + textWidth(band.time, size - 1) <= width ? band.time : band.clock && nameW + textWidth(band.clock, size - 1) <= width ? band.clock : undefined;
  const label = (
    <span className="whitespace-nowrap font-semibold" style={{ color: ink(band.tone), fontSize: size, lineHeight: `${height}px` }}>
      {band.name}
      {time ? <span className="font-normal opacity-70" style={{ fontSize: band.compact ? size - 3 : size - 1 }}>{`  ${time}`}</span> : null}
    </span>
  );
  const sticky = band.w >= STICKY_MIN_W;
  return (
    // overflow-clip, not hidden: hidden would make the band its own scroll container and the sticky name would stop following the strip.
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-clip px-1">
      <span style={sticky ? { position: "sticky", left: 8, right: 8 } : undefined}>{label}</span>
    </div>
  );
}

/**
 * The daily panchanga as a table that slides sideways, like the weather page's hourly table: each
 * row's name on a line of its own (held at the left), several days end to end, a line where each
 * day (sunrise) begins, its name held at the top left until the next day's pushes it off.
 */
export function PanchangaDayStrip({ days, browsedAd, todayAd, nowMin, isDark = false, mode = "Day-Night" }: { days: StripDay[]; browsedAd: string; todayAd: string; nowMin?: number; isDark?: boolean; mode?: StripMode }) {
  const { lang, digits, t } = useLocale();
  const scroller = useRef<HTMLDivElement>(null);
  const opened = useRef<string | null>(null);

  const ready = useMemo(() => {
    const out: StripReadyDay[] = [];
    for (const day of days) {
      const data = stripDayData(day, mode);
      if (!data) break;
      out.push({ day, data });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits, mode, days[0]?.p, days[1]?.p, days[2]?.p, days[0]?.civil, days[1]?.civil, days[2]?.civil]);
  const [picked, setPicked] = useState<Band | null>(null);
  const rows = useMemo(
    () =>
      buildStripRows(
        ready.map((r) => r.data),
        ready.map((r) => (r.day.p ? formatPakshaLabel(r.day.p, lang) : undefined)),
        lang,
        digits,
        (time: string) => t("now_hero.until", { time }),
      ),
    [ready, lang, digits, t],
  );
  const now = stripNow(ready, todayAd, nowMin);
  const browsedIdx = Math.max(0, ready.findIndex((r) => r.day.dateAd === browsedAd));
  const firstDay = ready[0]?.day.dateAd ?? null;
  // Like the weather table opening at "Now": today opens at the current hour, any other day at its sunrise.
  const openAt = now ? Math.max(0, now.x - 70) : browsedIdx * DAY_W;
  // Today waits for the live time to place itself before opening there.
  const waiting = browsedAd === todayAd && now == null && nowMin != null && ready.length < 2;
  useEffect(() => {
    if (!firstDay || !scroller.current || opened.current === firstDay || waiting) return;
    opened.current = firstDay;
    scroller.current.scrollLeft = openAt;
  });

  if (ready.length === 0) return <div className="my-3 h-[320px] rounded-lg bg-muted/40" />;

  const width = ready.length * DAY_W;
  const fill = (tone: Tone, alt?: boolean) => stripToneFill(tone, alt, isDark, mobileRoles(isDark ? "dark" : "light").foreground);
  const dayName = (r: StripReadyDay, i: number) => {
    const weekday = lang === "en" ? r.data.weekdayEn : r.data.weekdayNe;
    const date = r.day.p?.bs_date ? formatBsDate(r.day.p.bs_date, lang, digits) : r.day.dateAd;
    const today = now?.day === i ? `${t("today")} · ` : "";
    return `${today}${weekday} · ${date}`;
  };

  return (
    <div className="rounded-2xl border border-border bg-card">
      <div ref={scroller} className="overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
        <div className="relative" style={{ width }}>
          {ready.map((r, di) =>
            stripNightBands(r.data).map(([from, to]) => (
              <div
                key={`night-${di}-${from}`}
                className="pointer-events-none absolute inset-y-0 bg-foreground/[0.04]"
                style={{ left: di * DAY_W + from * GHATI_W, width: (to - from) * GHATI_W }}
              />
            )),
          )}
          {now ? <div className="pointer-events-none absolute inset-y-0 w-0.5" style={{ left: now.x, backgroundColor: "var(--color-danger)" }} /> : null}
          {ready.slice(1).map((r, i) => (
            <div key={`line-${r.day.dateAd}`} className={`pointer-events-none ${wc.dayLine}`} style={{ left: (i + 1) * DAY_W - 1 }} />
          ))}
          {ready.map((r, di) =>
            r.data.civilHourTicks.map(({ hour, g }) => (
              <div key={`grid-${di}-${hour}-${g}`} className="pointer-events-none absolute inset-y-0 w-px bg-foreground/[0.12]" style={{ left: di * DAY_W + g * GHATI_W }} />
            )),
          )}

          {/* Each day's name, held at the left through that day and pushed off by the next. */}
          <div className="flex">
            {ready.map((r, i) => (
              <div key={r.day.dateAd} style={{ width: DAY_W }} className={wc.dayHead}>
                <span className={`sticky left-2 inline-block bg-card pr-2 ${wc.dayHeadText}`}>{dayName(r, i)}</span>
              </div>
            ))}
          </div>

          {/* Clock hours, and when the sun and moon rise and set. */}
          <div className="relative border-t border-border" style={{ height: HOUR_ROW_H }}>
            {ready.map((r, di) => (
              <Fragment key={`hours-${di}`}>
                {r.data.civilHourTicks.map(({ hour, g }) => (
                  <span key={`${di}-${hour}-${g}`} className="absolute top-0.5 text-xs text-foreground" style={{ left: di * DAY_W + g * GHATI_W + 3 }}>
                    {stripHourLabel(hour, digits)}
                  </span>
                ))}
                {stripSkyEvents(r.data).map((ev) => (
                  <span key={`${di}-${ev.key}`} className="absolute top-5 inline-flex items-center gap-px" style={{ left: Math.max(2, di * DAY_W + ev.g * GHATI_W - 8) }}>
                    <FactIcon icon={{ kind: "icon", name: ev.icon }} size={18} />
                    <span className="font-semibold" style={{ fontSize: 11 /* design-ok */, color: ev.sun ? illustration.orange53b : "var(--muted-foreground)" }}>
                      {formatClockNepali(ev.label, lang) ?? digits(ev.label)}
                    </span>
                  </span>
                ))}
              </Fragment>
            ))}
          </div>

          {rows.map((row) => (
            <Fragment key={row.key}>
              {/* Over the hour lines and the day line, on the card colour so they pass behind it. */}
              <div className="relative z-[1] flex border-y border-border bg-card" style={row.labelSpans ? { height: 20 } : undefined}>
                {row.labelSpans?.map((sp) => (
                  <div key={sp.x} style={{ position: "absolute", left: sp.x, width: sp.w }} className="px-3">
                    <span className="sticky left-3 inline-block bg-card pr-2 font-semibold text-muted-foreground" style={{ fontSize: 11 /* design-ok */, lineHeight: "18px", minWidth: Math.max(...row.labelSpans!.map((x) => textWidth(x.text, 11))) }}>{sp.text}</span>
                  </div>
                ))}
                {(row.labelSpans ? [] : (row.dayLabels ?? [row.label])).map((label, di) => (
                  <div key={di} style={{ width: row.dayLabels ? DAY_W : "100%" }} className="shrink-0 px-3">
                    <span className="sticky left-3 font-semibold text-muted-foreground" style={{ fontSize: 11 /* design-ok */, lineHeight: "18px" }}>{label}</span>
                  </div>
                ))}
              </div>
              <div className="relative" style={{ height: row.height + 6 }}>
                {row.bands.map((b) => {
                  const h = b.h ?? (b.lane != null ? LANE_H - 2 : row.height);
                  const top = b.top ?? 3 + (b.lane ?? 0) * LANE_H;
                  // A window too short for its name: the name runs on beside it in the row (its lane is kept clear).
                  const runsOn = b.lane != null && b.w < (b.reach ?? 0);
                  return (
                    <Fragment key={b.key}>
                      <button type="button" aria-label={[b.name, b.time ?? b.clock].filter(Boolean).join(" ")} className="absolute cursor-pointer border-0 p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary" onClick={() => setPicked(b)} style={{ borderRadius: 5 /* design-ok */, left: b.x + 1, top, width: Math.max(0, b.w - 2), height: h, backgroundColor: fill(b.tone, b.alt) }}>
                        {!runsOn && b.w > 16 ? <BandName band={b} height={h} lang={lang} /> : null}
                      </button>
                      {b.changeover ? (
                        <div className="pointer-events-none absolute rounded-sm bg-foreground/55" style={{ left: b.x - 1, top: top - 2, width: 2.5, height: h + 4 }} />
                      ) : null}
                      {runsOn ? (
                        <span
                          className="absolute truncate font-semibold"
                          style={{ left: b.x + 5, top, width: REACH_MAX, height: h, lineHeight: `${h}px`, color: ink(b.tone), fontSize: nameSize(lang) - 1 }}
                        >
                          {b.name}
                        </span>
                      ) : null}
                    </Fragment>
                  );
                })}
              </div>
            </Fragment>
          ))}
        </div>
      </div>
      <Sheet open={picked != null} onClose={() => setPicked(null)} title={picked?.row?.label ?? picked?.title ?? ""} closeLabel={t("common.close")} maxHeightPercent={70}>
        {picked ? <BandInfo d={bandDetail(picked, ready.map((r) => r.day), lang)} /> : null}
      </Sheet>
    </div>
  );
}

/** A tapped band: its full name and शुभ/अशुभ, when it starts and ends, how long it lasts, and what it is. */
function BandInfo({ d }: { d: BandDetail }) {
  const { t, digits } = useLocale();
  const good = d.tone === "good";
  const edge = (label: string, e: BandDetail["start"], missing: string) => (
    <div className={`flex flex-col ${wc.bandEdge}`}>
      <span className={wc.bandEdgeLabel}>{label}</span>
      <span className={wc.bandEdgeClock}>{e?.clock ?? "—"}</span>
      <span className={wc.bandEdgeDate}>{e ? e.date : missing}</span>
    </div>
  );
  return (
    <div className={`flex flex-col ${wc.bandSheet}`}>
      <div className={`flex ${wc.bandHead}`}>
        <span className={wc.bandName}>{d.lord ? t("panchanga.day_cycle.hora_of", { name: d.lord }) : d.name}</span>
        {d.tone ? (
          <span className={`${wc.bandPill} ${good ? wc.bandPillGood : wc.bandPillBad} ${wc.bandPillText} ${good ? wc.bandPillTextGood : wc.bandPillTextBad}`}>
            {t(good ? "panchanga.day_cycle.good" : "panchanga.day_cycle.bad")}
          </span>
        ) : null}
      </div>
      <div className={`flex ${wc.bandTimes}`}>
        {edge(t("panchanga.day_cycle.starts"), d.start, t("panchanga.day_cycle.before_view"))}
        <div className={wc.bandEdgeDivider} />
        {edge(t("panchanga.day_cycle.ends"), d.end, t("panchanga.day_cycle.after_view"))}
      </div>
      {d.minutes != null ? <span className={wc.bandLasts}>{`${t("panchanga.day_cycle.lasts")} · ${bandLength(d.minutes, t, digits)}`}</span> : null}
      {d.about.length ? (
        <div className={`flex flex-col ${wc.bandAbout}`}>
          {d.about.map((k) => <p key={k} className={`m-0 ${wc.bandAboutText}`}>{t(k)}</p>)}
        </div>
      ) : null}
    </div>
  );
}
