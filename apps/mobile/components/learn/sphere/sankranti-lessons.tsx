/**
 * /learn/sankranti in the app: the ten sankranti lessons and then the twelve
 * Baisakh lessons (the year opening at Mesha, 29–32-day months and perihelion,
 * seasons against the sidereal months, ayana in the calendar, where BS is
 * heading) on one shared Sun-centred scene. Numbers come from
 * @vedic-patro/domain (baisakh-lab on top of sankranti-lab). The website's
 * drawing of the same lessons is its `sankranti/BaisakhBody`.
 */
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import Slider from "@react-native-community/slider";
import { illustration } from "@vedic-patro/design-tokens";
import { BS_MONTHS_NE, BS_MONTH_NAMES } from "@vedic-patro/domain/calendar/bs-calendar";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { apsidesRow, driftDaysPerCentury, epochRow, EPOCH_YEARS, isPreciseEpoch, rituOfBsMonth, sayanaRitu, seasonsInMonths } from "@vedic-patro/domain/learn/baisakh-lab";
import { BAISAKH_INTRO, BAISAKH_LOOK, BAISAKH_STAGE_TITLES, BAISAKH_UI as B } from "@vedic-patro/domain/learn/baisakh-lab-copy";
import { bsMonthOfRashi, nepalTzMin, siderealSun, sunState, type SankSystem } from "@vedic-patro/domain/learn/sankranti-lab";
import { SANK_INTRO, SANK_LOOK, SANK_SOURCES, SANK_STAGE_TITLES, SANK_UI as U, SYSTEM_NAMES } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { RITU } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { SANK_BOOK, STAGE_OFFSETS, STAGE_RASHI } from "@vedic-patro/ui/sphere3d/sim/sank-sim";
import { localParts } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import type { SphereBook } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { bsMonthName, fmtDays, fmtNpt, rashiLabel, safe, useSnap } from "@vedic-patro/ui/sphere3d/sim/sank-format";
import { useThemeColors } from "@/lib/theme-context";
import { SankControls, SankLessonScreen, type LessonKit, type SankLesson } from "./SankLessonScreen";
import { FourEvents, MonthTimeline, PairCompare, SankrantiInfo, SeasonStrip, SystemPick, WhenControls, YearStep, type Base } from "./sank-cards";
import { Chip, Chips, ErrorNote, Read, ReadGrid, Row, Small } from "./lesson-ui";

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const BOTH = [2, 3, 4, 6, 7, 8, 9, 10, 11, 12];

const BAISAKH_BOOK: SphereBook = {
  stagesOf: {
    ySun: ALL,
    yOrbit: ALL,
    ySight: ALL,
    sSid: ALL,
    sTrop: BOTH,
    sSeason: [2, 3, 4, 6, 7, 8, 9, 10, 11, 12],
    sSel: [1, 5, 8],
    sProgress: [1, 5, 8],
    sOffset: BOTH,
    sApsis: [5],
  },
  poses: Object.fromEntries(ALL.map((k) => [k, [0, 26, 20]])) as Record<number, [number, number, number]>,
  spacePoses: Object.fromEntries(ALL.map((k) => [k, BOTH.includes(k) ? [0, 27, 15] : [0, 25, 19]])) as Record<number, [number, number, number]>,
};

const BAISAKH_LESSON: SankLesson = {
  book: BAISAKH_BOOK,
  stageRashi: { 1: 0, 2: 0, 3: 0, 4: 0, 9: 9, 11: 9, 12: 0 },
  stageOffsets: { 2: [0], 3: [0], 4: [0], 7: [0], 9: [90, 270], 11: [270], 12: [0] },
  both: BOTH,
  intro: BAISAKH_INTRO,
  titles: BAISAKH_STAGE_TITLES,
  look: BAISAKH_LOOK,
  sectionOf: (e) => (e.kind === "sankranti" ? (e.rashi === 0 ? 1 : e.rashi === 3 || e.rashi === 9 ? 9 : 5) : [2, 9, 6, 9][e.index]!),
  Controls: BaisakhControls,
};

/** The section a timeline event belongs to. */
const SECTION_OF_RASHI: Record<number, number> = { 0: 3, 3: 6, 9: 9 };
const SECTION_OF_SEASON: Record<number, number> = { 0: 5, 1: 6, 2: 2, 3: 10 };
const SANK_LESSON: SankLesson = {
  book: SANK_BOOK,
  stageRashi: STAGE_RASHI,
  stageOffsets: STAGE_OFFSETS,
  both: [5, 6, 8, 10],
  intro: SANK_INTRO,
  titles: SANK_STAGE_TITLES,
  look: SANK_LOOK,
  sources: SANK_SOURCES,
  sectionOf: (e) => (e.kind === "sankranti" ? (SECTION_OF_RASHI[e.rashi] ?? 2) : SECTION_OF_SEASON[e.index]!),
  Controls: SankControls,
};

/** Lessons the sankranti chapters take before the Baisakh ones start. */
const SANK_STAGES = 10;
const shift = <T,>(rec: Partial<Record<number, T>>): Record<number, T> => Object.fromEntries(Object.entries(rec).map(([k, v]) => [Number(k) + SANK_STAGES, v as T]));
const S1 = SANK_LESSON;
const S2 = BAISAKH_LESSON;
const JOINED: SankLesson = {
  book: {
    stagesOf: Object.fromEntries(
      [...new Set([...Object.keys(S1.book.stagesOf), ...Object.keys(S2.book.stagesOf)])].map((key) => [key, [...(S1.book.stagesOf[key] ?? []), ...(S2.book.stagesOf[key] ?? []).map((n) => n + SANK_STAGES)]]),
    ),
    poses: { ...S1.book.poses, ...shift(S2.book.poses) },
    spacePoses: { ...S1.book.spacePoses, ...shift(S2.book.spacePoses ?? {}) },
  },
  stageRashi: { ...S1.stageRashi, ...shift(S2.stageRashi) },
  stageOffsets: { ...S1.stageOffsets, ...shift(S2.stageOffsets) },
  both: [...S1.both, ...S2.both.map((n) => n + SANK_STAGES)],
  intro: S1.intro,
  titles: { ...S1.titles, ...shift(S2.titles) },
  look: { ...S1.look, ...shift(S2.look) },
  sources: S1.sources,
  sectionOf: S1.sectionOf,
  Controls: JoinedControls,
};

function JoinedControls({ stage, k }: { stage: number; k: LessonKit }) {
  return stage > SANK_STAGES ? <S2.Controls stage={stage - SANK_STAGES} k={k} /> : <S1.Controls stage={stage} k={k} />;
}

export function SankrantiYearScreen({ page, header, footer }: { page: MergedPage; header?: ReactNode; footer?: ReactNode }) {
  return <SankLessonScreen page={page} lesson={JOINED} header={header} footer={footer} />;
}

function BaisakhControls({ stage, k }: { stage: number; k: LessonKit }) {
  const { simRef, skRef, sk, base, setSk, jumpTo, toYear, toYearOf, refresh } = k;
  const { pick } = base;
  const system = <SystemPick value={sk.sys} onPick={(m: SankSystem) => setSk({ sys: m })} pick={pick} />;
  const when = <WhenControls simRef={simRef} playing={k.playing} onPlay={() => k.setPlaying(!simRef.current.playing)} onChange={refresh} {...base} />;
  switch (stage) {
    case 1:
      return (
        <>
          {when}
          {system}
          <SankrantiInfo simRef={simRef} sk={skRef} onJump={jumpTo} {...base} />
        </>
      );
    case 2:
      return (
        <>
          {system}
          <PairCompare lon={0} simRef={simRef} sk={skRef} onYear={(y) => toYearOf(0, y)} {...base} />
        </>
      );
    case 3:
      return <EpochCompare k={k} drift={false} />;
    case 4:
      return (
        <>
          {system}
          <EpochCompare k={k} drift />
        </>
      );
    case 5:
      return (
        <>
          {system}
          <ApsidesCard k={k} />
          <MonthTimeline simRef={simRef} sk={skRef} onPick={(r) => setSk({ rashi: r })} {...base} />
        </>
      );
    case 6:
      return (
        <>
          {system}
          <SeasonsInMonths k={k} />
        </>
      );
    case 7:
      return (
        <>
          {system}
          <AnchorCompare k={k} />
        </>
      );
    case 8:
      return (
        <>
          {when}
          <TodayRitu k={k} />
        </>
      );
    case 9:
      return (
        <>
          {system}
          <FourEvents simRef={simRef} sk={skRef} onYear={toYear} {...base} />
        </>
      );
    case 10:
      return <SeasonStrip simRef={simRef} sk={skRef} pick={pick} ne={base.ne} />;
    case 11:
      return (
        <>
          {system}
          <PairCompare lon={270} simRef={simRef} sk={skRef} onYear={(y) => toYearOf(9, y)} {...base} />
        </>
      );
    case 12:
      return (
        <>
          {system}
          <FutureTable k={k} />
        </>
      );
    default:
      return null;
  }
}

/* ── Cards ─────────────────────────────────────────────────────────── */

const yearOfSnap = (ms: number) => new Date(ms).getUTCFullYear();
const RITU_NAME = (i: number, ne: boolean) => (ne ? RITU[i]![3] : RITU[i]![1]);
/** A sidereal longitude as "rashi deg°", rounded first so 179.99° reads Tula 0.0°, not Kanya 30.0°. */
const placeOf = (lon: number, { pick, digits }: Base) => {
  const l = (Math.round(lon * 10) / 10) % 360;
  return `${rashiLabel(Math.floor(l / 30), pick)} ${digits((l % 30).toFixed(1))}°`;
};
/** Days between Mesha and the equinox, as "same day" or "n days after/before". */
const gapText = (days: number, { pick, digits }: Base) => (Math.abs(days) < 0.5 ? pick(B.sameDay) : `${fmtDays(Math.abs(days), pick, digits)} ${pick(days < 0 ? B.before : B.after)}`);
/** An instant on the Nepal clock as an AD date (Nepali: month number, never an English month name). */
const adAt = (ms: number, { ne, digits }: Base) => {
  const { date, time } = localParts(ms, nepalTzMin(ms));
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return ne ? `${B.ad.ne} ${digits(y)} ${digits(m)} ${B.monthNo.ne} ${digits(d)} ${B.dayNo.ne} · ${digits(time)}` : `${date} · ${time}`;
};
const fixed2 = (x: number) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2);

/** A year from 0 to 3000 CE, with the years the chapter names; picking one moves the clock to its Mesha sankranti. */
function EpochYear({ k, year }: { k: LessonKit; year: number }) {
  const { pick, digits } = k.base;
  const colors = useThemeColors();
  const [drag, setDrag] = useState<number | null>(null);
  const go = (y: number) => {
    const r = safe(() => epochRow(Math.min(EPOCH_YEARS.to, Math.max(EPOCH_YEARS.from, Math.round(y))), k.skRef.current.sys));
    if (r) k.jumpTo(r.meshaMs);
  };
  const presets = [285, 1000, 1500, new Date().getUTCFullYear(), 2500, 3000];
  return (
    <View className="gap-2">
      <Small>
        {pick(U.year)} ({pick(B.ad)}) · {digits(drag ?? year)}
      </Small>
      <Slider
        minimumValue={EPOCH_YEARS.from}
        maximumValue={EPOCH_YEARS.to}
        step={1}
        value={year}
        onValueChange={setDrag}
        onSlidingComplete={(v) => {
          setDrag(null);
          go(v);
        }}
        minimumTrackTintColor={illustration.amber70}
        maximumTrackTintColor={colors.border}
        thumbTintColor={illustration.amber70}
        accessibilityLabel={pick(U.year)}
      />
      <Chips>
        {presets.map((y) => (
          <Chip key={y} label={digits(y)} on={y === year} onPress={() => go(y)} />
        ))}
      </Chips>
    </View>
  );
}

/** Lessons 3–4: the March equinox and Mesha sankranti of any year, with what the sky did on that day. */
function EpochCompare({ k, drift }: { k: LessonKit; drift: boolean }) {
  const snap = useSnap(k.simRef, k.skRef);
  const { pick, digits } = k.base;
  const year = yearOfSnap(snap.ms);
  const r = safe(() => epochRow(year, snap.sys));
  const rate = drift ? safe(() => driftDaysPerCentury(year, snap.sys)) : null;
  if (!r) return <ErrorNote pick={pick} />;
  return (
    <View className="gap-3">
      <Small>{pick(B.epochTitle)}</Small>
      <EpochYear k={k} year={year} />
      <ReadGrid>
        <Read label={pick(B.equinox)} value={adAt(r.equinoxMs, k.base)} />
        <Read label={pick(B.mesha)} value={adAt(r.meshaMs, k.base)} />
        <Read label={pick(B.gap)} value={gapText(r.gapDays, k.base)} />
        <Read label={`${pick(U.ayanamsha)} (${pick(SYSTEM_NAMES[snap.sys])})`} value={digits(formatDms(r.ayanamsha, false))} />
        <Read label={pick(B.decl)} value={`${digits(fixed2(r.declAtMesha))}°`} />
        <Read label={pick(B.dayLen)} value={`${digits(r.dayHoursAtMesha.toFixed(2))} ${pick(B.hours)}`} />
        {rate !== null ? <Read label={pick(B.drift)} value={`${digits(rate.toFixed(2))} ${pick(B.perCentury)}`} /> : null}
      </ReadGrid>
      {isPreciseEpoch(year) ? null : <Small>⚠ {pick(B.approxYear)}</Small>}
    </View>
  );
}

/** Lesson 5: perihelion and aphelion of the shown year, and where the Sun stands among the rashis then. */
function ApsidesCard({ k }: { k: LessonKit }) {
  const snap = useSnap(k.simRef, k.skRef);
  const { pick, digits, ne } = k.base;
  const year = yearOfSnap(snap.ms);
  const a = safe(() => apsidesRow(year, snap.sys));
  if (!a) return <ErrorNote pick={pick} />;
  const dist = (mkm: number) => (ne ? `${digits((mkm / 10).toFixed(2))} ${pick(B.mkm)}` : `${mkm.toFixed(1)} ${pick(B.mkm)}`);
  const rows = [
    [B.perihelion, a.perihelion],
    [B.aphelion, a.aphelion],
  ] as const;
  return (
    <View className="gap-3">
      <Small>{pick(B.apsidesTitle)}</Small>
      <YearStep year={year} onYear={k.toYear} {...k.base} />
      {rows.map(([name, p]) => (
        <View key={name.en} className="gap-2">
          <ReadGrid>
            <Read label={pick(name)} value={fmtNpt(p.ms, ne, digits)} />
            <Read label={pick(B.distance)} value={dist(p.distanceMkm)} />
            <Read label={pick(B.sunAt)} value={placeOf(p.sidereal, k.base)} />
            <Read label={pick(B.speed)} value={`${digits(p.speed.toFixed(3))}°/${pick(U.days)}`} />
          </ReadGrid>
          <Chips>
            <Chip label={pick(U.jump)} onPress={() => k.jumpTo(p.ms)} />
          </Chips>
        </View>
      ))}
      <Small>
        {pick(B.afterSolstice)}: {fmtDays(a.perihelionAfterSolstice, pick, digits)}
      </Small>
    </View>
  );
}

const SEASON_NAMES = [U.equinox, U.juneSolstice, U.septEquinox, U.decSolstice];

/** Lesson 6: which sidereal month holds each equinox and solstice this year. */
function SeasonsInMonths({ k }: { k: LessonKit }) {
  const snap = useSnap(k.simRef, k.skRef);
  const { pick, digits, ne } = k.base;
  const year = yearOfSnap(snap.ms);
  const list = safe(() => seasonsInMonths(year, snap.sys));
  if (!list) return <ErrorNote pick={pick} />;
  return (
    <View className="gap-2">
      <Small>{pick(B.seasonsTitle)}</Small>
      <YearStep year={year} onYear={k.toYear} {...k.base} />
      <View>
        <Row head cells={[pick(B.event), pick(U.instantNpt), pick(B.solarMonth), pick(B.bsDate)]} />
        {list.map((e, i) => (
          <Row
            key={e.event}
            onPress={() => k.jumpTo(e.ms)}
            cells={[
              pick(SEASON_NAMES[i]!),
              fmtNpt(e.ms, ne, digits),
              `${placeOf(e.rashi * 30 + e.degInRashi, k.base)} ${pick(B.intoMonth)}`,
              e.bs ? `${digits(e.bs.year)} ${(ne ? BS_MONTHS_NE : BS_MONTH_NAMES)[e.bs.month - 1]} ${digits(e.bs.day)}` : pick(B.outside),
            ]}
          />
        ))}
      </View>
    </View>
  );
}

/** Lesson 7: Baisakh 1 held to the stars (Mesha sankranti) or to the season (the March equinox). */
function AnchorCompare({ k }: { k: LessonKit }) {
  const snap = useSnap(k.simRef, k.skRef);
  const { pick } = k.base;
  const year = yearOfSnap(snap.ms);
  const r = safe(() => epochRow(year, snap.sys));
  const sidAtEq = r ? safe(() => siderealSun(r.equinoxMs, snap.sys)) : null;
  if (!r || sidAtEq === null) return <ErrorNote pick={pick} />;
  return (
    <View className="gap-3">
      <Small>{pick(B.anchorTitle)}</Small>
      <EpochYear k={k} year={year} />
      <View className="gap-2">
        <Small className="font-semibold uppercase">{pick(B.anchorStars)}</Small>
        <ReadGrid>
          <Read label={pick(B.baisakh1)} value={adAt(r.meshaMs, k.base)} />
          <Read label={pick(B.vsEquinox)} value={gapText(r.gapDays, k.base)} />
          <Read label={pick(B.sunAtStart)} value={placeOf(0, k.base)} />
        </ReadGrid>
      </View>
      <View className="gap-2">
        <Small className="font-semibold uppercase">{pick(B.anchorSeasons)}</Small>
        <ReadGrid>
          <Read label={pick(B.baisakh1)} value={adAt(r.equinoxMs, k.base)} />
          <Read label={pick(B.vsEquinox)} value={pick(B.sameDay)} />
          <Read label={pick(B.sunAtStart)} value={placeOf(sidAtEq, k.base)} />
        </ReadGrid>
      </View>
      <Small>{pick(B.anchorNote)}</Small>
    </View>
  );
}

/** Lesson 8: the month from the stars, the ṛtu two ways — by the Sun's tropical place and by the texts' month names. */
function TodayRitu({ k }: { k: LessonKit }) {
  const snap = useSnap(k.simRef, k.skRef);
  const { pick, ne } = k.base;
  const st = safe(() => sunState(snap.ms, snap.sys));
  if (!st) return <ErrorNote pick={pick} />;
  const bySun = sayanaRitu(st.tropical);
  const byName = rituOfBsMonth(bsMonthOfRashi(st.rashi));
  return (
    <View className="gap-2">
      <Small>{pick(B.todayTitle)}</Small>
      <ReadGrid>
        <Read label={pick(B.monthNow)} value={`${bsMonthName(st.rashi, ne)} · ${rashiLabel(st.rashi, pick)}`} />
        <Read label={pick(B.rituSayana)} value={RITU_NAME(bySun, ne)} />
        <Read label={pick(B.rituText)} value={RITU_NAME(byName, ne)} />
      </ReadGrid>
      <Small>{pick(bySun === byName ? B.rituSame : B.rituDiffer)}</Small>
    </View>
  );
}

/** Lesson 12: Baisakh 1 across the centuries, computed; a row moves the clock there. */
function FutureTable({ k }: { k: LessonKit }) {
  const snap = useSnap(k.simRef, k.skRef);
  const { pick, digits } = k.base;
  const years = [285, 1000, 1500, new Date().getUTCFullYear(), 2500, 3000];
  const rows = years.map((y) => ({ y, r: safe(() => epochRow(y, snap.sys)) }));
  const shown = yearOfSnap(snap.ms);
  return (
    <View className="gap-2">
      <Small>{pick(B.futureTitle)}</Small>
      <View>
        <Row head cells={[pick(B.ad), pick(B.mesha), pick(B.gap)]} />
        {rows.map(({ y, r }) => (
          <Row key={y} on={y === shown} onPress={r ? () => k.jumpTo(r.meshaMs) : undefined} cells={[digits(y), r ? adAt(r.meshaMs, k.base) : "—", r ? gapText(r.gapDays, k.base) : "—"]} />
        ))}
      </View>
      <Small>{pick(B.futureNote)}</Small>
    </View>
  );
}
