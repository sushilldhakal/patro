/**
 * The sankranti lessons' cards, drawn for the app. Every card reads the shared
 * clock (`simRef.current.timeMs`) and the page state (system, selected
 * sankranti) and computes from @vedic-patro/domain/learn/sankranti-lab, so the
 * 3D view, the annual timeline and every table show the same instant. The
 * website's drawings of the same cards are in its `sankranti/SankWidgets`.
 */
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { BS_MONTHS_NE, BS_MONTH_NAMES } from "@vedic-patro/domain/calendar/bs-calendar";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import {
  DAY,
  SANK_SYSTEMS,
  monthOpening,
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
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { localParts, usePoll } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import { SANK_COLORS as C } from "@vedic-patro/ui/sphere3d/sim/sank-sim";
import { bsMonthName, fmtDay, fmtDays, fmtDur, fmtNpt, fmtUtc, rashiLabel, safe, solarYearOf, useSnap, yearLabel, type SimRef, type SkRef } from "@vedic-patro/ui/sphere3d/sim/sank-format";
import { useThemeColors } from "@/lib/theme-context";
import { Card, Chip, Chips, ErrorNote, Read, ReadGrid, Row, Small } from "./lesson-ui";

export type Base = { pick: Pick; digits: Digits; ne: boolean };
const HOUR = 3600000;

/* ── Controls ──────────────────────────────────────────────────────── */

export function SystemPick({ value, onPick, pick }: { value: SankSystem; onPick: (s: SankSystem) => void; pick: Pick }) {
  return (
    <View className="gap-1.5">
      <Small>{pick(U.system)}</Small>
      <Chips>
        {SANK_SYSTEMS.map((m) => (
          <Chip key={m} label={pick(SYSTEM_NAMES[m])} on={value === m} onPress={() => onPick(m)} />
        ))}
      </Chips>
      <Small>{pick(SYSTEM_NOTES[value])}</Small>
    </View>
  );
}

/**
 * The scene's instant on Nepal's clock, with play/pause, "now" and steps of an
 * hour and a day either way (the website has date and time inputs; steps suit
 * a thumb better than a native date sheet for nudging the sky).
 */
export function WhenControls({ simRef, playing, onPlay, onChange, pick, digits, ne }: Base & { simRef: SimRef; playing: boolean; onPlay: () => void; onChange: () => void }) {
  const ms = usePoll(() => Math.floor(simRef.current.timeMs / 60000) * 60000);
  const step = (d: number) => {
    simRef.current.timeMs += d;
    onChange();
  };
  return (
    <View className="gap-2">
      <View>
        <Small>
          {pick(U.date)} · {pick(U.time)}
        </Small>
        <Read label="" value={fmtNpt(ms, ne, digits)} />
      </View>
      <Chips>
        <Chip label={pick(playing ? U.pause : U.play)} on={playing} onPress={onPlay} />
        <Chip
          label={pick(U.now)}
          onPress={() => {
            simRef.current.timeMs = Date.now();
            onChange();
          }}
        />
        <Chip label={`−${digits(1)} ${pick(U.days)}`} onPress={() => step(-DAY)} />
        <Chip label={`−${digits(1)} ${pick(U.hours)}`} onPress={() => step(-HOUR)} />
        <Chip label={`+${digits(1)} ${pick(U.hours)}`} onPress={() => step(HOUR)} />
        <Chip label={`+${digits(1)} ${pick(U.days)}`} onPress={() => step(DAY)} />
      </Chips>
    </View>
  );
}

/** A year stepper that moves the shared clock to the same event in another year. */
export function YearStep({ year, onYear, pick, digits, ne }: Base & { year: number; onYear: (y: number) => void }) {
  const clamp = (y: number) => Math.min(2999, Math.max(1001, Math.round(y)));
  return (
    <View className="gap-1.5">
      <Small>
        {pick(U.year)} · {yearLabel(year, ne, digits)}
      </Small>
      <Chips>
        {[-10, -1, 1, 10].map((d) => (
          <Chip key={d} label={`${d < 0 ? "−" : "+"}${digits(Math.abs(d))}`} onPress={() => onYear(clamp(year + d))} />
        ))}
      </Chips>
    </View>
  );
}

/* ── Lesson 1: the angular ruler ───────────────────────────────────── */

export function AngularRuler({ simRef, sk, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef }) {
  const colors = useThemeColors();
  const snap = useSnap(simRef, sk);
  const st = safe(() => sunState(snap.ms, snap.sys));
  if (!st) return <ErrorNote pick={pick} />;
  const speed = wrap360(siderealSun(snap.ms + DAY / 4, snap.sys) - siderealSun(snap.ms - DAY / 4, snap.sys)) * 2;
  const x = (st.degInRashi / 30) * 300;
  return (
    <View className="gap-3">
      <Small>{pick(U.rulerTitle)}</Small>
      <Svg viewBox="0 0 320 64" width="100%" height={64} color={colors.foreground} accessibilityLabel={`${pick(U.sunSid)} ${digits(formatDms(st.sidereal, false))}`}>
        <Rect x="10" y="22" width="300" height="12" rx="6" fill={C.sid} opacity={0.18} />
        <Rect x="10" y="22" width={x} height="12" rx="6" fill={C.sid} opacity={0.75} />
        {Array.from({ length: 31 }, (_, d) => (
          <Line key={d} x1={10 + d * 10} x2={10 + d * 10} y1={d % 5 === 0 ? 16 : 19} y2={22} stroke="currentColor" strokeOpacity={d % 5 === 0 ? 0.6 : 0.3} />
        ))}
        <Circle cx={10 + x} cy="28" r="7" fill={C.sun} />
        <SvgText x="10" y="52" fontSize="10" fill="currentColor" opacity={0.8}>
          {`${digits(st.rashi * 30)}° · ${rashiLabel(st.rashi, pick)}`}
        </SvgText>
        <SvgText x="310" y="52" fontSize="10" fill="currentColor" opacity={0.8} textAnchor="end">
          {`${digits(st.nextBoundary)}° · ${rashiLabel((st.rashi + 1) % 12, pick)}`}
        </SvgText>
      </Svg>
      <ReadGrid>
        <Read label={pick(U.sunSid)} value={digits(formatDms(st.sidereal, false))} />
        <Read label={pick(U.rashi)} value={`${rashiLabel(st.rashi, pick)} ${digits(formatDms(st.degInRashi, false))}`} />
        <Read label={pick(U.nextBoundary)} value={`${digits(st.nextBoundary)}° · ${pick(SANKRANTI_NAMES[(st.rashi + 1) % 12]!)}`} />
        <Read label={pick(U.arcLeft)} value={digits(formatDms(st.toNextDeg, false))} />
        <Read label={pick(U.timeLeft)} value={fmtDur(st.endMs - snap.ms, pick, digits)} />
        <Read label={pick(U.nextAt)} value={fmtNpt(st.endMs, ne, digits)} />
      </ReadGrid>
      <Small>
        {pick(U.rootNote)} {digits(speed.toFixed(4))}
        {pick(U.degPerDay)}
      </Small>
    </View>
  );
}

/* ── Lesson 2: the twelve, one selected ────────────────────────────── */

export function SankrantiChips({ value, onPick, pick }: { value: number; onPick: (k: number) => void; pick: Pick }) {
  return (
    <View className="gap-1.5">
      <Small>{pick(U.pickSankranti)}</Small>
      <Chips>
        {SANKRANTI_NAMES.map((n, k) => (
          <Chip key={k} label={`${RASHIS[k]!.glyph} ${pick(n)}`} on={value === k} onPress={() => onPick(k)} />
        ))}
      </Chips>
    </View>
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
    <View className="gap-3">
      <ReadGrid>
        <Read label={pick(U.year)} value={yearLabel(year, ne, digits)} />
        <Read label={pick(U.system)} value={pick(SYSTEM_NAMES[snap.sys])} />
        <Read label={pick(U.ingressLon)} value={`${pick(U.nirayana)} ${digits(s.rashi * 30)}°00′00″ · ${pick(U.sayana)} ${digits(formatDms(s.tropical, false))}`} />
        <Read label={pick(U.instantUtc)} value={fmtUtc(s.ms, ne, digits)} />
        <Read label={pick(U.instantNpt)} value={fmtNpt(s.ms, ne, digits)} />
        <Read label={pick(U.opensMonth)} value={`${pick(SOLAR_MONTHS[s.rashi]!)} → ${bsMonthName(s.rashi, ne)}`} />
        <Read label={pick(U.monthLength)} value={fmtDur(s.monthMs, pick, digits)} />
        <Read label={pick(U.bsDay)} value={open.bs ? `${digits(open.bs.year)} ${(ne ? BS_MONTHS_NE : BS_MONTH_NAMES)[open.bs.month - 1]} ${digits(open.bs.day)}` : "—"} />
        <Read label={pick(U.bsOfficial)} value={official ? fmtDay(official, ne, digits) : "—"} />
      </ReadGrid>
      <Small>{pick(RULE_TEXT[open.rule])}</Small>
      <Small>{official ? (same ? `✓ ${pick(U.matches)}` : `≠ ${pick(U.differs)}`) : pick(U.noTable)}</Small>
      {extra}
      <Chips>
        <Chip label={pick(U.jump)} onPress={() => onJump(s.ms)} />
      </Chips>
    </View>
  );
}

/** The twelve consecutive ingresses and each month's length. */
export function MonthTimeline({ simRef, sk, onPick, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef; onPick: (k: number) => void }) {
  const snap = useSnap(simRef, sk);
  const data = safe(() => sankrantiYear(solarYearOf(snap.ms, snap.sys), snap.sys));
  if (!data) return <ErrorNote pick={pick} />;
  const list = data;
  const min = Math.min(...list.map((s) => s.monthMs));
  const max = Math.max(...list.map((s) => s.monthMs));
  const total = list.reduce((a, s) => a + s.monthMs, 0);
  return (
    <View className="gap-2">
      <Small>{pick(U.monthsTitle)}</Small>
      <View>
        <Row head cells={[pick(U.month), pick(U.instantNpt), pick(U.monthLength)]} />
        {list.map((s) => {
          const w = 30 + ((s.monthMs - min) / Math.max(1, max - min)) * 70;
          return (
            <View key={s.rashi}>
              <Row on={s.rashi === snap.rashi} onPress={() => onPick(s.rashi)} cells={[rashiLabel(s.rashi, pick), fmtNpt(s.ms, ne, digits), fmtDur(s.monthMs, pick, digits)]} />
              <View className="mb-1 h-1.5 self-end rounded-full" style={{ width: `${w / 3}%`, backgroundColor: C.sid, opacity: 0.7 }} />
            </View>
          );
        })}
      </View>
      <Small>
        {pick(U.total)}: {fmtDur(total, pick, digits)} ({digits((total / DAY).toFixed(4))} {pick(U.days)})
      </Small>
      <Small>{pick(U.monthsNote)}</Small>
    </View>
  );
}

/* ── Lesson 4: the instant and the day ─────────────────────────────── */

export function DayTimeline({ simRef, sk, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef }) {
  const colors = useThemeColors();
  const snap = useSnap(simRef, sk);
  const data = safe(() => {
    const s = sankrantiYear(solarYearOf(snap.ms, snap.sys), snap.sys)[snap.rashi]!;
    return { s, open: monthOpening(s.rashi, s.ms) };
  });
  if (!data) return <ErrorNote pick={pick} />;
  const { s, open } = data;
  const t = open.timeline;
  const pos = (ms: number) => 10 + ((ms - t.midnightMs) / DAY) * 300;
  const hm = (ms: number) => digits(localParts(ms, t.tzMin).time);
  const fg = colors.foreground;
  const marks: { ms: number | null; label: string; color: string }[] = [
    { ms: t.midnightMs, label: pick(U.midnight), color: fg },
    { ms: t.sunriseMs, label: pick(U.sunrise), color: C.sun },
    { ms: t.sunsetMs, label: pick(U.sunset), color: C.arc },
    { ms: t.nextMidnightMs, label: pick(U.nextMidnight), color: fg },
  ];
  return (
    <View className="gap-3">
      <Small>
        {pick(SANKRANTI_NAMES[s.rashi]!)} · {fmtDay(t.civilDay, ne, digits)}
      </Small>
      <Svg viewBox="0 0 320 80" width="100%" height={80} color={fg} accessibilityLabel={`${pick(U.instant)} ${hm(s.ms)}`}>
        <Rect x="10" y="26" width="300" height="10" rx="5" fill="currentColor" opacity={0.12} />
        {t.sunriseMs !== null && t.sunsetMs !== null ? <Rect x={pos(t.sunriseMs)} y="26" width={pos(t.sunsetMs) - pos(t.sunriseMs)} height="10" fill={C.sun} opacity={0.35} /> : null}
        {marks.map((m, i) =>
          m.ms === null ? null : (
            <G key={i}>
              <Line x1={pos(m.ms)} x2={pos(m.ms)} y1="22" y2="40" stroke={m.color} strokeWidth="1.5" />
              <SvgText x={pos(m.ms)} y={i % 2 ? 54 : 66} fontSize="8.5" textAnchor={i === 0 ? "start" : i === 3 ? "end" : "middle"} fill="currentColor" opacity={0.85}>
                {`${m.label} ${hm(m.ms)}`}
              </SvgText>
            </G>
          ),
        )}
        <Line x1={pos(s.ms)} x2={pos(s.ms)} y1="10" y2="40" stroke={C.sid} strokeWidth="2.5" />
        <Circle cx={pos(s.ms)} cy="10" r="4" fill={C.sid} />
        <SvgText x={Math.min(300, Math.max(20, pos(s.ms))) + (pos(s.ms) > 220 ? -8 : 8)} y="8" fontSize="9" fill={C.sid} fontWeight="600" textAnchor={pos(s.ms) > 220 ? "end" : "start"}>
          {`${pick(U.instant)} ${hm(s.ms)}`}
        </SvgText>
      </Svg>
      {t.sunriseMs === null || t.sunsetMs === null ? <Small>{pick(U.noRise)}</Small> : null}
      <ReadGrid>
        <Read label={pick(U.instantNpt)} value={fmtNpt(s.ms, ne, digits)} />
        <Read label={pick(U.event)} value={pick(t.phase === "beforeSunrise" ? U.beforeSunrise : t.phase === "afterSunset" ? U.afterSunset : U.daytime)} />
        <Read label={pick(U.bsDay)} value={fmtDay(open.openingDay, ne, digits)} />
      </ReadGrid>
      <Small>{pick(RULE_TEXT[open.rule])}</Small>
      <Small>{pick(U.ruleNote)}</Small>
    </View>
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
    <View className="gap-3">
      <YearStep year={year} onYear={onYear} pick={pick} digits={digits} ne={ne} />
      <ReadGrid>
        <Read label={pick(evName)} value={fmtNpt(p.tropicalMs, ne, digits)} />
        <Read label={pick(SANKRANTI_NAMES[rashi]!)} value={fmtNpt(p.siderealMs, ne, digits)} />
        <Read label={pick(U.gap)} value={fmtDays(p.gapDays, pick, digits)} />
        <Read label={`${pick(U.ayanamsha)} (${pick(SYSTEM_NAMES[snap.sys])})`} value={digits(formatDms(p.ayanamsha, false))} />
        <Read label={`${pick(evName)}: ${pick(U.tropicalLon)} / ${pick(U.siderealLon)}`} value={`${digits(lon)}° / ${digits(sidAtTrop.toFixed(2))}°`} />
        <Read label={`${pick(SANKRANTI_NAMES[rashi]!)}: ${pick(U.tropicalLon)} / ${pick(U.siderealLon)}`} value={`${digits(wrap360(lon + p.ayanamsha).toFixed(2))}° / ${digits(lon)}°`} />
        <Read label={pick(U.meanEstimate)} value={`≈ ${fmtDays(p.meanDays, pick, digits)}`} />
      </ReadGrid>
      <Small>{pick(U.estimateNote)}</Small>
    </View>
  );
}

/* ── Lesson 7: solar months and seasons (context only) ─────────────── */

export function SeasonStrip({ simRef, sk, pick, ne }: Omit<Base, "digits"> & { simRef: SimRef; sk: SkRef }) {
  const snap = useSnap(simRef, sk);
  const here = safe(() => sunState(snap.ms, snap.sys).rashi) ?? -1;
  return (
    <View className="gap-2">
      <Small>{pick(U.seasonsTitle)}</Small>
      <View>
        <Row head cells={[pick(U.month), pick(U.bsMonth), pick(U.ritu), pick(U.weather)]} />
        {SEASON_CONTEXT.map((c, k) => (
          <Row key={k} on={k === here} cells={[rashiLabel(k, pick), bsMonthName(k, ne), pick(c.ritu), `${["○", "◐", "●"][c.wet]} ${pick(c.weather)}`]} />
        ))}
      </View>
      <Small>{pick(U.seasonsNote)}</Small>
    </View>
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
    <View className="gap-3">
      <YearStep year={year} onYear={onYear} pick={pick} digits={digits} ne={ne} />
      <View>
        <Row head cells={[pick(U.event), pick(U.definition), pick(U.when)]} />
        {rows.map(([n, d, ms, color]) => (
          <Row key={n} cells={[n, d, fmtNpt(ms, ne, digits)]} colors={[color]} />
        ))}
      </View>
      <ReadGrid>
        <Read label={`${pick(U.juneSolstice)} → ${pick(SANKRANTI_NAMES[3]!)}`} value={fmtDays(june.gapDays, pick, digits)} />
        <Read label={`${pick(U.decSolstice)} → ${pick(SANKRANTI_NAMES[9]!)}`} value={fmtDays(dec.gapDays, pick, digits)} />
        <Read label={pick(U.ayanamsha)} value={digits(formatDms(june.ayanamsha, false))} />
      </ReadGrid>
    </View>
  );
}

/* ── The annual timeline that ties the page together ───────────────── */

export type TimelineEvent = { kind: "sankranti"; rashi: number; ms: number } | { kind: "season"; index: 0 | 1 | 2 | 3; ms: number };

export function AnnualTimeline({ simRef, sk, onEvent, pick, digits, ne }: Base & { simRef: SimRef; sk: SkRef; onEvent: (e: TimelineEvent) => void }) {
  const colors = useThemeColors();
  const [width, setWidth] = useState(320);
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
  // Taps land on the nearest mark: the drawing is 320 wide, the view `width` pixels.
  const tap = (px: number, py: number) => {
    const vx = (px / Math.max(1, width)) * 320;
    const vy = (py / Math.max(1, (width * 70) / 320)) * 70;
    if (vy < 30 && seasons.length) {
      const e = seasons.reduce((a, b) => (Math.abs(x(b.ms) - vx) < Math.abs(x(a.ms) - vx) ? b : a));
      if (Math.abs(x(e.ms) - vx) < 14) return onEvent({ kind: "season", index: e.index, ms: e.ms });
    }
    const s = list.reduce((a, b) => (Math.abs(x(b.ms) - vx) < Math.abs(x(a.ms) - vx) ? b : a));
    onEvent({ kind: "sankranti", rashi: s.rashi, ms: s.ms });
  };
  return (
    <Card title={`${pick(U.timelineTitle)} · ${yearLabel(year, ne, digits)}`}>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderRelease={(e) => tap(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        accessibilityRole="adjustable"
        accessibilityLabel={pick(U.timelineTitle)}
      >
        <Svg viewBox="0 0 320 70" width="100%" height={(width * 70) / 320} color={colors.foreground} pointerEvents="none">
          <Line x1="8" x2="312" y1="34" y2="34" stroke={C.sid} strokeOpacity={0.5} strokeWidth="2" />
          {list.map((s) => (
            <G key={s.rashi}>
              <Line x1={x(s.ms)} x2={x(s.ms)} y1="27" y2="41" stroke={C.sid} strokeWidth={s.rashi === snap.rashi ? 3 : 1.5} />
              <SvgText x={x(s.ms) + 0.5 * ((s.monthMs / (end - start)) * 304)} y="54" fontSize="9" textAnchor="middle" fill="currentColor" opacity={s.rashi === st.rashi ? 1 : 0.6}>
                {RASHIS[s.rashi]!.glyph}
              </SvgText>
            </G>
          ))}
          {seasons.map((e) => (
            <G key={e.ms}>
              <Path d={`M${x(e.ms)} 30 l-4 -7 h8 z`} fill={C.trop} />
              <SvgText x={x(e.ms)} y="17" fontSize="7.5" textAnchor="middle" fill={C.trop}>
                {pick(seasonName[e.index]!)}
              </SvgText>
            </G>
          ))}
          {snap.ms >= start && snap.ms < end ? (
            <G>
              <Line x1={x(snap.ms)} x2={x(snap.ms)} y1="22" y2="46" stroke={C.sun} strokeWidth="2" />
              <Circle cx={x(snap.ms)} cy="34" r="4.5" fill={C.sun} />
            </G>
          ) : null}
        </Svg>
      </View>
      <View className="mt-2">
        <ReadGrid>
          <Read label={pick(U.date)} value={fmtNpt(snap.ms, ne, digits)} />
          <Read label={pick(U.sunTrop)} value={digits(formatDms(st.tropical, false))} />
          <Read label={pick(U.sunSid)} value={digits(formatDms(st.sidereal, false))} />
          <Read label={pick(U.month)} value={`${rashiLabel(st.rashi, pick)} (${bsMonthName(st.rashi, ne)})`} />
          <Read label={pick(U.elapsed)} value={fmtDays(st.elapsedDays, pick, digits)} />
          <Read label={pick(U.remaining)} value={fmtDays(st.remainingDays, pick, digits)} />
        </ReadGrid>
      </View>
      <Small className="mt-2">{pick(U.timelineNote)}</Small>
    </Card>
  );
}

