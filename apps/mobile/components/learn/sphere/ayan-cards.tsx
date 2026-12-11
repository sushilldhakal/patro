/**
 * The lesson-card instruments of /learn/sidereal-vs-tropical in the app:
 * readouts, the dual scale, the systems table, the day calculator, the
 * rashi–nakshatra–pada ring, the boundary check, the longitude table, the 1°
 * drawing, the full-Moon naming and the sunrise lagna. The website draws the
 * same instruments in `AyanWidgets`; every number comes from
 * @vedic-patro/domain.
 */
import { useMemo, useState, type MutableRefObject } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { cn } from "@vedic-patro/design-tokens/cn";
import { neutral } from "@vedic-patro/design-tokens";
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
import { calDate, localParts, usePoll } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import { HOME, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { inRashi, nakName, rashiName, yearText } from "@vedic-patro/ui/sphere3d/sim/ayan-format";
import { AYAN_COLORS as C, type AyanState } from "@vedic-patro/ui/sphere3d/sim/ayan-sim";
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { Chip, Chips, Range, Read, ReadGrid, Row, Small } from "./lesson-ui";

export type SimRef = MutableRefObject<SphereSim>;
export type AsRef = MutableRefObject<AyanState>;
type Base = { pick: Pick; digits: Digits };
const NE = nepaliTextStyle();
const DAY = 86400000;
const HOUR = 3600000;

function Box({ children, className }: { children: React.ReactNode; className?: string }) {
  return <View className={cn("rounded-xl border border-border p-3", className)}>{children}</View>;
}

/* ── Controls shared by several lessons ────────────────────────────── */

export function BodyChips({ value, onPick, pick }: { value: SkyBody; onPick: (b: SkyBody) => void; pick: Pick }) {
  return (
    <View className="gap-1.5">
      <Small>{pick(U.planet)}</Small>
      <Chips>
        {SKY_BODIES.map((k) => (
          <Chip key={k} dot={GRAHA_COLOR[k]} label={pick(BODY_NAMES[k])} on={value === k} onPress={() => onPick(k)} />
        ))}
      </Chips>
    </View>
  );
}

export function SystemSelect({ value, onPick, pick }: { value: AyanSystem; onPick: (m: AyanSystem) => void; pick: Pick }) {
  return (
    <View className="gap-1.5">
      <Small>{pick(U.system)}</Small>
      <Chips>
        {AYAN_SYSTEMS.map((m) => (
          <Chip key={m} label={pick(SYSTEM_INFO[m].name)} on={value === m} onPress={() => onPick(m)} />
        ))}
      </Chips>
    </View>
  );
}

/** Date and time of the page's instant (on Nepal's clock), steps, and a jump to now. */
export function WhenControls({ simRef, pick, digits, ne, onChange }: Base & { simRef: SimRef; ne: boolean; onChange?: () => void }) {
  const ms = usePoll(() => Math.floor(simRef.current.timeMs / 60000) * 60000);
  const { date, time } = localParts(ms, HOME.tzMin);
  const step = (d: number) => {
    simRef.current.timeMs += d;
    onChange?.();
  };
  return (
    <View className="gap-2">
      <Read label={`${pick(U.date)} · ${pick(U.time)}`} value={`${digits(calDate(date, ne))} ${digits(time)}`} />
      <Chips>
        <Chip label={`−${digits(1)}d`} onPress={() => step(-DAY)} />
        <Chip label={`−${digits(1)}h`} onPress={() => step(-HOUR)} />
        <Chip label={`+${digits(1)}h`} onPress={() => step(HOUR)} />
        <Chip label={`+${digits(1)}d`} onPress={() => step(DAY)} />
        <Chip
          label={pick(U.now)}
          onPress={() => {
            simRef.current.timeMs = Date.now();
            onChange?.();
          }}
        />
      </Chips>
    </View>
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
    <Box>
      <ReadGrid>
        <Read label={pick(U.planet)} value={pick(BODY_NAMES[snap.body])} />
        <Read label={pick(U.system)} value={pick(SYSTEM_INFO[snap.mode].name)} />
        <Read label={pick(U.tropLon)} value={`${digits(r.tropical.toFixed(2))}° = ${inRashi(r.tropical, pick, digits)}`} />
        <Read label={pick(U.sidLon)} value={`${digits(r.sidereal.toFixed(2))}° = ${inRashi(r.sidereal, pick, digits)}`} />
        <Read label={pick(U.ayanamsha)} value={digits(formatDms(r.ayanamsha, false))} />
        <Read label={pick(U.nakshatra)} value={`${nakName(r.sid.nakshatra, pick)} · ${pick(U.pada)} ${digits(r.sid.pada)}`} />
      </ReadGrid>
      <Text className="mt-2 text-sm leading-relaxed text-foreground" style={NE}>
        <Text style={{ color: C.trop }}>{digits(r.tropical.toFixed(2))}°</Text> − <Text style={{ color: C.arc }}>{digits(r.ayanamsha.toFixed(2))}°</Text> ={" "}
        <Text style={{ color: C.sid }}>{digits(r.sidereal.toFixed(2))}°</Text>. {pick(U.sameBody)}
      </Text>
      <Small>{pick(U.geocentric)}</Small>
    </Box>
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
  const colors = useThemeColors();
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 600000) * 600000, body: asRef.current.body, mode: asRef.current.mode }),
    (a, b) => a.ms === b.ms && a.body === b.body && a.mode === b.mode,
  );
  const all = readingsAt(new Date(snap.ms), snap.mode);
  const ayan = all[0]!.ayanamsha;
  const sel = all.find((r) => r.body === snap.body)!;
  const spoke = (lon: number, r0: number, r1: number) => ({ x1: polar(lon, r0)[0], y1: polar(lon, r0)[1], x2: polar(lon, r1)[0], y2: polar(lon, r1)[1] });
  return (
    <View className="items-center gap-1">
      <Svg viewBox={`0 0 ${W} ${W}`} width={280} height={280} color={colors.foreground} accessibilityLabel={`${pick(U.tropLon)} ${sel.tropical.toFixed(1)}°, ${pick(U.sidLon)} ${sel.sidereal.toFixed(1)}°`}>
        {RASHIS.map((r) => (
          <Path key={`t${r.index}`} d={sector(r.index * 30, r.index * 30 + 30, 118, 142)} fill={C.trop} fillOpacity={r.index % 2 ? 0.1 : 0.2} stroke={C.trop} strokeOpacity={0.6} strokeWidth={0.6} />
        ))}
        {RASHIS.map((r) => (
          <Path key={`s${r.index}`} d={sector(ayan + r.index * 30, ayan + r.index * 30 + 30, 90, 114)} fill={C.sid} fillOpacity={r.index % 2 ? 0.1 : 0.22} stroke={C.sid} strokeOpacity={0.6} strokeWidth={0.6} />
        ))}
        {RASHIS.map((r) => {
          const [x, y] = polar(r.index * 30 + 15, 130);
          const [u, v] = polar(ayan + r.index * 30 + 15, 102);
          return (
            <G key={`g${r.index}`}>
              <SvgText x={x} y={y + 4} fontSize="11" textAnchor="middle" fill={C.trop}>
                {r.glyph}
              </SvgText>
              <SvgText x={u} y={v + 4} fontSize="11" textAnchor="middle" fill={C.sid}>
                {r.glyph}
              </SvgText>
            </G>
          );
        })}
        <Path d={`M${polar(0, 148).join(",")} A148,148 0 0 0 ${polar(ayan, 148).join(",")}`} fill="none" stroke={C.arc} strokeWidth={3} />
        <Line {...spoke(0, 86, 150)} stroke={C.trop} strokeWidth={2.5} />
        <Line {...spoke(ayan, 86, 150)} stroke={C.sid} strokeWidth={2.5} />
        {all.map((r) => {
          const [x, y] = polar(r.tropical, 74);
          return <Circle key={r.body} cx={x} cy={y} r={r.body === snap.body ? 6 : 3.5} fill={GRAHA_COLOR[r.body]} stroke={r.body === snap.body ? colors.foreground : "none"} strokeWidth={1.2} />;
        })}
        <Line x1={CX} y1={CX} x2={polar(sel.tropical, 146)[0]} y2={polar(sel.tropical, 146)[1]} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="3 3" />
        <Circle cx={CX} cy={CX} r={9} fill={C.trop} fillOpacity={0.5} />
        <SvgText x={CX} y={CX + 22} textAnchor="middle" fontSize="9" fill="currentColor" opacity={0.7}>
          {pick(U.earth)}
        </SvgText>
      </Svg>
      <Text className="text-center text-xs text-muted-foreground" style={NE}>
        <Text style={{ color: C.trop }}>■ {pick(U.sayana)}</Text> · <Text style={{ color: C.sid }}>■ {pick(U.nirayana)}</Text> ·{" "}
        <Text style={{ color: C.arc }}>
          ■ {pick(U.ayanamsha)} {digits(ayan.toFixed(2))}°
        </Text>
      </Text>
    </View>
  );
}

/* ── The ayanamsha, large ──────────────────────────────────────────── */

export function AyanBig({ ms, mode, pick, digits }: Base & { ms: number; mode: AyanSystem }) {
  const row = compareSystems(new Date(ms)).find((r) => r.mode === mode)!;
  return (
    <Box>
      <Small>
        {pick(U.ayanamsha)} · {pick(SYSTEM_INFO[mode].name)}
      </Small>
      <Text className="text-2xl font-bold" style={[NE, { color: C.arc }]}>
        {digits(formatDms(row.deg))}
      </Text>
      <View className="mt-2">
        <ReadGrid>
          <Read label={pick(U.rate)} value={`${digits(row.rateArcsecYr.toFixed(2))} ${pick(U.perYear)}`} />
          <Read label={pick(U.cycle)} value={`≈ ${digits(Math.round(1296000 / row.rateArcsecYr).toLocaleString("en-US"))} ${pick(U.years)}`} />
        </ReadGrid>
      </View>
    </Box>
  );
}

/* ── Year slider (lessons 5 and 8) ─────────────────────────────────── */

export function YearSlider({ year, onYear, pick, digits }: Base & { year: number; onYear: (y: number) => void }) {
  return (
    <View className="gap-1.5">
      <Range label={`${pick(U.year)}: ${yearText(year, pick, digits)}`} value={year} min={HISTORY_YEARS.from} max={HISTORY_YEARS.to} step={1} onChange={(v) => onYear(Math.round(v))} />
      <Chips>
        {[-500, 0, 285, 500, 1000, 1500, 1900, 2026, 2500, 3000].map((y) => (
          <Chip key={y} label={yearText(y, pick, digits)} on={year === y} onPress={() => onYear(y)} />
        ))}
      </Chips>
      <Small>{isPreciseYear(year) ? pick(U.precise) : `⚠ ${pick(U.approxYear)}`}</Small>
    </View>
  );
}

/* ── The three systems ─────────────────────────────────────────────── */

export function SystemCards({ value, onPick, ms, pick, digits }: Base & { value: AyanSystem; onPick: (m: AyanSystem) => void; ms: number }) {
  return (
    <View className="gap-2">
      {compareSystems(new Date(ms)).map((r) => (
        <Pressable
          key={r.mode}
          onPress={() => onPick(r.mode)}
          accessibilityRole="button"
          accessibilityState={{ selected: value === r.mode }}
          className={cn("rounded-xl border p-3 active:opacity-70", value === r.mode ? "border-ill-amber70" : "border-border")}
        >
          <Text className="text-sm font-semibold text-foreground" style={NE}>
            {pick(SYSTEM_INFO[r.mode].name)}
          </Text>
          <Text className="text-lg font-bold" style={[NE, { color: C.arc }]}>
            {digits(formatDms(r.deg, false))}
          </Text>
          <Small>{pick(SYSTEM_INFO[r.mode].reference)}</Small>
        </Pressable>
      ))}
    </View>
  );
}

export function SystemsTable({ ms, pick, digits }: Base & { ms: number }) {
  return (
    <View className="gap-2">
      {compareSystems(new Date(ms)).map((r) => (
        <Box key={r.mode}>
          <Text className="text-sm font-semibold text-foreground" style={NE}>
            {pick(SYSTEM_INFO[r.mode].name)}
          </Text>
          <ReadGrid>
            <Read label={pick(U.table.value)} value={digits(formatDms(r.deg, false))} />
            <Read label={pick(U.table.vsLahiri)} value={r.mode === "lahiri" ? "—" : digits(formatDms(r.vsLahiri))} />
            <Read label={pick(U.rate)} value={`${digits(r.rateArcsecYr.toFixed(2))}″`} />
            <Read label={pick(U.zeroYear)} value={`≈ ${yearText(Math.round(zeroYear(r.mode)), pick, digits)}`} />
          </ReadGrid>
          <Small className="mt-1">{pick(SYSTEM_INFO[r.mode].notes)}</Small>
        </Box>
      ))}
      <Small>
        {pick(U.table.method)}: {pick(METHOD)}
      </Small>
    </View>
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
    <View className="gap-3">
      <ReadGrid>
        <Read label={pick(U.angle)} value={digits(formatDms(deg))} />
        <Read label={pick(U.meanDays)} value={`≈ ${digits(meanDays(deg).toFixed(1))} ${pick(U.days)}`} />
      </ReadGrid>
      <View className="rounded-lg border border-ill-amber70 p-2.5">
        <Text className="text-sm text-foreground" style={NE}>
          ⚠ {pick(U.dayWarning)}
        </Text>
      </View>
      {gaps ? (
        <View>
          <Row head cells={[pick(U.pairs), pick(U.realGap)]} />
          {gaps.map((g) => (
            <Row key={g.k} cells={[pick(g.trop), `${digits(g.days.toFixed(1))} ${pick(U.days)}`]} />
          ))}
        </View>
      ) : null}
    </View>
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

/** Outer: 12 rashis. Middle: 27 nakshatras. Inner (optional): 108 padas. 0° (sidereal Mesha) at the top, longitude clockwise; tap a slice. */
export function NakshatraRing({ pick, digits }: Base) {
  const colors = useThemeColors();
  const [sel, setSel] = useState<RingPick>({ kind: "rashi", k: 0 });
  const [padas, setPadas] = useState(false);
  const range = !sel ? null : sel.kind === "rashi" ? { from: sel.k * 30, to: sel.k * 30 + 30 } : sel.kind === "nak" ? nakshatraRange(sel.k) : { from: sel.k * PADA_SPAN, to: (sel.k + 1) * PADA_SPAN };
  const litNak = new Set(sel?.kind === "rashi" ? nakshatrasInRashi(sel.k) : sel?.kind === "nak" ? [sel.k] : sel ? [Math.floor(sel.k / 4)] : []);
  const litRashi = new Set(sel?.kind === "nak" ? rashisOfNakshatra(sel.k) : sel?.kind === "rashi" ? [sel.k] : sel ? [divisionOf(sel.k * PADA_SPAN).rashi] : []);
  const inRange = (from: number, to: number) => !!range && from < range.to - 1e-9 && to > range.from + 1e-9;
  const title = !sel ? "" : sel.kind === "rashi" ? rashiName(sel.k, pick) : sel.kind === "nak" ? nakName(sel.k, pick) : `${nakName(Math.floor(sel.k / 4), pick)} · ${pick(U.pada)} ${digits((sel.k % 4) + 1)}`;
  const overlaps = sel?.kind === "rashi" ? nakshatrasInRashi(sel.k).map((k) => nakName(k, pick)) : sel?.kind === "nak" ? rashisOfNakshatra(sel.k).map((k) => rashiName(k, pick)) : [];
  return (
    <View className="gap-2">
      <Chips>
        <Chip label={pick(U.padas)} on={padas} onPress={() => setPadas((p) => !p)} />
      </Chips>
      <View className="items-center">
        <Svg viewBox={`0 0 ${R2 * 2} ${R2 * 2}`} width={300} height={300} color={colors.foreground} accessibilityLabel={pick(U.ringHint)}>
          {RASHIS.map((r) => (
            <Path
              key={r.index}
              d={sec2(r.index * 30, r.index * 30 + 30, 116, 146)}
              fill={C.sid}
              fillOpacity={litRashi.has(r.index) ? 0.55 : r.index % 2 ? 0.08 : 0.16}
              stroke={C.sid}
              strokeWidth={0.8}
              onPress={() => setSel({ kind: "rashi", k: r.index })}
            />
          ))}
          {RASHIS.map((r) => {
            const [x, y] = pol2(r.index * 30 + 15, 131);
            return (
              <SvgText key={`t${r.index}`} x={x} y={y + 4} fontSize="12" textAnchor="middle" fill="currentColor" pointerEvents="none">
                {r.glyph}
              </SvgText>
            );
          })}
          {Array.from({ length: 27 }, (_, k) => {
            const { from, to } = nakshatraRange(k);
            return (
              <Path
                key={k}
                d={sec2(from, to, padas ? 84 : 70, 113)}
                fill={C.trop}
                fillOpacity={litNak.has(k) ? 0.55 : k % 2 ? 0.07 : 0.15}
                stroke={C.trop}
                strokeWidth={0.6}
                onPress={() => setSel({ kind: "nak", k })}
              />
            );
          })}
          {padas
            ? Array.from({ length: 108 }, (_, k) => (
                <Path
                  key={k}
                  d={sec2(k * PADA_SPAN, (k + 1) * PADA_SPAN, 62, 82)}
                  fill={C.arc}
                  fillOpacity={inRange(k * PADA_SPAN, (k + 1) * PADA_SPAN) ? 0.6 : k % 4 === 0 ? 0.2 : 0.08}
                  stroke={C.arc}
                  strokeOpacity={0.5}
                  strokeWidth={0.4}
                  onPress={() => setSel({ kind: "pada", k })}
                />
              ))
            : null}
          <SvgText x={C2} y={C2 + 3} textAnchor="middle" fontSize="10" fill="currentColor" opacity={0.75}>
            {digits("12 · 27 · 108")}
          </SvgText>
        </Svg>
      </View>
      {sel && range ? (
        <Box>
          <Text className="text-base font-bold text-foreground" style={NE}>
            {title}
          </Text>
          <View className="mt-2">
            <ReadGrid>
              <Read label={pick(U.range)} value={`${dm(range.from, digits)} – ${dm(range.to, digits)}`} />
              <Read label={pick(U.overlaps)} value={overlaps.join(", ") || "—"} />
            </ReadGrid>
          </View>
        </Box>
      ) : null}
      <Small>
        {pick(U.ringHint)} {digits(`12 × 30° = 27 × ${dm(NAKSHATRA_SPAN, (v) => String(v))} = 108 × ${dm(PADA_SPAN, (v) => String(v))} = 360°`)}
      </Small>
    </View>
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
  const differ = new Set(Object.values(rashiBySystem(snap.body, date))).size > 1;
  const find = () => {
    const t = nextDisagreement(snap.body, snap.ms);
    setNone(t === null);
    if (t !== null) simRef.current.timeMs = t;
  };
  return (
    <View className="gap-3">
      <View>
        <Row head cells={[pick(U.table.system), pick(U.ayanamsha), pick(U.sidLon), pick(U.toBoundary)]} />
        {AYAN_SYSTEMS.map((m) => {
          const r = readingOf(snap.body, date, m);
          const toEdge = Math.min(r.sid.degInRashi, 30 - r.sid.degInRashi);
          return <Row key={m} cells={[pick(SYSTEM_INFO[m].name), `${digits(r.ayanamsha.toFixed(3))}°`, inRashi(r.sidereal, pick, digits), `${digits(toEdge.toFixed(2))}°`]} />;
        })}
      </View>
      <Text className={cn("text-sm font-medium", !differ && "text-foreground")} style={differ ? [NE, { color: C.arc }] : NE}>
        {pick(differ ? U.disagreeYes : U.disagreeNo)}
      </Text>
      <Chips>
        <Chip label={pick(U.findDisagree)} on onPress={find} />
      </Chips>
      {none ? <Small>{pick(U.noneFound)}</Small> : null}
    </View>
  );
}

/* ── Every body in the sidereal frame ──────────────────────────────── */

export function LongitudeTable({ simRef, asRef, pick, digits, onPick }: Base & { simRef: SimRef; asRef: AsRef; onPick: (b: SkyBody) => void }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 60000) * 60000, mode: asRef.current.mode, body: asRef.current.body }),
    (a, b) => a.ms === b.ms && a.mode === b.mode && a.body === b.body,
  );
  return (
    <View>
      <Row head cells={[pick(U.planet), pick(U.sidLon), pick(U.rashi), `${pick(U.nakshatra)} · ${pick(U.pada)}`]} />
      {readingsAt(new Date(snap.ms), snap.mode).map((r) => (
        <Row
          key={r.body}
          on={r.body === snap.body}
          onPress={() => onPick(r.body)}
          cells={[`● ${pick(BODY_NAMES[r.body])}`, `${digits(r.sidereal.toFixed(2))}°`, inRashi(r.sidereal, pick, digits), `${nakName(r.sid.nakshatra, pick)} · ${digits(r.sid.pada)}`]}
          colors={[GRAHA_COLOR[r.body]]}
        />
      ))}
      <Small className="mt-1.5">{pick(U.geocentric)}</Small>
    </View>
  );
}

/* ── The size of 1° (an illustration, never a real position) ───────── */

export function OneDegree({ simRef, pick, digits }: Base & { simRef: SimRef }) {
  const colors = useThemeColors();
  const [p, setP] = useState(0);
  const speed = usePoll(() => Math.round(bodySpeed("sun", new Date(simRef.current.timeMs)) * 10000) / 10000);
  const x = (d: number) => 20 + (d / 30) * 260;
  return (
    <Box>
      <Small>{pick(U.oneDegTitle)}</Small>
      <Svg viewBox="0 0 300 70" width="100%" height={70} color={colors.foreground}>
        <Line x1={x(0)} y1={40} x2={x(30)} y2={40} stroke={C.sid} strokeWidth={2} />
        {Array.from({ length: 31 }, (_, d) => (
          <Line key={d} x1={x(d)} x2={x(d)} y1={d % 10 === 0 ? 30 : 35} y2={d % 10 === 0 ? 50 : 45} stroke={C.sid} strokeOpacity={d % 10 === 0 ? 1 : 0.6} />
        ))}
        {[0, 10, 20, 30].map((d) => (
          <SvgText key={d} x={x(d)} y={64} fontSize="9" textAnchor="middle" fill="currentColor" opacity={0.7}>
            {digits(`${d}°`)}
          </SvgText>
        ))}
        <Rect x={x(p)} y={33} width={x(1) - x(0)} height={14} fill={C.arc} fillOpacity={0.4} />
        <Circle cx={x(p)} cy={40} r={5} fill={neutral.white} stroke={C.sid} />
      </Svg>
      <Chips>
        <Chip label={pick(U.nudge)} on onPress={() => setP((v) => (v + 1) % 31)} />
        <Chip label={pick(U.resetDot)} onPress={() => setP(0)} />
      </Chips>
      <Text className="mt-1 text-sm text-foreground" style={NE}>
        {digits(`${p}° = ${p}/30`)} {pick(U.degOfRashi)}
      </Text>
      <Small className="mt-1.5">{pick(U.oneDegNote)}</Small>
      <Text className="mt-1.5 text-sm text-foreground" style={NE}>
        {pick(U.realDaily)}: <Text className="text-sm font-bold">{digits(speed.toFixed(4))}°</Text> · {pick(U.mean)} {digits("0.9856")}°
      </Text>
    </Box>
  );
}

/* ── The full Moon and the month's name ────────────────────────────── */

export function FullMoonNaming({ simRef, asRef, pick, digits, ne }: Base & { simRef: SimRef; asRef: AsRef; ne: boolean }) {
  const colors = useThemeColors();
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
    <View className="gap-2">
      <View className="items-center">
        <Svg viewBox="0 0 220 220" width={200} height={200} color={colors.foreground}>
          {Array.from({ length: 27 }, (_, k) => {
            const { from, to } = nakshatraRange(k);
            const [a, b] = P(from, R);
            const [c, d] = P(to, R);
            const on = naming.includes(k);
            return <Path key={k} d={`M${a},${b} A${R},${R} 0 0 1 ${c},${d}`} fill="none" stroke={on ? C.sid : C.trop} strokeOpacity={on ? 1 : 0.35} strokeWidth={on ? 8 : 5} />;
          })}
          <Line x1={110} y1={110} x2={P(f.sunSidereal, R - 10)[0]} y2={P(f.sunSidereal, R - 10)[1]} stroke={C.body} strokeDasharray="3 3" />
          <Line x1={110} y1={110} x2={P(f.moonSidereal, R - 10)[0]} y2={P(f.moonSidereal, R - 10)[1]} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="3 3" />
          <Circle cx={P(f.sunSidereal, R - 18)[0]} cy={P(f.sunSidereal, R - 18)[1]} r={8} fill={GRAHA_COLOR.sun} />
          <Circle cx={P(f.moonSidereal, R - 18)[0]} cy={P(f.moonSidereal, R - 18)[1]} r={6.5} fill={GRAHA_COLOR.moon} stroke="currentColor" strokeOpacity={0.5} />
          <Circle cx={110} cy={110} r={7} fill={C.trop} />
        </Svg>
      </View>
      <ReadGrid>
        <Read label={pick(U.fullMoon)} value={`${calDate(date, ne)} ${digits(time)}`} />
        <Read label={pick(U.moonAt)} value={`${inRashi(f.moonSidereal, pick, digits)} · ${nakName(f.nakshatra, pick)}`} />
        <Read label={pick(U.sunAt)} value={inRashi(f.sunSidereal, pick, digits)} />
        <Read label={pick(U.monthName)} value={`${pick(LUNAR_MONTHS[f.month]!)} (${naming.map((k) => nakName(k, pick)).join("/")})`} />
        <Read label={pick(U.offNaming)} value={f.offNaming === 0 ? pick(U.inside) : `${digits(f.offNaming.toFixed(1))}°`} />
      </ReadGrid>
      <Chips>
        <Chip label={`${pick(U.nextOne)} →`} onPress={() => setSkip((v) => v + 1)} />
      </Chips>
      <Small>{pick(U.fullMoonNote)}</Small>
    </View>
  );
}

/* ── Sunrise: the Sun's rashi and the rising rashi ─────────────────── */

export function SunriseLagnaDemo({ simRef, asRef, pick, digits, ne }: Base & { simRef: SimRef; asRef: AsRef; ne: boolean }) {
  const [loc, setLoc] = useState({ lat: LOCATIONS[0]!.lat, lon: LOCATIONS[0]!.lon, tz: LOCATIONS[0]!.tz });
  const day = usePoll(() => Math.floor(simRef.current.timeMs / DAY) * DAY + 6 * HOUR);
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
  const presetIdx = LOCATIONS.findIndex((l) => l.lat === loc.lat && l.lon === loc.lon);
  const tzText = `UTC${loc.tz < 0 ? "−" : "+"}${Math.floor(Math.abs(loc.tz) / 60)}:${String(Math.abs(loc.tz) % 60).padStart(2, "0")}`;
  return (
    <View className="gap-3">
      <View className="gap-1.5">
        <Small>{pick(U.place)}</Small>
        <Chips>
          {LOCATIONS.map((l, i) => (
            <Chip key={i} label={pick(l.name)} on={presetIdx === i} onPress={() => setLoc({ lat: l.lat, lon: l.lon, tz: l.tz })} />
          ))}
        </Chips>
      </View>
      <Range label={`${pick(U.lat)}: ${digits(loc.lat.toFixed(2))}°`} value={loc.lat} min={-66} max={66} step={0.01} onChange={(v) => setLoc({ ...loc, lat: Math.round(v * 100) / 100 })} />
      <Range label={`${pick(U.lon)}: ${digits(loc.lon.toFixed(2))}°`} value={loc.lon} min={-180} max={180} step={0.01} onChange={(v) => setLoc({ ...loc, lon: Math.round(v * 100) / 100 })} />
      <Small>
        {pick(U.tz)}: {digits(tzText)}
      </Small>
      <WhenControls simRef={simRef} pick={pick} digits={digits} ne={ne} />
      {r ? (
        <Box>
          <ReadGrid>
            <Read label={pick(U.sunrise)} value={`${calDate(localParts(r.sunrise.getTime(), loc.tz).date, ne)} ${digits(localParts(r.sunrise.getTime(), loc.tz).time)}`} />
            <Read label={pick(U.sunSign)} value={`${digits(r.sunSidereal.toFixed(2))}° = ${inRashi(r.sunSidereal, pick, digits)}`} />
            <Read label={pick(U.lagnaSign)} value={`${digits(r.lagnaSidereal.toFixed(2))}° = ${inRashi(r.lagnaSidereal, pick, digits)}`} />
            <Read label={pick(U.lead)} value={`${digits(r.lead.toFixed(2))}° · ${pick(r.sameRashi ? U.same : U.differ)}`} />
            <Read label={pick(U.scanYear)} value={`${digits(differDays)} / ${digits(365)}`} />
          </ReadGrid>
        </Box>
      ) : (
        <Small>{pick(U.noSunrise)}</Small>
      )}
      <Small>{pick(U.lagnaNote)}</Small>
    </View>
  );
}
