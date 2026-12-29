/**
 * The sankranti page's lesson widgets. Every one reads the shared sim clock
 * (`simRef.current.timeMs`) and the page state (system, selected sankranti)
 * and computes from @vedic-patro/domain/learn/sankranti-lab — so the 3D view,
 * the annual timeline and every table show the same instant and the same
 * numbers. Writes go back to the same refs.
 */
import type { ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { BS_MONTHS_NE, BS_MONTH_NAMES } from "@vedic-patro/domain/calendar/bs-calendar";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import {
  DAY,
  SANK_SYSTEMS,
  monthOpening,
  nepalTzMin,
  officialMonthStart,
  pairGap,
  sankrantiYear,
  seasonPoints,
  siderealSun,
  sunState,
  wrap360,
  type SankSystem,
} from "@vedic-patro/domain/learn/sankranti-lab";
import { SANKRANTI_NAMES, SANK_UI as U, SEASON_CONTEXT, SOLAR_MONTHS, SYSTEM_NAMES, SYSTEM_NOTES } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import type { Digits, Pick } from "../celestial-sphere/CelestialSphereBody";
import { Read } from "../celestial-sphere/CelestialSphereBody";
import { localParts, usePoll } from "../celestial-sphere/use-sphere";
import { SANK_COLORS as C } from "@vedic-patro/ui/sphere3d/sim/sank-sim";
import { bsMonthName, fmtDay, fmtDays, fmtDur, fmtNpt, fmtUtc, rashiLabel, safe, solarYearOf, useSnap, yearLabel, type SimRef, type SkRef } from "@vedic-patro/ui/sphere3d/sim/sank-format";

type Base = { pick: Pick; digits: Digits; ne: boolean };

const ErrorNote = ({ pick }: { pick: Pick }) => <p className={S.readLabel}>⚠ {pick(U.calcError)}</p>;

/* ── Controls ──────────────────────────────────────────────────────── */

export function SystemPick({ value, onPick, pick }: { value: SankSystem; onPick: (s: SankSystem) => void; pick: Pick }) {
  return (
    <div>
      <label className={S.field}>
        {pick(U.system)}
        <select value={value} onChange={(e) => onPick(e.target.value as SankSystem)} className={S.input}>
          {SANK_SYSTEMS.map((m) => (
            <option key={m} value={m}>
              {pick(SYSTEM_NAMES[m])}
            </option>
          ))}
        </select>
      </label>
      <p className={cn(S.readLabel, "mt-1")}>{pick(SYSTEM_NOTES[value])}</p>
    </div>
  );
}

/** Date and time on Nepal's clock, play/pause and "now"; the BS date beside the native picker. */
export function WhenControls({ simRef, playing, onPlay, onChange, pick, digits, ne }: Base & { simRef: SimRef; playing: boolean; onPlay: () => void; onChange: () => void }) {
  const ms = usePoll(() => Math.floor(simRef.current.timeMs / 60000) * 60000);
  const tz = nepalTzMin(ms);
  const { date, time } = localParts(ms, tz);
  const write = (d: string, t: string) => {
    const v = Date.parse(`${d}T${t}:00Z`);
    if (!Number.isFinite(v)) return;
    simRef.current.timeMs = v - tz * 60000;
    onChange();
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        <label className={S.field}>
          {pick(U.date)}
          <input type="date" value={date} onChange={(e) => write(e.target.value, time)} className={S.input} />
        </label>
        <label className={S.field}>
          {pick(U.time)}
          <input type="time" value={time} onChange={(e) => write(date, e.target.value)} className={S.input} />
        </label>
        <button type="button" className={cn(S.chip, playing ? S.chipOn : S.chipOff)} onClick={onPlay} aria-pressed={playing}>
          {pick(playing ? U.pause : U.play)}
        </button>
        <button
          type="button"
          className={cn(S.chip, S.chipOff)}
          onClick={() => {
            simRef.current.timeMs = Date.now();
            onChange();
          }}
        >
          {pick(U.now)}
        </button>
      </div>
      {ne ? <p className={S.readLabel}>{fmtNpt(ms, ne, digits)}</p> : null}
    </div>
  );
}

/** A year stepper that moves the shared clock to the same event in another year. */
export function YearStep({ year, onYear, pick, digits, ne }: Base & { year: number; onYear: (y: number) => void }) {
  const clamp = (y: number) => Math.min(2999, Math.max(1001, Math.round(y)));
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className={S.field}>
        {pick(U.year)}
        <input type="number" min={1001} max={2999} value={year} onChange={(e) => Number.isFinite(e.target.valueAsNumber) && onYear(clamp(e.target.valueAsNumber))} className={cn(S.input, "w-28")} />
      </label>
      {[-1, 1].map((d) => (
        <button key={d} type="button" className={cn(S.chip, S.chipOff)} onClick={() => onYear(clamp(year + d))} aria-label={d < 0 ? "−1" : "+1"}>
          {d < 0 ? "−" : "+"}{digits(1)}
        </button>
      ))}
      <span className={S.readLabel}>{yearLabel(year, ne, digits)}</span>
    </div>
  );
}

/* ── Lesson 1: the angular ruler ───────────────────────────────────── */

export function AngularRuler({ simRef, sk, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef }) {
  const snap = useSnap(simRef, sk);
  const st = safe(() => sunState(snap.ms, snap.sys));
  if (!st) return <ErrorNote pick={pick} />;
  const speed = wrap360(siderealSun(snap.ms + DAY / 4, snap.sys) - siderealSun(snap.ms - DAY / 4, snap.sys)) * 2;
  const x = (st.degInRashi / 30) * 100;
  return (
    <div className="space-y-3">
      <div className={S.readLabel}>{pick(U.rulerTitle)}</div>
      <svg viewBox="0 0 320 64" className="w-full" role="img" aria-label={`${pick(U.sunSid)} ${digits(formatDms(st.sidereal, false))}`}>
        <rect x="10" y="22" width="300" height="12" rx="6" fill={C.sid} opacity="0.18" />
        <rect x="10" y="22" width={(300 * x) / 100} height="12" rx="6" fill={C.sid} opacity="0.75" />
        {Array.from({ length: 31 }, (_, d) => (
          <line key={d} x1={10 + d * 10} x2={10 + d * 10} y1={d % 5 === 0 ? 16 : 19} y2={22} stroke="currentColor" strokeOpacity={d % 5 === 0 ? 0.6 : 0.3} />
        ))}
        <circle cx={10 + (300 * x) / 100} cy="28" r="7" fill={C.sun} />
        <text x="10" y="52" fontSize="10" fill="currentColor" opacity="0.8">
          {digits(st.rashi * 30)}° · {rashiLabel(st.rashi, pick)}
        </text>
        <text x="310" y="52" fontSize="10" fill="currentColor" opacity="0.8" textAnchor="end">
          {digits(st.nextBoundary)}° · {rashiLabel((st.rashi + 1) % 12, pick)}
        </text>
      </svg>
      <div className={S.readGrid}>
        <Read label={pick(U.sunSid)} value={digits(formatDms(st.sidereal, false))} />
        <Read label={pick(U.rashi)} value={`${rashiLabel(st.rashi, pick)} ${digits(formatDms(st.degInRashi, false))}`} />
        <Read label={pick(U.nextBoundary)} value={`${digits(st.nextBoundary)}° · ${pick(SANKRANTI_NAMES[(st.rashi + 1) % 12]!)}`} />
        <Read label={pick(U.arcLeft)} value={digits(formatDms(st.toNextDeg, false))} />
        <Read label={pick(U.timeLeft)} value={fmtDur(st.endMs - snap.ms, pick, digits)} />
        <Read label={pick(U.nextAt)} value={fmtNpt(st.endMs, ne, digits)} />
      </div>
      <p className={S.readLabel}>
        {pick(U.rootNote)} {digits(speed.toFixed(4))}
        {pick(U.degPerDay)}
      </p>
    </div>
  );
}

/* ── Lesson 2: the twelve, one selected ────────────────────────────── */

export function SankrantiChips({ value, onPick, pick }: { value: number; onPick: (k: number) => void; pick: Pick }) {
  return (
    <div>
      <div className={S.readLabel}>{pick(U.pickSankranti)}</div>
      <div className={cn(S.chips, "mt-1.5")}>
        {SANKRANTI_NAMES.map((n, k) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)} className={cn(S.chip, value === k ? S.chipOn : S.chipOff)}>
            {RASHIS[k]!.glyph} {pick(n)}
          </button>
        ))}
      </div>
    </div>
  );
}

const RULE_TEXT = { civilDay: U.ruleCivil, karkaBeforeSunrise: U.ruleKarka, makaraAfterSunset: U.ruleMakara } as const;

/** One sankranti of the solar year in view: the instant, its two clocks, the day it is given, and the month it opens. */
export function SankrantiInfo({ simRef, sk, onJump, extra, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef; onJump: (ms: number) => void; extra?: ReactNode }) {
  const snap = useSnap(simRef, sk);
  const data = safe(() => {
    const year = solarYearOf(snap.ms, snap.sys);
    const s = sankrantiYear(year, snap.sys)[snap.rashi]!;
    return { year, s, open: monthOpening(s.rashi, s.ms), official: officialMonthStart(year, s.rashi) };
  });
  if (!data) return <ErrorNote pick={pick} />;
  const { year, s, open, official } = data;
  const same = official && official.getTime() === open.openingDay.getTime();
  return (
    <div className="space-y-3">
      <div className={S.readGrid}>
        <Read label={pick(U.year)} value={yearLabel(year, ne, digits)} />
        <Read label={pick(U.system)} value={pick(SYSTEM_NAMES[snap.sys])} />
        <Read label={pick(U.ingressLon)} value={`${pick(U.nirayana)} ${digits(s.rashi * 30)}°00′00″ · ${pick(U.sayana)} ${digits(formatDms(s.tropical, false))}`} />
        <Read label={pick(U.instantUtc)} value={fmtUtc(s.ms, ne, digits)} />
        <Read label={pick(U.instantNpt)} value={fmtNpt(s.ms, ne, digits)} />
        <Read label={pick(U.opensMonth)} value={`${pick(SOLAR_MONTHS[s.rashi]!)} → ${bsMonthName(s.rashi, ne)}`} />
        <Read label={pick(U.monthLength)} value={fmtDur(s.monthMs, pick, digits)} />
        <Read label={pick(U.bsDay)} value={open.bs ? `${digits(open.bs.year)} ${(ne ? BS_MONTHS_NE : BS_MONTH_NAMES)[open.bs.month - 1]} ${digits(open.bs.day)}` : "—"} />
        <Read label={pick(U.bsOfficial)} value={official ? `${fmtDay(official, ne, digits)}` : "—"} />
      </div>
      <p className={S.readLabel}>{pick(RULE_TEXT[open.rule])}</p>
      <p className={S.readLabel}>{official ? (same ? `✓ ${pick(U.matches)}` : `≠ ${pick(U.differs)}`) : pick(U.noTable)}</p>
      {extra}
      <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => onJump(s.ms)}>
        {pick(U.jump)}
      </button>
    </div>
  );
}

/** Lesson 2 (महिनाको आधार): the twelve consecutive ingresses and each month's length. */
export function MonthTimeline({ simRef, sk, onPick, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef; onPick: (k: number) => void }) {
  const snap = useSnap(simRef, sk);
  const data = safe(() => {
    const year = solarYearOf(snap.ms, snap.sys);
    return { year, list: sankrantiYear(year, snap.sys) };
  });
  if (!data) return <ErrorNote pick={pick} />;
  const { list } = data;
  const min = Math.min(...list.map((s) => s.monthMs));
  const max = Math.max(...list.map((s) => s.monthMs));
  const total = list.reduce((a, s) => a + s.monthMs, 0);
  return (
    <div className="space-y-2">
      <div className={S.readLabel}>{pick(U.monthsTitle)}</div>
      <div className="overflow-x-auto">
        <table className={S.table}>
          <thead>
            <tr>
              <th>{pick(U.month)}</th>
              <th>{pick(U.instantNpt)}</th>
              <th>{pick(U.monthLength)}</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => {
              const w = 30 + ((s.monthMs - min) / Math.max(1, max - min)) * 70;
              return (
                <tr key={s.rashi} className={cn("cursor-pointer", s.rashi === snap.rashi && "bg-[var(--tm-amber)]/10")} onClick={() => onPick(s.rashi)}>
                  <td className="whitespace-nowrap font-medium text-[var(--tm-ink)]">{rashiLabel(s.rashi, pick)}</td>
                  <td className="whitespace-nowrap tabular-nums">{fmtNpt(s.ms, ne, digits)}</td>
                  <td className="min-w-[10rem]">
                    <div className="tabular-nums">{fmtDur(s.monthMs, pick, digits)}</div>
                    <div className="mt-1 h-1.5 rounded-full" style={{ width: `${w}%`, background: C.sid, opacity: 0.7 }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className={S.readLabel}>
        {pick(U.total)}: {fmtDur(total, pick, digits)} ({digits((total / DAY).toFixed(4))} {pick(U.days)})
      </p>
      <p className={S.readLabel}>{pick(U.monthsNote)}</p>
    </div>
  );
}

/* ── Lesson 4: the instant and the day ─────────────────────────────── */

export function DayTimeline({ simRef, sk, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef }) {
  const snap = useSnap(simRef, sk);
  const data = safe(() => {
    const year = solarYearOf(snap.ms, snap.sys);
    const s = sankrantiYear(year, snap.sys)[snap.rashi]!;
    return { s, open: monthOpening(s.rashi, s.ms) };
  });
  if (!data) return <ErrorNote pick={pick} />;
  const { s, open } = data;
  const t = open.timeline;
  const pos = (ms: number) => 10 + ((ms - t.midnightMs) / DAY) * 300;
  const tz = t.tzMin;
  const hm = (ms: number) => digits(localParts(ms, tz).time);
  const marks: { ms: number | null; label: string; color: string; y: number }[] = [
    { ms: t.midnightMs, label: pick(U.midnight), color: "currentColor", y: 58 },
    { ms: t.sunriseMs, label: pick(U.sunrise), color: C.sun, y: 58 },
    { ms: t.sunsetMs, label: pick(U.sunset), color: C.arc, y: 58 },
    { ms: t.nextMidnightMs, label: pick(U.nextMidnight), color: "currentColor", y: 58 },
  ];
  return (
    <div className="space-y-3">
      <div className={S.readLabel}>
        {pick(SANKRANTI_NAMES[s.rashi]!)} · {fmtDay(t.civilDay, ne, digits)}
      </div>
      <svg viewBox="0 0 320 80" className="w-full" role="img" aria-label={`${pick(U.instant)} ${hm(s.ms)}`}>
        <rect x="10" y="26" width="300" height="10" rx="5" fill="currentColor" opacity="0.12" />
        {t.sunriseMs !== null && t.sunsetMs !== null ? <rect x={pos(t.sunriseMs)} y="26" width={pos(t.sunsetMs) - pos(t.sunriseMs)} height="10" fill={C.sun} opacity="0.35" /> : null}
        {marks.map((m, i) =>
          m.ms === null ? null : (
            <g key={i}>
              <line x1={pos(m.ms)} x2={pos(m.ms)} y1="22" y2="40" stroke={m.color} strokeWidth="1.5" />
              <text x={pos(m.ms)} y={i % 2 ? 54 : 66} fontSize="8.5" textAnchor={i === 0 ? "start" : i === 3 ? "end" : "middle"} fill="currentColor" opacity="0.85">
                {m.label} {hm(m.ms)}
              </text>
            </g>
          ),
        )}
        <line x1={pos(s.ms)} x2={pos(s.ms)} y1="10" y2="40" stroke={C.sid} strokeWidth="2.5" />
        <circle cx={pos(s.ms)} cy="10" r="4" fill={C.sid} />
        <text x={Math.min(300, Math.max(20, pos(s.ms)))} y="8" dx="8" fontSize="9" fill={C.sid} fontWeight="600" textAnchor={pos(s.ms) > 220 ? "end" : "start"}>
          {pick(U.instant)} {hm(s.ms)}
        </text>
      </svg>
      {t.sunriseMs === null || t.sunsetMs === null ? <p className={S.readLabel}>{pick(U.noRise)}</p> : null}
      <div className={S.readGrid}>
        <Read label={pick(U.instantNpt)} value={fmtNpt(s.ms, ne, digits)} />
        <Read label={pick(U.event)} value={pick(t.phase === "beforeSunrise" ? U.beforeSunrise : t.phase === "afterSunset" ? U.afterSunset : U.daytime)} />
        <Read label={pick(U.bsDay)} value={fmtDay(open.openingDay, ne, digits)} />
      </div>
      <p className={S.readLabel}>{pick(RULE_TEXT[open.rule])}</p>
      <p className={S.readLabel}>{pick(U.ruleNote)}</p>
    </div>
  );
}

/* ── Lessons 5, 6, 10: a tropical event against its sidereal partner ─ */

const PAIR_NAMES = { 0: [U.equinox, 0], 90: [U.juneSolstice, 3], 270: [U.decSolstice, 9] } as const;

export function PairCompare({ lon, simRef, sk, onYear, pick, digits, ne }: Base & { lon: 0 | 90 | 270; simRef: SimRef; sk: SkRef; onYear: (y: number) => void }) {
  const snap = useSnap(simRef, sk);
  const data = safe(() => {
    const year = solarYearOf(snap.ms, snap.sys);
    return { year, p: pairGap(year, lon, snap.sys) };
  });
  if (!data) return <ErrorNote pick={pick} />;
  const { year, p } = data;
  const [evName, rashi] = PAIR_NAMES[lon];
  const sidAtTrop = siderealSun(p.tropicalMs, snap.sys);
  return (
    <div className="space-y-3">
      <YearStep year={year} onYear={onYear} pick={pick} digits={digits} ne={ne} />
      <div className={S.readGrid}>
        <Read label={pick(evName)} value={fmtNpt(p.tropicalMs, ne, digits)} />
        <Read label={pick(SANKRANTI_NAMES[rashi]!)} value={fmtNpt(p.siderealMs, ne, digits)} />
        <Read label={pick(U.gap)} value={fmtDays(p.gapDays, pick, digits)} />
        <Read label={`${pick(U.ayanamsha)} (${pick(SYSTEM_NAMES[snap.sys])})`} value={digits(formatDms(p.ayanamsha, false))} />
        <Read label={`${pick(evName)}: ${pick(U.tropicalLon)} / ${pick(U.siderealLon)}`} value={`${digits(lon)}° / ${digits(sidAtTrop.toFixed(2))}°`} />
        <Read label={`${pick(SANKRANTI_NAMES[rashi]!)}: ${pick(U.tropicalLon)} / ${pick(U.siderealLon)}`} value={`${digits(wrap360(lon + p.ayanamsha).toFixed(2))}° / ${digits(lon)}°`} />
        <Read label={pick(U.meanEstimate)} value={`≈ ${fmtDays(p.meanDays, pick, digits)}`} />
      </div>
      <p className={S.readLabel}>{pick(U.estimateNote)}</p>
    </div>
  );
}

/* ── Lesson 7: solar months and seasons (context only) ─────────────── */

export function SeasonStrip({ simRef, sk, pick, ne }: Omit<Base, "digits"> & { simRef: SimRef; sk: SkRef }) {
  const snap = useSnap(simRef, sk);
  const here = safe(() => sunState(snap.ms, snap.sys).rashi) ?? -1;
  return (
    <div className="space-y-2">
      <div className={S.readLabel}>{pick(U.seasonsTitle)}</div>
      <div className="overflow-x-auto">
        <table className={S.table}>
          <thead>
            <tr>
              <th>{pick(U.month)}</th>
              <th>{pick(U.bsMonth)}</th>
              <th>{pick(U.ritu)}</th>
              <th>{pick(U.weather)}</th>
            </tr>
          </thead>
          <tbody>
            {SEASON_CONTEXT.map((c, k) => (
              <tr key={k} className={cn(k === here && "bg-[var(--tm-amber)]/10")}>
                <td className="whitespace-nowrap font-medium text-[var(--tm-ink)]">{rashiLabel(k, pick)}</td>
                <td className="whitespace-nowrap">{bsMonthName(k, ne)}</td>
                <td className="whitespace-nowrap">{pick(c.ritu)}</td>
                <td>
                  <span className={S.wetDot} style={{ background: C.trop, opacity: [0.15, 0.5, 0.95][c.wet] }} aria-hidden />
                  {pick(c.weather)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={S.readLabel}>{pick(U.seasonsNote)}</p>
    </div>
  );
}

/* ── Lesson 8: four events, two rings ──────────────────────────────── */

export function FourEvents({ simRef, sk, onYear, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef; onYear: (y: number) => void }) {
  const snap = useSnap(simRef, sk);
  const data = safe(() => {
    const year = solarYearOf(snap.ms, snap.sys);
    return { year, june: pairGap(year, 90, snap.sys), dec: pairGap(year, 270, snap.sys) };
  });
  if (!data) return <ErrorNote pick={pick} />;
  const { year, june, dec } = data;
  const rows: [string, string, number, string][] = [
    [pick(U.juneSolstice), pick(U.defJune), june.tropicalMs, C.trop],
    [pick(SANKRANTI_NAMES[3]!), pick(U.defKarka), june.siderealMs, C.sid],
    [pick(U.decSolstice), pick(U.defDec), dec.tropicalMs, C.trop],
    [pick(SANKRANTI_NAMES[9]!), pick(U.defMakara), dec.siderealMs, C.sid],
  ];
  return (
    <div className="space-y-3">
      <YearStep year={year} onYear={onYear} pick={pick} digits={digits} ne={ne} />
      <div className="overflow-x-auto">
        <table className={S.table}>
          <thead>
            <tr>
              <th>{pick(U.event)}</th>
              <th>{pick(U.definition)}</th>
              <th>{pick(U.when)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([n, d, ms, color]) => (
              <tr key={n}>
                <td className="whitespace-nowrap font-medium" style={{ color }}>
                  {n}
                </td>
                <td>{d}</td>
                <td className="whitespace-nowrap tabular-nums">{fmtNpt(ms, ne, digits)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={S.readGrid}>
        <Read label={`${pick(U.juneSolstice)} → ${pick(SANKRANTI_NAMES[3]!)}`} value={fmtDays(june.gapDays, pick, digits)} />
        <Read label={`${pick(U.decSolstice)} → ${pick(SANKRANTI_NAMES[9]!)}`} value={fmtDays(dec.gapDays, pick, digits)} />
        <Read label={pick(U.ayanamsha)} value={digits(formatDms(june.ayanamsha, false))} />
      </div>
    </div>
  );
}

/* ── The annual timeline that ties the page together ───────────────── */

export type TimelineEvent = { kind: "sankranti"; rashi: number; ms: number } | { kind: "season"; index: 0 | 1 | 2 | 3; ms: number };

export function AnnualTimeline({ simRef, sk, onEvent, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef; onEvent: (e: TimelineEvent) => void }) {
  const snap = useSnap(simRef, sk);
  const data = safe(() => {
    const year = solarYearOf(snap.ms, snap.sys);
    const list = sankrantiYear(year, snap.sys);
    const start = list[0]!.ms;
    const end = start + list.reduce((a, s) => a + s.monthMs, 0);
    const sp = seasonPoints(year);
    const spNext = seasonPoints(year + 1);
    const seasons = ([sp.march, sp.june, sp.september, sp.december, spNext.march] as Date[]).map((d, i) => ({ index: (i % 4) as 0 | 1 | 2 | 3, ms: d.getTime() })).filter((e) => e.ms >= start && e.ms < end);
    return { year, list, start, end, seasons, st: sunState(snap.ms, snap.sys) };
  });
  if (!data) return <ErrorNote pick={pick} />;
  const { year, list, start, end, seasons, st } = data;
  const x = (ms: number) => 8 + ((ms - start) / (end - start)) * 304;
  const seasonName = [U.equinox, U.juneSolstice, U.septEquinox, U.decSolstice];
  return (
    <div className={cn(S.card, "mt-6")}>
      <div className={S.cardTitle}>
        {pick(U.timelineTitle)} · {yearLabel(year, ne, digits)}
      </div>
      <svg viewBox="0 0 320 70" className="mt-2 w-full select-none" role="group" aria-label={pick(U.timelineTitle)}>
        <line x1="8" x2="312" y1="34" y2="34" stroke={C.sid} strokeOpacity="0.5" strokeWidth="2" />
        {list.map((s) => (
          <g key={s.rashi} role="button" tabIndex={0} className="cursor-pointer focus:outline-none" onClick={() => onEvent({ kind: "sankranti", rashi: s.rashi, ms: s.ms })} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onEvent({ kind: "sankranti", rashi: s.rashi, ms: s.ms })} aria-label={`${pick(SANKRANTI_NAMES[s.rashi]!)} ${fmtNpt(s.ms, ne, digits)}`}>
            <rect x={x(s.ms) - 7} y="24" width="14" height="20" fill="transparent" />
            <line x1={x(s.ms)} x2={x(s.ms)} y1="27" y2="41" stroke={C.sid} strokeWidth={s.rashi === snap.rashi ? 3 : 1.5} />
            <text x={x(s.ms) + 0.5 * ((s.monthMs / (end - start)) * 304)} y="54" fontSize="9" textAnchor="middle" fill="currentColor" opacity={s.rashi === st.rashi ? 1 : 0.6}>
              {RASHIS[s.rashi]!.glyph}
            </text>
          </g>
        ))}
        {seasons.map((e) => (
          <g key={e.ms} role="button" tabIndex={0} className="cursor-pointer focus:outline-none" onClick={() => onEvent({ kind: "season", index: e.index, ms: e.ms })} onKeyDown={(k) => (k.key === "Enter" || k.key === " ") && onEvent({ kind: "season", index: e.index, ms: e.ms })} aria-label={`${pick(seasonName[e.index]!)} ${fmtNpt(e.ms, ne, digits)}`}>
            <rect x={x(e.ms) - 7} y="8" width="14" height="22" fill="transparent" />
            <path d={`M${x(e.ms)} 30 l-4 -7 h8 z`} fill={C.trop} />
            <text x={x(e.ms)} y="17" fontSize="7.5" textAnchor="middle" fill={C.trop}>
              {pick(seasonName[e.index]!)}
            </text>
          </g>
        ))}
        {snap.ms >= start && snap.ms < end ? (
          <g>
            <line x1={x(snap.ms)} x2={x(snap.ms)} y1="22" y2="46" stroke={C.sun} strokeWidth="2" />
            <circle cx={x(snap.ms)} cy="34" r="4.5" fill={C.sun} />
          </g>
        ) : null}
      </svg>
      <div className={cn(S.readGrid, "mt-2")}>
        <Read label={pick(U.date)} value={fmtNpt(snap.ms, ne, digits)} />
        <Read label={pick(U.sunTrop)} value={digits(formatDms(st.tropical, false))} />
        <Read label={pick(U.sunSid)} value={digits(formatDms(st.sidereal, false))} />
        <Read label={pick(U.month)} value={`${rashiLabel(st.rashi, pick)} (${bsMonthName(st.rashi, ne)})`} />
        <Read label={pick(U.elapsed)} value={fmtDays(st.elapsedDays, pick, digits)} />
        <Read label={pick(U.remaining)} value={fmtDays(st.remainingDays, pick, digits)} />
      </div>
      <p className={cn(S.readLabel, "mt-2")}>{pick(U.timelineNote)}</p>
    </div>
  );
}
