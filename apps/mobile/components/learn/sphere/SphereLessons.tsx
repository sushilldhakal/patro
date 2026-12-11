/**
 * The reading column of the app's own-scene 3D Learn pages (celestial
 * sphere, sky rotation, seasons, solar year, rashi, ayanamsha): intro,
 * chapter list, and each lesson (lead, what is in the scene with its
 * controls, a note, "why" cards, a checkpoint, the part's full article and a
 * next button), scrolling under the pinned 3D view. The website's
 * counterpart is `LessonColumn` beside its sticky viewport.
 *
 * `useSphereSim` holds the simulation the lessons and the scene share: the
 * lessons write to it, the scene reads it every frame, the readouts poll it.
 */
import { useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { illustration } from "@vedic-patro/design-tokens";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { SPHERE_UI, type SphereCheck } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { newSphereSim, type LabelRegistry, type SphereBook, type SphereFrame, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { useReducedMotionPref } from "@vedic-patro/ui/motion";
import { ArticleBody } from "@/components/learn/article-render";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { useLocaleDigits } from "@/components/learn/study/study-digits";
import { nepaliTextStyle } from "@/lib/nepali-text";
import type { LessonScroll } from "./StageScroll";
import { ROT_UI } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { calDate, localParts, uiOf, usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import { Card, Chip, Chips, Details, Note, Read } from "./lesson-ui";

const NE = nepaliTextStyle();

/** `more`: other articles of the page read in full under this lesson. */
export type Lesson = { slug: string; part: string; more?: readonly string[]; stage: number; title: Bi; lead: Bi[]; look: Bi[]; note: Bi; check: SphereCheck };

/** The language pickers every lesson card takes. */
export function useBase() {
  const ne = useLanguage() === "ne";
  const pick: Pick = (v) => (ne ? v.ne : v.en);
  const digits: Digits = useLocaleDigits();
  return { ne, pick, digits };
}

/** The shared simulation of one 3D page; `init` adjusts the fresh sim (its view, layers, clock). */
export function useSphereSim(book?: SphereBook, init?: (s: SphereSim) => void) {
  const reducedMotion = useReducedMotionPref();
  const [initial] = useState(() => {
    const s = newSphereSim(reducedMotion, book);
    init?.(s);
    return s;
  });
  const simRef = useRef(initial);
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  /** Write any part of the sim and re-render what the lessons show of it. */
  const set = (patch: Partial<SphereSim>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
  const refresh = () => setUi(uiOf(simRef.current));
  return { simRef, frame, registry, ui, set, refresh };
}

export function LayerChips({ keys, ui, set, pick }: { keys: SphereLayerKey[]; ui: SphereUi; set: (p: Partial<SphereUi>) => void; pick: Pick }) {
  return (
    <Chips>
      {keys.map((k) => (
        <Chip key={k} label={pick(SPHERE_UI[k])} on={ui.layers[k]} onPress={() => set({ layers: { ...ui.layers, [k]: !ui.layers[k] } })} />
      ))}
    </Chips>
  );
}

/** One choice of a few, as chips. */
export function Toggle<T extends string>({ value, options, onPick, pick }: { value: T; options: { v: T; label: Bi }[]; onPick: (v: T) => void; pick: Pick }) {
  return (
    <Chips>
      {options.map((o) => (
        <Chip key={o.v} label={pick(o.label)} on={value === o.v} onPress={() => onPick(o.v)} />
      ))}
    </Chips>
  );
}

const DAY = 86400000;

/** The shared clock's date with steps of a day, a month and a year (the website's date input). */
export function DatePick({ simRef, tzMin, pick, onChange, onSet }: { simRef: MutableRefObject<SphereSim>; tzMin: number; pick: Pick; onChange: () => void; onSet: () => void }) {
  const { ne, digits } = useBase();
  const day = usePoll(() => localParts(simRef.current.timeMs, tzMin).date);
  const setTo = (ms: number) => {
    // The scene's dates run 1900–2100.
    simRef.current.timeMs = Math.min(Date.UTC(2100, 11, 31), Math.max(Date.UTC(1900, 0, 1), ms));
    onChange();
    onSet();
  };
  const step = (days: number) => setTo(simRef.current.timeMs + days * DAY);
  return (
    <View className="gap-2">
      <Read label={pick(ROT_UI.date)} value={ne ? digits(calDate(day, true)) : day} />
      <Chips>
        <Chip label={`−${digits(1)}y`} onPress={() => step(-365)} />
        <Chip label={`−${digits(30)}d`} onPress={() => step(-30)} />
        <Chip label={`−${digits(1)}d`} onPress={() => step(-1)} />
        <Chip label={`+${digits(1)}d`} onPress={() => step(1)} />
        <Chip label={`+${digits(30)}d`} onPress={() => step(30)} />
        <Chip label={`+${digits(1)}y`} onPress={() => step(365)} />
        <Chip label={pick(ROT_UI.today)} onPress={() => setTo(Date.now())} />
      </Chips>
    </View>
  );
}

/** A one-question check: tap an answer, see whether it is right and why. */
export function Checkpoint({ check, pick }: { check: SphereCheck; pick: Pick }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const right = chosen === check.answer;
  return (
    <Card title={pick(SPHERE_UI.checkpoint)}>
      <Text className="mb-3 text-sm font-medium text-foreground" style={NE}>
        {pick(check.q)}
      </Text>
      <View className="gap-2">
        {check.options.map((o, k) => {
          const good = chosen !== null && k === check.answer;
          const bad = chosen === k && !right;
          return (
            <Pressable
              key={k}
              onPress={() => setChosen(k)}
              accessibilityRole="button"
              accessibilityState={{ selected: chosen === k }}
              className={cn("rounded-xl border px-3 py-2.5 active:opacity-70", good ? "border-ill-teal55" : bad ? "border-destructive" : "border-border")}
            >
              <Text className="text-sm text-foreground" style={NE}>
                {pick(o)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {chosen !== null ? (
        <View className="mt-3 flex-row gap-2" accessibilityLiveRegion="polite">
          <Ionicons name={right ? "checkmark" : "close"} size={16} color={right ? illustration.teal55 : illustration.red56} />
          <Text className="flex-1 text-sm leading-relaxed text-muted-foreground" style={NE}>
            <Text className="text-sm font-bold text-foreground">{pick(right ? SPHERE_UI.correct : SPHERE_UI.tryAgain)}</Text> {pick(check.why)}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

/** Small titled panels under a lesson. */
export function WhyCards({ items, pick }: { items: readonly { title: Bi; body: Bi }[]; pick: Pick }) {
  return (
    <View className="gap-3">
      {items.map((w, k) => (
        <View key={k} className="rounded-2xl border border-border bg-card p-4">
          <Text className="mb-1 text-sm font-semibold text-foreground" style={NE}>
            {pick(w.title)}
          </Text>
          <Text className="text-sm leading-relaxed text-muted-foreground" style={NE}>
            {pick(w.body)}
          </Text>
        </View>
      ))}
    </View>
  );
}

function ReadMore({ slugs, pick }: { slugs: string[]; pick: Pick }) {
  const [open, setOpen] = useState(false);
  return (
    <Details summary={pick(SPHERE_UI.readMore)} open={open} onToggle={() => setOpen((o) => !o)}>
      <View className="gap-6">
        {slugs.map((slug) => {
          const data = DATA_ARTICLES[slug];
          return data ? <ArticleBody key={slug} article={data} hideSeeAlso /> : null;
        })}
      </View>
    </Details>
  );
}

export function SphereLessons({
  page,
  intro,
  lessons,
  parts,
  partLabel,
  stage,
  controls,
  why = [],
  whyOf = {},
  scroll,
  header,
  footer,
}: {
  page: MergedPage;
  intro: Bi;
  lessons: readonly Lesson[];
  /** Pages made of several parts label each part's first lesson. */
  parts?: readonly { part: string; title: Bi }[];
  partLabel?: Bi;
  stage: number;
  controls: Record<number, ReactNode>;
  why?: readonly { title: Bi; body: Bi }[];
  whyOf?: Record<number, number[]>;
  scroll: LessonScroll;
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const { pick, digits } = useBase();
  return (
    <>
      {header}
      <Text className="text-base leading-relaxed text-muted-foreground" style={NE}>
        {pick(intro)}
      </Text>
      <Card title={pick(SPHERE_UI.progress)}>
        {lessons.map((sec, i) => (
          <Text
            key={sec.slug}
            onPress={() => scroll.scrollToStage(sec.stage)}
            accessibilityRole="link"
            className={stage === sec.stage ? "py-1 text-sm font-semibold text-foreground" : "py-1 text-sm text-muted-foreground"}
            style={NE}
          >
            {digits(i + 1)}. {pick(sec.title)}
          </Text>
        ))}
      </Card>

      {lessons.map((sec, i) => {
        const firstOfPart = lessons.findIndex((x) => x.part === sec.part) === i;
        const partIdx = parts?.findIndex((p) => p.part === sec.part) ?? -1;
        const partTitle = page.parts.find((p) => p.slug === sec.part)?.title ?? parts?.[partIdx]?.title;
        const whys = (whyOf[sec.stage] ?? []).map((k) => why[k]!).filter(Boolean);
        const more = [...(sec.more ?? []), ...(firstOfPart ? [sec.part] : [])];
        const next = lessons[i + 1];
        return (
          <View key={sec.slug} onLayout={scroll.sectionLayout(sec.stage)} className="gap-4">
            {firstOfPart && partLabel && partTitle && partIdx >= 0 ? (
              <Text className="text-xs font-semibold uppercase tracking-widest text-ill-amber70" style={NE}>
                {pick(partLabel)} {digits(partIdx + 1)} · {pick(partTitle)}
              </Text>
            ) : null}
            <Text className="text-2xl font-bold text-foreground" style={NE}>
              <Text className="text-2xl font-bold text-ill-amber70">{digits(String(i + 1).padStart(2, "0"))} </Text>
              {pick(sec.title)}
            </Text>
            <View className="gap-3">
              {sec.lead.map((p, k) => (
                <Text key={k} className="text-base leading-relaxed text-foreground" style={NE}>
                  {pick(p)}
                </Text>
              ))}
            </View>
            <Card title={pick(SPHERE_UI.inScene)}>
              <View className="gap-1.5">
                {sec.look.map((l, k) => (
                  <Text key={k} className="text-sm leading-relaxed text-foreground" style={NE}>
                    • {pick(l)}
                  </Text>
                ))}
              </View>
              {controls[sec.stage] ? <View className="mt-4 gap-4">{controls[sec.stage]}</View> : null}
            </Card>
            <Note>{pick(sec.note)}</Note>
            {whys.length ? <WhyCards items={whys} pick={pick} /> : null}
            <Checkpoint check={sec.check} pick={pick} />
            {more.length ? <ReadMore slugs={more} pick={pick} /> : null}
            {next ? (
              <Pressable onPress={() => scroll.scrollToStage(next.stage)} accessibilityRole="button" className="flex-row items-center gap-2 self-start rounded-full border border-border px-4 py-2 active:opacity-70">
                <Ionicons name="arrow-down" size={14} color={illustration.amber70} />
                <Text className="text-sm font-medium text-foreground" style={NE}>
                  {pick(SPHERE_UI.next)}: {pick(next.title)}
                </Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
      {footer}
    </>
  );
}
