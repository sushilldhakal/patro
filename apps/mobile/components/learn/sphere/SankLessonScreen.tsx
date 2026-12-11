/**
 * The app's page for the Learn chapters taught in the shared Sun-centred 3D
 * scene (sankranti and the BS year, the lunar month, the five limbs, and the
 * "lunar" and "solar" scene pages): the scene pinned on top, each article
 * section with its lesson card scrolling under it, the scene following the
 * section being read. The website's counterpart is `SankPage`; the scene, its
 * parts and their numbers are the UI kit's (`@vedic-patro/ui/sphere3d`).
 */
import { useMemo, useRef, useState, type ReactNode } from "react";
import { View } from "react-native";
import type * as THREE from "three";
import { useLanguage } from "@vedic-patro/i18n/react";
import type { ArticleData, Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { YEAR_UI } from "@vedic-patro/domain/learn/solar-year-copy";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import { ayanamshaOfSystem, pairGap, sankrantiYear, siderealSun, sunState, wrap360, type SankSystem } from "@vedic-patro/domain/learn/sankranti-lab";
import { SANKRANTI_NAMES, SANK_UI as U, SOLAR_MONTHS, SYSTEM_NAMES } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { BAISAKH_UI } from "@vedic-patro/domain/learn/baisakh-lab-copy";
import { newSphereSim, type LabelRegistry, type SphereBook, type SphereFrame, type SphereLayerKey } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { uiOf, usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import type { Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { YearParts } from "@vedic-patro/ui/sphere3d/YearParts";
import { newYearState, type YearState } from "@vedic-patro/ui/sphere3d/sim/year-sim";
import { SankParts } from "@vedic-patro/ui/sphere3d/SankParts";
import { SANK_COLORS as C, SANK_SPEEDS, newSankState, type SankState } from "@vedic-patro/ui/sphere3d/sim/sank-sim";
import { fmtNpt, rashiLabel, safe, solarYearOf, type SimRef, type SkRef } from "@vedic-patro/ui/sphere3d/sim/sank-format";
import { useReducedMotionPref } from "@vedic-patro/ui/motion";
import { ArticleBody } from "@/components/learn/article-render";
import { Text } from "@/components/ui/Text";
import { useLocaleDigits } from "@/components/learn/study/study-digits";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { SphereStage, type LabelFn } from "./SphereStage";
import { StageScroll, useLessonScroll, useStageHeight } from "./StageScroll";
import { Card, Details, Hud, Small } from "./lesson-ui";
import { AngularRuler, AnnualTimeline, DayTimeline, FourEvents, MonthTimeline, PairCompare, SankrantiChips, SankrantiInfo, SeasonStrip, SystemPick, WhenControls, type Base, type TimelineEvent } from "./sank-cards";

const MIN = 60000;
const NE = nepaliTextStyle();

type Section = { slug: string; part: number; stage: number; article: ArticleData; offset: number };

/** What the shared kit hands a page's lesson controls. */
export type LessonKit = {
  simRef: SimRef;
  skRef: SkRef;
  sk: SankState;
  playing: boolean;
  base: Base;
  setSk: (patch: Partial<SankState>) => void;
  setPlaying: (on: boolean) => void;
  refresh: () => void;
  jumpTo: (ms: number) => void;
  toYear: (y: number) => void;
  toYearOf: (rashi: number, y: number) => void;
};

/** One page built on this scene: its stage tables, words and per-lesson controls. */
export type SankLesson = {
  book: SphereBook;
  stageRashi: Partial<Record<number, number>>;
  stageOffsets: Partial<Record<number, number[]>>;
  both: readonly number[];
  intro: Bi;
  titles: Record<number, Bi>;
  look: Record<number, Bi[]>;
  lookAll?: Bi[];
  sources?: Bi[];
  sectionOf: (e: TimelineEvent) => number;
  Controls: (props: { stage: number; k: LessonKit }) => ReactNode;
  noScales?: boolean;
  stageSpeed?: Partial<Record<number, number>>;
  ride?: readonly number[];
  Space?: (p: { sim: SimRef; registry: LabelRegistry; glow: THREE.Texture }) => ReactNode;
  Labels?: (p: { label: LabelFn; k: LessonKit }) => ReactNode;
  Hud?: (p: { k: LessonKit }) => ReactNode;
  Top?: (p: { k: LessonKit }) => ReactNode;
};

function sectionsOf(page: MergedPage): Section[] {
  const out: Section[] = [];
  page.parts.forEach((p, part) => {
    const a = DATA_ARTICLES[p.slug];
    if (!a) return;
    a.sections.forEach((sec, i) => {
      out.push({ slug: `${p.slug}-${i + 1}`, part, stage: out.length + 1, offset: i, article: { ...a, sections: [sec] } as ArticleData });
    });
  });
  return out;
}

const LAYERS: { key: SphereLayerKey; label: Bi }[] = [
  { key: "labels", label: SPHERE_UI.labels },
  { key: "zodiacBelt", label: U.rashiNames },
  { key: "grid", label: U.degreeLabels },
  { key: "seasons", label: U.equinoxSolstice },
  { key: "stellar", label: U.siderealRing },
  { key: "equinox", label: U.tropicalRing },
  { key: "trails", label: U.ayanaArc },
];
type Scales = "both" | "tropical" | "sidereal";
const SCALE_OPTIONS: { v: Scales; label: Bi }[] = [
  { v: "sidereal", label: U.nirayana },
  { v: "both", label: U.both },
  { v: "tropical", label: U.sayana },
];

export function SankLessonScreen({ page, lesson, header, footer }: { page: MergedPage; lesson: SankLesson; header?: ReactNode; footer?: ReactNode }) {
  const ne = useLanguage() === "ne";
  const pick: Pick = (v) => (ne ? v.ne : v.en);
  const digits = useLocaleDigits();
  const height = useStageHeight();
  const sections = useMemo(() => sectionsOf(page), [page]);
  const reducedMotion = useReducedMotionPref();
  const [initial] = useState(() => {
    const s = Object.assign(newSphereSim(reducedMotion, lesson.book), { view: "stars" as const, zodiac: "sidereal" as const, playing: false, speed: 86400, space: true });
    s.layers = { ...s.layers, equinox: false, stellar: true, seasons: true, trails: true, zodiacBelt: true, grid: false, labels: true };
    return s;
  });
  const simRef = useRef(initial);
  const year = useRef<YearState>({ ...newYearState(initial.timeMs), follow: lesson.ride?.includes(initial.stage) ?? false });
  const [initialSk] = useState(() => newSankState(safe(() => sunState(initial.timeMs, "lahiri").rashi) ?? 0));
  const skRef = useRef<SankState>(initialSk);
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  const set = (patch: Partial<SphereUi>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
  const [sk, setSkState] = useState<SankState>(initialSk);
  const setSk = (patch: Partial<SankState>) => {
    Object.assign(skRef.current, patch);
    setSkState({ ...skRef.current });
  };
  const scales: Scales = ui.layers.equinox && ui.layers.stellar ? "both" : ui.layers.equinox ? "tropical" : "sidereal";
  const setScales = (v: Scales) => set({ layers: { ...simRef.current.layers, equinox: v !== "sidereal", stellar: v !== "tropical" } });
  const refresh = () => setUi(uiOf(simRef.current));

  const enterStage = (stage: number) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    const rashi = lesson.stageRashi[stage];
    Object.assign(skRef.current, { offsets: lesson.stageOffsets[stage] ?? [], ...(rashi === undefined ? {} : { rashi }) });
    setSkState({ ...skRef.current });
    year.current.follow = lesson.ride?.includes(stage) ?? false;
    const speed = lesson.stageSpeed?.[stage];
    if (speed !== undefined) s.speed = speed;
    Object.assign(s, { stage, space: true, cameraToken: s.cameraToken + 1, layers: { ...s.layers, equinox: lesson.both.includes(stage), stellar: true } });
    setUi(uiOf(s));
  };
  const scroll = useLessonScroll(enterStage);
  const reset = () => {
    const s = simRef.current;
    Object.assign(s, { timeMs: Date.now(), playing: false, cameraToken: s.cameraToken + 1 });
    s.layers = { ...s.layers, labels: true, zodiacBelt: true, seasons: true, trails: true, stellar: true, equinox: lesson.both.includes(s.stage) };
    setUi(uiOf(s));
  };
  /** Move the shared clock just past an instant (so the Sun reads inside the month it opens). */
  const jumpTo = (ms: number) => {
    Object.assign(simRef.current, { timeMs: ms + MIN, playing: false });
    refresh();
  };
  const toYear = (y: number) => {
    const s = safe(() => sankrantiYear(y, skRef.current.sys)[skRef.current.rashi]!.ms);
    if (s !== null) jumpTo(s);
  };
  const toYearOf = (rashi: number, y: number) => {
    setSk({ rashi });
    toYear(y);
  };
  const onEvent = (e: TimelineEvent) => {
    jumpTo(e.ms);
    if (e.kind === "sankranti") setSk({ rashi: e.rashi });
    scroll.scrollToStage(lesson.sectionOf(e));
  };

  const base: Base = { pick, digits, ne };
  const kit: LessonKit = { simRef, skRef, sk, playing: ui.playing, base, setSk, setPlaying: (on) => set({ playing: on }), refresh, jumpTo, toYear, toYearOf };

  const space = (glow: THREE.Texture) => (
    <>
      <YearParts sim={simRef} year={year} frame={frame} registry={registry} glow={glow} />
      <SankParts sim={simRef} sk={skRef} registry={registry} glow={glow} />
      {lesson.Space ? <lesson.Space sim={simRef} registry={registry} glow={glow} /> : null}
    </>
  );
  const labels = (label: LabelFn) => (
    <>
      <SankLabels label={label} simRef={simRef} skRef={skRef} {...base} />
      {lesson.Labels ? <lesson.Labels label={label} k={kit} /> : null}
    </>
  );
  const titles = sections.map((s) => lesson.titles[s.stage] ?? s.article.sections[0]!.title);
  const seeAlso: ArticleData = useMemo(() => {
    const own = new Set(page.parts.map((p) => p.slug));
    const slugs = [...new Set(page.parts.flatMap((p) => DATA_ARTICLES[p.slug]?.seeAlso ?? []))].filter((s) => !own.has(s));
    return { slug: page.slug, seeAlso: slugs, sections: [] } as unknown as ArticleData;
  }, [page]);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const stage = (
    <SphereStage
      sim={simRef}
      frame={frame}
      registry={registry}
      ui={ui}
      set={set}
      onReset={reset}
      onStep={(d) => scroll.scrollToStage(ui.stage + d)}
      stageTitles={titles}
      height={height}
      layerKeys={LAYERS}
      speeds={SANK_SPEEDS}
      space={space}
      labels={labels}
      hud={lesson.Hud ? <lesson.Hud k={kit} /> : <SankHud simRef={simRef} skRef={skRef} speed={ui.playing ? ui.speed : 0} {...base} />}
      viewToggle={
        lesson.noScales ? (
          <></>
        ) : (
          <View className="flex-row rounded-full border border-white/10 bg-black/55 p-0.5">
            {SCALE_OPTIONS.map((o) => (
              <Text
                key={o.v}
                onPress={() => setScales(o.v)}
                accessibilityRole="button"
                accessibilityState={{ selected: scales === o.v }}
                className={scales === o.v ? "rounded-full bg-white/90 px-2 py-2 text-diagram-sm text-black" : "rounded-full px-2 py-2 text-diagram-sm text-white/80"}
                style={NE}
              >
                {pick(o.label)}
              </Text>
            ))}
          </View>
        )
      }
    />
  );

  return (
    <StageScroll stage={stage} scroll={scroll}>
      {header}
      <Text className="text-base leading-relaxed text-muted-foreground" style={NE}>
        {pick(lesson.intro)}
      </Text>
      {lesson.Top ? <lesson.Top k={kit} /> : <AnnualTimeline simRef={simRef} sk={skRef} onEvent={onEvent} {...base} />}
      <Card title={pick(U.onPage)}>
        {sections.map((sec, i) => (
          <Text key={sec.slug} onPress={() => scroll.scrollToStage(sec.stage)} className={ui.stage === sec.stage ? "py-1 text-sm font-semibold text-foreground" : "py-1 text-sm text-muted-foreground"} style={NE}>
            {digits(i + 1)}. {pick(sec.article.sections[0]!.title)}
          </Text>
        ))}
      </Card>
      {sections.map((sec, i) => (
        <View key={sec.slug} onLayout={scroll.sectionLayout(sec.stage)} className="gap-4">
          {page.parts.length > 1 && (i === 0 || sections[i - 1]!.part !== sec.part) ? (
            <Text className="text-2xl font-bold text-foreground" style={NE}>
              {pick(page.parts[sec.part]!.title)}
            </Text>
          ) : null}
          <ArticleBody article={sec.article} sectionOffset={sec.offset} hideSeeAlso />
          <Card title={pick(SPHERE_UI.inScene)}>
            <View className="gap-1.5">
              {(lesson.look[sec.stage] ?? lesson.lookAll ?? []).map((l, k) => (
                <Text key={k} className="text-sm leading-relaxed text-foreground" style={NE}>
                  • {pick(l)}
                </Text>
              ))}
            </View>
            <View className="mt-4 gap-4">
              <lesson.Controls stage={sec.stage} k={kit} />
            </View>
          </Card>
        </View>
      ))}
      {lesson.sources ? (
        <Details summary={pick(U.sourcesTitle)} open={sourcesOpen} onToggle={() => setSourcesOpen((o) => !o)}>
          <View className="gap-2">
            {lesson.sources.map((s, k) => (
              <Small key={k}>• {pick(s)}</Small>
            ))}
          </View>
        </Details>
      ) : null}
      <View className="gap-3">
        <Text className="text-2xl font-bold text-foreground" style={NE}>
          {pick(U.related)}
        </Text>
        <ArticleBody article={seeAlso} />
      </View>
      {footer}
    </StageScroll>
  );
}

/* ── The sankranti page's lessons ──────────────────────────────────── */

export function SankControls({ stage, k }: { stage: number; k: LessonKit }) {
  const { simRef, skRef, sk, base, setSk, jumpTo, toYear, toYearOf, refresh } = k;
  const { pick, ne } = base;
  const pickRashi = (r: number) => setSk({ rashi: r });
  const when = <WhenControls simRef={simRef} playing={k.playing} onPlay={() => k.setPlaying(!simRef.current.playing)} onChange={refresh} {...base} />;
  const system = <SystemPick value={sk.sys} onPick={(m: SankSystem) => setSk({ sys: m })} pick={pick} />;
  const chips = <SankrantiChips value={sk.rashi} onPick={pickRashi} pick={pick} />;
  const info = <SankrantiInfo simRef={simRef} sk={skRef} onJump={jumpTo} {...base} />;

  const controls: Record<number, ReactNode> = {
    1: (
      <>
        {when}
        {system}
        <AngularRuler simRef={simRef} sk={skRef} {...base} />
        <Small>{pick(U.speedNote)}</Small>
      </>
    ),
    2: (
      <>
        {chips}
        {system}
        {info}
        <MonthTimeline simRef={simRef} sk={skRef} onPick={pickRashi} {...base} />
      </>
    ),
    3: (
      <>
        {system}
        {info}
      </>
    ),
    4: (
      <>
        {chips}
        {system}
        <DayTimeline simRef={simRef} sk={skRef} {...base} />
      </>
    ),
    5: (
      <>
        {system}
        <PairCompare lon={0} simRef={simRef} sk={skRef} onYear={(y) => toYearOf(0, y)} {...base} />
      </>
    ),
    6: (
      <>
        {system}
        <PairCompare lon={90} simRef={simRef} sk={skRef} onYear={(y) => toYearOf(3, y)} {...base} />
      </>
    ),
    7: (
      <>
        {when}
        <SeasonStrip simRef={simRef} sk={skRef} pick={pick} ne={ne} />
      </>
    ),
    8: (
      <>
        {system}
        <FourEvents simRef={simRef} sk={skRef} onYear={toYear} {...base} />
      </>
    ),
    9: (
      <>
        {system}
        <SankrantiInfo simRef={simRef} sk={skRef} onJump={jumpTo} extra={<MakaraLongitudes simRef={simRef} skRef={skRef} {...base} />} {...base} />
      </>
    ),
    10: (
      <>
        {system}
        <PairCompare lon={270} simRef={simRef} sk={skRef} onYear={(y) => toYearOf(9, y)} {...base} />
      </>
    ),
  };
  return controls[stage] ?? null;
}

/** Lesson 9: the Sun's two longitudes at the Makara ingress. */
function MakaraLongitudes({ simRef, skRef, pick, digits }: Base & { simRef: SimRef; skRef: SkRef }) {
  const snap = usePoll(
    () => ({ y: solarYearOf(simRef.current.timeMs, skRef.current.sys), sys: skRef.current.sys }),
    (a, b) => a.y === b.y && a.sys === b.sys,
  );
  const s = safe(() => sankrantiYear(snap.y, snap.sys)[9]!);
  if (!s) return null;
  return (
    <Small>
      {pick(U.tropicalLon)} {digits(formatDms(s.tropical, false))} · {pick(U.siderealLon)} {digits(formatDms(siderealSun(s.ms, snap.sys), false))} · {pick(U.ayanamsha)}{" "}
      {digits(formatDms(wrap360(s.tropical - 270), false))}
    </Small>
  );
}

/* ── Over the canvas ───────────────────────────────────────────────── */

function SankHud({ simRef, skRef, speed, pick, digits, ne }: Base & { simRef: SimRef; skRef: SkRef; speed: number }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / MIN) * MIN, sys: skRef.current.sys }),
    (a, b) => a.ms === b.ms && a.sys === b.sys,
  );
  const st = safe(() => sunState(snap.ms, snap.sys));
  if (!st) return null;
  return (
    <Hud
      title={fmtNpt(snap.ms, ne, digits)}
      extra={speed > 0 ? `×${digits(speed)}` : undefined}
      cells={[
        { label: pick(U.sayana), value: `${digits(st.tropical.toFixed(2))}°`, color: C.trop },
        { label: `${pick(U.nirayana)} · ${pick(SYSTEM_NAMES[snap.sys]).split(" (")[0]}`, value: `${digits(st.sidereal.toFixed(2))}°`, color: C.sid },
        { label: pick(U.timeLeft), value: `${digits(st.remainingDays.toFixed(1))} ${pick(U.days)}` },
      ]}
    />
  );
}

function SankLabels({ label, simRef, skRef, pick, digits }: Base & { label: LabelFn; simRef: SimRef; skRef: SkRef }) {
  const snap = usePoll(
    () => {
      const ms = Math.floor(simRef.current.timeMs / MIN) * MIN;
      const { sys, rashi, offsets } = skRef.current;
      return { ms, sys, rashi, offsets: offsets.join(","), sid: Math.round(siderealSun(ms, sys) * 100) / 100 };
    },
    (a, b) => a.sid === b.sid && a.sys === b.sys && a.rashi === b.rashi && a.offsets === b.offsets,
  );
  const st = safe(() => sunState(snap.ms, snap.sys));
  const gaps = snap.offsets
    ? snap.offsets.split(",").map((l) => safe(() => ({ deg: ayanamshaOfSystem(snap.ms, snap.sys), days: pairGap(solarYearOf(snap.ms, snap.sys), Number(l) as 0 | 90 | 270, snap.sys).gapDays })))
    : [];
  const o = { dim: false } as const;
  const SEASONS = [U.equinox, U.juneSolstice, U.septEquinox, U.decSolstice];
  return (
    <>
      {RASHIS.map((r) => label(`s-sid-name-${r.index}`, `${r.glyph} ${pick(SOLAR_MONTHS[r.index]!)}`, C.sid, { layer: "zodiacBelt" }))}
      {RASHIS.map((r) => label(`s-trop-name-${r.index}`, `${r.glyph} ${pick(SOLAR_MONTHS[r.index]!)}`, C.trop, { layer: "zodiacBelt" }))}
      {RASHIS.map((r) => label(`s-sid-deg-${r.index}`, `${digits(r.index * 30)}°`, C.sid, { layer: "grid" }))}
      {RASHIS.map((r) => label(`s-trop-deg-${r.index}`, `${digits(r.index * 30)}°`, C.trop, { layer: "grid" }))}
      {label("s-entry", `${pick(SANKRANTI_NAMES[snap.rashi]!)} · ${digits(snap.rashi * 30)}°`, C.sun, { strong: true, ...o })}
      {label("s-exit", `${pick(SANKRANTI_NAMES[(snap.rashi + 1) % 12]!)} · ${digits(((snap.rashi + 1) % 12) * 30)}°`, C.sid, o)}
      {st ? label("s-progress", `${digits(st.degInRashi.toFixed(1))}° / ${digits(30)}°`, C.sun, { strong: true, ...o }) : null}
      {SEASONS.map((n, i) => label(`s-season-${i}`, `${pick(n)} · ${digits(i * 90)}°`, C.trop, { strong: i === 0, layer: "seasons", ...o }))}
      {gaps.map((g, i) => (g ? label(`s-offset-${i}`, `${pick(U.ayanamsha)} ${digits(g.deg.toFixed(2))}° · ${digits(g.days.toFixed(1))} ${pick(U.days)}`, C.arc, { strong: true, ...o }) : null))}
      {label("s-peri", pick(BAISAKH_UI.perihelion), C.arc, { strong: true, layer: "seasons", ...o })}
      {label("s-aph", pick(BAISAKH_UI.aphelion), C.arc, { strong: true, layer: "seasons", ...o })}
      {label("y-sun", pick(YEAR_UI.sun), C.sun, { strong: true, ...o })}
      {label("y-earth", pick(YEAR_UI.earth), C.trop, { strong: true, ...o })}
      {label("y-ecliptic", pick(YEAR_UI.ecliptic), C.path, o)}
      {st ? label("y-apparent", `${pick(U.sunAppears)} · ${rashiLabel(st.rashi, pick)} ${digits(st.degInRashi.toFixed(1))}°`, C.sun, { strong: true, lift: true, ...o }) : null}
    </>
  );
}

