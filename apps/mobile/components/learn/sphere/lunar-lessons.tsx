/**
 * The app's lessons for the pages that add the Moon to the shared Sun-centred
 * scene: the lunar month, the five limbs (what-is-panchang) and the "lunar"
 * and "solar" scene pages (tithi, eclipses, hora, time scales, calendars …).
 * The Moon, the Sun–Moon angle and the tithi, nakshatra, yoga and karana dials
 * are the UI kit's `LunarParts`; every number comes from
 * @vedic-patro/domain/learn/lunar-lab. The website's drawings are its
 * `lunar/LunarMonthBody`, `lunar/PanchangaBody` and `lunar/ScenePage`.
 */
import { useMemo, type ReactNode } from "react";
import { View } from "react-native";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { DAY, karanaNameIndex, lunations, namedMonths, nextKeyTithis, panchangaAt, prevNewMoon, siderealReturn, sunTravel, synodicReturn, tithiAt, tithisOfMonth, type TithiNow } from "@vedic-patro/domain/learn/lunar-lab";
import {
  LUNAR_INTRO,
  LUNAR_LOOK,
  LUNAR_MONTH_NAMES,
  LUNAR_STAGE_TITLES,
  LUNAR_UI as L,
  PANCHANGA_INTRO,
  PANCHANGA_LOOK,
  SCENE_INTRO,
  SCENE_LOOK,
} from "@vedic-patro/domain/learn/lunar-lab-copy";
import { nepalTzMin } from "@vedic-patro/domain/learn/sankranti-lab";
import {
  HORA_PLANETS,
  KARANA_NAMES,
  KARANA_NAMES_NE,
  NAKSHATRA_NAMES,
  NAKSHATRA_NAMES_NE,
  TITHI_NAMES,
  TITHI_NAMES_NE,
  VAARA_ENGLISH,
  VAARA_NAMES_NE,
  YOGA_NAMES,
  YOGA_NAMES_NE,
} from "@vedic-patro/domain/panchanga/engine/tables.generated";
import type { SphereBook } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { usePoll } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import { fmtNpt, safe } from "@vedic-patro/ui/sphere3d/sim/sank-format";
import { LUNAR_COLORS as LC, anglesAt } from "@vedic-patro/ui/sphere3d/sim/lunar-sim";
import { LunarParts } from "@vedic-patro/ui/sphere3d/LunarParts";
import type { LabelFn } from "./SphereStage";
import { SankLessonScreen, type LessonKit, type SankLesson } from "./SankLessonScreen";
import { SankrantiInfo, WhenControls } from "./sank-cards";
import { Bar, Card, Chip, Chips, Hud, Note, Read, ReadGrid, Row, Small } from "./lesson-ui";

const HOUR = 3600000;
const SOLAR_YEAR_DAYS = 365.2422;

/* ── Shared bits ───────────────────────────────────────────────────── */

const useMinute = (k: LessonKit) => usePoll(() => Math.floor(k.simRef.current.timeMs / 60000) * 60000);
const tithiName = (t: { index: number }, pick: (v: Bi) => string, ne: boolean) => (t.index === 29 ? pick(L.amavasya) : (ne ? TITHI_NAMES_NE : TITHI_NAMES)[t.index % 15]!);
const pakshaName = (index: number, pick: (v: Bi) => string) => pick(index < 15 ? L.shukla : L.krishna);
const nakName = (k: number, ne: boolean) => (ne ? NAKSHATRA_NAMES_NE : NAKSHATRA_NAMES)[k]!;
const hoursText = (ms: number, k: LessonKit) => `${k.base.digits((ms / HOUR).toFixed(1))} ${k.base.pick(L.hours)}`;
const daysText = (ms: number, k: LessonKit, dp = 2) => `${k.base.digits((ms / DAY).toFixed(dp))} ${k.base.pick(L.days)}`;
/** Move the clock into the middle of a span, so the scene shows it plainly. */
const jumpMid = (k: LessonKit, from: number, to: number) => k.jumpTo((from + to) / 2);
const When = ({ k }: { k: LessonKit }) => <WhenControls simRef={k.simRef} playing={k.playing} onPlay={() => k.setPlaying(!k.simRef.current.playing)} onChange={k.refresh} {...k.base} />;

function useTithi(k: LessonKit): TithiNow | null {
  const ms = useMinute(k);
  return useMemo(() => safe(() => tithiAt(ms)), [ms]);
}

/** The month (new moon to new moon) the clock is in, its tithis solved once per month. */
function useMonth(k: LessonKit) {
  const ms = useMinute(k);
  const hour = Math.floor(ms / HOUR);
  const nm = useMemo(() => safe(() => prevNewMoon(hour * HOUR)), [hour]);
  const tithis = useMemo(() => (nm === null ? null : safe(() => tithisOfMonth(nm))), [nm]);
  return { ms, nm, tithis };
}

/* ── Above the lessons: this month's thirty tithis ─────────────────── */

export function TithiStrip({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const { ms, nm, tithis } = useMonth(k);
  if (!tithis || nm === null) return null;
  const now = tithis.findIndex((t) => ms >= t.startMs && ms < t.endMs);
  const half = (from: number) => (
    <View className="flex-row flex-wrap gap-1">
      {tithis.slice(from, from + 15).map((t) => (
        <Chip key={t.index} label={digits((t.index % 15) + 1)} on={t.index === now} onPress={() => jumpMid(k, t.startMs, t.endMs)} className="min-w-9 items-center px-2" />
      ))}
    </View>
  );
  return (
    <Card title={pick(L.thisMonth)}>
      <View className="gap-2">
        <Small>
          {pick(L.shukla)} · {fmtNpt(nm, ne, digits)}
        </Small>
        {half(0)}
        <Small>{pick(L.krishna)}</Small>
        {half(15)}
        <Chips>
          <Chip label={`← ${pick(L.prevMonth)}`} onPress={() => k.jumpTo(nm - 15 * DAY)} />
          <Chip label={`${pick(L.nextMonth)} →`} onPress={() => k.jumpTo(tithis[29]!.endMs + 2 * DAY)} />
        </Chips>
        <Small>{pick(L.tapToJump)}</Small>
      </View>
    </Card>
  );
}

/* ── Lesson cards ──────────────────────────────────────────────────── */

/** The tithi running now, its paksha, start, end and length. */
export function TithiNowCard({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const t = useTithi(k);
  if (!t) return null;
  return (
    <ReadGrid>
      <Read label={pick(L.sunMoonAngle)} value={`${digits(t.elongation.toFixed(1))}°`} />
      <Read label={pick(L.tithi)} value={`${digits(t.index + 1)} · ${tithiName(t, pick, ne)}`} />
      <Read label={pick(L.paksha)} value={pakshaName(t.index, pick)} />
      <Read label={pick(L.started)} value={fmtNpt(t.startMs, ne, digits)} />
      <Read label={pick(L.ends)} value={fmtNpt(t.endMs, ne, digits)} />
      <Read label={pick(L.lasts)} value={hoursText(t.endMs - t.startMs, k)} />
    </ReadGrid>
  );
}

const KEY_LABEL = { chaturthi: L.chaturthi, ekadashiShukla: L.ekadashiShukla, purnima: L.purnima, ekadashiKrishna: L.ekadashiKrishna, amavasya: L.amavasyaKey } as const;

/** The next tithis fasts and festivals are set by; each jumps the scene to it. */
export function KeyTithis({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const hour = Math.floor(useMinute(k) / HOUR);
  const list = useMemo(() => safe(() => nextKeyTithis(hour * HOUR)), [hour]);
  if (!list) return null;
  return (
    <View className="gap-2">
      <Small>{pick(L.keyTitle)}</Small>
      <View>
        {list.map((t) => (
          <Row key={t.key} onPress={() => jumpMid(k, t.startMs, t.endMs)} cells={[pick(KEY_LABEL[t.key]), fmtNpt(t.startMs, ne, digits), hoursText(t.endMs - t.startMs, k)]} />
        ))}
      </View>
    </View>
  );
}

/** Twelve lunations against the solar year, and the slide a festival would make with no adhik month. */
function Drift({ k }: { k: LessonKit }) {
  const { pick, digits } = k.base;
  const day = Math.floor(useMinute(k) / DAY);
  const ls = useMemo(() => safe(() => lunations(day * DAY, 12)), [day]);
  if (!ls) return null;
  const twelve = (ls[11]!.endMs - ls[0]!.newMs) / DAY;
  const gap = SOLAR_YEAR_DAYS - twelve;
  return (
    <View className="gap-3">
      <Small>{pick(L.driftTitle)}</Small>
      <Bar label={pick(L.twelveMonths)} value={digits(twelve.toFixed(1))} frac={twelve / SOLAR_YEAR_DAYS} color={LC.moon} />
      <Bar label={pick(L.solarYear)} value={digits(SOLAR_YEAR_DAYS.toFixed(1))} frac={1} color={LC.sun} />
      <ReadGrid>
        <Read label={pick(L.shortBy)} value={`${digits(gap.toFixed(1))} ${pick(L.days)}`} />
        {[1, 3, 10, 33].map((y) => (
          <Read key={y} label={`${digits(y)} ${pick(L.yearsLater)} · ${pick(L.slide)}`} value={`${digits((gap * y).toFixed(0))} ${pick(L.days)}`} />
        ))}
      </ReadGrid>
      <Note>{pick(L.driftNote)}</Note>
      <Chips>
        <Chip label={`${pick(L.twelveMonths)} →`} onPress={() => k.jumpTo(ls[11]!.endMs)} />
      </Chips>
    </View>
  );
}

/** From now, when the Moon is back at the same stars and back at the same angle to the Sun. */
function Returns({ k }: { k: LessonKit }) {
  const { pick, digits } = k.base;
  const hour = Math.floor(useMinute(k) / HOUR);
  const ms = hour * HOUR;
  const r = useMemo(() => safe(() => ({ sid: siderealReturn(hour * HOUR), syn: synodicReturn(hour * HOUR) })), [hour]);
  if (!r) return null;
  return (
    <View className="gap-3">
      <Small>{pick(L.returnTitle)}</Small>
      <ReadGrid>
        <Read label={pick(L.sidereal)} value={daysText(r.sid - ms, k)} />
        <Read label={pick(L.synodic)} value={daysText(r.syn - ms, k)} />
        <Read label={pick(L.sunMoved)} value={`${digits(sunTravel(ms, r.syn).toFixed(1))}°`} />
      </ReadGrid>
      <Chips>
        <Chip label={`${pick(L.showSidereal)} →`} onPress={() => k.jumpTo(r.sid)} />
        <Chip label={`${pick(L.showSynodic)} →`} onPress={() => k.jumpTo(r.syn)} />
      </Chips>
    </View>
  );
}

/** The next thirteen lunations' lengths — none is exactly the mean. */
function MonthLengths({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const day = Math.floor(useMinute(k) / DAY);
  const ls = useMemo(() => safe(() => lunations(day * DAY, 13)), [day]);
  if (!ls) return null;
  const days = ls.map((l) => (l.endMs - l.newMs) / DAY);
  const lo = Math.min(...days);
  const hi = Math.max(...days);
  return (
    <View className="gap-2">
      <Small>{pick(L.lengthsTitle)}</Small>
      {ls.map((l, i) => (
        <Bar
          key={l.newMs}
          label={fmtNpt(l.newMs, ne, digits).split(" · ")[0]!}
          value={digits(days[i]!.toFixed(2))}
          frac={days[i]! - 29}
          color={days[i] === lo || days[i] === hi ? LC.arc : LC.moon}
          onPress={() => k.jumpTo(l.newMs)}
        />
      ))}
      <ReadGrid>
        <Read label={pick(L.mean)} value={`${digits((days.reduce((a, b) => a + b) / days.length).toFixed(2))} ${pick(L.days)}`} />
        <Read label={pick(L.shortest)} value={`${digits(lo.toFixed(2))} ${pick(L.days)}`} />
        <Read label={pick(L.longest)} value={`${digits(hi.toFixed(2))} ${pick(L.days)}`} />
      </ReadGrid>
    </View>
  );
}

/** How long each of this month's thirty tithis lasts. */
export function TithiLengths({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const { ms, tithis } = useMonth(k);
  if (!tithis) return null;
  const hours = tithis.map((t) => (t.endMs - t.startMs) / HOUR);
  const lo = Math.min(...hours);
  const hi = Math.max(...hours);
  return (
    <View className="gap-1.5">
      <Small>{pick(L.tithiLengths)}</Small>
      {tithis.map((t, i) => (
        <Bar
          key={t.index}
          label={`${pakshaName(t.index, pick).slice(0, ne ? 2 : 1)} ${digits((t.index % 15) + 1)}`}
          value={digits(hours[i]!.toFixed(1))}
          frac={(hours[i]! - 18) / 9}
          color={ms >= t.startMs && ms < t.endMs ? LC.sun : hours[i] === lo || hours[i] === hi ? LC.arc : LC.tithi}
          onPress={() => jumpMid(k, t.startMs, t.endMs)}
        />
      ))}
      <ReadGrid>
        <Read label={pick(L.shortest)} value={`${digits(lo.toFixed(1))} ${pick(L.hours)}`} />
        <Read label={pick(L.longest)} value={`${digits(hi.toFixed(1))} ${pick(L.hours)}`} />
      </ReadGrid>
    </View>
  );
}

/** The next thirteen months — full-moon nakshatra, the name it gives, the patro's name, adhik. */
export function MonthNames({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const ms = useMinute(k);
  const day = Math.floor(ms / DAY);
  const rows = useMemo(() => safe(() => namedMonths(day * DAY - 30 * DAY, 13)), [day]);
  if (!rows) return null;
  return (
    <View className="gap-2">
      <Small>{pick(L.namesTitle)}</Small>
      <View>
        <Row head cells={[pick(L.fullMoon), pick(L.nakshatra), pick(L.byNakshatra), pick(L.byRule)]} />
        {rows.map((m) => (
          <Row
            key={m.newMs}
            on={ms >= m.newMs && ms < m.endMs}
            onPress={() => k.jumpTo(m.fullMs)}
            cells={[fmtNpt(m.fullMs, ne, digits), nakName(m.nakshatra, ne), pick(LUNAR_MONTH_NAMES[m.nakshatraMonth]!), `${m.adhik ? `${pick(L.adhik)} ` : ""}${pick(LUNAR_MONTH_NAMES[m.month]!)}`]}
          />
        ))}
      </View>
      <Note>{pick(L.namesNote)}</Note>
      <Small>{pick(L.modelNote)}</Small>
    </View>
  );
}

/** Tithi, nakshatra (and pada), yoga and karana at the scene's time, each with when it ends. */
export function PanchangaNow({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const ms = useMinute(k);
  const p = useMemo(() => safe(() => panchangaAt(ms)), [ms]);
  if (!p) return null;
  const until = (end: number) => `${fmtNpt(end, ne, digits)} ${pick(L.until)}`;
  const t = p.tithi;
  return (
    <View className="gap-2">
      <Small>{pick(L.panchangaNow)}</Small>
      <ReadGrid>
        <Read label={`${pick(L.tithi)} · ${pick(t.index < 15 ? L.shukla : L.krishna)}`} value={tithiName(t, pick, ne)} />
        <Read label={pick(L.ends)} value={until(t.endMs)} />
        <Read label={`${pick(L.nakshatra)} · ${pick(L.pada)} ${digits(p.nakshatra.pada)}`} value={nakName(p.nakshatra.index, ne)} />
        <Read label={pick(L.ends)} value={until(p.nakshatra.endMs)} />
        <Read label={pick(L.yoga)} value={(ne ? YOGA_NAMES_NE : YOGA_NAMES)[p.yoga.index]!} />
        <Read label={pick(L.ends)} value={until(p.yoga.endMs)} />
        <Read label={pick(L.karana)} value={(ne ? KARANA_NAMES_NE : KARANA_NAMES)[karanaNameIndex(p.karana.index)]!} />
        <Read label={pick(L.ends)} value={until(p.karana.endMs)} />
      </ReadGrid>
    </View>
  );
}

/* ── Over the canvas ───────────────────────────────────────────────── */

export function LunarHud({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const t = useTithi(k);
  const ms = useMinute(k);
  if (!t) return null;
  const a = anglesAt(ms);
  const nk = Math.floor(((((a.moon - a.zero) % 360) + 360) % 360) / (360 / 27));
  return (
    <Hud
      title={fmtNpt(ms, ne, digits)}
      cells={[
        { label: pick(L.sunMoonAngle), value: `${digits(t.elongation.toFixed(1))}°`, color: LC.arc },
        { label: pakshaName(t.index, pick), value: tithiName(t, pick, ne), color: LC.tithi },
        { label: pick(L.nakshatra), value: nakName(nk, ne), color: LC.nak },
      ]}
    />
  );
}

export function LunarLabels({ label, k }: { label: LabelFn; k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const t = useTithi(k);
  const o = { dim: false } as const;
  return (
    <>
      {t ? label("l-moon", `${pick(L.moon)} · ${tithiName(t, pick, ne)}`, LC.moon, { strong: true, ...o }) : null}
      {t ? label("l-angle", `${digits(t.elongation.toFixed(1))}°`, LC.arc, { strong: true, ...o }) : null}
      {label("l-full", `${pick(L.fullMoon)} · ${digits(180)}°`, LC.tithi, o)}
      {label("l-new", `${pick(L.newMoon)} · ${digits(0)}° · ${pick(L.toSun)}`, LC.sun, o)}
      {Array.from({ length: 27 }, (_, i) => label(`l-nak-${i}`, nakName(i, ne), LC.nak, { layer: "zodiacBelt" }))}
    </>
  );
}

/* ── /learn/lunar-month ────────────────────────────────────────────── */

const ALL13 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const LUNAR_MONTH_BOOK: SphereBook = {
  stagesOf: { ySun: ALL13, yOrbit: ALL13, lOrbit: ALL13, lRays: ALL13, lTithi: [1, 2, 3, 5, 7, 8, 9], lArc: [1, 2, 3, 5, 7, 8, 9], lNak: [4, 6, 10, 11, 12, 13] },
  poses: Object.fromEntries(ALL13.map((k) => [k, [0, 26, 20]])) as Record<number, [number, number, number]>,
  spacePoses: { 1: [0, 9, 8.5], 2: [0, 9, 8.5], 3: [0, 17, 15], 4: [0, 11.5, 10], 5: [0, 9, 8.5], 6: [0, 11.5, 10], 7: [0, 17, 15], 8: [0, 17, 15], 9: [0, 17, 15], 10: [0, 11.5, 10], 11: [0, 11.5, 10], 12: [0, 11.5, 10], 13: [0, 11.5, 10] },
};

function LunarMonthControls({ stage, k }: { stage: number; k: LessonKit }) {
  const when = <When k={k} />;
  const cards: Record<number, ReactNode> = {
    1: (
      <>
        {when}
        <TithiNowCard k={k} />
      </>
    ),
    2: (
      <>
        {when}
        <KeyTithis k={k} />
      </>
    ),
    3: when,
    4: (
      <>
        <Returns k={k} />
        <MonthLengths k={k} />
      </>
    ),
    5: <TithiLengths k={k} />,
    6: <MonthNames k={k} />,
    7: <Drift k={k} />,
    8: when,
    9: when,
    10: <MonthNames k={k} />,
    11: when,
    12: when,
    13: when,
  };
  return cards[stage] ?? null;
}

const LUNAR_MONTH_LESSON: SankLesson = {
  book: LUNAR_MONTH_BOOK,
  stageRashi: {},
  stageOffsets: {},
  both: [],
  intro: LUNAR_INTRO,
  titles: LUNAR_STAGE_TITLES,
  look: LUNAR_LOOK,
  lookAll: SCENE_LOOK.lunar,
  sectionOf: () => 1,
  Controls: LunarMonthControls,
  ride: ALL13,
  noScales: true,
  Space: LunarParts,
  Labels: LunarLabels,
  Hud: LunarHud,
  Top: TithiStrip,
};

export function LunarMonthScreen({ page, header, footer }: { page: MergedPage; header?: ReactNode; footer?: ReactNode }) {
  return <SankLessonScreen page={page} lesson={LUNAR_MONTH_LESSON} header={header} footer={footer} />;
}

/* ── The "lunar" and "solar" scene pages ───────────────────────────── */

export type SceneKind = "lunar" | "solar";

const STAGES40 = Array.from({ length: 40 }, (_, i) => i + 1);
const pose = (p: [number, number, number]) => Object.fromEntries(STAGES40.map((k) => [k, p])) as Record<number, [number, number, number]>;

function LunarSceneControls({ stage, k }: { stage: number; k: LessonKit }) {
  return (
    <>
      <When k={k} />
      <PanchangaNow k={k} />
      {stage === 2 ? <KeyTithis k={k} /> : null}
      {stage === 3 ? <MonthNames k={k} /> : null}
    </>
  );
}

function SolarSceneControls({ k }: { stage: number; k: LessonKit }) {
  return (
    <>
      <When k={k} />
      <SankrantiInfo simRef={k.simRef} sk={k.skRef} onJump={k.jumpTo} {...k.base} />
    </>
  );
}

const SCENE_LESSONS: Record<SceneKind, SankLesson> = {
  lunar: {
    book: { stagesOf: { ySun: STAGES40, yOrbit: STAGES40, lOrbit: STAGES40, lRays: STAGES40, lTithi: STAGES40, lArc: STAGES40, lNak: STAGES40 }, poses: pose([0, 26, 20]), spacePoses: pose([0, 11.5, 10]) },
    stageRashi: {},
    stageOffsets: {},
    both: [],
    intro: SCENE_INTRO.lunar,
    titles: {},
    look: {},
    lookAll: SCENE_LOOK.lunar,
    sectionOf: () => 1,
    Controls: LunarSceneControls,
    ride: STAGES40,
    noScales: true,
    Space: LunarParts,
    Labels: LunarLabels,
    Hud: LunarHud,
    Top: TithiStrip,
  },
  solar: {
    book: { stagesOf: { ySun: STAGES40, yOrbit: STAGES40, ySight: STAGES40, sSid: STAGES40, sSel: STAGES40, sProgress: STAGES40 }, poses: pose([0, 25, 19]), spacePoses: pose([0, 25, 19]) },
    stageRashi: {},
    stageOffsets: {},
    both: [],
    intro: SCENE_INTRO.solar,
    titles: {},
    look: {},
    lookAll: SCENE_LOOK.solar,
    sectionOf: () => 1,
    Controls: SolarSceneControls,
  },
};

export function SceneLessonScreen({ slug, merged, kind, header, footer }: { slug: string; merged?: MergedPage; kind: SceneKind; header?: ReactNode; footer?: ReactNode }) {
  const page = useMemo<MergedPage>(() => merged ?? ({ slug, parts: [{ slug, title: { ne: "", en: "" } }] } as MergedPage), [merged, slug]);
  return DATA_ARTICLES[page.parts[0]!.slug] ? <SankLessonScreen page={page} lesson={SCENE_LESSONS[kind]} header={header} footer={footer} /> : null;
}

/* ── /learn/what-is-panchang: the five limbs ───────────────────────── */

type Limb = "all" | "tithi" | "nak" | "yoga" | "karana" | "vara";
const LIMB_OF_PART: Record<string, Limb> = {
  "what-is-panchang": "all",
  "five-limbs-together": "all",
  tithi: "tithi",
  "tithi-not-24-hours": "tithi",
  "shukla-krishna-paksha": "tithi",
  "amavasya-purnima": "tithi",
  "tithi-vriddhi-kshaya": "tithi",
  nakshatra: "nak",
  yoga: "yoga",
  karana: "karana",
  vara: "vara",
};
const LIMB_POSE: Record<Limb, [number, number, number]> = { all: [0, 15, 13], tithi: [0, 9, 8.5], karana: [0, 8, 7.5], nak: [0, 11.5, 10], yoga: [0, 14, 12], vara: [0, 5.5, 7] };

/** Stage → limb and the part it opens, numbered the way the page numbers its sections. */
function limbStages(page: MergedPage) {
  const out: { stage: number; limb: Limb; part: string; first: boolean }[] = [];
  for (const p of page.parts) {
    const a = DATA_ARTICLES[p.slug];
    if (!a) continue;
    a.sections.forEach((_, i) => out.push({ stage: out.length + 1, limb: LIMB_OF_PART[p.slug] ?? "all", part: p.slug, first: i === 0 }));
  }
  return out;
}

/** The weekday of the Nepal-time date and its lord (the vāra itself turns at sunrise). */
function VaraNow({ k }: { k: LessonKit }) {
  const { pick, ne } = k.base;
  const ms = useMinute(k);
  const day = new Date(ms + nepalTzMin(ms) * 60000).getUTCDay();
  const lord = HORA_PLANETS[day]!;
  return (
    <View className="gap-2">
      <ReadGrid>
        <Read label={pick(L.vara)} value={ne ? VAARA_NAMES_NE[day]! : VAARA_ENGLISH[day]!} />
        <Read label={pick(L.dayLord)} value={ne ? lord[1] : lord[2]} />
      </ReadGrid>
      <Small>{pick(L.varaNote)}</Small>
    </View>
  );
}

function PanchangaHud({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const ms = useMinute(k);
  const p = useMemo(() => safe(() => panchangaAt(ms)), [ms]);
  if (!p) return null;
  const t = p.tithi;
  const day = new Date(ms + nepalTzMin(ms) * 60000).getUTCDay();
  return (
    <Hud
      title={`${fmtNpt(ms, ne, digits)} · ${ne ? VAARA_NAMES_NE[day] : VAARA_ENGLISH[day]}`}
      cells={[
        { label: pick(L.tithi), value: tithiName(t, pick, ne), color: LC.tithi },
        { label: pick(L.nakshatra), value: nakName(p.nakshatra.index, ne), color: LC.nak },
        { label: pick(L.yoga), value: (ne ? YOGA_NAMES_NE : YOGA_NAMES)[p.yoga.index]!, color: LC.yoga },
        { label: pick(L.karana), value: (ne ? KARANA_NAMES_NE : KARANA_NAMES)[karanaNameIndex(p.karana.index)]!, color: LC.karana },
      ]}
    />
  );
}

function PanchangaLabels({ label, k }: { label: LabelFn; k: LessonKit }) {
  const { pick, ne } = k.base;
  const ms = useMinute(k);
  const p = useMemo(() => safe(() => panchangaAt(ms)), [ms]);
  return (
    <>
      <LunarLabels label={label} k={k} />
      {Array.from({ length: 27 }, (_, i) => label(`l-yoga-${i}`, (ne ? YOGA_NAMES_NE : YOGA_NAMES)[i]!, LC.yoga, { layer: "zodiacBelt" }))}
      {p ? label("l-yoga-sum", `${pick(L.yogaSum)} · ${(ne ? YOGA_NAMES_NE : YOGA_NAMES)[p.yoga.index]}`, LC.yoga, { strong: true, dim: false }) : null}
      {p ? label("l-karana", (ne ? KARANA_NAMES_NE : KARANA_NAMES)[karanaNameIndex(p.karana.index)]!, LC.karana, { strong: true, dim: false }) : null}
    </>
  );
}

function panchangaLesson(page: MergedPage): SankLesson {
  const st = limbStages(page);
  const where = (...limbs: Limb[]) => st.filter((x) => limbs.includes(x.limb)).map((x) => x.stage);
  const all = st.map((x) => x.stage);
  const Controls = ({ stage, k }: { stage: number; k: LessonKit }) => {
    const x = st[stage - 1];
    if (!x) return null;
    let card: ReactNode = <PanchangaNow k={k} />;
    if (x.limb === "tithi") card = x.part === "amavasya-purnima" && x.first ? <KeyTithis k={k} /> : x.part === "tithi-vriddhi-kshaya" && x.first ? <TithiLengths k={k} /> : <TithiNowCard k={k} />;
    if (x.limb === "vara") card = <VaraNow k={k} />;
    return (
      <>
        <When k={k} />
        {card}
      </>
    );
  };
  return {
    book: {
      stagesOf: {
        ySun: all,
        yOrbit: all,
        lOrbit: where("all", "tithi", "nak", "yoga", "karana"),
        lRays: where("all", "tithi", "nak", "yoga", "karana"),
        lTithi: where("all", "tithi", "karana"),
        lArc: where("all", "tithi"),
        lNak: where("all", "nak"),
        lYoga: where("all", "yoga"),
        lKarana: where("karana"),
      },
      poses: Object.fromEntries(all.map((k) => [k, [0, 26, 20]])) as Record<number, [number, number, number]>,
      spacePoses: Object.fromEntries(st.map((x) => [x.stage, LIMB_POSE[x.limb]])) as Record<number, [number, number, number]>,
    },
    stageRashi: {},
    stageOffsets: {},
    both: [],
    intro: PANCHANGA_INTRO,
    titles: {},
    look: Object.fromEntries(st.map((x) => [x.stage, PANCHANGA_LOOK[x.limb]])),
    sectionOf: () => 1,
    Controls,
    ride: all,
    noScales: true,
    stageSpeed: Object.fromEntries(st.map((x) => [x.stage, x.limb === "vara" ? 3600 : 86400])),
    Space: LunarParts,
    Labels: PanchangaLabels,
    Hud: PanchangaHud,
    Top: TithiStrip,
  };
}

export function PanchangaScreen({ page, header, footer }: { page: MergedPage; header?: ReactNode; footer?: ReactNode }) {
  const lesson = useMemo(() => panchangaLesson(page), [page]);
  return <SankLessonScreen page={page} lesson={lesson} header={header} footer={footer} />;
}
