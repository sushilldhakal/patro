/**
 * The lesson-card instruments of /learn/sidereal-vs-tropical: readouts, the
 * dual scale, the systems table, the day calculator, the rashi–nakshatra–pada
 * ring, the boundary check, the longitude table, the 1° drawing, the full-Moon
 * naming and the sunrise lagna. Each reads the page's one simulated instant
 * and one convention, and computes nothing itself (@vedic-patro/domain does).
 */
import { useMemo, useState } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import {
  AYAN_SYSTEMS,
  HISTORY_YEARS,
  MONTH_NAKSHATRAS,
  NAKSHATRA_SPAN,
  PADA_SPAN,
  SKY_BODIES,
  compareSystems,
  divisionOf,
  fullMoonInfo,
  ingressGapDays,
  isPreciseYear,
  meanDays,
  nakshatraRange,
  nakshatrasInRashi,
  nextDisagreement,
  rashiBySystem,
  rashisOfNakshatra,
  readingOf,
  readingsAt,
  sunriseLagna,
  zeroYear,
  type AyanSystem,
  type SkyBody,
} from "@vedic-patro/domain/learn/ayanamsha-lab";
import { AYAN_UI as U, LOCATIONS, LUNAR_MONTHS, METHOD, SYSTEM_INFO } from "@vedic-patro/domain/learn/ayanamsha-lab-copy";
import { BODY_NAMES } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { bodySpeed } from "@vedic-patro/domain/learn/sky-rotation";
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import { formatDms, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
import { GRAHA_COLOR } from "@vedic-patro/domain/astronomy/sky3d/geocentric-model";
import { Read, type Digits, type Pick } from "../celestial-sphere/CelestialSphereBody";
import { calDate, localParts, usePoll } from "../celestial-sphere/use-sphere";
import { HOME, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { inRashi, nakName, rashiName, yearText } from "@vedic-patro/ui/sphere3d/sim/ayan-format";
import { AYAN_COLORS as C, type AyanState } from "@vedic-patro/ui/sphere3d/sim/ayan-sim";

export type SimRef = { current: SphereSim };
export type AsRef = { current: AyanState };
type Base = { pick: Pick; digits: Digits };
const DAY = 86400000;

/* ── Controls shared by several lessons ────────────────────────────── */

export function BodyChips({ value, onPick, pick }: { value: SkyBody; onPick: (b: SkyBody) => void; pick: Pick }) {
  return (
    <div>
      <div className={S.readLabel}>{pick(U.planet)}</div>
      <div className={cn(S.chips, "mt-1.5")}>
        {SKY_BODIES.map((k) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)} className={cn(S.chip, value === k ? S.chipOn : S.chipOff)}>
            <span className={S.chipDot} style={{ background: GRAHA_COLOR[k] }} />
            {pick(BODY_NAMES[k])}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SystemSelect({ value, onPick, pick }: { value: AyanSystem; onPick: (m: AyanSystem) => void; pick: Pick }) {
  return (
    <label className={S.field}>
      {pick(U.system)}
      <select value={value} onChange={(e) => onPick(e.target.value as AyanSystem)} className={S.input}>
        {AYAN_SYSTEMS.map((m) => (
          <option key={m} value={m}>
            {pick(SYSTEM_INFO[m].name)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Date and time of the page's instant (on the reader's clock), and a jump to now. */
export function WhenControls({ simRef, pick, onChange }: { simRef: SimRef; pick: Pick; onChange?: () => void }) {
  const ms = usePoll(() => Math.floor(simRef.current.timeMs / 60000) * 60000);
  const tz = HOME.tzMin;
  const { date, time } = localParts(ms, tz);
  const write = (d: string, t: string) => {
    const v = Date.parse(`${d}T${t}:00Z`);
    if (!Number.isFinite(v)) return;
    simRef.current.timeMs = v - tz * 60000;
    onChange?.();
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className={S.field}>
        {pick(U.date)}
        <input type="date" value={date} onChange={(e) => write(e.target.value, time)} className={S.input} />
      </label>
      <label className={S.field}>
        {pick(U.time)}
        <input type="time" value={time} onChange={(e) => write(date, e.target.value)} className={S.input} />
      </label>
      <button
        type="button"
        className={cn(S.chip, S.chipOff)}
        onClick={() => {
          simRef.current.timeMs = Date.now();
          onChange?.();
        }}
      >
        {pick(U.now)}
      </button>
    </div>
  );
}

/* ── One body, two readings ────────────────────────────────────────── */

export function BodyReadout({ simRef, asRef, pick, digits }: Base & { simRef: SimRef; asRef: AsRef }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 60000) * 60000, body: asRef.current.body, mode: asRef.current.mode }),
    (a, b) => a.ms === b.ms && a.body === b.body && a.mode === b.mode,
  );
  const r = readingOf(snap.body, new Date(snap.ms), snap.mode);
  return (
    <div className={S.compareCard}>
      <div className={S.readGrid}>
        <Read label={pick(U.planet)} value={pick(BODY_NAMES[snap.body])} />
        <Read label={pick(U.system)} value={pick(SYSTEM_INFO[snap.mode].name)} />
        <Read label={pick(U.tropLon)} value={`${digits(r.tropical.toFixed(2))}° = ${inRashi(r.tropical, pick, digits)}`} />
        <Read label={pick(U.sidLon)} value={`${digits(r.sidereal.toFixed(2))}° = ${inRashi(r.sidereal, pick, digits)}`} />
        <Read label={pick(U.ayanamsha)} value={digits(formatDms(r.ayanamsha, false))} />
        <Read label={pick(U.nakshatra)} value={`${nakName(r.sid.nakshatra, pick)} · ${pick(U.pada)} ${digits(r.sid.pada)}`} />
      </div>
      <p className={cn(S.prose, "mt-2")}>
        <span style={{ color: C.trop }}>{digits(r.tropical.toFixed(2))}°</span> − <span style={{ color: C.arc }}>{digits(r.ayanamsha.toFixed(2))}°</span> ={" "}
        <span style={{ color: C.sid }}>{digits(r.sidereal.toFixed(2))}°</span>. {pick(U.sameBody)}
      </p>
      <p className={S.readLabel}>{pick(U.geocentric)}</p>
    </div>
  );
}

/* ── The dual scale: two dials, one sky ────────────────────────────── */

const W = 300;
const CX = W / 2;
const polar = (lon: number, r: number) => [CX + r * Math.cos(-lon * (Math.PI / 180)), CX + r * Math.sin(-lon * (Math.PI / 180))] as const;
const sector = (from: number, to: number, r0: number, r1: number) => {
  const [a, b] = polar(from, r1);
  const [c, d] = polar(to, r1);
  const [e, f] = polar(to, r0);
  const [g, h] = polar(from, r0);
  const large = wrap360(to - from) > 180 ? 1 : 0;
  return `M${a},${b} A${r1},${r1} 0 ${large} 0 ${c},${d} L${e},${f} A${r0},${r0} 0 ${large} 1 ${g},${h} Z`;
};

/** Longitude grows anticlockwise from the right (east): the tropical ring outside, the sidereal ring inside, turned by the ayanamsha. */
export function DualDial({ simRef, asRef, pick, digits }: Base & { simRef: SimRef; asRef: AsRef }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 600000) * 600000, body: asRef.current.body, mode: asRef.current.mode }),
    (a, b) => a.ms === b.ms && a.body === b.body && a.mode === b.mode,
  );
  const date = new Date(snap.ms);
  const all = readingsAt(date, snap.mode);
  const ayan = all[0]!.ayanamsha;
  const sel = all.find((r) => r.body === snap.body)!;
  return (
    <figure className="mx-auto max-w-sm">
      <svg viewBox={`0 0 ${W} ${W}`} className="w-full" role="img" aria-label={`${pick(U.tropLon)} ${sel.tropical.toFixed(1)}°, ${pick(U.sidLon)} ${sel.sidereal.toFixed(1)}°`}>
        {RASHIS.map((r) => (
          <path key={`t${r.index}`} d={sector(r.index * 30, r.index * 30 + 30, 118, 142)} fill={C.trop} fillOpacity={r.index % 2 ? 0.1 : 0.2} stroke={C.trop} strokeOpacity={0.6} strokeWidth={0.6} />
        ))}
        {RASHIS.map((r) => (
          <path key={`s${r.index}`} d={sector(ayan + r.index * 30, ayan + r.index * 30 + 30, 90, 114)} fill={C.sid} fillOpacity={r.index % 2 ? 0.1 : 0.22} stroke={C.sid} strokeOpacity={0.6} strokeWidth={0.6} />
        ))}
        {RASHIS.map((r) => {
          const [x, y] = polar(r.index * 30 + 15, 130);
          const [u, v] = polar(ayan + r.index * 30 + 15, 102);
          return (
            <g key={`g${r.index}`} fontSize={11} textAnchor="middle" dominantBaseline="central">
              <text x={x} y={y} fill={C.trop}>
                {r.glyph}
              </text>
              <text x={u} y={v} fill={C.sid}>
                {r.glyph}
              </text>
            </g>
          );
        })}
        {/* The two zeros and the arc between them. */}
        <path d={`M${polar(0, 148).join(",")} A148,148 0 0 0 ${polar(ayan, 148).join(",")}`} fill="none" stroke={C.arc} strokeWidth={3} />
        <line x1={polar(0, 86)[0]} y1={polar(0, 86)[1]} x2={polar(0, 150)[0]} y2={polar(0, 150)[1]} stroke={C.trop} strokeWidth={2.5} />
        <line x1={polar(ayan, 86)[0]} y1={polar(ayan, 86)[1]} x2={polar(ayan, 150)[0]} y2={polar(ayan, 150)[1]} stroke={C.sid} strokeWidth={2.5} />
        {/* Every body once, at its one place; the chosen one with its spoke across both rings. */}
        {all.map((r) => {
          const [x, y] = polar(r.tropical, 74);
          return <circle key={r.body} cx={x} cy={y} r={r.body === snap.body ? 6 : 3.5} fill={GRAHA_COLOR[r.body]} stroke={r.body === snap.body ? "white" : "none"} strokeWidth={1.2} />;
        })}
        <line x1={CX} y1={CX} x2={polar(sel.tropical, 146)[0]} y2={polar(sel.tropical, 146)[1]} stroke="white" strokeOpacity={0.7} strokeDasharray="3 3" />
        <circle cx={CX} cy={CX} r={9} fill={C.trop} fillOpacity={0.5} />
        <text x={CX} y={CX + 22} textAnchor="middle" fontSize={9} fill="currentColor" opacity={0.7}>
          {pick(U.earth)}
        </text>
      </svg>
      <figcaption className={cn(S.readLabel, "mt-1 text-center")}>
        <span style={{ color: C.trop }}>■ {pick(U.sayana)}</span> · <span style={{ color: C.sid }}>■ {pick(U.nirayana)}</span> · <span style={{ color: C.arc }}>■ {pick(U.ayanamsha)} {digits(ayan.toFixed(2))}°</span>
      </figcaption>
    </figure>
  );
}

/* ── The ayanamsha, large ──────────────────────────────────────────── */

export function AyanBig({ ms, mode, pick, digits }: Base & { ms: number; mode: AyanSystem }) {
  const rows = compareSystems(new Date(ms));
  const row = rows.find((r) => r.mode === mode)!;
  return (
    <div className={S.compareCard}>
      <div className={S.readLabel}>
        {pick(U.ayanamsha)} · {pick(SYSTEM_INFO[mode].name)}
      </div>
      <div className={S.bigValue} style={{ color: C.arc }}>
        {digits(formatDms(row.deg))}
      </div>
      <div className={cn(S.readGrid, "mt-2")}>
        <Read label={pick(U.rate)} value={`${digits(row.rateArcsecYr.toFixed(2))} ${pick(U.perYear)}`} />
        <Read label={pick(U.cycle)} value={`≈ ${digits(Math.round(1296000 / row.rateArcsecYr).toLocaleString("en-US"))} ${pick(U.years)}`} />
      </div>
    </div>
  );
}

/* ── Year slider (lessons 5 and 8) ─────────────────────────────────── */

export function YearSlider({ year, onYear, pick, digits }: Base & { year: number; onYear: (y: number) => void }) {
  return (
    <div>
      <label className={S.field}>
        {pick(U.year)}: {yearText(year, pick, digits)}
        <input type="range" min={HISTORY_YEARS.from} max={HISTORY_YEARS.to} step={1} value={year} onChange={(e) => onYear(Number(e.target.value))} className={S.slider} aria-valuetext={String(year)} />
      </label>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {[-500, 0, 285, 500, 1000, 1500, 1900, 2026, 2500, 3000].map((y) => (
          <button key={y} type="button" onClick={() => onYear(y)} className={cn(S.chip, year === y ? S.chipOn : S.chipOff)}>
            {yearText(y, pick, digits)}
          </button>
        ))}
      </div>
      <p className={cn(S.readLabel, "mt-1.5")}>{isPreciseYear(year) ? pick(U.precise) : `⚠ ${pick(U.approxYear)}`}</p>
    </div>
  );
}

/* ── The three systems ─────────────────────────────────────────────── */

export function SystemCards({ value, onPick, ms, pick, digits }: Base & { value: AyanSystem; onPick: (m: AyanSystem) => void; ms: number }) {
  const rows = compareSystems(new Date(ms));
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2">
      {rows.map((r) => (
        <button key={r.mode} type="button" aria-pressed={value === r.mode} onClick={() => onPick(r.mode)} className={cn(S.motionCard, value === r.mode ? S.motionOn : S.motionOff)}>
          <span className="block text-sm font-semibold text-[var(--tm-ink)]">{pick(SYSTEM_INFO[r.mode].name)}</span>
          <span className={S.arcValue} style={{ color: C.arc }}>
            {digits(formatDms(r.deg, false))}
          </span>
          <span className="mt-1 block text-xs text-[var(--tm-ink-dim)]">{pick(SYSTEM_INFO[r.mode].reference)}</span>
        </button>
      ))}
    </div>
  );
}

export function SystemsTable({ ms, pick, digits }: Base & { ms: number }) {
  const rows = compareSystems(new Date(ms));
  return (
    <div className="overflow-x-auto">
      <table className={cn(S.table, S.wideTable)}>
        <thead>
          <tr>
            <th>{pick(U.table.system)}</th>
            <th>{pick(U.table.value)}</th>
            <th>{pick(U.table.vsLahiri)}</th>
            <th>{pick(U.rate)}</th>
            <th>{pick(U.zeroYear)}</th>
            <th>{pick(U.table.notes)}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.mode} className="align-top">
              <td className="font-medium text-[var(--tm-ink)]">{pick(SYSTEM_INFO[r.mode].name)}</td>
              <td className="font-mono tabular-nums">{digits(formatDms(r.deg, false))}</td>
              <td className="font-mono tabular-nums">{r.mode === "lahiri" ? "—" : digits(formatDms(r.vsLahiri))}</td>
              <td className="tabular-nums">{digits(r.rateArcsecYr.toFixed(2))}″</td>
              <td className="tabular-nums">≈ {yearText(Math.round(zeroYear(r.mode)), pick, digits)}</td>
              <td className="text-xs text-[var(--tm-ink-dim)]">{pick(SYSTEM_INFO[r.mode].notes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={cn(S.readLabel, "mt-2")}>
        {pick(U.table.method)}: {pick(METHOD)}
      </p>
    </div>
  );
}

/* ── Degrees and days (lesson 8) ───────────────────────────────────── */

const PAIRS: { k: number; trop: { ne: string; en: string } }[] = [
  { k: 0, trop: U.cardinalPairs[0]! },
  { k: 3, trop: U.cardinalPairs[1]! },
  { k: 6, trop: U.cardinalPairs[2]! },
  { k: 9, trop: U.cardinalPairs[3]! },
];

export function DayCalculator({ year, mode, pick, digits }: Base & { year: number; mode: AyanSystem }) {
  const ms = Date.UTC(2000, 2, 21) + (year - 2000) * 365.2425 * DAY;
  const deg = compareSystems(new Date(ms)).find((r) => r.mode === mode)!.deg;
  // Real ingress gaps need a positive ayanamsha (after the zero year) and the precise range.
  const gaps = useMemo(() => (deg > 0.5 && isPreciseYear(year) ? PAIRS.map((p) => ({ ...p, days: ingressGapDays(year, p.k, mode) })) : null), [year, mode, deg]);
  return (
    <div className="space-y-3">
      <div className={S.readGrid}>
        <Read label={pick(U.angle)} value={digits(formatDms(deg))} />
        <Read label={pick(U.meanDays)} value={`≈ ${digits(meanDays(deg).toFixed(1))} ${pick(U.days)}`} />
      </div>
      <p className={cn(S.prose, "rounded-lg border border-[var(--tm-amber)]/40 p-2.5 text-sm")}>⚠ {pick(U.dayWarning)}</p>
      {gaps ? (
        <table className={S.table}>
          <thead>
            <tr>
              <th>{pick(U.pairs)}</th>
              <th className="text-right">{pick(U.realGap)}</th>
            </tr>
          </thead>
          <tbody>
            {gaps.map((g) => (
              <tr key={g.k}>
                <td>{pick(g.trop)}</td>
                <td className="text-right tabular-nums">
                  {digits(g.days.toFixed(1))} {pick(U.days)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}

/* ── Rashi, nakshatra and pada on one ring ─────────────────────────── */

type RingPick = { kind: "rashi" | "nak" | "pada"; k: number } | null;
const R2 = 150;
const C2 = R2;
const pol2 = (lon: number, r: number) => [C2 + r * Math.cos((-lon + 90) * (Math.PI / 180)), C2 - r * Math.sin((-lon + 90) * (Math.PI / 180))] as const;
const sec2 = (from: number, to: number, r0: number, r1: number) => {
  const [a, b] = pol2(from, r1);
  const [c, d] = pol2(to, r1);
  const [e, f] = pol2(to, r0);
  const [g, h] = pol2(from, r0);
  return `M${a},${b} A${r1},${r1} 0 0 1 ${c},${d} L${e},${f} A${r0},${r0} 0 0 0 ${g},${h} Z`;
};
const dm = (deg: number, digits: Digits) => {
  const d = Math.floor(deg + 1e-9);
  const m = Math.round((deg - d) * 60);
  return digits(m === 60 ? `${d + 1}°` : m ? `${d}°${String(m).padStart(2, "0")}′` : `${d}°`);
};

/** Outer: 12 rashis. Middle: 27 nakshatras. Inner (optional): 108 padas. 0° (sidereal Mesha) at the top, longitude clockwise. */
export function NakshatraRing({ pick, digits }: Base) {
  const [sel, setSel] = useState<RingPick>({ kind: "rashi", k: 0 });
  const [padas, setPadas] = useState(false);
  const range = !sel ? null : sel.kind === "rashi" ? { from: sel.k * 30, to: sel.k * 30 + 30 } : sel.kind === "nak" ? nakshatraRange(sel.k) : { from: sel.k * PADA_SPAN, to: (sel.k + 1) * PADA_SPAN };
  const litNak = new Set(sel?.kind === "rashi" ? nakshatrasInRashi(sel.k) : sel?.kind === "nak" ? [sel.k] : sel ? [Math.floor(sel.k / 4)] : []);
  const litRashi = new Set(sel?.kind === "nak" ? rashisOfNakshatra(sel.k) : sel?.kind === "rashi" ? [sel.k] : sel ? [divisionOf(sel.k * PADA_SPAN).rashi] : []);
  const inRange = (from: number, to: number) => !!range && from < range.to - 1e-9 && to > range.from + 1e-9;
  const title = !sel ? "" : sel.kind === "rashi" ? rashiName(sel.k, pick) : sel.kind === "nak" ? nakName(sel.k, pick) : `${nakName(Math.floor(sel.k / 4), pick)} · ${pick(U.pada)} ${digits((sel.k % 4) + 1)}`;
  const overlaps = sel?.kind === "rashi" ? nakshatrasInRashi(sel.k).map((k) => nakName(k, pick)) : sel?.kind === "nak" ? rashisOfNakshatra(sel.k).map((k) => rashiName(k, pick)) : [];
  const btn = (kind: NonNullable<RingPick>["kind"], k: number) => ({
    role: "button",
    tabIndex: 0,
    onClick: () => setSel({ kind, k }),
    onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSel({ kind, k })),
    className: "cursor-pointer outline-none focus-visible:stroke-white",
  });
  return (
    <div className="space-y-2">
      <label className={S.checkLabel}>
        <input type="checkbox" checked={padas} onChange={(e) => setPadas(e.target.checked)} /> {pick(U.padas)}
      </label>
      <svg viewBox={`0 0 ${R2 * 2} ${R2 * 2}`} className="mx-auto w-full max-w-sm" aria-label={pick(U.ringHint)}>
        {RASHIS.map((r) => (
          <path key={r.index} d={sec2(r.index * 30, r.index * 30 + 30, 116, 146)} fill={C.sid} fillOpacity={litRashi.has(r.index) ? 0.55 : r.index % 2 ? 0.08 : 0.16} stroke={C.sid} strokeWidth={0.8} {...btn("rashi", r.index)}>
            <title>{`${rashiName(r.index, pick)} ${dm(r.index * 30, digits)}–${dm(r.index * 30 + 30, digits)}`}</title>
          </path>
        ))}
        {RASHIS.map((r) => {
          const [x, y] = pol2(r.index * 30 + 15, 131);
          return (
            <text key={`t${r.index}`} x={x} y={y} fontSize={12} textAnchor="middle" dominantBaseline="central" fill="currentColor" pointerEvents="none">
              {r.glyph}
            </text>
          );
        })}
        {Array.from({ length: 27 }, (_, k) => {
          const { from, to } = nakshatraRange(k);
          const lit = litNak.has(k);
          return (
            <path key={k} d={sec2(from, to, padas ? 84 : 70, 113)} fill={C.trop} fillOpacity={lit ? 0.55 : k % 2 ? 0.07 : 0.15} stroke={C.trop} strokeWidth={0.6} {...btn("nak", k)}>
              <title>{`${nakName(k, pick)} ${dm(from, digits)}–${dm(to, digits)}`}</title>
            </path>
          );
        })}
        {padas
          ? Array.from({ length: 108 }, (_, k) => (
              <path key={k} d={sec2(k * PADA_SPAN, (k + 1) * PADA_SPAN, 62, 82)} fill={C.arc} fillOpacity={inRange(k * PADA_SPAN, (k + 1) * PADA_SPAN) ? 0.6 : k % 4 === 0 ? 0.2 : 0.08} stroke={C.arc} strokeOpacity={0.5} strokeWidth={0.4} {...btn("pada", k)}>
                <title>{`${nakName(Math.floor(k / 4), pick)} ${pick(U.pada)} ${(k % 4) + 1}`}</title>
              </path>
            ))
          : null}
        <text x={C2} y={C2} textAnchor="middle" dominantBaseline="central" fontSize={10} fill="currentColor" opacity={0.75}>
          {digits("12 · 27 · 108")}
        </text>
      </svg>
      {sel && range ? (
        <div className={S.compareCard}>
          <div className={S.infoName}>{title}</div>
          <div className={cn(S.readGrid, "mt-2")}>
            <Read label={pick(U.range)} value={`${dm(range.from, digits)} – ${dm(range.to, digits)}`} />
            <Read label={pick(U.overlaps)} value={overlaps.join(", ") || "—"} />
          </div>
        </div>
      ) : null}
      <p className={S.readLabel}>
        {pick(U.ringHint)} {digits(`12 × 30° = 27 × ${dm(NAKSHATRA_SPAN, (v) => String(v))} = 108 × ${dm(PADA_SPAN, (v) => String(v))} = 360°`)}
      </p>
    </div>
  );
}

/* ── The same body under three conventions ─────────────────────────── */

export function BoundaryDemo({ simRef, asRef, pick, digits }: Base & { simRef: SimRef; asRef: AsRef }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 60000) * 60000, body: asRef.current.body }),
    (a, b) => a.ms === b.ms && a.body === b.body,
  );
  const [none, setNone] = useState(false);
  const date = new Date(snap.ms);
  const bySys = rashiBySystem(snap.body, date);
  const differ = new Set(Object.values(bySys)).size > 1;
  const find = () => {
    const t = nextDisagreement(snap.body, snap.ms);
    setNone(t === null);
    if (t !== null) simRef.current.timeMs = t;
  };
  return (
    <div className="space-y-3">
      <table className={S.table}>
        <thead>
          <tr>
            <th>{pick(U.table.system)}</th>
            <th>{pick(U.ayanamsha)}</th>
            <th>{pick(U.sidLon)}</th>
            <th>{pick(U.toBoundary)}</th>
          </tr>
        </thead>
        <tbody>
          {AYAN_SYSTEMS.map((m) => {
            const r = readingOf(snap.body, date, m);
            const toEdge = Math.min(r.sid.degInRashi, 30 - r.sid.degInRashi);
            return (
              <tr key={m}>
                <td className="font-medium text-[var(--tm-ink)]">{pick(SYSTEM_INFO[m].name)}</td>
                <td className="font-mono tabular-nums">{digits(r.ayanamsha.toFixed(3))}°</td>
                <td>{inRashi(r.sidereal, pick, digits)}</td>
                <td className="tabular-nums">{digits(toEdge.toFixed(2))}°</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={cn(S.prose, "font-medium")} style={{ color: differ ? C.arc : undefined }}>
        {pick(differ ? U.disagreeYes : U.disagreeNo)}
      </p>
      <button type="button" className={cn(S.chip, S.chipOn)} onClick={find}>
        {pick(U.findDisagree)}
      </button>
      {none ? <p className={S.readLabel}>{pick(U.noneFound)}</p> : null}
    </div>
  );
}

/* ── Every body in the sidereal frame ──────────────────────────────── */

export function LongitudeTable({ simRef, asRef, pick, digits, onPick }: Base & { simRef: SimRef; asRef: AsRef; onPick: (b: SkyBody) => void }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 60000) * 60000, mode: asRef.current.mode, body: asRef.current.body }),
    (a, b) => a.ms === b.ms && a.mode === b.mode && a.body === b.body,
  );
  const rows = readingsAt(new Date(snap.ms), snap.mode);
  return (
    <div className="overflow-x-auto">
      <table className={cn(S.table, S.wideTable)}>
        <thead>
          <tr>
            <th>{pick(U.planet)}</th>
            <th>{pick(U.sidLon)}</th>
            <th>{pick(U.rashi)}</th>
            <th>
              {pick(U.nakshatra)} · {pick(U.pada)}
            </th>
            <th>{pick(U.tropLon)}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.body} onClick={() => onPick(r.body)} className={cn("cursor-pointer", r.body === snap.body && "bg-white/5")}>
              <td className="font-medium text-[var(--tm-ink)]">
                <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: GRAHA_COLOR[r.body] }} />
                {pick(BODY_NAMES[r.body])}
              </td>
              <td className="font-mono tabular-nums">{digits(r.sidereal.toFixed(2))}°</td>
              <td>{inRashi(r.sidereal, pick, digits)}</td>
              <td>
                {nakName(r.sid.nakshatra, pick)} · {digits(r.sid.pada)}
              </td>
              <td className="font-mono tabular-nums text-[var(--tm-ink-dim)]">{digits(r.tropical.toFixed(2))}°</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={cn(S.readLabel, "mt-1.5")}>{pick(U.geocentric)}</p>
    </div>
  );
}

/* ── The size of 1° (an illustration, never a real position) ───────── */

export function OneDegree({ simRef, pick, digits }: Base & { simRef: SimRef }) {
  const [p, setP] = useState(0);
  const speed = usePoll(() => Math.round(bodySpeed("sun", new Date(simRef.current.timeMs)) * 10000) / 10000);
  const x = (d: number) => 20 + (d / 30) * 260;
  return (
    <div className={S.compareCard}>
      <div className={S.readLabel}>{pick(U.oneDegTitle)}</div>
      <svg viewBox="0 0 300 70" className="mt-1 w-full" aria-hidden>
        <line x1={x(0)} y1={40} x2={x(30)} y2={40} stroke={C.sid} strokeWidth={2} />
        {Array.from({ length: 31 }, (_, d) => (
          <line key={d} x1={x(d)} x2={x(d)} y1={d % 10 === 0 ? 30 : 35} y2={d % 10 === 0 ? 50 : 45} stroke={C.sid} strokeOpacity={d % 10 === 0 ? 1 : 0.6} />
        ))}
        {[0, 10, 20, 30].map((d) => (
          <text key={d} x={x(d)} y={64} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.7}>
            {digits(`${d}°`)}
          </text>
        ))}
        <rect x={x(p)} y={33} width={x(1) - x(0)} height={14} fill={C.arc} fillOpacity={0.4} />
        <circle cx={x(p)} cy={40} r={5} fill="white" />
      </svg>
      <div className={S.wrapRow}>
        <button type="button" className={cn(S.chip, S.chipOn)} onClick={() => setP((v) => (v + 1) % 31)}>
          {pick(U.nudge)}
        </button>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => setP(0)}>
          {pick(U.resetDot)}
        </button>
        <span className="text-sm tabular-nums text-[var(--tm-ink)]">
          {digits(`${p}° = ${p}/30`)} {pick(U.degOfRashi)}
        </span>
      </div>
      <p className={cn(S.readLabel, "mt-1.5")}>{pick(U.oneDegNote)}</p>
      <p className={cn(S.prose, "mt-1.5 text-sm")}>
        {pick(U.realDaily)}: <b>{digits(speed.toFixed(4))}°</b> · {pick(U.mean)} {digits("0.9856")}°
      </p>
    </div>
  );
}

/* ── The full Moon and the month's name ────────────────────────────── */

export function FullMoonNaming({ simRef, asRef, pick, digits, ne }: Base & { simRef: SimRef; asRef: AsRef; ne: boolean }) {
  const base = usePoll(() => Math.floor(simRef.current.timeMs / DAY) * DAY);
  const mode = usePoll(() => asRef.current.mode);
  const [skip, setSkip] = useState(0);
  const f = useMemo(() => {
    let from = base;
    let info = fullMoonInfo(from, mode);
    for (let i = 0; i < skip; i++) {
      from = info.ms + DAY;
      info = fullMoonInfo(from, mode);
    }
    return info;
  }, [base, mode, skip]);
  const { date, time } = localParts(f.ms, HOME.tzMin);
  const R = 92;
  const P = (lon: number, r: number) => [110 + r * Math.cos((-lon + 90) * (Math.PI / 180)), 110 - r * Math.sin((-lon + 90) * (Math.PI / 180))] as const;
  const naming = MONTH_NAKSHATRAS[f.month]!;
  return (
    <div className="space-y-2">
      <div className="grid items-center gap-3 sm:grid-cols-[13rem_1fr]">
        <svg viewBox="0 0 220 220" className="mx-auto w-full max-w-[13rem]" aria-hidden>
          {Array.from({ length: 27 }, (_, k) => {
            const { from, to } = nakshatraRange(k);
            const [a, b] = P(from, R);
            const [c, d] = P(to, R);
            const on = naming.includes(k);
            return <path key={k} d={`M${a},${b} A${R},${R} 0 0 1 ${c},${d}`} fill="none" stroke={on ? C.sid : C.trop} strokeOpacity={on ? 1 : 0.35} strokeWidth={on ? 8 : 5} />;
          })}
          <line x1={110} y1={110} x2={P(f.sunSidereal, R - 10)[0]} y2={P(f.sunSidereal, R - 10)[1]} stroke={C.body} strokeDasharray="3 3" />
          <line x1={110} y1={110} x2={P(f.moonSidereal, R - 10)[0]} y2={P(f.moonSidereal, R - 10)[1]} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="3 3" />
          <circle cx={P(f.sunSidereal, R - 18)[0]} cy={P(f.sunSidereal, R - 18)[1]} r={8} fill={GRAHA_COLOR.sun} />
          <circle cx={P(f.moonSidereal, R - 18)[0]} cy={P(f.moonSidereal, R - 18)[1]} r={6.5} fill={GRAHA_COLOR.moon} stroke="currentColor" strokeOpacity={0.5} />
          <circle cx={110} cy={110} r={7} fill={C.trop} />
        </svg>
        <div className={S.readGrid}>
          <Read label={pick(U.fullMoon)} value={`${calDate(date, ne)} ${digits(time)}`} />
          <Read label={pick(U.moonAt)} value={`${inRashi(f.moonSidereal, pick, digits)} · ${nakName(f.nakshatra, pick)}`} />
          <Read label={pick(U.sunAt)} value={inRashi(f.sunSidereal, pick, digits)} />
          <Read label={pick(U.monthName)} value={`${pick(LUNAR_MONTHS[f.month]!)} (${naming.map((k) => nakName(k, pick)).join("/")})`} />
          <Read label={pick(U.offNaming)} value={f.offNaming === 0 ? pick(U.inside) : `${digits(f.offNaming.toFixed(1))}°`} />
        </div>
      </div>
      <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => setSkip((v) => v + 1)}>
        {pick(U.nextOne)} →
      </button>
      <p className={S.readLabel}>{pick(U.fullMoonNote)}</p>
    </div>
  );
}

/* ── Sunrise: the Sun's rashi and the rising rashi ─────────────────── */

export function SunriseLagnaDemo({ simRef, asRef, pick, digits, ne }: Base & { simRef: SimRef; asRef: AsRef; ne: boolean }) {
  const [loc, setLoc] = useState({ lat: LOCATIONS[0]!.lat, lon: LOCATIONS[0]!.lon, tz: LOCATIONS[0]!.tz });
  const day = usePoll(() => Math.floor(simRef.current.timeMs / DAY) * DAY + 6 * 3600000);
  const mode = usePoll(() => asRef.current.mode);
  const r = sunriseLagna(new Date(day), loc.lat, loc.lon, loc.tz, mode);
  const year = new Date(day).getUTCFullYear();
  const differDays = useMemo(() => {
    let n = 0;
    for (let k = 0; k < 365; k++) {
      const x = sunriseLagna(new Date(Date.UTC(year, 0, 1 + k, 6)), loc.lat, loc.lon, loc.tz, mode);
      if (x && !x.sameRashi) n++;
    }
    return n;
  }, [year, loc, mode]);
  const num = (v: string, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number(v) || 0));
  const presetIdx = LOCATIONS.findIndex((l) => l.lat === loc.lat && l.lon === loc.lon);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className={S.field}>
          {pick(U.place)}
          <select value={presetIdx} onChange={(e) => setLoc(LOCATIONS[Number(e.target.value)] ?? loc)} className={S.input}>
            {presetIdx < 0 ? <option value={-1}>—</option> : null}
            {LOCATIONS.map((l, i) => (
              <option key={i} value={i}>
                {pick(l.name)}
              </option>
            ))}
          </select>
        </label>
        <label className={S.field}>
          {pick(U.lat)}
          <input type="number" step="0.01" min={-66} max={66} value={loc.lat} onChange={(e) => setLoc({ ...loc, lat: num(e.target.value, -66, 66) })} className={cn(S.input, "w-24")} />
        </label>
        <label className={S.field}>
          {pick(U.lon)}
          <input type="number" step="0.01" min={-180} max={180} value={loc.lon} onChange={(e) => setLoc({ ...loc, lon: num(e.target.value, -180, 180) })} className={cn(S.input, "w-24")} />
        </label>
        <label className={S.field}>
          {pick(U.tz)}
          <input type="number" step="15" min={-720} max={840} value={loc.tz} onChange={(e) => setLoc({ ...loc, tz: num(e.target.value, -720, 840) })} className={cn(S.input, "w-24")} />
        </label>
      </div>
      <WhenControls simRef={simRef} pick={pick} />
      {r ? (
        <div className={S.compareCard}>
          <div className={S.readGrid}>
            <Read label={pick(U.sunrise)} value={(() => {
              const { date, time } = localParts(r.sunrise.getTime(), loc.tz);
              return `${calDate(date, ne)} ${digits(time)}`;
            })()} />
            <Read label={pick(U.sunSign)} value={`${digits(r.sunSidereal.toFixed(2))}° = ${inRashi(r.sunSidereal, pick, digits)}`} />
            <Read label={pick(U.lagnaSign)} value={`${digits(r.lagnaSidereal.toFixed(2))}° = ${inRashi(r.lagnaSidereal, pick, digits)}`} />
            <Read label={pick(U.lead)} value={`${digits(r.lead.toFixed(2))}° · ${pick(r.sameRashi ? U.same : U.differ)}`} />
            <Read label={pick(U.scanYear)} value={`${digits(differDays)} / ${digits(365)}`} />
          </div>
        </div>
      ) : (
        <p className={S.readLabel}>{pick(U.noSunrise)}</p>
      )}
      <p className={S.readLabel}>{pick(U.lagnaNote)}</p>
    </div>
  );
}
