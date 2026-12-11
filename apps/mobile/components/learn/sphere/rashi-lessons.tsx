/**
 * /learn/rashi in the app: the rashi article's own sections, each followed by
 * a lesson card that drives one shared 3D zodiac wheel on the celestial
 * sphere. The wheel grows as the reader scrolls: a bare circle, twelve equal
 * slices, the unequal IAU constellations, the tropical and sidereal frames,
 * the Sun's ingresses, the classical groupings and the ruling grahas, then a
 * searchable table. The website's counterpart is `RashiBody`.
 */
import { useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Pressable, TextInput, View } from "react-native";
import type * as THREE from "three";
import { cn } from "@vedic-patro/design-tokens/cn";
import type { ArticleData, Bi } from "@vedic-patro/domain/learn/article-schema";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { BODY_NAMES, CONSTELLATION_NAMES } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { SKY_BODIES, bodyAt, constellationSpans } from "@vedic-patro/domain/learn/sky-rotation";
import { formatDms, sunLongitude, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
import { BS_MONTHS_NE, BS_MONTH_NAMES } from "@vedic-patro/domain/calendar/bs-calendar";
import {
  AYANAMSHA_MODES,
  ELEMENTS,
  LORDS,
  QUALITIES,
  RASHIS,
  degreeInRashi,
  ingressesFrom,
  matchesRashi,
  rashiIndex,
  rashiRange,
  rashisOfLord,
  yearIngresses,
  type DrikAyanamsha,
  type Element,
  type Quality,
} from "@vedic-patro/domain/learn/rashi-zodiac";
import {
  AYANAMSHA_NAMES,
  ELEMENT_NAMES,
  ELEMENT_NOTE,
  LORD_NAMES,
  LORD_NOTE,
  QUALITY_NAMES,
  QUALITY_NOTES,
  RASHI_INTRO,
  RASHI_LESSONS,
  RASHI_NOTES,
  RASHI_UI,
  RASHI_USES,
  REFERENCE_NOTES,
  USE_KIND,
  type RashiStage,
  type RashiUse,
} from "@vedic-patro/domain/learn/rashi-zodiac-copy";
import { SPHERE_COLORS, type SphereFrame, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { calDate, localParts, usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { RashiParts } from "@vedic-patro/ui/sphere3d/RashiParts";
import {
  CONS_COLOR,
  ELEMENT_COLOR,
  LORD_COLOR,
  QUALITY_COLOR,
  RASHI_BOOK,
  RASHI_STAGE_SPEED,
  STAGE_COLOR_BY,
  frameZero,
  liveAyanamsha,
  spanWidth,
  newRashiState,
  poseToward,
  sliceColor,
  type BandLayer,
  type RashiState,
} from "@vedic-patro/ui/sphere3d/sim/rashi-sim";
import { ArticleBody } from "@/components/learn/article-render";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { SphereStage, type LabelFn } from "./SphereStage";
import { StageScroll, useLessonScroll, useStageHeight } from "./StageScroll";
import { Bar, Card, Chip, Chips, Hud, Read, ReadGrid, Row, Small } from "./lesson-ui";
import { Toggle, useBase, useSphereSim } from "./SphereLessons";

type SimRef = MutableRefObject<SphereSim>;
type RsRef = MutableRefObject<RashiState>;
type FrameRef = MutableRefObject<SphereFrame>;

const NE = nepaliTextStyle();
const ARTICLE = DATA_ARTICLES.rashi!;
/** Static diagrams the 3D wheel and its cards replace. */
const REPLACED = new Set(["rashi-from-stars", "table-graha", "table-rashi"]);
const SECTIONS = ARTICLE.sections.map((sec, i) => ({
  slug: `rashi-${i + 1}`,
  stage: (i + 1) as RashiStage,
  article: { ...ARTICLE, sections: [{ ...sec, blocks: sec.blocks.filter((bl) => !(bl.kind === "diagram" && REPLACED.has(bl.id))) }] } as ArticleData,
}));
const SEE_ALSO: ArticleData = { ...ARTICLE, sections: [] };

const SPEEDS: { value: number; label: Bi }[] = [
  { value: 1800, label: RASHI_UI.speedHalfHour },
  { value: 86400, label: RASHI_UI.speedDay },
  { value: 432000, label: RASHI_UI.speedFiveDays },
  { value: 864000, label: RASHI_UI.speedTenDays },
];
const LAYERS: { key: SphereLayerKey; label: Bi }[] = (["ecliptic", "celestialEquator", "axis", "poles", "labels"] as const).map((key) => ({ key, label: SPHERE_UI[key] }));
const BAND_OPTIONS: { v: BandLayer; label: Bi }[] = [
  { v: "constellations", label: RASHI_UI.layerCons },
  { v: "signs", label: RASHI_UI.layerSigns },
  { v: "both", label: RASHI_UI.layerBoth },
];
const REF_OPTIONS = [
  { v: "tropical" as const, label: RASHI_UI.tropical },
  { v: "sidereal" as const, label: RASHI_UI.sidereal },
];
const SPANS = constellationSpans(new Date());
const DAY = 86400000;

const nameOf = (k: number, pick: Pick) => pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en });
const rangeText = (k: number, digits: Digits) => {
  const { from, to } = rashiRange(k);
  return digits(`${from}°–${to}°`);
};

export function RashiScreen({ header, footer }: { header?: ReactNode; footer?: ReactNode }) {
  const { pick, digits, ne } = useBase();
  const height = useStageHeight();
  const { simRef, frame, registry, ui, set } = useSphereSim(RASHI_BOOK, (s) => Object.assign(s, { speed: RASHI_STAGE_SPEED[1], view: "stars" as const, zodiac: "sidereal" as const }));
  const reducedMotion = simRef.current.reducedMotion;
  const [initialRs] = useState(() => ({ ...newRashiState(), revealFrom: reducedMotion ? null : -1 }));
  const rsRef = useRef<RashiState>(initialRs);
  const [rs, setRsState] = useState(() => ({ ...initialRs }));
  const setRs = (patch: Partial<RashiState>) => {
    Object.assign(rsRef.current, patch);
    setRsState({ ...rsRef.current });
  };
  const titles = ARTICLE.sections.map((s) => s.title);
  // A tap on the wheel writes the ref directly; mirror it so the cards follow.
  const selected = usePoll(() => rsRef.current.selected);

  const enterStage = (n: number) => {
    const stage = n as RashiStage;
    const s = simRef.current;
    if (s.stage === stage) return;
    const patch: Partial<RashiState> = { colorBy: STAGE_COLOR_BY[stage], grouping: { kind: "none" } };
    if (stage === 2) patch.band = "both";
    else if (rsRef.current.band !== "signs") patch.band = "signs";
    if (stage === 1 && s.stage !== 1) Object.assign(patch, { bare: false, revealFrom: reducedMotion ? null : -1 });
    if (stage === 4 && s.stage !== 4) s.timeMs = Date.now();
    if (stage === 3) patch.use = "coord";
    setRs(patch);
    set({ book: RASHI_BOOK, stage, speed: RASHI_STAGE_SPEED[stage], playing: !s.reducedMotion, view: "stars", cameraToken: s.cameraToken + 1 });
  };
  const scroll = useLessonScroll(enterStage);
  const reset = () => {
    const s = simRef.current;
    const stage = s.stage as RashiStage;
    setRs({ ...newRashiState(), colorBy: STAGE_COLOR_BY[stage], band: stage === 2 ? "both" : "signs" });
    set({ book: RASHI_BOOK, timeMs: Date.now(), speed: RASHI_STAGE_SPEED[stage], playing: !s.reducedMotion, view: "stars", zodiac: "sidereal", cameraToken: s.cameraToken + 1 });
  };

  /** Select a rashi (or clear) and turn the camera to it. */
  const selectRashi = (k: number | null) => {
    setRs({ selected: k });
    const s = simRef.current;
    if (k === null) {
      Object.assign(s, { book: RASHI_BOOK, cameraToken: s.cameraToken + 1 });
      return;
    }
    const lon = frameZero(s, rsRef.current) + k * 30 + 15;
    Object.assign(s, { book: { ...RASHI_BOOK, poses: { ...RASHI_BOOK.poses, [s.stage]: poseToward(lon, new Date(s.timeMs)) } }, cameraToken: s.cameraToken + 1 });
  };
  const setUse = (u: RashiUse) => {
    setRs({ use: u });
    const fast = u === "gochar";
    set({ speed: fast ? 432000 : RASHI_STAGE_SPEED[3], playing: !simRef.current.reducedMotion, ...(u === "kundali" || u === "muhurta" ? { playing: false } : {}) });
    if (u === "kundali") simRef.current.timeMs = Date.now();
  };

  const refControls = <RefControls ui={ui} rs={rs} set={set} setRs={setRs} simRef={simRef} pick={pick} digits={digits} />;
  const controls: Record<number, ReactNode> = {
    1: (
      <>
        <Toggle
          value={rs.bare ? "plain" : "divided"}
          options={[
            { v: "plain", label: RASHI_UI.plain },
            { v: "divided", label: RASHI_UI.divided },
          ]}
          onPick={(v) => setRs({ bare: v === "plain", revealFrom: v === "divided" && !reducedMotion ? -1 : null })}
          pick={pick}
        />
        <Chips>
          <Chip label={pick(RASHI_UI.redraw)} onPress={() => setRs({ bare: false, revealFrom: reducedMotion ? null : -1 })} />
        </Chips>
        <RashiChips value={selected} onPick={selectRashi} pick={pick} />
        <RashiInfo k={selected} pick={pick} digits={digits} />
      </>
    ),
    2: (
      <>
        <Toggle value={rs.band} options={BAND_OPTIONS} onPick={(v) => setRs({ band: v })} pick={pick} />
        {refControls}
        <Small>{pick(RASHI_UI.consWidth)}</Small>
        <SpanBars pick={pick} digits={digits} />
        <View className="gap-2">
          {[REFERENCE_NOTES.tropical, REFERENCE_NOTES.sidereal, REFERENCE_NOTES.precession].map((n, i) => (
            <Text key={i} className="text-sm leading-relaxed text-foreground" style={NE}>
              {pick(n)}
            </Text>
          ))}
        </View>
      </>
    ),
    3: <UsePanel use={rs.use} onPick={setUse} simRef={simRef} rsRef={rsRef} zodiac={ui.zodiac} pick={pick} digits={digits} />,
    4: (
      <>
        <Chips>
          <Chip label={pick(ui.playing ? RASHI_UI.pause : RASHI_UI.play)} on onPress={() => set({ playing: !ui.playing, speed: ui.playing ? ui.speed : RASHI_STAGE_SPEED[4] })} />
          <Chip label={pick(RASHI_UI.today)} onPress={() => (simRef.current.timeMs = Date.now())} />
        </Chips>
        {refControls}
        <SunReadout simRef={simRef} rsRef={rsRef} pick={pick} digits={digits} />
        <IngressTable zodiac={ui.zodiac} mode={rs.ayanMode} tzMin={ui.tzMin} pick={pick} digits={digits} ne={ne} />
        <Small>{pick(RASHI_UI.ingressNote)}</Small>
      </>
    ),
    5: <Classify rs={rs} setRs={setRs} pick={pick} />,
    6: <Lords rs={rs} setRs={setRs} pick={pick} />,
    7: (
      <>
        <RefTable selected={selected} onPick={selectRashi} pick={pick} digits={digits} />
        <RashiInfo k={selected} pick={pick} digits={digits} />
      </>
    ),
  };

  const scene = (glow: THREE.Texture) => <RashiParts sim={simRef} rs={rsRef} frame={frame} registry={registry} glow={glow} />;
  const labels = (label: LabelFn) => <RashiLabels label={label} simRef={simRef} rsRef={rsRef} frame={frame} pick={pick} digits={digits} />;
  const hud = ui.stage === 4 ? <SunHud simRef={simRef} rsRef={rsRef} frame={frame} pick={pick} digits={digits} /> : null;
  const viewToggle = (
    <View className="flex-row rounded-full border border-white/10 bg-black/55 p-0.5">
      {REF_OPTIONS.map((o) => (
        <Text
          key={o.v}
          onPress={() => set({ zodiac: o.v })}
          accessibilityRole="button"
          accessibilityState={{ selected: ui.zodiac === o.v }}
          className={ui.zodiac === o.v ? "rounded-full bg-white/90 px-2.5 py-2 text-diagram-sm text-black" : "rounded-full px-2.5 py-2 text-diagram-sm text-white/80"}
          style={NE}
        >
          {pick(o.v === "tropical" ? RASHI_UI.sayana : RASHI_UI.nirayana)}
        </Text>
      ))}
    </View>
  );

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
      labels={labels}
      hud={hud}
      viewToggle={viewToggle}
    />
  );
  return (
    <StageScroll stage={stage} scroll={scroll}>
      {header}
      <Text className="text-base leading-relaxed text-muted-foreground" style={NE}>
        {pick(RASHI_INTRO)}
      </Text>
      <Card title={pick(SPHERE_UI.progress)}>
        {SECTIONS.map((sec, i) => (
          <Text
            key={sec.slug}
            onPress={() => scroll.scrollToStage(sec.stage)}
            accessibilityRole="link"
            className={ui.stage === sec.stage ? "py-1 text-sm font-semibold text-foreground" : "py-1 text-sm text-muted-foreground"}
            style={NE}
          >
            {digits(i + 1)}. {pick(titles[i]!)}
          </Text>
        ))}
      </Card>
      {SECTIONS.map((sec) => (
        <View key={sec.slug} onLayout={scroll.sectionLayout(sec.stage)} className="gap-4">
          <ArticleBody article={sec.article} sectionOffset={sec.stage - 1} hideSeeAlso />
          <Card title={pick(SPHERE_UI.inScene)}>
            <View className="gap-1.5">
              {RASHI_LESSONS[sec.stage - 1]!.look.map((l, k) => (
                <Text key={k} className="text-sm leading-relaxed text-foreground" style={NE}>
                  • {pick(l)}
                </Text>
              ))}
            </View>
            <View className="mt-4 gap-4">{controls[sec.stage]}</View>
          </Card>
        </View>
      ))}
      <ArticleBody article={SEE_ALSO} />
      {footer}
    </StageScroll>
  );
}

/* ── Labels and readout over the canvas ────────────────────────────── */

function RashiLabels({ label, simRef, rsRef, frame, pick, digits }: { label: LabelFn; simRef: SimRef; rsRef: RsRef; frame: FrameRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => {
      const s = simRef.current;
      const r = rsRef.current;
      const zero = frameZero(s, r);
      const sun = frame.current.sunLon;
      return {
        sel: s.stage === 4 ? rashiIndex(sun - zero) : r.selected,
        colorBy: r.colorBy,
        ayan: Math.round(liveAyanamsha(r.ayanMode, s.timeMs) * 100) / 100,
        sunFrame: Math.round(wrap360(sun - zero) * 10) / 10,
        zodiac: s.zodiac,
      };
    },
    (a, b) => a.sel === b.sel && a.colorBy === b.colorBy && a.ayan === b.ayan && a.sunFrame === b.sunFrame && a.zodiac === b.zodiac,
  );
  const C = SPHERE_COLORS;
  const k = rashiIndex(snap.sunFrame);
  const sunSign = `${RASHIS[k]!.glyph} ${nameOf(k, pick)}`;
  return (
    <>
      {RASHIS.map((r) =>
        label(`rsign-${r.index}`, `${r.glyph} ${nameOf(r.index, pick)}`, sliceColor(r.index, snap.colorBy, C.zodiacA, C.zodiacB), {
          strong: snap.sel === r.index,
          dim: snap.sel === null || snap.sel === r.index ? false : undefined,
        }),
      )}
      {RASHIS.map((r) => label(`deg-${r.index}`, `${digits(r.index * 30)}°`, C.axis, { layer: "labels" }))}
      {SPANS.map((s) => label(`cons-${s.key}`, pick(CONSTELLATION_NAMES[s.key]!), CONS_COLOR, { layer: "labels" }))}
      {label("ayanArc", `${pick(RASHI_UI.ayanamsha)} ${digits(snap.ayan.toFixed(2))}°`, C.marker, { strong: true, dim: false })}
      {label("sidZero", pick(RASHI_UI.sidZero), C.marker, { dim: false, lift: true })}
      {label("coordArc", `λ = ${digits(snap.sunFrame.toFixed(1))}° = ${sunSign} ${digits(degreeInRashi(snap.sunFrame).toFixed(1))}°`, C.sun, { strong: true, dim: false })}
      {label("sankranti", `${pick(RASHI_UI.sankranti)} · ${sunSign}`, C.marker, { strong: true, dim: false, lift: true })}
      {RASHIS.map((r) => label(`lord-${r.index}`, pick(LORD_NAMES[r.lord]), LORD_COLOR(r.lord), { strong: true }))}
      {SKY_BODIES.filter((b) => b !== "sun").map((b) => label(`graha-${b}`, pick(BODY_NAMES[b]), C.axis, { strong: true, lift: true }))}
    </>
  );
}

/** The Sun's walk: longitude, rashi and the next ingress, over the canvas. */
function SunHud({ simRef, rsRef, frame, pick, digits }: { simRef: SimRef; rsRef: RsRef; frame: FrameRef; pick: Pick; digits: Digits }) {
  const lon = usePoll(() => Math.round(wrap360(frame.current.sunLon - frameZero(simRef.current, rsRef.current)) * 10) / 10);
  const k = rashiIndex(lon);
  return (
    <Hud
      title={`${RASHIS[k]!.glyph} ${nameOf(k, pick)}`}
      cells={[
        { label: pick(RASHI_UI.sunLon), value: digits(`${lon.toFixed(1)}°`) },
        { label: pick(RASHI_UI.nextIngress), value: `${RASHIS[(k + 1) % 12]!.glyph} ${digits(`${((k + 1) * 30) % 360}°`)}` },
      ]}
    />
  );
}

/* ── Lesson controls ───────────────────────────────────────────────── */

function RashiChips({ value, onPick, pick }: { value: number | null; onPick: (k: number | null) => void; pick: Pick }) {
  return (
    <View className="gap-1.5">
      <Small>{pick(RASHI_UI.pickRashi)}</Small>
      <Chips>
        {RASHIS.map((r) => (
          <Chip key={r.index} label={`${r.glyph} ${nameOf(r.index, pick)}`} on={value === r.index} onPress={() => onPick(value === r.index ? null : r.index)} />
        ))}
      </Chips>
    </View>
  );
}

function RashiInfo({ k, pick, digits }: { k: number | null; pick: Pick; digits: Digits }) {
  if (k === null) return null;
  const r = RASHIS[k]!;
  return (
    <View className="rounded-xl border border-border p-3">
      <View className="flex-row flex-wrap items-baseline gap-2">
        <Text className="text-3xl" style={{ color: sliceColor(k, "element", "", "") }}>
          {r.glyph}
        </Text>
        <Text className="text-lg font-bold text-foreground" style={NE}>
          {nameOf(k, pick)}
        </Text>
        <Text className="text-sm text-muted-foreground" style={NE}>
          {r.sa} · {r.iast}
        </Text>
      </View>
      <View className="mt-3">
        <ReadGrid>
          <Read label={pick(RASHI_UI.range)} value={rangeText(k, digits)} />
          <Read label={pick(RASHI_UI.symbol)} value={pick(r.symbol)} />
          <Read label={pick(RASHI_UI.lord)} value={pick(LORD_NAMES[r.lord])} />
          <Read label={pick(RASHI_UI.quality)} value={pick(QUALITY_NAMES[r.quality])} />
          <Read label={pick(RASHI_UI.element)} value={pick(ELEMENT_NAMES[r.element])} />
          <Read label={pick(RASHI_UI.month)} value={pick({ ne: BS_MONTHS_NE[k]!, en: BS_MONTH_NAMES[k]! })} />
        </ReadGrid>
      </View>
      <Text className="mt-3 text-sm leading-relaxed text-foreground" style={NE}>
        {pick(RASHI_NOTES[k]!)}
      </Text>
    </View>
  );
}

function RefControls({ ui, rs, set, setRs, simRef, pick, digits }: { ui: SphereUi; rs: RashiState; set: (p: Partial<SphereUi>) => void; setRs: (p: Partial<RashiState>) => void; simRef: SimRef; pick: Pick; digits: Digits }) {
  const ayan = usePoll(() => Math.round(liveAyanamsha(rs.ayanMode, simRef.current.timeMs) * 1000) / 1000);
  return (
    <View className="gap-3">
      <Toggle value={ui.zodiac} options={REF_OPTIONS} onPick={(v) => set({ zodiac: v })} pick={pick} />
      {ui.zodiac === "sidereal" ? (
        <View className="gap-2">
          <Small>{pick(RASHI_UI.convention)}</Small>
          <Chips>
            {AYANAMSHA_MODES.map((m: DrikAyanamsha) => (
              <Chip key={m} label={pick(AYANAMSHA_NAMES[m])} on={rs.ayanMode === m} onPress={() => setRs({ ayanMode: m })} />
            ))}
          </Chips>
          <Read label={pick(RASHI_UI.ayanamsha)} value={digits(formatDms(ayan, false))} />
        </View>
      ) : null}
    </View>
  );
}

function SpanBars({ pick, digits }: { pick: Pick; digits: Digits }) {
  return (
    <View className="gap-1.5">
      {SPANS.map((s) => {
        const w = spanWidth(s);
        return <Bar key={s.key} label={pick(CONSTELLATION_NAMES[s.key]!)} value={digits(`${w.toFixed(1)}°`)} frac={w / 45} color={CONS_COLOR} />;
      })}
      <Small>
        {digits("30°")} = {pick(RASHI_UI.equalWidth)}
      </Small>
    </View>
  );
}

function UsePanel({ use, onPick, simRef, rsRef, zodiac, pick, digits }: { use: RashiUse; onPick: (u: RashiUse) => void; simRef: SimRef; rsRef: RsRef; zodiac: string; pick: Pick; digits: Digits }) {
  const cur = RASHI_USES.find((u) => u.key === use)!;
  return (
    <View className="gap-3">
      <View className="gap-2">
        {RASHI_USES.map((u) => (
          <Pressable
            key={u.key}
            onPress={() => onPick(u.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: use === u.key }}
            className={cn("rounded-xl border p-3 active:opacity-70", use === u.key ? "border-ill-amber70" : "border-border")}
          >
            <Text className="text-sm font-semibold text-foreground" style={NE}>
              {u.letter}. {pick(u.title)}
            </Text>
            <Small>{pick(USE_KIND[u.kind])}</Small>
          </Pressable>
        ))}
      </View>
      <Text className="text-sm leading-relaxed text-foreground" style={NE}>
        <Text className="text-sm font-semibold text-ill-amber70">{pick(USE_KIND[cur.kind])} · </Text>
        {pick(cur.body)}
      </Text>
      {use === "kundali" || use === "gochar" || use === "muhurta" ? <GrahaTable simRef={simRef} rsRef={rsRef} zodiac={zodiac} pick={pick} digits={digits} /> : <SunReadout simRef={simRef} rsRef={rsRef} pick={pick} digits={digits} />}
      {use === "gochar" ? <Small>{pick(RASHI_UI.gocharFast)}</Small> : null}
    </View>
  );
}

function SunReadout({ simRef, rsRef, pick, digits }: { simRef: SimRef; rsRef: RsRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => ({ hour: Math.floor(simRef.current.timeMs / 3600000), mode: rsRef.current.ayanMode }),
    (a, b) => a.hour === b.hour && a.mode === b.mode,
  );
  const date = new Date(snap.hour * 3600000);
  const trop = sunLongitude(date);
  const ayan = liveAyanamsha(snap.mode, date.getTime());
  const sid = wrap360(trop - ayan);
  const next = useMemo(() => ingressesFrom(snap.hour * 3600000, "sidereal", snap.mode)[0]!, [snap.hour, snap.mode]);
  const days = (next.ms - snap.hour * 3600000) / DAY;
  const name = (lon: number) => `${RASHIS[rashiIndex(lon)]!.glyph} ${nameOf(rashiIndex(lon), pick)} ${digits(degreeInRashi(lon).toFixed(2))}°`;
  return (
    <ReadGrid>
      <Read label={`${pick(RASHI_UI.sunLon)} · ${pick(RASHI_UI.sayana)}`} value={digits(formatDms(trop, false))} />
      <Read label={`${pick(RASHI_UI.sunLon)} · ${pick(RASHI_UI.nirayana)}`} value={digits(formatDms(sid, false))} />
      <Read label={`${pick(RASHI_UI.sunIn)} (${pick(RASHI_UI.sayana)})`} value={name(trop)} />
      <Read label={`${pick(RASHI_UI.sunIn)} (${pick(RASHI_UI.nirayana)})`} value={name(sid)} />
      <Read label={`${pick(RASHI_UI.nextIngress)} (${pick(RASHI_UI.sankranti)})`} value={`${RASHIS[next.rashi]!.glyph} ${nameOf(next.rashi, pick)} · ${digits(days.toFixed(1))} ${pick(RASHI_UI.inDays)}`} />
    </ReadGrid>
  );
}

function GrahaTable({ simRef, rsRef, zodiac, pick, digits }: { simRef: SimRef; rsRef: RsRef; zodiac: string; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => ({ hour: Math.floor(simRef.current.timeMs / 3600000), mode: rsRef.current.ayanMode }),
    (a, b) => a.hour === b.hour && a.mode === b.mode,
  );
  const date = new Date(snap.hour * 3600000);
  const ayan = zodiac === "sidereal" ? liveAyanamsha(snap.mode, date.getTime()) : 0;
  return (
    <View>
      <Row head cells={[pick(RASHI_UI.grahaPlaces), pick(RASHI_UI.rashi), pick(RASHI_UI.degree)]} />
      {SKY_BODIES.map((b) => {
        const lon = wrap360(bodyAt(b, date).lon - ayan);
        const k = rashiIndex(lon);
        return <Row key={b} cells={[pick(BODY_NAMES[b]), `${RASHIS[k]!.glyph} ${nameOf(k, pick)}`, digits(`${degreeInRashi(lon).toFixed(1)}°`)]} />;
      })}
    </View>
  );
}

function IngressTable({ zodiac, mode, tzMin, pick, digits, ne }: { zodiac: "tropical" | "sidereal"; mode: DrikAyanamsha; tzMin: number; pick: Pick; digits: Digits; ne: boolean }) {
  const thisYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(thisYear);
  const rows = useMemo(() => yearIngresses(year, zodiac, mode), [year, zodiac, mode]);
  const prev = useMemo(() => yearIngresses(year - 1, zodiac, mode), [year, zodiac, mode]);
  return (
    <View className="gap-2">
      <Small>{pick(RASHI_UI.ingressTable)}</Small>
      <Chips>
        {[thisYear - 1, thisYear, thisYear + 1].map((y) => (
          <Chip key={y} label={digits(y)} on={year === y} onPress={() => setYear(y)} />
        ))}
      </Chips>
      <View>
        <Row head cells={[pick(RASHI_UI.rashi), pick(RASHI_UI.date), pick(RASHI_UI.vsLastYear)]} />
        {rows.map((g, i) => {
          const { date, time } = localParts(g.ms, tzMin);
          const shift = (g.ms - prev[i]!.ms) / DAY - 365;
          return (
            <Row
              key={g.rashi}
              cells={[`${RASHIS[g.rashi]!.glyph} ${nameOf(g.rashi, pick)}`, digits(`${calDate(date, ne)} ${time}`), digits(`${shift >= 0 ? "+" : "−"}${Math.abs(shift * 24).toFixed(1)} h`)]}
            />
          );
        })}
      </View>
    </View>
  );
}

const groupNames = (ks: number[], pick: Pick) => ks.map((k) => nameOf(k, pick)).join(" · ");

function GroupCard({ on, color, title, names, onPress }: { on: boolean; color: string; title: string; names: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      className={cn("min-w-[46%] flex-1 basis-[46%] rounded-xl border p-3 active:opacity-70", on ? "border-ill-amber70" : "border-border")}
    >
      <View className="flex-row items-center gap-1.5">
        <View className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
        <Text className="text-sm font-semibold text-foreground" style={NE}>
          {title}
        </Text>
      </View>
      <Small>{names}</Small>
    </Pressable>
  );
}

function Classify({ rs, setRs, pick }: { rs: RashiState; setRs: (p: Partial<RashiState>) => void; pick: Pick }) {
  const g = rs.grouping;
  return (
    <View className="gap-4">
      <Small>{pick(RASHI_UI.qualities)}</Small>
      <View className="flex-row flex-wrap gap-2">
        {QUALITIES.map((q) => {
          const on = g.kind === "quality" && g.q === q;
          return (
            <GroupCard
              key={q}
              on={on}
              color={QUALITY_COLOR[q]}
              title={pick(QUALITY_NAMES[q])}
              names={groupNames(RASHIS.filter((r) => r.quality === q).map((r) => r.index), pick)}
              onPress={() => setRs({ grouping: on ? { kind: "none" } : { kind: "quality", q }, colorBy: "quality" })}
            />
          );
        })}
      </View>
      {g.kind === "quality" ? (
        <Text className="text-sm leading-relaxed text-foreground" style={NE}>
          {pick(QUALITY_NOTES[g.q])}
        </Text>
      ) : null}
      <Text className="text-sm font-semibold text-foreground" style={NE}>
        {pick(RASHI_UI.elements)}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {ELEMENTS.map((e) => {
          const on = g.kind === "element" && g.e === e;
          return (
            <GroupCard
              key={e}
              on={on}
              color={ELEMENT_COLOR[e]}
              title={pick(ELEMENT_NAMES[e])}
              names={groupNames(RASHIS.filter((r) => r.element === e).map((r) => r.index), pick)}
              onPress={() => setRs({ grouping: on ? { kind: "none" } : { kind: "element", e }, colorBy: "element" })}
            />
          );
        })}
      </View>
      <Text className="text-sm leading-relaxed text-foreground" style={NE}>
        {pick(ELEMENT_NOTE)}
      </Text>
      <Small>{pick(RASHI_UI.tradition)}</Small>
    </View>
  );
}

function Lords({ rs, setRs, pick }: { rs: RashiState; setRs: (p: Partial<RashiState>) => void; pick: Pick }) {
  const g = rs.grouping;
  const cur = g.kind === "lord" ? g.l : null;
  return (
    <View className="gap-3">
      <Small>{pick(RASHI_UI.lords)}</Small>
      <Chips>
        {LORDS.map((l) => (
          <Chip key={l} dot={LORD_COLOR(l)} label={pick(LORD_NAMES[l])} on={cur === l} onPress={() => setRs({ grouping: cur === l ? { kind: "none" } : { kind: "lord", l } })} />
        ))}
      </Chips>
      {cur ? (
        <ReadGrid>
          <Read label={pick(RASHI_UI.lord)} value={pick(LORD_NAMES[cur])} />
          <Read label={pick(RASHI_UI.ruledSigns)} value={rashisOfLord(cur).map((k) => `${RASHIS[k]!.glyph} ${nameOf(k, pick)}`).join(" · ")} />
        </ReadGrid>
      ) : null}
      <Text className="text-sm leading-relaxed text-foreground" style={NE}>
        {pick(LORD_NOTE)}
      </Text>
    </View>
  );
}

/** The twelve rashis as tappable cards, searchable and filterable (the website's wide table). */
function RefTable({ selected, onPick, pick, digits }: { selected: number | null; onPick: (k: number | null) => void; pick: Pick; digits: Digits }) {
  const colors = useThemeColors();
  const [q, setQ] = useState("");
  const [el, setEl] = useState<Element | "">("");
  const [qu, setQu] = useState<Quality | "">("");
  const rows = RASHIS.filter((r) => matchesRashi(r, q) && (!el || r.element === el) && (!qu || r.quality === qu));
  return (
    <View className="gap-3">
      <View className="gap-1">
        <Small>{pick(RASHI_UI.search)}</Small>
        <TextInput
          value={q}
          onChangeText={setQ}
          accessibilityLabel={pick(RASHI_UI.search)}
          autoCorrect={false}
          autoCapitalize="none"
          placeholderTextColor={colors.mutedForeground}
          className="rounded-xl border border-border px-3 py-2 text-sm text-foreground"
          style={NE}
        />
      </View>
      <Chips>
        <Chip label={pick(RASHI_UI.allElements)} on={!el} onPress={() => setEl("")} />
        {ELEMENTS.map((e) => (
          <Chip key={e} dot={ELEMENT_COLOR[e]} label={pick(ELEMENT_NAMES[e])} on={el === e} onPress={() => setEl(el === e ? "" : e)} />
        ))}
      </Chips>
      <Chips>
        <Chip label={pick(RASHI_UI.allQualities)} on={!qu} onPress={() => setQu("")} />
        {QUALITIES.map((x) => (
          <Chip key={x} label={pick(QUALITY_NAMES[x])} on={qu === x} onPress={() => setQu(qu === x ? "" : x)} />
        ))}
      </Chips>
      <View className="gap-2">
        {rows.map((r) => {
          const on = selected === r.index;
          return (
            <Pressable
              key={r.index}
              onPress={() => onPick(on ? null : r.index)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              className={cn("rounded-xl border p-3 active:opacity-70", on ? "border-ill-amber70" : "border-border")}
            >
              <Text className="text-sm font-semibold text-foreground" style={NE}>
                {digits(r.index + 1)}. {r.glyph} {r.ne} <Text className="text-xs font-normal text-muted-foreground">{r.en}</Text>
              </Text>
              <Small>
                {r.sa} · {r.iast} · {pick(r.symbol)} · {rangeText(r.index, digits)}
              </Small>
              <View className="mt-1 flex-row flex-wrap gap-x-3">
                <Text className="text-xs" style={[NE, { color: LORD_COLOR(r.lord) }]}>
                  ● {pick(LORD_NAMES[r.lord])}
                </Text>
                <Text className="text-xs" style={[NE, { color: ELEMENT_COLOR[r.element] }]}>
                  {pick(ELEMENT_NAMES[r.element])}
                </Text>
                <Text className="text-xs text-muted-foreground" style={NE}>
                  {pick(QUALITY_NAMES[r.quality])} · {pick(r.odd ? RASHI_UI.odd : RASHI_UI.even)}
                </Text>
              </View>
            </Pressable>
          );
        })}
        {rows.length === 0 ? <Small>{pick(RASHI_UI.noMatch)}</Small> : null}
      </View>
    </View>
  );
}
