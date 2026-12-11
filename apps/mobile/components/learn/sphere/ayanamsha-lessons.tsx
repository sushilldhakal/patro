/**
 * /learn/sidereal-vs-tropical in the app: the four chapters' own sections,
 * each followed by an "in scene" card driving one shared 3D view — the
 * celestial sphere with one ecliptic and two longitude scales for the sky
 * lessons, the solar-year page's Sun-centred scene for the precession ones.
 * The website's counterpart is `AyanamshaBody`; copy, astronomy and scene
 * are shared.
 */
import { useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { View } from "react-native";
import type * as THREE from "three";
import type { ArticleData, Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { BODY_NAMES } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { YEAR_UI } from "@vedic-patro/domain/learn/solar-year-copy";
import { SKY_BODIES, ayanamshaAt, ayanamshaRate, isPreciseYear, readingOf, type AyanSystem, type SkyBody } from "@vedic-patro/domain/learn/ayanamsha-lab";
import { AYAN_INTRO, AYAN_LOOK, AYAN_STAGE_TITLES, AYAN_UI as U, KINDS, PRECESSION_CAUSE, SOURCES, SOURCES_TITLE, SYSTEM_INFO, type AyanStage } from "@vedic-patro/domain/learn/ayanamsha-lab-copy";
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import type { SphereLayerKey, SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { usePoll } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { YearParts } from "@vedic-patro/ui/sphere3d/YearParts";
import { aim, msOfYear, newYearState, yearOfMs, type YearState } from "@vedic-patro/ui/sphere3d/sim/year-sim";
import { AyanParts } from "@vedic-patro/ui/sphere3d/AyanParts";
import { inRashi, yearText } from "@vedic-patro/ui/sphere3d/sim/ayan-format";
import { AYAN_BOOK, AYAN_COLORS as C, EPOCH_STAGES, FOLLOW_STAGES, REAL_YEARS_PER_S, SPACE_STAGES, TEACH_YEARS_PER_S, liveAyanamsha, newAyanState, type AyanState } from "@vedic-patro/ui/sphere3d/sim/ayan-sim";
import { ArticleBody } from "@/components/learn/article-render";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { SphereStage, type LabelFn } from "./SphereStage";
import { StageScroll, useLessonScroll, useStageHeight } from "./StageScroll";
import { Card, Chip, Chips, Details, Hud, Read, ReadGrid, Small } from "./lesson-ui";
import { Toggle, WhyCards, useBase, useSphereSim } from "./SphereLessons";
import {
  AyanBig,
  BodyChips,
  BodyReadout,
  BoundaryDemo,
  DayCalculator,
  DualDial,
  FullMoonNaming,
  LongitudeTable,
  NakshatraRing,
  OneDegree,
  SunriseLagnaDemo,
  SystemCards,
  SystemSelect,
  SystemsTable,
  WhenControls,
  YearSlider,
} from "./ayan-cards";

type SimRef = MutableRefObject<SphereSim>;
type YearRef = MutableRefObject<YearState>;
type AsRef = MutableRefObject<AyanState>;
const NE = nepaliTextStyle();

/** Static diagrams the 3D view and its cards replace. */
const REPLACED = new Set(["precession-cone", "ayanamsha-wheel"]);

type Section = { slug: string; part: number; stage: AyanStage; article: ArticleData; offset: number };

function sectionsOf(page: MergedPage): Section[] {
  const out: Section[] = [];
  page.parts.forEach((p, part) => {
    const a = DATA_ARTICLES[p.slug];
    if (!a) return;
    a.sections.forEach((sec, i) => {
      out.push({
        slug: `${p.slug}-${i + 1}`,
        part,
        stage: (out.length + 1) as AyanStage,
        offset: i,
        article: { ...a, sections: [{ ...sec, blocks: sec.blocks.filter((bl) => !(bl.kind === "diagram" && REPLACED.has(bl.id))) }] } as ArticleData,
      });
    });
  });
  return out;
}

const SPEEDS: { value: number; label: Bi }[] = [
  { value: 3600, label: U.speedHour },
  { value: 86400, label: U.speedDay },
  { value: 864000, label: U.speedTenDays },
];
const LAYERS: { key: SphereLayerKey; label: Bi }[] = [
  { key: "labels", label: SPHERE_UI.labels },
  { key: "equinox", label: U.layerTrop },
  { key: "stellar", label: U.layerSid },
  { key: "zodiacBelt", label: U.layerSigns },
  { key: "trails", label: U.layerArc },
  { key: "starNames", label: U.layerStars },
  { key: "celestialEquator", label: SPHERE_UI.celestialEquator },
  { key: "axis", label: SPHERE_UI.axis },
];
type Scales = "both" | "tropical" | "sidereal";
const SCALE_OPTIONS: { v: Scales; label: Bi }[] = [
  { v: "both", label: U.both },
  { v: "tropical", label: U.sayana },
  { v: "sidereal", label: U.nirayana },
];

function Group({ children }: { children: ReactNode }) {
  return (
    <Text className="text-sm font-semibold text-foreground" style={NE}>
      {children}
    </Text>
  );
}

function Prose({ children }: { children: ReactNode }) {
  return (
    <Text className="text-sm leading-relaxed text-foreground" style={NE}>
      {children}
    </Text>
  );
}

export function AyanamshaScreen({ page, header, footer }: { page: MergedPage; header?: ReactNode; footer?: ReactNode }) {
  const { pick, digits, ne } = useBase();
  const height = useStageHeight();
  const sections = useMemo(() => sectionsOf(page), [page]);
  const { simRef, frame, registry, ui, set, refresh } = useSphereSim(AYAN_BOOK, (s) =>
    Object.assign(s, { view: "stars" as SphereSim["view"], zodiac: "sidereal" as SphereSim["zodiac"], playing: false, speed: 86400 }),
  );
  const [initialYear] = useState(() => newYearState(simRef.current.timeMs));
  const year = useRef<YearState>(initialYear);
  const asRef = useRef<AyanState>(newAyanState());
  const [as, setAsState] = useState<AyanState>(newAyanState);
  const setAs = (patch: Partial<AyanState>) => {
    Object.assign(asRef.current, patch);
    if (patch.mode) year.current.ayanMode = patch.mode;
    setAsState({ ...asRef.current });
  };
  const [ys, setYs] = useState(() => ({ ...initialYear }));
  const setYear = (patch: Partial<YearState>) => {
    Object.assign(year.current, patch);
    setYs({ ...year.current });
  };
  // A tap on a planet in the scene writes the ref; mirror it so the cards follow.
  const body = usePoll(() => asRef.current.body);
  const scales: Scales = ui.layers.equinox && ui.layers.stellar ? "both" : ui.layers.equinox ? "tropical" : "sidereal";
  const setScales = (v: Scales) => set({ layers: { ...simRef.current.layers, equinox: v !== "sidereal", stellar: v !== "tropical" } });

  const reframe = () => {
    const s = simRef.current;
    aim(s, year.current);
    s.cameraToken++;
    refresh();
    setYs({ ...year.current });
  };
  const enterStage = (n: number) => {
    const stage = n as AyanStage;
    const s = simRef.current;
    if (s.stage === stage) return;
    const epoch = EPOCH_STAGES.includes(stage);
    Object.assign(year.current, {
      follow: FOLLOW_STAGES.includes(stage),
      seek: null,
      epochMs: epoch ? (year.current.epochMs ?? s.timeMs) : null,
      epochPlaying: epoch && !s.reducedMotion,
      epochSpeed: year.current.epochSpeed === REAL_YEARS_PER_S ? REAL_YEARS_PER_S : TEACH_YEARS_PER_S,
      zodiacView: "sidereal",
      ayanMode: asRef.current.mode,
      exaggeration: 1,
    });
    Object.assign(s, { stage, space: SPACE_STAGES.includes(stage), playing: false });
    reframe();
  };
  const scroll = useLessonScroll(enterStage);
  const reset = () => {
    const s = simRef.current;
    const now = Date.now();
    Object.assign(s, { timeMs: now, playing: false, view: "stars" });
    Object.assign(year.current, { epochMs: EPOCH_STAGES.includes(s.stage) ? now : null, epochPlaying: EPOCH_STAGES.includes(s.stage) && !s.reducedMotion, epochSpeed: TEACH_YEARS_PER_S });
    set({ layers: { ...s.layers, equinox: true, stellar: true, trails: true, labels: true, zodiacBelt: true } });
    reframe();
  };

  // The year the history lessons show (5 and 8): the sim's own clock, so planets, Sun and ayanamsha agree.
  const histYear = usePoll(() => Math.round(yearOfMs(simRef.current.timeMs)));
  const setHistYear = (y: number) => {
    simRef.current.timeMs = msOfYear(y);
    set({ playing: false });
  };
  const nowMs = usePoll(() => Math.floor(simRef.current.timeMs / 3600000) * 3600000);

  const base = { pick, digits };
  const scaleControls = <Toggle value={scales} options={SCALE_OPTIONS} onPick={setScales} pick={pick} />;
  const bodyControls = <BodyChips value={body} onPick={(b) => setAs({ body: b })} pick={pick} />;
  const when = <WhenControls simRef={simRef} ne={ne} onChange={refresh} {...base} />;
  const system = <SystemSelect value={as.mode} onPick={(m) => setAs({ mode: m })} pick={pick} />;
  const epochPanel = <EpochPanel year={year} ys={ys} setYear={setYear} mode={as.mode} {...base} />;

  const controls: Record<AyanStage, ReactNode> = {
    1: (
      <>
        {scaleControls}
        {bodyControls}
        {when}
        <BodyReadout simRef={simRef} asRef={asRef} {...base} />
        <DualDial simRef={simRef} asRef={asRef} {...base} />
      </>
    ),
    2: (
      <>
        {epochPanel}
        <Prose>{pick(PRECESSION_CAUSE.torque)}</Prose>
      </>
    ),
    3: (
      <>
        <WhyCards items={KINDS} pick={pick} />
        {scaleControls}
        {bodyControls}
        <BodyReadout simRef={simRef} asRef={asRef} {...base} />
      </>
    ),
    4: (
      <>
        {system}
        {when}
        <AyanBig ms={nowMs} mode={as.mode} {...base} />
      </>
    ),
    5: (
      <>
        <YearSlider year={histYear} onYear={setHistYear} {...base} />
        {system}
        <AyanBig ms={msOfYear(histYear)} mode={as.mode} {...base} />
      </>
    ),
    6: (
      <>
        {epochPanel}
        <Prose>{pick(PRECESSION_CAUSE.torque)}</Prose>
        <Prose>{pick(PRECESSION_CAUSE.nutation)}</Prose>
      </>
    ),
    7: (
      <>
        <SystemCards value={as.mode} onPick={(m) => setAs({ mode: m })} ms={nowMs} {...base} />
        {when}
        <SystemsTable ms={nowMs} {...base} />
      </>
    ),
    8: (
      <>
        <YearSlider year={histYear} onYear={setHistYear} {...base} />
        {system}
        <DayCalculator year={histYear} mode={as.mode} {...base} />
      </>
    ),
    9: (
      <>
        {scaleControls}
        {bodyControls}
        {when}
        {system}
        <BodyReadout simRef={simRef} asRef={asRef} {...base} />
        <Group>{pick(U.ringTitle)}</Group>
        <NakshatraRing {...base} />
        <Group>{pick(U.boundaryTitle)}</Group>
        <BoundaryDemo simRef={simRef} asRef={asRef} {...base} />
      </>
    ),
    10: (
      <>
        {when}
        {system}
        <LongitudeTable simRef={simRef} asRef={asRef} onPick={(b) => setAs({ body: b })} {...base} />
        <OneDegree simRef={simRef} {...base} />
        <Group>{pick(U.fullMoonTitle)}</Group>
        <FullMoonNaming simRef={simRef} asRef={asRef} ne={ne} {...base} />
        <Group>{pick(U.lagnaTitle)}</Group>
        <SunriseLagnaDemo simRef={simRef} asRef={asRef} ne={ne} {...base} />
      </>
    ),
  };

  const scene = (glow: THREE.Texture) => <AyanParts sim={simRef} as={asRef} frame={frame} registry={registry} glow={glow} />;
  const space = (glow: THREE.Texture) => <YearParts sim={simRef} year={year} frame={frame} registry={registry} glow={glow} />;
  const labels = (label: LabelFn) => <AyanLabels label={label} simRef={simRef} asRef={asRef} year={year} {...base} />;
  const hud = ui.space ? <EpochHud simRef={simRef} year={year} {...base} /> : <SkyHud simRef={simRef} asRef={asRef} {...base} />;
  const titles = sections.map((s) => AYAN_STAGE_TITLES[s.stage]);
  const seeAlso: ArticleData = useMemo(() => {
    const own = new Set(page.parts.map((p) => p.slug));
    const slugs = [...new Set(page.parts.flatMap((p) => DATA_ARTICLES[p.slug]?.seeAlso ?? []))].filter((s) => !own.has(s));
    return { slug: page.slug, seeAlso: slugs, sections: [] } as ArticleData;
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
      speeds={SPEEDS}
      scene={scene}
      space={space}
      labels={labels}
      hud={hud}
      viewToggle={
        ui.space ? (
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
        {pick(AYAN_INTRO)}
      </Text>
      <Card title={pick(U.onThisPage)}>
        {sections.map((sec, i) => (
          <Text key={sec.slug} onPress={() => scroll.scrollToStage(sec.stage)} className={ui.stage === sec.stage ? "py-1 text-sm font-semibold text-foreground" : "py-1 text-sm text-muted-foreground"} style={NE}>
            {digits(i + 1)}. {pick(sec.article.sections[0]!.title)}
          </Text>
        ))}
      </Card>
      {sections.map((sec, i) => (
        <View key={sec.slug} onLayout={scroll.sectionLayout(sec.stage)} className="gap-4">
          {i === 0 || sections[i - 1]!.part !== sec.part ? (
            <Text className="text-2xl font-bold text-foreground" style={NE}>
              {pick(page.parts[sec.part]!.title)}
            </Text>
          ) : null}
          <ArticleBody article={sec.article} sectionOffset={sec.offset} hideSeeAlso />
          <Card title={pick(SPHERE_UI.inScene)}>
            <View className="gap-1.5">
              {AYAN_LOOK[sec.stage].map((l, k) => (
                <Text key={k} className="text-sm leading-relaxed text-foreground" style={NE}>
                  • {pick(l)}
                </Text>
              ))}
            </View>
            <View className="mt-4 gap-4">{controls[sec.stage]}</View>
          </Card>
        </View>
      ))}
      <Details summary={pick(SOURCES_TITLE)} open={sourcesOpen} onToggle={() => setSourcesOpen((o) => !o)}>
        <View className="gap-2">
          {SOURCES.map((s, k) => (
            <Small key={k}>• {pick(s)}</Small>
          ))}
        </View>
      </Details>
      <ArticleBody article={seeAlso} />
      {footer}
    </StageScroll>
  );
}

/* ── The precession clock (lessons 2 and 6) ────────────────────────── */

function EpochPanel({ year, ys, setYear, mode, pick, digits }: { year: YearRef; ys: YearState; setYear: (p: Partial<YearState>) => void; mode: AyanSystem; pick: Pick; digits: Digits }) {
  const y = usePoll(() => Math.round(yearOfMs(year.current.epochMs ?? Date.now())));
  const real = ys.epochSpeed === REAL_YEARS_PER_S;
  const d = new Date(msOfYear(y));
  const ayan = ayanamshaAt(mode, d);
  const rate = ayanamshaRate(mode, d);
  return (
    <View className="gap-3">
      <Toggle
        value={real ? "real" : "teach"}
        options={[
          { v: "teach", label: U.teachRate },
          { v: "real", label: U.realRate },
        ]}
        onPick={(v) => setYear({ epochSpeed: v === "real" ? REAL_YEARS_PER_S : TEACH_YEARS_PER_S, epochPlaying: true })}
        pick={pick}
      />
      <Chips>
        <Chip label={pick(ys.epochPlaying ? U.pauseEpoch : U.playEpoch)} on onPress={() => setYear({ epochPlaying: !ys.epochPlaying })} />
        <Chip label={pick(U.now)} onPress={() => setYear({ epochMs: Date.now() })} />
      </Chips>
      <ReadGrid>
        <Read label={pick(U.year)} value={yearText(y, pick, digits)} />
        <Read label={pick(U.animation)} value={real ? pick(U.realTime) : `${digits(TEACH_YEARS_PER_S)} ${pick(U.yearsPerSec)}`} />
        <Read label={`${pick(U.ayanamsha)} (${pick(SYSTEM_INFO[mode].name)})`} value={digits(formatDms(ayan))} />
        <Read label={pick(U.rate)} value={`${digits(rate.toFixed(2))} ${pick(U.perYear)}`} />
      </ReadGrid>
      <Small>{pick(real ? U.realNote : U.speedNote)}</Small>
      {isPreciseYear(y) ? null : <Small>⚠ {pick(U.approxYear)}</Small>}
    </View>
  );
}

/* ── Over the canvas ───────────────────────────────────────────────── */

function SkyHud({ simRef, asRef, pick, digits }: { simRef: SimRef; asRef: AsRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 60000) * 60000, body: asRef.current.body, mode: asRef.current.mode }),
    (a, b) => a.ms === b.ms && a.body === b.body && a.mode === b.mode,
  );
  const r = readingOf(snap.body, new Date(snap.ms), snap.mode);
  return (
    <Hud
      title={pick(BODY_NAMES[snap.body])}
      cells={[
        { label: pick(U.sayana), value: `${digits(r.tropical.toFixed(2))}°`, color: C.trop },
        { label: pick(U.nirayana), value: `${digits(r.sidereal.toFixed(2))}°`, color: C.sid },
        { label: pick(U.ayanamsha), value: `${digits(r.ayanamsha.toFixed(2))}°`, color: C.arc },
      ]}
    />
  );
}

function EpochHud({ simRef, year, pick, digits }: { simRef: SimRef; year: YearRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => {
      const ms = year.current.epochMs ?? simRef.current.timeMs;
      return { y: Math.round(yearOfMs(ms)), a: Math.round(ayanamshaAt(year.current.ayanMode as AyanSystem, new Date(ms)) * 100) / 100 };
    },
    (a, b) => a.y === b.y && a.a === b.a,
  );
  return (
    <Hud
      title={pick(U.ayanamsha)}
      cells={[
        { label: pick(U.year), value: yearText(snap.y, pick, digits) },
        { label: pick(U.ayanamsha), value: `${digits(snap.a.toFixed(2))}°`, color: C.arc },
      ]}
    />
  );
}

function AyanLabels({ label, simRef, asRef, year, pick, digits }: { label: LabelFn; simRef: SimRef; asRef: AsRef; year: YearRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => {
      const s = simRef.current;
      const ms = Math.floor(s.timeMs / 60000) * 60000;
      const { body, mode } = asRef.current;
      const r = readingOf(body, new Date(ms), mode);
      const sun = readingOf("sun", new Date(ms), mode);
      const ys = year.current.epochMs ?? s.timeMs;
      return { body, trop: r.tropical, sid: r.sidereal, sunTrop: sun.tropical, sunSid: sun.sidereal, ayan: liveAyanamsha(mode, s.timeMs), yAyan: ayanamshaAt(mode, new Date(ys)) };
    },
    (a, b) => a.body === b.body && Math.abs(a.trop - b.trop) < 0.01 && Math.abs(a.ayan - b.ayan) < 1e-4 && Math.abs(a.yAyan - b.yAyan) < 0.005,
  );
  const o = { dim: false } as const;
  const Y = YEAR_UI;
  const rashi = (k: number) => `${RASHIS[k]!.glyph} ${pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en })}`;
  return (
    <>
      {RASHIS.map((r) => label(`a-trop-${r.index}`, rashi(r.index), C.trop, { layer: "zodiacBelt" }))}
      {RASHIS.map((r) => label(`a-sid-${r.index}`, rashi(r.index), C.sid, { layer: "zodiacBelt" }))}
      {label("a-trop-zero", `${pick(U.sayana)} ${digits(0)}° · ${pick(U.equinoxPoint)}`, C.trop, { strong: true, ...o })}
      {label("a-sid-zero", `${pick(U.nirayana)} ${digits(0)}° · ${pick(U.stellarPoint)}`, C.sid, { strong: true, ...o })}
      {label("a-arc", `${pick(U.ayanamsha)} ${digits(formatDms(snap.ayan, false))}`, C.arc, { strong: true, ...o })}
      {label("a-lon-trop", `${pick(U.sayana)} ${digits(snap.trop.toFixed(1))}° · ${inRashi(snap.trop, pick, digits)}`, C.trop, { strong: true, ...o })}
      {label("a-lon-sid", `${pick(U.nirayana)} ${digits(snap.sid.toFixed(1))}° · ${inRashi(snap.sid, pick, digits)}`, C.sid, { strong: true, ...o })}
      {SKY_BODIES.map((k: SkyBody) => label(`a-body-${k}`, pick(BODY_NAMES[k]), C.body, { strong: k === snap.body, lift: true, ...o }))}
      {/* The Sun-centred scene's labels (ids from YearParts). */}
      {label("y-sun", pick(Y.sun), C.body, { strong: true, ...o })}
      {label("y-earth", pick(Y.earth), C.trop, { strong: true, ...o })}
      {label("y-ecliptic", pick(Y.ecliptic), C.sid, o)}
      {label("y-vernal", pick(Y.vernalArrow), C.trop, { strong: true, ...o, layer: "equinox" })}
      {label("y-stellar", pick(Y.stellarArrow), C.sid, { strong: true, ...o, layer: "stellar" })}
      {RASHIS.map((r) => label(`y-trop-${r.index}`, rashi(r.index), C.trop, { ...o, layer: "equinox" }))}
      {RASHIS.map((r) => label(`y-sid-${r.index}`, rashi(r.index), C.sid, { ...o, layer: "stellar" }))}
      {label("y-axis", pick(Y.axis), C.body, { ...o, layer: "axis" })}
      {label("y-cone", pick(Y.cone), C.body, { ...o, layer: "axis" })}
      {label("y-equator", pick(Y.equator), C.trop, { ...o, layer: "celestialEquator" })}
      {label("y-ecl-ring", pick(Y.ecliptic), C.sid, { ...o, layer: "ecliptic" })}
      {label("y-thuban", pick(Y.thuban), C.body, o)}
      {label("y-polaris", pick(Y.polaris), C.body, o)}
      {label("y-vega", pick(Y.vega), C.body, o)}
      {label("y-eq-line", pick(Y.vernalArrow), C.trop, { strong: true, ...o, layer: "equinox" })}
      {label("y-st-line", pick(Y.stellarArrow), C.sid, { strong: true, ...o, layer: "stellar" })}
      {label("y-ayan-arc", `${pick(U.ayanamsha)} ${digits(snap.yAyan.toFixed(2))}°`, C.arc, { strong: true, ...o })}
      {label("y-lon-trop", `${pick(Y.sun)} · ${pick(U.sayana)} ${digits(snap.sunTrop.toFixed(1))}°`, C.trop, { strong: true, ...o })}
      {label("y-lon-sid", `${pick(Y.sun)} · ${pick(U.nirayana)} ${digits(snap.sunSid.toFixed(1))}°`, C.sid, { strong: true, ...o })}
      {label("y-lon-ayan", `${pick(U.ayanamsha)} ${digits(snap.ayan.toFixed(2))}°`, C.arc, { strong: true, ...o })}
    </>
  );
}
