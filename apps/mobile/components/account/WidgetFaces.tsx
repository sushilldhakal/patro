// The widgets as iOS draws them (widgets/*.ios.tsx, light), at their real sizes and in the system font: pictures of
// the system's own views, for Widget Studio and the widget editor.
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { Platform, Text as SystemText, useColorScheme, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle as SvgCircle, Path } from "react-native-svg";
import { moonPhaseLitPath } from "@vedic-patro/domain/astronomy/moon-phase-svg";
import { brand } from "@vedic-patro/design-tokens";
import { cn } from "@vedic-patro/design-tokens/cn";
import { Ionicons } from "@/components/icons/Ionicons";
import { tFor } from "@vedic-patro/i18n/runtime";
import { PLAIN_LOOK, type HomeStyle, type LockStyle, type TodayWidgetProps, type WidgetAnga, type WidgetCell, type WidgetDay, type WidgetItem } from "@/widgets/today-widget-props";
import type { WidgetLook } from "@/lib/widgets/widget-style";

type IonName = ComponentProps<typeof Ionicons>["name"];
type P = TodayWidgetProps | null;
export type HomeSize = "small" | "medium" | "large";
export type LockFamily = "circular" | "rectangular" | "inline";

// A wallpaper sample, the Lock Screen's white ink, and the widgets' own colours.
export const WALL = ["#3D3F63", "#7A6577", "#9A7C83"] as const; // design-ok: a wallpaper sample
export const INK = { full: "#FFFFFF", dim: "#FFFFFFB8", disc: "#FFFFFF2E", faint: "#FFFFFF40" } as const; // design-ok: the Lock Screen's own ink
// The verse widget's serif (iOS draws it in its own serif design).
const VERSE_TEXT = { color: "#FFFFFF", fontSize: 12, fontWeight: "500", fontFamily: Platform.select({ ios: "Georgia", default: "serif" }) } as const; // design-ok: the widget's own type
// The Today widget's verse look: [title, verse] sizes by widget size, as TodayWidget.ios.tsx draws them.
const VERSE_HOME = { small: [12, 13, 7], medium: [14, 15, 5], large: [20, 21, 14] } as const; // design-ok: the widget's own type
export const DAY = { bg: "#FBF8F2", text: "#1F1D1A", muted: "#7A7368", teal: "#0E5C5E", red: brand.vermilion, sun: "#B68A12", edge: "#00000014", line: "#0000001F", faint: "#C2BBB0", saffron: "#C46A12", tint: "#E3EFEE", card: "#F2EDE3" } as const; // design-ok: the widgets' colours
/** The Om glyph, the same in both languages. */
const OM = tFor("ne", "widgets.om");
// The widgets' dark paper, as the widgets draw it (MonthWidget.ios.tsx and the rest).
const DAY_DARK = { bg: "#1B1A18", text: "#F3EFE8", muted: "#A39E94", teal: "#5FB8B3", red: "#FF6B5E", sun: "#E0B54A", edge: "#FFFFFF14", line: "#FFFFFF1F", faint: "#5E5A53", saffron: "#F2A44B", tint: "#2A3B3A", card: "#26241F" } as const; // design-ok: the widgets' colours
type Palette = { [K in keyof typeof DAY]: string };
/** The paper a face is drawn on: each face reads it as `DAY` (light by default). */
const PaperCtx = createContext<Palette>(DAY);
export const NIGHT = { bg: "#141A3A", ink: "#EEF0FA", muted: "#C9CFF2", moon: "#F4D58D", phone: "#1B1E2E", line: "#FFFFFF26" } as const; // design-ok
const PILL: Record<WidgetItem["kind"], [string, string]> = {
  holiday: ["#B3261E", "#FBE7E5"], // design-ok
  festival: ["#A85A0E", "#FCEEDD"], // design-ok
  event: ["#0E5C5E", "#E1EFEE"], // design-ok
  task: ["#4747B8", "#E9E9FB"], // design-ok
  appointment: ["#245BB0", "#E2ECFA"], // design-ok
  shubh: [brand.green, "#E4F1E5"], // design-ok
  ashubh: ["#9C4426", "#F7E7E0"], // design-ok
  sun: ["#8A6A0C", "#F8F0D5"], // design-ok
};
const KIND_ICON: Record<WidgetItem["kind"], IonName> = {
  holiday: "star",
  festival: "sparkles",
  event: "calendar",
  task: "checkmark-circle",
  appointment: "person-circle",
  shubh: "shield-checkmark",
  ashubh: "warning",
  sun: "sunny",
};
// iOS's own sizes (a 6.1" iPhone): small, medium and large Home Screen widgets, the Lock Screen's widgets.
export const SMALL = 158; // design-ok: a small widget's side
const MEDIUM = 338; // design-ok: a medium widget's width
export const LARGE = 354; // design-ok: a large widget's height
const BOX = {
  small: { width: SMALL, height: SMALL, borderRadius: 24, padding: 14, borderWidth: 1, borderColor: DAY.edge, overflow: "hidden" }, // design-ok: a small widget
  medium: { width: MEDIUM, height: SMALL, borderRadius: 24, padding: 14, borderWidth: 1, borderColor: DAY.edge, overflow: "hidden" }, // design-ok: a medium widget
  large: { width: MEDIUM, height: LARGE, borderRadius: 24, padding: 14, borderWidth: 1, borderColor: DAY.edge, overflow: "hidden" }, // design-ok: a large widget
} as const;
/** A widget's real size, for drawing it scaled. */
export const boxOf = (size: HomeSize) => ({ w: BOX[size].width, h: BOX[size].height });
const IOS = {
  lock: { width: 264, borderRadius: 24, overflow: "hidden" }, // design-ok: a strip of Lock Screen
  clock: { fontSize: 38, fontWeight: "600", letterSpacing: -1, lineHeight: 42 }, // design-ok: the Lock Screen clock
  disc: { width: 58, height: 58, borderRadius: 29 }, // design-ok: a circular widget
  rect: { width: 158 }, // design-ok: a rectangular widget
  left: { width: 122 }, // design-ok: the Today widget's left column
  panchangaLeft: { width: 130 }, // design-ok
  monthLeft: { width: 150 }, // design-ok
  agendaLeft: { width: 140 }, // design-ok
  label: { width: 62 }, // design-ok
  dot: { width: 4, height: 4, borderRadius: 2 }, // design-ok
  dots: { height: 5 }, // design-ok
} as const;
const CLS = {
  pill: "flex-row items-center gap-1.5 rounded-md px-1.5 py-1",
  window: "flex-row items-center gap-1 rounded-md px-1.5 py-0.5",
  card: "gap-1 rounded-xl px-2 py-1.5",
  times: "flex-row gap-1 rounded-xl py-1.5",
  cell: "flex-1 items-center justify-center rounded-lg",
} as const;

const WEIGHT = { regular: "400", medium: "500", semibold: "600", bold: "700" } as const;
export function T({ s, size, weight, color, lines }: { s: string; size: number; weight?: keyof typeof WEIGHT; color: string; lines?: number }) {
  return s ? (
    // One line shrinks to fit, as the widgets' own text does (minimumScaleFactor), instead of being cut.
    <SystemText style={{ color, fontSize: size, fontWeight: WEIGHT[weight ?? "regular"] }} numberOfLines={lines ?? 1} adjustsFontSizeToFit={(lines ?? 1) === 1} minimumFontScale={0.6}>
      {s}
    </SystemText>
  ) : null;
}
const Gap = () => <View className="flex-1" />;
function Divider({ color }: { color?: string }) {
  const DAY = useContext(PaperCtx);
  return <View className="h-px w-full" style={{ backgroundColor: color ?? DAY.line }} />;
}
const plain = (d?: WidgetDay) => (d?.items ?? []).filter((i) => i.kind !== "sun");
const entries = (items: WidgetItem[] | undefined) => (items ?? []).filter((i) => i.kind !== "sun" && i.kind !== "shubh" && i.kind !== "ashubh");
const tithiOf = (p: TodayWidgetProps) => p.tithiFull || p.tithi;

/** Apple's row: a tinted bar, the kind's icon, the title, and (`when`) the time or date on the right. */
function Pill({ item, size = 13, when }: { item: WidgetItem; size?: number; when?: string }) {
  const [fg, bg] = PILL[item.kind];
  return (
    <View className={CLS.pill} style={{ backgroundColor: bg }}>
      <Ionicons name={KIND_ICON[item.kind]} size={size - 1} color={fg} />
      <View className="min-w-0 flex-1">
        <T s={item.title} size={size} weight="semibold" color={fg} />
      </View>
      {when ? <T s={when} size={size - 2} weight="medium" color={fg} /> : null}
    </View>
  );
}

function DayHeader({ day, size, today }: { day: WidgetDay; size: number; today: boolean }) {
  const DAY = useContext(PaperCtx);
  return (
    <View className="flex-row items-baseline gap-1.5">
      <T s={day.title} size={size} weight="bold" color={today ? DAY.red : DAY.muted} />
      <T s={day.sub} size={size - 1} color={DAY.muted} />
    </View>
  );
}

function DateBlock({ p, size, lines }: { p: TodayWidgetProps; size: number; lines?: number }) {
  const DAY = useContext(PaperCtx);
  return (
    <View>
      <T s={p.weekday} size={size * 0.31} weight="semibold" color={DAY.red} />
      <View className="flex-row items-baseline gap-1.5">
        <T s={p.day} size={size} weight="bold" color={DAY.teal} />
        <View>
          <T s={p.month} size={size * 0.34} weight="semibold" color={DAY.text} />
          <T s={p.year} size={size * 0.27} color={DAY.muted} />
        </View>
      </View>
      <T s={tithiOf(p)} size={size * 0.3} weight="semibold" color={DAY.text} lines={lines} />
    </View>
  );
}

function SunLine({ p, moon, ink: inkPick, tint: tintPick, size = 10.5 }: { p: TodayWidgetProps; moon?: boolean; ink?: string; tint?: string; size?: number }) {
  const DAY = useContext(PaperCtx);
  const ink = inkPick ?? DAY.muted;
  const tint = tintPick ?? DAY.sun;
  if (!p.sunrise) return null;
  const at = (icon: IonName, s: string, color: string) => (
    <View className="flex-row items-center gap-0.5">
      <Ionicons name={icon} size={size - 0.5} color={color} />
      <T s={s} size={size} color={ink} />
    </View>
  );
  return (
    <View className="flex-row items-center gap-2">
      {at("sunny", p.sunrise, tint)}
      {at("sunny-outline", p.sunset, tint)}
      {moon && p.moonrise ? at("moon-outline", p.moonrise, ink) : null}
    </View>
  );
}

/** The Today widget in a Home Screen look, at a size: its layouts in widgets/TodayWidget.ios.tsx. */
export function TodayFace({ p, home, size }: { p: P; home: HomeStyle; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const night = home === "night";
  const box = [BOX[size], { backgroundColor: night ? NIGHT.bg : DAY.bg }];
  if (!p) return <View style={box} />;
  const tithi = tithiOf(p);
  const [today, tomorrow] = p.days;
  if (home === "verse" && p.verse) {
    const [head, body, lines] = VERSE_HOME[size];
    return (
      <View className="gap-1.5" style={box}>
        <View className="flex-row items-center justify-between gap-2">
          <SystemText style={[VERSE_TEXT, { color: DAY.teal, fontSize: head, fontWeight: "700" }]} numberOfLines={1}>
            {p.verse.title}
          </SystemText>
          {size === "small" ? null : <T s={`${p.month} ${p.day} · ${p.weekday}`} size={12} color={DAY.muted} />}
        </View>
        {size === "large" ? <View className="flex-1" /> : null}
        <SystemText style={[VERSE_TEXT, { color: DAY.text, fontSize: body, lineHeight: Math.round(body * 1.5) }]} numberOfLines={lines}>
          {p.verse.text}
        </SystemText>
        {size === "large" ? <View className="flex-1" /> : null}
        {size === "large" ? <T s={tithi} size={13} color={DAY.muted} /> : null}
      </View>
    );
  }
  if (night) {
    const facts = (big: number) => (
      <View className="gap-0.5">
        <T s={`${p.month} ${p.day} · ${p.weekday}`} size={big * 0.42} weight="semibold" color={NIGHT.muted} />
        <T s={tithi} size={big} weight="bold" color={NIGHT.moon} lines={2} />
        <T s={p.tithiUntil} size={big * 0.5} color={NIGHT.muted} />
      </View>
    );
    const sun = <SunLine p={p} ink={NIGHT.muted} tint={NIGHT.moon} size={11.5} />;
    if (size === "small") {
      return (
        <View className="justify-between" style={box}>
          <Ionicons name="moon" size={34} color={NIGHT.moon} />
          {facts(17)}
        </View>
      );
    }
    if (size === "medium") {
      return (
        <View className="flex-row items-center gap-4" style={box}>
          <Ionicons name="moon" size={64} color={NIGHT.moon} />
          <View className="min-w-0 flex-1 gap-1.5">
            {facts(22)}
            {sun}
          </View>
        </View>
      );
    }
    return (
      <View className="gap-2.5" style={box}>
        <View className="flex-row items-start">
          <View className="min-w-0 flex-1">{facts(24)}</View>
          <Ionicons name="moon" size={67} color={NIGHT.moon} />
        </View>
        {sun}
        <Divider color={NIGHT.line} />
        {p.angas.slice(0, 4).map((a) => (
          <View key={a.label} className="flex-row items-center gap-1.5">
            <T s={a.label} size={13} color={NIGHT.muted} />
            <Gap />
            <T s={a.until ? `${a.value} · ${a.until}` : a.value} size={13} weight="semibold" color={NIGHT.ink} />
          </View>
        ))}
      </View>
    );
  }
  if (home === "minimal") {
    if (size === "small") {
      return (
        <View style={box}>
          <T s={p.weekday} size={13} weight="semibold" color={DAY.red} />
          <T s={p.day} size={58} weight="bold" color={DAY.text} />
          <T s={`${p.month} ${p.year}`} size={14} weight="semibold" color={DAY.text} />
          <Gap />
          <T s={tithi} size={12} color={DAY.muted} lines={2} />
        </View>
      );
    }
    const big = (
      <View className="flex-row items-center gap-3.5">
        <T s={p.day} size={72} weight="bold" color={DAY.text} />
        <View className="min-w-0 flex-1 gap-0.5">
          <T s={p.weekday} size={14} weight="semibold" color={DAY.red} />
          <T s={`${p.month} ${p.year}`} size={18} weight="bold" color={DAY.text} />
          <T s={tithi} size={14} color={DAY.muted} lines={2} />
          <T s={p.adDate} size={12} color={DAY.muted} />
        </View>
      </View>
    );
    if (size === "medium") {
      return (
        <View className="justify-center" style={box}>
          {big}
        </View>
      );
    }
    return (
      <View className="gap-2.5" style={box}>
        {big}
        <Divider />
        {p.upcoming.slice(0, 5).map((item, i) => (
          <View key={i} className="flex-row items-center gap-2">
            <View className="min-w-0 flex-1">
              <T s={item.title} size={14} weight="medium" color={DAY.text} />
            </View>
            <T s={item.time} size={13} color={DAY.muted} />
          </View>
        ))}
      </View>
    );
  }
  if (size === "small") {
    const next = plain(today)[0] ?? plain(tomorrow)[0];
    return (
      <View style={box}>
        <DateBlock p={p} size={36} lines={2} />
        <Gap />
        {next ? <Pill item={next} size={12} when={next.time} /> : <SunLine p={p} />}
      </View>
    );
  }
  if (size === "medium") {
    const first = plain(today).slice(0, 4);
    const room = 4 - Math.max(first.length, 1) - 1;
    const second = room > 0 ? plain(tomorrow).slice(0, room) : [];
    return (
      <View className="flex-row items-start gap-3" style={box}>
        <View className="h-full gap-0.5" style={IOS.left}>
          <DateBlock p={p} size={40} lines={2} />
          <T s={p.tithiUntil} size={10.5} color={DAY.muted} />
          <Gap />
          <SunLine p={p} />
        </View>
        <View className="min-w-0 flex-1 gap-1">
          {first.length === 0 ? <T s={p.empty} size={12} color={DAY.muted} /> : null}
          {first.map((item, i) => (
            <Pill key={`a${i}`} item={item} size={12.5} when={item.time} />
          ))}
          {second.length > 0 && tomorrow ? <DayHeader day={tomorrow} size={11} today={false} /> : null}
          {second.map((item, i) => (
            <Pill key={`b${i}`} item={item} size={12.5} when={item.time} />
          ))}
        </View>
      </View>
    );
  }
  // About six rows fit under the header and two day headings: today's first, then tomorrow's.
  const todayMax = plain(tomorrow).length > 0 ? 4 : 6;
  const tomorrowMax = Math.max(1, 6 - Math.max(Math.min(plain(today).length, todayMax), 1));
  const section = (day: WidgetDay, max: number, isToday: boolean) => {
    const items = plain(day).slice(0, max);
    return (
      <View className="gap-1">
        <DayHeader day={day} size={13} today={isToday} />
        {items.length === 0 ? <T s={p.empty} size={12} color={DAY.muted} /> : null}
        {items.map((item, i) => (
          <Pill key={i} item={item} when={item.time || p.labels.allDay} />
        ))}
      </View>
    );
  };
  return (
    <View className="gap-2" style={box}>
      <View className="flex-row items-start gap-2">
        <View className="min-w-0 flex-1 gap-0.5">
          <DateBlock p={p} size={44} />
          <T s={p.tithiUntil} size={11} color={DAY.muted} />
        </View>
        <View className="items-end gap-1">
          <T s={p.adDate} size={13} weight="semibold" color={DAY.muted} />
          <Ionicons name="moon" size={30} color={DAY.muted} />
          <SunLine p={p} moon />
        </View>
      </View>
      <Divider />
      {today ? section(today, todayMax, true) : null}
      {tomorrow ? section(tomorrow, tomorrowMax, false) : null}
    </View>
  );
}

/**
 * The Lock Screen widgets of the Today widget in a style, on a strip of Lock Screen: the line over the clock (inline),
 * the round one and the wide one under it; `family` shows only that one.
 */
export function LockFace({ p, lock, family, om }: { p: P; lock: LockStyle; family?: LockFamily; /** The Daily verse widget: ॐ in the round one. */ om?: boolean }) {
  const now = new Date();
  const clock = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
  const tithi = p ? tithiOf(p) : "";
  const dateLine = p ? `${p.month} ${p.day} · ${p.weekday}` : "";
  const next = p ? (plain(p.days[0])[0] ?? plain(p.days[1])[0]) : undefined;
  const inline =
    lock === "verse" && p?.verse
      ? p.verse.title
      : lock === "sun" && p?.sunrise ? `↑ ${p.sunrise}  ↓ ${p.sunset}` : lock === "festival" && p?.festival ? `${p.festival} · ${p.festivalWhen}` : lock === "date" && p ? `${p.month} ${p.day} · ${tithi}` : tithi;
  const disc = (icon: IonName, text: string) => (
    <View className="items-center justify-center" style={[IOS.disc, { backgroundColor: INK.disc }]}>
      <Ionicons name={icon} size={text ? 15 : 30} color={INK.full} />
      <T s={text} size={12} weight="semibold" color={INK.full} />
    </View>
  );
  const round = om ? (
    <View className="items-center justify-center" style={[IOS.disc, { backgroundColor: INK.disc }]}>
      <T s={OM} size={24} weight="bold" color={INK.full} />
      <T s={p?.verse?.label ?? ""} size={10} weight="semibold" color={INK.full} />
    </View>
  ) : lock === "moon" || lock === "verse" ? disc("moon", "") : lock === "tithi" ? disc("moon", p?.tithi ?? "") : lock === "sun" ? disc("sunny", p?.sunrise ?? "") : lock === "festival" ? disc("sparkles", p?.festivalWhen || p?.day || "") : (
      <View className="items-center justify-center" style={[IOS.disc, { backgroundColor: INK.disc }]}>
        <T s={p?.month ?? ""} size={10} weight="semibold" color={INK.full} />
        <T s={p?.day ?? ""} size={22} weight="bold" color={INK.full} />
      </View>
    );
  const label = (icon: IonName, s: string) => (
    <View className="flex-row items-center gap-1">
      <Ionicons name={icon} size={12} color={INK.full} />
      <T s={s} size={13} weight="semibold" color={INK.full} />
    </View>
  );
  const lines: Record<LockStyle, ReactNode> = {
    date: (
      <>
        <T s={dateLine} size={14} weight="bold" color={INK.full} />
        <T s={tithi} size={13} color={INK.dim} />
        <T s={next ? `${next.time} ${next.title}`.trim() : ""} size={13} weight="medium" color={INK.dim} />
      </>
    ),
    tithi: (
      <>
        <T s={tithi} size={15} weight="bold" color={INK.full} />
        <T s={p?.tithiUntil ?? ""} size={13} color={INK.dim} />
        <T s={dateLine} size={13} weight="medium" color={INK.dim} />
      </>
    ),
    moon: (
      <View className="flex-row items-center gap-2">
        <Ionicons name="moon" size={30} color={INK.full} />
        <View className="min-w-0 flex-1">
          <T s={tithi} size={14} weight="bold" color={INK.full} />
          <T s={p?.tithiUntil ?? ""} size={13} color={INK.dim} />
          <T s={p?.moonrise ? `${p.labels.moonrise} ${p.moonrise}` : ""} size={13} weight="medium" color={INK.dim} />
        </View>
      </View>
    ),
    sun: (
      <>
        {label("sunny", `${p?.labels.sunrise ?? ""} ${p?.sunrise ?? ""}`)}
        {label("sunny-outline", `${p?.labels.sunset ?? ""} ${p?.sunset ?? ""}`)}
        <T s={p?.ritu || dateLine} size={13} color={INK.dim} />
      </>
    ),
    // As the widget draws it: the document's name and number, then the verse in up to four lines.
    verse: p?.verse ? (
      <>
        <T s={p.verse.title} size={13} weight="bold" color={INK.full} />
        <SystemText style={VERSE_TEXT} numberOfLines={4}>
          {p.verse.text}
        </SystemText>
      </>
    ) : (
      <>
        <T s={tithi} size={15} weight="bold" color={INK.full} />
        <T s={p?.tithiUntil ?? ""} size={13} color={INK.dim} />
        <T s={dateLine} size={13} weight="medium" color={INK.dim} />
      </>
    ),
    festival: (
      <>
        {label("sparkles", p?.festivalWhen || dateLine)}
        <T s={p?.festival || tithi} size={15} weight="bold" color={INK.full} />
        <T s={dateLine} size={13} color={INK.dim} />
      </>
    ),
  };
  const wide = (
    <View style={family ? IOS.rect : undefined} className={family ? undefined : "min-w-0 flex-1"}>
      {lines[lock]}
    </View>
  );
  return (
    <LinearGradient colors={[...WALL]} style={IOS.lock}>
      <View className="items-center gap-1 p-3.5">
        {!family || family === "inline" ? <T s={inline} size={12} weight="semibold" color={INK.dim} /> : null}
        <SystemText style={[IOS.clock, { color: INK.full }]}>{clock}</SystemText>
        {family === "inline" ? null : (
          <View className="mt-1 w-full flex-row items-center justify-center gap-3">
            {!family || family === "circular" ? round : null}
            {!family || family === "rectangular" ? wide : null}
          </View>
        )}
      </View>
    </LinearGradient>
  );
}

/** The day's tithi as the Panchanga widget heads it: the moon, weekday and date, the tithi and its end. */
function TithiBlock({ p, size, lines }: { p: TodayWidgetProps; size: number; lines?: number }) {
  const DAY = useContext(PaperCtx);
  return (
    <View className="gap-0.5">
      <View className="flex-row items-center gap-1.5">
        <Ionicons name="moon" size={size * 1.5} color={DAY.sun} />
        <View>
          <T s={p.weekday} size={size * 0.75} weight="semibold" color={DAY.red} />
          <T s={`${p.month} ${p.day}`} size={size * 0.75} color={DAY.muted} />
        </View>
      </View>
      <T s={tithiOf(p)} size={size} weight="bold" color={DAY.teal} lines={lines ?? 2} />
      <T s={p.tithiUntil} size={size * 0.68} color={DAY.muted} />
    </View>
  );
}

function AngaRow({ a }: { a: WidgetAnga }) {
  const DAY = useContext(PaperCtx);
  return (
    <View className="flex-row items-baseline gap-1.5">
      <View style={IOS.label}>
        <T s={a.label} size={11} color={DAY.muted} />
      </View>
      <View className="min-w-0 flex-1">
        <T s={a.value} size={13} weight="semibold" color={DAY.text} />
      </View>
      <T s={a.until} size={10} color={DAY.muted} />
    </View>
  );
}

/** The Panchanga widget at a size: widgets/PanchangaWidget.ios.tsx. */
function PanchangaFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  if (!p) return <View style={box} />;
  if (size === "small") {
    const nak = p.angas[0];
    return (
      <View style={box}>
        <TithiBlock p={p} size={15} />
        <Gap />
        {nak ? (
          <View>
            <T s={nak.label} size={10} color={DAY.muted} />
            <T s={nak.value} size={13} weight="semibold" color={DAY.text} />
          </View>
        ) : null}
      </View>
    );
  }
  if (size === "medium") {
    return (
      <View className="flex-row items-start gap-3" style={box}>
        <View className="h-full" style={IOS.panchangaLeft}>
          <TithiBlock p={p} size={15} />
          <Gap />
          <SunLine p={p} />
        </View>
        <View className="min-w-0 flex-1 gap-2">
          {p.angas.slice(0, 4).map((a) => (
            <AngaRow key={a.label} a={a} />
          ))}
        </View>
      </View>
    );
  }
  const windows = (p.days[0]?.items ?? []).filter((i) => i.kind === "shubh" || i.kind === "ashubh");
  const cell = (icon: IonName, label: string, value: string, tint: string) =>
    value ? (
      <View className="flex-1 items-center">
        <Ionicons name={icon} size={13} color={tint} />
        <T s={value} size={12} weight="semibold" color={DAY.text} />
        <T s={label} size={9.5} color={DAY.muted} />
      </View>
    ) : null;
  const column = (kind: "shubh" | "ashubh") => (
    <View className="min-w-0 flex-1 gap-1">
      <T s={p.labels[kind]} size={11} weight="bold" color={PILL[kind][0]} />
      {windows
        .filter((w) => w.kind === kind)
        .slice(0, 3)
        .map((w, i) => (
          <View key={i} className={CLS.window} style={{ backgroundColor: PILL[kind][1] }}>
            <View className="min-w-0 flex-1">
              <T s={w.title} size={11.5} weight="semibold" color={PILL[kind][0]} />
            </View>
            <T s={w.time} size={10} color={PILL[kind][0]} />
          </View>
        ))}
    </View>
  );
  return (
    <View className="gap-2" style={box}>
      <View className="flex-row items-start gap-2">
        <View className="min-w-0 flex-1">
          <TithiBlock p={p} size={18} lines={1} />
        </View>
        <View className="items-end gap-0.5">
          <T s={p.adDate} size={12} weight="semibold" color={DAY.muted} />
          <T s={p.ritu} size={11} color={DAY.muted} />
        </View>
      </View>
      {p.angas.length ? (
        <View className={CLS.card} style={{ backgroundColor: DAY.card }}>
          {p.angas.map((a) => (
            <AngaRow key={a.label} a={a} />
          ))}
        </View>
      ) : null}
      {p.sunrise ? (
        <View className={CLS.times} style={{ backgroundColor: DAY.card }}>
          {cell("sunny", p.labels.sunrise, p.sunrise, DAY.sun)}
          {cell("sunny-outline", p.labels.sunset, p.sunset, DAY.sun)}
          {cell("moon", p.labels.moonrise, p.moonrise, DAY.muted)}
          {cell("moon-outline", p.labels.moonset, p.moonset, DAY.muted)}
        </View>
      ) : null}
      {windows.length ? (
        <View className="flex-row items-start gap-2">
          {column("shubh")}
          {column("ashubh")}
        </View>
      ) : null}
    </View>
  );
}

const weeksOf = (cells: WidgetCell[]) => {
  const weeks: WidgetCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
};
const has = (c: WidgetCell, flag: string) => c.k.includes(flag);

/** The month as Apple's month widget draws it: one number a day, today circled, holidays and Saturdays red. */
function SmallGrid({ p, size }: { p: TodayWidgetProps; size: number }) {
  const DAY = useContext(PaperCtx);
  return (
    <View style={{ gap: size * 0.25 }}>
      <View className="flex-row">
        {p.heads.map((h, i) => (
          <View key={`h${i}`} className="flex-1 items-center">
            <T s={h} size={size * 0.78} weight="semibold" color={i === 6 ? DAY.red : DAY.muted} />
          </View>
        ))}
      </View>
      {weeksOf(p.cells).map((week, w) => (
        <View key={`w${w}`} className="flex-row">
          {week.map((c, i) => (
            <View key={`c${i}`} className="flex-1 items-center justify-center">
              {has(c, "t") ? (
                <View className="items-center justify-center" style={{ width: size * 1.75, height: size * 1.75, borderRadius: size, backgroundColor: DAY.red }}>
                  <T s={c.d} size={size} weight="bold" color={INK.full} />
                </View>
              ) : (
                <T s={has(c, "o") ? " " : c.d} size={size} weight="medium" color={has(c, "h") || has(c, "s") ? DAY.red : DAY.text} />
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** The printed patro month (large): the BS day, the AD day under it, dots for festivals and the reader's entries. */
function BigGrid({ p, rowHeight }: { p: TodayWidgetProps; rowHeight: number }) {
  const DAY = useContext(PaperCtx);
  const dayColor = (c: WidgetCell) => (has(c, "o") ? DAY.faint : has(c, "h") || has(c, "s") ? DAY.red : DAY.text);
  return (
    <View className="gap-0.5">
      <View className="flex-row">
        {p.heads.map((h, i) => (
          <View key={`h${i}`} className="flex-1 items-center">
            <T s={h} size={11} weight="semibold" color={i === 6 ? DAY.red : DAY.muted} />
          </View>
        ))}
      </View>
      {weeksOf(p.cells).map((week, w) => (
        <View key={`w${w}`} className="flex-row gap-0.5">
          {week.map((c, i) => {
            const today = has(c, "t");
            return (
              <View key={`c${i}`} className={CLS.cell} style={{ height: rowHeight, backgroundColor: today ? DAY.teal : has(c, "h") ? DAY.tint : "transparent" }}>
                <T s={c.d} size={15} weight={today ? "bold" : "semibold"} color={today ? INK.full : dayColor(c)} />
                <T s={has(c, "o") ? "" : c.a} size={8.5} color={today ? INK.full : DAY.muted} />
                <View className="flex-row gap-0.5" style={IOS.dots}>
                  {has(c, "f") ? <View style={[IOS.dot, { backgroundColor: today ? INK.full : DAY.saffron }]} /> : null}
                  {has(c, "e") ? <View style={[IOS.dot, { backgroundColor: today ? INK.full : DAY.teal }]} /> : null}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** The Month widget at a size: widgets/MonthWidget.ios.tsx. */
function MonthFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  if (!p?.cells.length) return <View style={box} />;
  const six = p.cells.length > 35;
  const today = p.days[0];
  const coming = (n: number) => [...entries(today?.items).slice(0, n), ...p.upcoming.filter((u) => u.time !== today?.title)];
  if (size === "small") {
    return (
      <View className="gap-1" style={box}>
        <T s={p.monthTitle} size={12} weight="bold" color={DAY.red} />
        <SmallGrid p={p} size={six ? 10.5 : 11.5} />
      </View>
    );
  }
  if (size === "medium") {
    return (
      <View className="flex-row items-start gap-3.5" style={box}>
        <View className="gap-1" style={IOS.monthLeft}>
          <T s={p.monthTitle} size={12} weight="bold" color={DAY.red} />
          <SmallGrid p={p} size={six ? 10 : 11} />
        </View>
        <View className="min-w-0 flex-1 gap-1.5">
          <View className="flex-row items-baseline gap-1.5">
            <T s={p.day} size={22} weight="bold" color={DAY.teal} />
            <View className="min-w-0 flex-1">
              <T s={p.weekday} size={11} weight="semibold" color={DAY.red} />
              <T s={tithiOf(p)} size={11} color={DAY.muted} />
            </View>
          </View>
          {coming(2)
            .slice(0, 3)
            .map((item, i) => (
              <Pill key={i} item={item} size={12.5} when={item.time} />
            ))}
        </View>
      </View>
    );
  }
  return (
    <View className="gap-1" style={box}>
      <View className="flex-row items-baseline gap-1.5">
        <T s={p.monthTitle} size={18} weight="bold" color={DAY.red} />
        <T s={p.monthSub} size={12} color={DAY.muted} />
        <Gap />
        <T s={p.tithiFull || `${p.weekday} · ${p.tithi}`} size={12} weight="semibold" color={DAY.teal} />
      </View>
      <BigGrid p={p} rowHeight={six ? 31 : 36} />
      <Divider />
      {coming(1)
        .slice(0, six ? 3 : 4)
        .map((item, i) => (
          <Pill key={i} item={item} size={12.5} when={item.time} />
        ))}
    </View>
  );
}

/** The Agenda widget at a size: widgets/AgendaWidget.ios.tsx. */
function AgendaFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  if (!p) return <View style={box} />;
  const first = p.agenda[0];
  const firstIsToday = !!first && first.title === p.days[0]?.title;
  const noEntries = p.labels.noEntries || p.empty;
  const dateHead = (s: number) => (
    <View>
      <T s={p.weekday} size={s * 0.32} weight="semibold" color={DAY.red} />
      <View className="flex-row items-baseline gap-1.5">
        <T s={p.day} size={s} weight="bold" color={DAY.teal} />
        <T s={p.month} size={s * 0.36} weight="semibold" color={DAY.text} />
      </View>
    </View>
  );
  // Day headings and rows, `max` lines in all (a heading is a line).
  const list = (max: number, rowSize: number | undefined, days: WidgetDay[]) => {
    const lines: { key: string; day?: WidgetDay; item?: WidgetItem }[] = [];
    for (const day of days) {
      if (lines.length >= max - 1) break;
      lines.push({ key: `h${lines.length}`, day });
      for (const item of day.items) {
        if (lines.length >= max) break;
        lines.push({ key: `r${lines.length}`, item });
      }
    }
    return (
      <View className="gap-1">
        {lines.length === 0 ? <T s={noEntries} size={12} color={DAY.muted} /> : null}
        {lines.map((l) =>
          l.day ? (
            <DayHeader key={l.key} day={l.day} size={rowSize ? rowSize - 1 : 12} today={l.day === first && firstIsToday} />
          ) : (
            <Pill key={l.key} item={l.item!} size={rowSize} when={l.item!.time || p.labels.allDay} />
          ),
        )}
      </View>
    );
  };
  if (size === "small") {
    const rows = (first?.items ?? []).slice(0, 2);
    return (
      <View className="gap-1" style={box}>
        {dateHead(34)}
        {!firstIsToday && first ? <T s={`${first.title} · ${first.sub}`} size={10.5} weight="semibold" color={DAY.muted} /> : null}
        <Gap />
        {rows.length === 0 ? <T s={noEntries} size={11.5} color={DAY.muted} /> : null}
        {rows.map((item, i) => (
          <Pill key={i} item={item} size={11.5} />
        ))}
      </View>
    );
  }
  if (size === "medium") {
    const todayRows = firstIsToday ? first.items.slice(0, 2) : [];
    return (
      <View className="flex-row items-start gap-3" style={box}>
        <View className="gap-1" style={IOS.agendaLeft}>
          {dateHead(36)}
          {todayRows.length === 0 ? <T s={p.empty} size={11.5} color={DAY.muted} /> : null}
          {todayRows.map((item, i) => (
            <Pill key={i} item={item} size={11.5} />
          ))}
        </View>
        <View className="min-w-0 flex-1">{list(4, 12, firstIsToday ? p.agenda.slice(1) : p.agenda)}</View>
      </View>
    );
  }
  return <View style={box}>{list(11, undefined, p.agenda)}</View>;
}

/** An SF Symbol of the weather widgets as the app's icon set draws it. */
const ionOfSky = (sym: string): IonName =>
  sym.includes("bolt") ? "thunderstorm" : sym.includes("snow") ? "snow" : sym.includes("rain") || sym.includes("drizzle") ? "rainy" : sym.includes("fog") ? "cloudy" : sym.includes("cloud.sun") ? "partly-sunny" : sym.includes("cloud.moon") ? "cloudy-night" : sym.includes("cloud") ? "cloud" : sym.includes("moon") ? "moon" : "sunny";

/** The Weather widget, on its day or night sky (WeatherWidget.ios.tsx). */
function WeatherFace({ p, size, look }: { p: P; size: HomeSize; look: WidgetLook }) {
  const w = p?.weather;
  const up = p?.sunAt != null && p.sunAt >= 0 && p.sunAt < 1;
  const night = look.paper === "dark" || (look.paper !== "light" && !up);
  const soft = night ? "#B8C2E0" : "#E1EEFB"; // design-ok: the widget's own colours
  const sky = night ? (["#0F1B3D", "#2A3A6B"] as const) : (["#2F7FD0", "#7DB9EC"] as const); // design-ok
  const hiLo = w ? `↑${w.hi}  ↓${w.lo}` : "";
  const hours = w ? (
    <View className="flex-row">
      {w.hours.map((h, i) => (
        <View key={i} className="flex-1 items-center gap-0.5">
          <T s={h.t} size={11} weight="medium" color={soft} />
          <Ionicons name={ionOfSky(h.sym)} size={16} color={INK.full} />
          <T s={h.c} size={13} weight="semibold" color={INK.full} />
        </View>
      ))}
    </View>
  ) : null;
  const body = !w ? (
    <T s="—" size={36} color={INK.full} />
  ) : size === "small" ? (
    <>
      <View className="flex-row items-center justify-between">
        <T s={w.place} size={13} weight="semibold" color={INK.full} />
        <Ionicons name={ionOfSky(w.sym)} size={16} color={INK.full} />
      </View>
      <T s={w.temp} size={40} color={INK.full} />
      <Gap />
      <T s={w.label} size={13} weight="semibold" color={INK.full} />
      <T s={hiLo} size={12} color={soft} />
    </>
  ) : (
    <View className={cn("flex-1", size === "medium" ? "gap-1" : "gap-2.5")}>
      <View className="flex-row items-start justify-between">
        <View>
          <T s={w.place} size={14} weight="semibold" color={INK.full} />
          <T s={w.temp} size={size === "medium" ? 30 : 36} color={INK.full} />
        </View>
        <View className="items-end gap-0.5">
          <Ionicons name={ionOfSky(w.sym)} size={20} color={INK.full} />
          <T s={w.label} size={13} weight="semibold" color={INK.full} />
          <T s={hiLo} size={12} color={soft} />
        </View>
      </View>
      {size === "medium" ? <Gap /> : null}
      {hours}
      {size === "large"
        ? w.days.map((d, i) => (
            <View key={i} className="flex-row items-center gap-2">
              <View style={{ width: 52 }}>{/* design-ok: the weekday column */}
                <T s={d.d} size={15} weight="semibold" color={INK.full} />
              </View>
              <Ionicons name={ionOfSky(d.sym)} size={17} color={INK.full} />
              <Gap />
              <T s={d.lo} size={15} color={soft} />
              <T s={d.hi} size={15} weight="semibold" color={INK.full} />
            </View>
          ))
        : null}
    </View>
  );
  const box = [BOX[size], { borderColor: "transparent" }];
  if (look.backdrop !== "paper") return <View style={[...box, { backgroundColor: look.backdrop === "glass" ? `${sky[0]}99` : "transparent" }]}>{body}</View>; // design-ok: 60% sky
  return (
    <LinearGradient colors={[...sky]} style={box}>
      {body}
    </LinearGradient>
  );
}

/** The Sun's height over the local day, as the Clock widget draws it (ClockWidget.ios.tsx): day filled, night striped,
 *  a smooth outline (dashed by night), a red line at now and the Sun on the curve. */
function SunCurve({ day, w, h }: { day: [number, number, number]; w: number; h: number }) {
  const DAY = useContext(PaperCtx);
  const [rise, set, now] = day;
  const noon = (rise + set) / 2;
  const c0 = Math.cos(2 * Math.PI * (rise - noon));
  const alt = (f: number) => Math.cos(2 * Math.PI * (f - noon)) - c0;
  const hz = Math.round(h * 0.64);
  const up = (hz - 4) / Math.max(1 - c0, 0.01);
  const down = (h - hz - 3) / Math.max(1 + c0, 0.01);
  const yOf = (f: number) => {
    const a = alt(f);
    return hz - (a > 0 ? a * up : a * down);
  };
  const N = 72;
  const cw = w / N;
  const S = 56;
  const fill = DAY.bg === DAY_DARK.bg ? "#4A4232" : "#EDE3C6"; // design-ok: the curve's daylight fill, as in the widget
  const nowY = yOf(now);
  return (
    <View style={{ width: w, height: h }}>
      {Array.from({ length: N }, (_, i) => {
        const y = yOf((i + 0.5) / N);
        if (y < hz) return <View key={`f${i}`} style={{ position: "absolute", left: i * cw, top: y, width: cw + 0.6, height: hz - y, backgroundColor: fill }} />;
        return i % 3 === 0 ? <View key={`f${i}`} style={{ position: "absolute", left: (i + 0.5) * cw, top: hz, width: 1, height: Math.max(y - hz, 0.5), backgroundColor: DAY.faint }} /> : null;
      })}
      <View style={{ position: "absolute", left: 0, width: w, top: hz, height: 1, backgroundColor: DAY.faint }} />
      {Array.from({ length: S }, (_, i) => {
        const x1 = (i / S) * w;
        const x2 = ((i + 1) / S) * w;
        const y1 = yOf(i / S);
        const y2 = yOf((i + 1) / S);
        const isDay = (y1 + y2) / 2 < hz;
        if (!isDay && i % 2) return null;
        const len = Math.hypot(x2 - x1, y2 - y1) + (isDay ? 0.6 : 0);
        const th = isDay ? 1.6 : 1.2;
        const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
        return <View key={`o${i}`} style={{ position: "absolute", left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - th / 2, width: len, height: th, backgroundColor: isDay ? DAY.text : DAY.muted, transform: [{ rotate: `${deg}deg` }] }} />;
      })}
      <View style={{ position: "absolute", left: now * w - 0.75, width: 1.5, top: 0, height: h, backgroundColor: DAY.red }} />
      <View style={[SUN_DOT.ring, { position: "absolute", left: now * w - 6.5, top: nowY - 6.5, backgroundColor: DAY.bg }]} />
      <View style={[SUN_DOT.sun, { position: "absolute", left: now * w - 4.5, top: nowY - 4.5, backgroundColor: nowY < hz ? DAY.sun : DAY.muted }]} />
    </View>
  );
}

// The new widgets' own colours and shapes, as MoonWidget / TilesWidget .ios.tsx draw them.
const MOON_INK = { dark: { lit: "#F1ECDF", shade: "#3A3833", rim: "#5E5A53" }, light: { lit: "#FFFDF6", shade: "#4A4740", rim: "#B9B1A3" } } as const; // design-ok
const SKY_TILE = { day: ["#2F7FD0", "#9CCBF0"], night: ["#0F1B3D", "#2E3F73"], ink: "#FFFFFF", soft: "#FFFFFFCC", sun: "#FFD45C" } as const; // design-ok
const TILE = { box: { padding: 10 }, tile: { borderRadius: 16 }, sky: { flex: 1, borderRadius: 16, padding: 10, alignItems: "center" } } as const; // design-ok
const SUN_DOT = { ring: { width: 13, height: 13, borderRadius: 6.5 }, sun: { width: 9, height: 9, borderRadius: 4.5 } } as const; // design-ok

/** The Moon at elongation `e` (0 new, 180 full), as the widgets draw it: the lit side by the shared lit path. */
function MoonDisc({ e, d, ring }: { e: number; d: number; ring?: boolean }) {
  const DAY = useContext(PaperCtx);
  const ink = MOON_INK[DAY.bg === DAY_DARK.bg ? "dark" : "light"];
  const r = d / 2;
  return (
    <View style={{ width: d + 5, height: d + 5, alignItems: "center", justifyContent: "center", borderRadius: (d + 5) / 2, borderWidth: ring ? 1.5 : 0, borderColor: DAY.red }}>
      <Svg width={d} height={d} viewBox={`${-r} ${-r} ${d} ${d}`}>
        <SvgCircle r={r - 0.25} fill={ink.shade} stroke={ink.rim} strokeWidth={0.5} />
        <Path d={moonPhaseLitPath(e, r - 0.25)} fill={ink.lit} />
      </Svg>
    </View>
  );
}

/** The Moon month widget (MoonWidget.ios.tsx): today's Moon, or the month's days each with its Moon. */
function MoonFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  if (!p) return <View style={box} />;
  const m = p.moon;
  const nowE = m?.e ?? p.cells.find((x) => x.k.includes("t"))?.m ?? 90;
  const next = m?.next ? `${m.next} · ${m.when}` : "";
  // Purnima and Aunsi, as the calendar names the day's tithi.
  const marked = (x: WidgetCell) => x.k.includes("p") || x.k.includes("n");
  if (size === "small") {
    return (
      <View style={box}>
        <View className="flex-row items-start justify-between">
          <View>
            <T s={p.weekday} size={12} weight="semibold" color={DAY.red} />
            <T s={`${p.month} ${p.day}`} size={12} weight="medium" color={DAY.text} />
          </View>
          {m ? <T s={m.lit} size={12} weight="medium" color={DAY.muted} /> : null}
        </View>
        <View className="flex-1 items-center justify-center">
          <MoonDisc e={nowE} d={58} />
        </View>
        <T s={tithiOf(p)} size={13} weight="semibold" color={DAY.text} />
        <T s={next} size={11} color={DAY.muted} />
      </View>
    );
  }
  const head = (
    <View className="flex-row items-start justify-between">
      <View>
        <View className="flex-row items-baseline gap-1.5">
          <T s={p.monthTitle} size={15} weight="bold" color={DAY.text} />
          {m ? <T s={m.lit} size={13} color={DAY.muted} /> : null}
        </View>
        <T s={p.monthSub} size={11} color={DAY.muted} />
      </View>
      <View className="items-end">
        <T s={tithiOf(p)} size={13} weight="semibold" color={DAY.text} />
        <T s={next} size={11} color={DAY.muted} />
      </View>
    </View>
  );
  const col = (x: WidgetCell, i: number, d: number) => {
    const today = x.k.includes("t");
    return (
      <View key={i} className="flex-1 items-center gap-0.5">
        <MoonDisc e={x.m ?? 90} d={d} ring={today} />
        <T s={x.d} size={10} weight={today || marked(x) ? "bold" : "regular"} color={today ? DAY.red : marked(x) ? DAY.text : DAY.muted} />
      </View>
    );
  };
  const days = p.cells.filter((x) => !x.k.includes("o"));
  if (size === "medium") {
    const half = Math.ceil(days.length / 2);
    return (
      <View className="justify-between" style={box}>
        {head}
        <View className="gap-1">
          <View className="flex-row">{days.slice(0, half).map((x, i) => col(x, i, 13))}</View>
          <View className="flex-row">
            {days.slice(half).map((x, i) => col(x, i + half, 13))}
            {days.length % 2 ? <View className="flex-1" /> : null}
          </View>
        </View>
      </View>
    );
  }
  const weeks = Array.from({ length: Math.ceil(p.cells.length / 7) }, (_, w) => p.cells.slice(w * 7, w * 7 + 7));
  return (
    <View className="gap-2" style={box}>
      {head}
      <View className="flex-row">
        {p.heads.map((h, i) => (
          <View key={i} className="flex-1 items-center">
            <T s={h} size={11} weight="medium" color={i === 6 ? DAY.red : DAY.muted} />
          </View>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} className="flex-row">
          {week.map((x, i) => (x.k.includes("o") ? <View key={i} className="flex-1" /> : col(x, w * 7 + i, 22)))}
        </View>
      ))}
    </View>
  );
}

/** The place's time as the widgets count it: this entry's hour and the minutes since its 12-hour mark. */
const clockOf = (from: number | undefined, hour?: string) => {
  const since = from ? Math.floor((Date.now() - from) / 60_000) : null;
  const now = new Date();
  const hh = since != null ? Math.floor(since / 60) % 12 || 12 : Number(hour) || now.getHours() % 12 || 12;
  const mm = since != null ? since % 60 : now.getMinutes();
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

/** The Tiles widget (TilesWidget.ios.tsx): four tiles, and on the medium one a sky tile with the place and time. */
function TilesFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], TILE.box, { backgroundColor: DAY.bg }];
  if (!p) return <View style={box} />;
  const tile = DAY.bg === DAY_DARK.bg ? "#FFFFFF14" : "#0000000A"; // design-ok: a tile, as in the widget
  const moonE = p.moon?.e ?? p.cells.find((x) => x.k.includes("t"))?.m;
  const w = p.weather;
  const Tile = ({ children }: { children: ReactNode }) => (
    <View className="flex-1 items-center justify-center" style={[TILE.tile, { backgroundColor: tile }]}>
      {children}
    </View>
  );
  const four = (
    <View className="flex-1 gap-1.5">
      <View className="flex-1 flex-row gap-1.5">
        <Tile>
          <T s={p.weekday} size={12} weight="medium" color={DAY.red} />
          <T s={p.day} size={30} weight="semibold" color={DAY.text} />
          <T s={p.month} size={11} color={DAY.muted} />
        </Tile>
        <Tile>
          {moonE != null ? <MoonDisc e={moonE} d={30} /> : null}
          <T s={p.tithi} size={11} weight="medium" color={DAY.text} />
        </Tile>
      </View>
      <View className="flex-1 flex-row gap-1.5">
        <Tile>
          {w ? (
            <>
              <Ionicons name={ionOfSky(w.sym)} size={18} color={DAY.teal} />
              <T s={w.temp} size={22} weight="semibold" color={DAY.text} />
            </>
          ) : (
            <T s={p.sunrise} size={13} weight="medium" color={DAY.text} />
          )}
        </Tile>
        <Tile>
          {p.sunDay ? <SunCurve day={p.sunDay} w={54} h={28} /> : null}
          <T s={p.sunset} size={11} weight="medium" color={DAY.muted} />
        </Tile>
      </View>
    </View>
  );
  if (size === "small") return <View style={box}>{four}</View>;
  const up = p.sunAt != null && p.sunAt >= 0 && p.sunAt < 1;
  const festival = p.days[0]?.items.find((i) => i.kind === "holiday" || i.kind === "festival")?.title;
  return (
    <View className="flex-row gap-1.5" style={box}>
      {four}
      <LinearGradient colors={up ? SKY_TILE.day : SKY_TILE.night} style={TILE.sky}>
        <T s={w?.place || p.monthTitle} size={14} weight="semibold" color={SKY_TILE.ink} />
        <T s={clockOf(p.clockFrom, p.clockHour)} size={26} weight="semibold" color={SKY_TILE.ink} />
        <View className="flex-1 items-center justify-center">{up ? <Ionicons name="sunny" size={24} color={SKY_TILE.sun} /> : moonE != null ? <MoonDisc e={moonE} d={24} /> : null}</View>
        <T s={`${p.month} ${p.day}, ${p.year}`} size={12} weight="medium" color={SKY_TILE.ink} />
        <T s={festival || tithiOf(p)} size={11} color={SKY_TILE.soft} />
      </LinearGradient>
    </View>
  );
}

/** The Two clocks widget (ClocksWidget.ios.tsx): the reader's place on a card, the second city under it. */
function ClocksFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  const clocks = p?.clocks ?? [];
  if (!p || !clocks.length) return <View style={box} />;
  const dark = DAY.bg === DAY_DARK.bg;
  const card = dark ? "#F3EFE8" : "#1F1D1A"; // design-ok: the first city's card, as in the widget
  const cardText = dark ? "#1F1D1A" : "#F3EFE8"; // design-ok
  const cardMuted = dark ? "#6E685E" : "#B5AEA3"; // design-ok
  const sky = (day: boolean, s: number) => <Ionicons name={day ? "sunny" : "moon"} size={s} color={day ? DAY.sun : "#D9B44A"} />; // design-ok
  if (size === "large") {
    const [k0, ...rest] = clocks;
    return (
      <View className="gap-2" style={box}>
        <View className="flex-row items-center justify-between">
          <T s={p.labels.world ?? ""} size={22} weight="medium" color={DAY.text} />
          <T s={`${p.month} ${p.day}`} size={13} color={DAY.muted} />
        </View>
        {k0 ? (
          <View className="flex-1 justify-end rounded-2xl p-4" style={{ backgroundColor: card }}>
            <T s={k0.label} size={26} weight="medium" color={cardText} />
            <View className="flex-row items-center gap-1.5">
              <T s={`${k0.off}  ${k0.part}`} size={12} color={cardMuted} />
              {p.weather ? <T s={p.weather.temp} size={12} color={cardMuted} /> : null}
              {sky(k0.day, 13)}
            </View>
            <View className="items-end">
              <T s={clockOf(k0.from, k0.hour)} size={46} weight="medium" color={cardText} />
            </View>
          </View>
        ) : null}
        {rest.map((k, i) => (
          <View key={i} className="flex-row items-center rounded-2xl px-3.5" style={{ height: 64, backgroundColor: DAY.line }}>
            <View className="flex-1">
              <View className="flex-row items-center gap-1">
                <T s={`${k.off}  ${k.part}`} size={11} color={DAY.muted} />
                {sky(k.day, 12)}
              </View>
              <T s={k.label} size={17} weight="medium" color={DAY.text} />
            </View>
            <T s={clockOf(k.from, k.hour)} size={30} weight="medium" color={DAY.text} />
          </View>
        ))}
      </View>
    );
  }
  if (size === "small") {
    return (
      <View className="gap-2.5" style={box}>
        {clocks.slice(0, 2).map((k, i) => (
          <View key={i}>
            <View className="flex-row items-center gap-1">
              <T s={k.label} size={13} weight="semibold" color={i === 0 ? DAY.text : DAY.muted} />
              {sky(k.day, 11)}
              <Gap />
              <T s={k.part} size={10} color={DAY.muted} />
            </View>
            <T s={clockOf(k.from, k.hour)} size={30} weight="medium" color={DAY.text} />
          </View>
        ))}
      </View>
    );
  }
  return (
    <View className="gap-1" style={box}>
      {clocks.map((k, i) => {
        const on = i === 0;
        return (
          <View key={i} className="flex-1 flex-row items-center rounded-2xl px-3" style={{ backgroundColor: on ? card : DAY.line }}>
            <View className="flex-1">
              <T s={k.off} size={9} color={on ? cardMuted : DAY.muted} />
              <View className="flex-row items-center gap-1.5">
                <T s={k.label} size={14} weight="medium" color={on ? cardText : DAY.text} />
                {on && p.weather ? <T s={p.weather.temp} size={10} color={cardMuted} /> : null}
                {sky(k.day, 11)}
              </View>
            </View>
            <T s={clockOf(k.from, k.hour)} size={24} weight="medium" color={on ? cardText : DAY.text} />
          </View>
        );
      })}
    </View>
  );
}

function ClockFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  if (!p) return <View style={box} />;
  // The place's time, as the widget counts it from this hour's 12-hour mark.
  const since = p.clockFrom ? Math.floor((Date.now() - p.clockFrom) / 60_000) : null;
  const now = new Date();
  const hh = since != null ? Math.floor(since / 60) % 12 || 12 : now.getHours() % 12 || 12;
  const mm = since != null ? since % 60 : now.getMinutes();
  const stack = (fs: number) => (
    <View>
      <T s={String(hh).padStart(2, "0")} size={fs} weight="semibold" color={DAY.text} />
      <View style={{ marginTop: -Math.round(fs * 0.2) }}>
        <T s={String(mm).padStart(2, "0")} size={fs} weight="semibold" color={DAY.text} />
      </View>
    </View>
  );
  const w0 = p.weather;
  const temp = (fs: number) =>
    w0 ? (
      <View className="flex-row items-center gap-1">
        <T s={w0.temp} size={fs} weight="semibold" color={DAY.text} />
        <Ionicons name={ionOfSky(w0.sym)} size={fs} color={DAY.muted} />
      </View>
    ) : null;
  const sunRow = (wd?: number) =>
    p.sunrise ? (
      <View className="flex-row justify-between gap-2.5" style={wd ? { width: wd } : undefined}>
        <View className="flex-row items-center gap-0.5">
          <Ionicons name="sunny" size={11} color={DAY.sun} />
          <T s={p.sunrise} size={11} weight="medium" color={DAY.muted} />
        </View>
        <View className="flex-row items-center gap-0.5">
          <Ionicons name="moon" size={11} color={DAY.sun} />
          <T s={p.sunset} size={11} weight="medium" color={DAY.muted} />
        </View>
      </View>
    ) : null;
  const date = `${p.month} ${p.day}`;
  if (size === "small") {
    return (
      <View style={box}>
        <View className="flex-row items-start justify-between">
          {stack(40)}
          <View className="items-end">
            <T s={p.weekday} size={12} weight="semibold" color={DAY.red} />
            <T s={date} size={12} weight="medium" color={DAY.text} />
            {temp(12)}
          </View>
        </View>
        <Gap />
        {p.sunrise ? sunRow() : <T s={tithiOf(p)} size={12} color={DAY.muted} />}
      </View>
    );
  }
  const place = w0?.place || tithiOf(p);
  const top = (
    <View className="flex-row items-center justify-between" style={{ height: 126 }}>
      <View className="h-full min-w-0 flex-1 justify-between">
        <View className="flex-row items-start gap-2">
          {stack(44)}
          <View style={{ height: 88 }} className="justify-between">
            <View>
              <T s={p.weekday} size={13} weight="semibold" color={DAY.red} />
              <T s={date} size={13} weight="medium" color={DAY.text} />
              {p.tithi && w0?.place ? <T s={p.tithi} size={12} color={DAY.muted} /> : null}
            </View>
            {temp(14)}
          </View>
        </View>
        <T s={place} size={15} weight="medium" color={DAY.text} />
      </View>
      {p.sunDay ? (
        <View className="items-center gap-1.5">
          <SunCurve day={p.sunDay} w={146} h={80} />
          {sunRow(146)}
        </View>
      ) : null}
    </View>
  );
  const w = p.weather;
  if (size === "medium") return <View className="justify-center" style={box}>{top}</View>;
  const where = [p.region, p.clocks?.[0]?.off].filter(Boolean).join(" · ");
  return (
    <View className="gap-2" style={box}>
      <View className="flex-row items-start gap-2">
        {stack(54)}
        <View style={{ height: 104 }} className="justify-between">
          <View>
            <T s={p.weekday} size={13} weight="semibold" color={DAY.red} />
            <T s={date} size={13} weight="medium" color={DAY.text} />
          </View>
          {temp(14)}
        </View>
        <Gap />
        <View className="items-end">
          <T s={p.clocks?.[0]?.label || place} size={20} weight="medium" color={DAY.text} />
          {where ? <T s={where} size={12} color={DAY.muted} /> : null}
        </View>
      </View>
      {p.sunDay ? (
        <View className="items-center gap-1.5">
          <SunCurve day={p.sunDay} w={300} h={w ? 112 : 150} />
          {sunRow(300)}
        </View>
      ) : null}
      <Divider />
      {w && w.hours.length ? (
        <View className="flex-row">
          {w.hours.map((hr, i) => (
            <View key={i} className="flex-1 items-center gap-1">
              <T s={hr.t} size={12} weight="medium" color={DAY.muted} />
              <Ionicons name={ionOfSky(hr.sym)} size={17} color={DAY.teal} />
              <T s={hr.c} size={14} weight="semibold" color={DAY.text} />
            </View>
          ))}
        </View>
      ) : (
        <T s={tithiOf(p)} size={14} color={DAY.muted} />
      )}
    </View>
  );
}

// The city widgets' day bar and sky tile, as StatusWidget.ios.tsx draws them.
const CITY_BAR: Record<string, string> = { n: "#5B5FA8", m: "#E8B64A", w: "#7DB3E8", e: "#E58A5C" }; // design-ok
const CITY_SKY: Record<string, [string, string]> = { n: ["#141C44", "#3A417C"], m: ["#F6C77A", "#8EC1EA"], w: ["#4F97DE", "#B6DAF5"], e: ["#F09A6B", "#5B5FA8"] }; // design-ok
const CITY_ICON: Record<string, IonName> = { n: "moon", m: "partly-sunny", w: "sunny", e: "cloudy-night" };
const CITY_TILE = { borderRadius: 10, alignItems: "center", justifyContent: "center" } as const; // design-ok

/** The City status widget (StatusWidget.ios.tsx): a card per city with its sky tile, date, time and day bar. */
function StatusFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  const clocks = p?.clocks ?? [];
  if (!p || !clocks.length) return <View style={box} />;
  const big = size === "large";
  const card = (k: (typeof clocks)[number], i: number) => {
    const bar = k.bar ?? "n".repeat(24);
    const h = k.h ?? 12;
    const part = bar[h] ?? "n";
    const tile = big ? 40 : 30;
    return (
      <View key={i} className="rounded-2xl px-2.5" style={{ height: big ? 92 : 60, justifyContent: "center", gap: big ? 7 : 4, backgroundColor: DAY.edge }}>
        <View className="flex-row items-center gap-2.5">
          <LinearGradient colors={CITY_SKY[part] ?? CITY_SKY.n!} style={[CITY_TILE, { width: tile, height: tile }]}>
            <Ionicons name={CITY_ICON[part] ?? "moon"} size={big ? 18 : 14} color={INK.full} />
          </LinearGradient>
          <View className="flex-1">
            <T s={k.label} size={big ? 16 : 14} weight="medium" color={DAY.text} />
            <T s={k.date ?? k.part} size={11} color={DAY.muted} />
          </View>
          <T s={clockOf(k.from, k.hour)} size={big ? 30 : 24} color={DAY.text} />
        </View>
        <View>
          <View className="flex-row" style={{ height: 4 }}>
            {bar.split("").map((x, j) => (
              <View key={j} className="flex-1" style={{ backgroundColor: CITY_BAR[x] ?? CITY_BAR.n }} />
            ))}
          </View>
          <View className="absolute rounded-sm" style={{ left: `${((h + 0.5) / 24) * 100}%`, top: -1, width: 8, height: 6, marginLeft: -4, backgroundColor: DAY.red }} />
        </View>
      </View>
    );
  };
  if (big) {
    return (
      <View className="gap-2" style={box}>
        <View className="flex-row items-center justify-between">
          <T s={p.labels.world ?? ""} size={22} weight="medium" color={DAY.text} />
          <T s={`${p.month} ${p.day}`} size={13} color={DAY.muted} />
        </View>
        {clocks.slice(0, 3).map(card)}
      </View>
    );
  }
  return (
    <View className="justify-center gap-1" style={box}>
      {clocks.slice(0, 2).map(card)}
    </View>
  );
}

/** The Two-city calendar (TwoCityWidget.ios.tsx): the second city's time, a twelve-hour ruler in both zones, your next entries. */
function TwoCityFace({ p }: { p: P }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX.medium, { backgroundColor: DAY.bg }];
  const [me, there] = p?.clocks ?? [];
  if (!p || !me || !there) return <View style={box} />;
  const scale = (k: typeof me, bold: boolean) => (
    <View className="flex-row items-center">
      {(k.marks ?? []).slice(0, 3).map((m, i) => (
        <View key={i} className="flex-1">
          <T s={m} size={12} weight={bold ? "medium" : "regular"} color={bold ? DAY.text : DAY.muted} />
        </View>
      ))}
      <View className="flex-1" />
      <View className="absolute right-0">
        <T s={k.label} size={12} color={DAY.muted} />
      </View>
    </View>
  );
  const items = p.agenda.flatMap((d) => d.items.map((it) => ({ ...it, day: d.title }))).slice(0, 2);
  return (
    <View className="gap-1" style={box}>
      <View className="flex-row items-baseline gap-1.5">
        <T s={there.label} size={17} weight="medium" color={DAY.text} />
        <T s={there.rel ?? ""} size={12} color={DAY.muted} />
        <Gap />
        <T s={clockOf(there.from, there.hour)} size={20} weight="semibold" color={DAY.text} />
      </View>
      {scale(me, true)}
      <View className="flex-row items-center justify-between rounded px-0" style={{ height: 14, backgroundColor: DAY.line }}>
        {Array.from({ length: 12 }, (_, i) => (
          <View key={i} style={{ width: 1, height: i % 3 === 0 ? 8 : 4, backgroundColor: DAY.faint }} />
        ))}
        <View className="absolute" style={{ left: 8, top: -1, width: 2, height: 16, backgroundColor: DAY.red }} />
      </View>
      {scale(there, false)}
      <Gap />
      {items.length ? (
        items.map((it, i) => (
          <View key={i} className="flex-row items-center gap-1.5">
            <Ionicons name="calendar" size={11} color={DAY.teal} />
            <T s={`${it.day} ${it.time}`} size={11} color={DAY.muted} />
            <T s={it.title} size={12} weight="medium" color={DAY.text} />
          </View>
        ))
      ) : (
        <View className="flex-row items-center gap-1.5">
          <Ionicons name="calendar" size={12} color={DAY.muted} />
          <T s={p.labels.noEvents ?? ""} size={12} color={DAY.muted} />
        </View>
      )}
    </View>
  );
}

/** The Hour line widget (HourLineWidget.ios.tsx): the globe with the red hour line, the place's card; large adds the clock and the Sun's day. */
function HourLineFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  if (!p) return <View style={box} />;
  const dark = DAY.bg === DAY_DARK.bg;
  const land = dark ? "#F3EFE8B3" : "#3A3833B3"; // design-ok: the globe's land, as in the widget
  const card = dark ? "#F3EFE8" : "#1F1D1A"; // design-ok
  const cardText = dark ? "#1F1D1A" : "#F3EFE8"; // design-ok
  const cardMuted = dark ? "#6E685E" : "#B5AEA3"; // design-ok
  const place = p.clocks?.[0]?.label || p.weather?.place || "";
  const map = (w: number, h: number, g: number) => (
    <View className="items-center overflow-hidden" style={{ width: w, height: h }}>
      <View style={{ marginTop: h * 0.18 + (h - g) / 2 }}>
        <Ionicons name="earth-outline" size={g} color={land} />
      </View>
      <View className="absolute" style={{ left: w / 2 - 0.75, top: 0, width: 1.5, height: h, backgroundColor: DAY.red }} />
      <View className="absolute rounded-full" style={{ left: w / 2 - 4, top: h / 2 + h * 0.22 - 4, width: 8, height: 8, backgroundColor: DAY.red }} />
    </View>
  );
  const temp = (fs: number, color: string) =>
    p.weather ? (
      <View className="flex-row items-center gap-1">
        <T s={p.weather.temp} size={fs} weight="medium" color={color} />
        <Ionicons name={ionOfSky(p.weather.sym)} size={fs} color={DAY.sun} />
      </View>
    ) : null;
  const now = clockOf(p.clockFrom, p.clockHour);
  if (size !== "large") {
    return (
      <View style={box}>
        <View className="absolute inset-0 items-center justify-center">{map(SMALL, SMALL, 104)}</View>
        <View className="rounded-2xl px-2.5 py-1.5" style={{ backgroundColor: card }}>
          <View className="flex-row items-center justify-between">
            <T s={place} size={12} color={cardMuted} />
            {temp(12, cardText)}
          </View>
          <T s={now} size={30} weight="medium" color={cardText} />
        </View>
      </View>
    );
  }
  const [hh, mm] = now.split(":");
  const others = (p.clocks ?? []).slice(1, 3);
  return (
    <View className="gap-2" style={box}>
      <View className="flex-row items-start gap-2">
        <View>
          <T s={hh ?? ""} size={54} weight="semibold" color={DAY.text} />
          <View style={{ marginTop: -11 }}>
            <T s={mm ?? ""} size={54} weight="semibold" color={DAY.text} />
          </View>
        </View>
        <View style={{ height: 104 }} className="justify-between">
          <View>
            <T s={p.weekday} size={14} weight="semibold" color={DAY.red} />
            <T s={`${p.month} ${p.day}`} size={14} weight="medium" color={DAY.text} />
          </View>
          {temp(15, DAY.text)}
        </View>
        <Gap />
        <View className="rounded-xl" style={{ backgroundColor: DAY.edge }}>
          {map(116, 84, 70)}
        </View>
      </View>
      <View>
        <T s={place} size={22} weight="medium" color={DAY.text} />
        <T s={[p.region, p.clocks?.[0]?.off].filter(Boolean).join(" · ")} size={13} color={DAY.muted} />
      </View>
      {p.sunDay ? <SunCurve day={p.sunDay} w={300} h={96} /> : <Gap />}
      <Divider />
      <View className="flex-row">
        {others.map((k, i) => (
          <View key={i} className="flex-1 items-center">
            <T s={k.label} size={13} color={DAY.muted} />
            <T s={clockOf(k.from, k.hour)} size={17} weight="medium" color={DAY.text} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** The Countdown widget: the days left and the title, the day's weekday and date (CountdownWidget.ios.tsx). */
function CountdownFace({ p, size }: { p: P; size: HomeSize }) {
  const DAY = useContext(PaperCtx);
  const box = [BOX[size], { backgroundColor: DAY.bg }];
  const k = p?.count;
  if (!k) {
    return (
      <View style={box}>
        <T s="—" size={40} weight="bold" color={DAY.text} />
        <Gap />
        <T s={p?.empty ?? ""} size={13} color={DAY.muted} lines={2} />
      </View>
    );
  }
  const small = size === "small";
  const big = (
    <View className="flex-row items-baseline gap-1">
      <T s={k.n} size={small ? 46 : 52} weight="bold" color={DAY.text} />
      <T s={k.unit} size={small ? 17 : 19} weight="semibold" color={DAY.text} />
    </View>
  );
  const date = (fs: number) => (
    <View>
      {k.weekday ? <T s={k.weekday} size={12} color={DAY.muted} /> : null}
      {k.date ? <T s={k.date} size={fs} weight="bold" color={DAY.red} /> : null}
    </View>
  );
  if (small) {
    return (
      <View style={box}>
        {big}
        <T s={k.title} size={15} weight="semibold" color={DAY.text} lines={2} />
        <Gap />
        {date(14)}
      </View>
    );
  }
  return (
    <View className="flex-row items-start gap-3" style={box}>
      <View className="min-w-0 flex-1 gap-1">
        {big}
        <T s={k.title} size={17} weight="semibold" color={DAY.text} lines={2} />
      </View>
      {date(22)}
    </View>
  );
}

/** Every widget and the sizes it comes in: the Home Screen's three, the Lock Screen's round, wide and inline. */
export const FACE_SIZES = {
  today: ["small", "medium", "large"],
  lock: ["circular", "rectangular", "inline"],
  verse: ["rectangular", "circular", "inline"],
  panchanga: ["small", "medium", "large"],
  month: ["small", "medium", "large"],
  agenda: ["small", "medium", "large"],
  clock: ["small", "medium", "large"],
  weather: ["small", "medium", "large"],
  countdown: ["small", "medium"],
  moon: ["small", "medium", "large"],
  tiles: ["small", "medium"],
  clocks: ["small", "medium", "large"],
  status: ["medium", "large"],
  twocity: ["medium"],
  hourline: ["small", "large"],
} as const satisfies Record<string, readonly (HomeSize | LockFamily)[]>;
export type FaceKind = keyof typeof FACE_SIZES;
export type FaceSize = HomeSize | LockFamily;
export const FACE_KINDS = Object.keys(FACE_SIZES) as FaceKind[];

/** Any widget at a size, drawn at its real size. */
export function WidgetFace({ kind, size, p, home, lock, look = PLAIN_LOOK }: { kind: FaceKind; size: FaceSize; p: P; home: HomeStyle; lock: LockStyle; look?: WidgetLook }) {
  const system = useColorScheme();
  if (kind === "lock") return <LockFace p={p} lock={lock} family={size as LockFamily} />;
  if (kind === "verse") return <LockFace p={p} lock="verse" family={size as LockFamily} om />;
  const s = size as HomeSize;
  if (kind === "weather") return <WeatherFace p={p} size={s} look={look} />;
  // As the widget: on glass the ink follows the phone (iOS draws the frost in its light or dark).
  const base = (look.backdrop === "glass" ? system === "dark" : look.paper === "dark" || (look.paper === "auto" && system === "dark")) ? DAY_DARK : DAY;
  // Transparent shows the wall behind; glass, the paper thinned over it (the widget's own frost can't be drawn here).
  const bg = look.backdrop === "clear" ? "transparent" : look.backdrop === "glass" ? `${base.bg}99` : base.bg; // design-ok: 60% paper
  return (
    <PaperCtx.Provider value={{ ...base, bg }}>
      {kind === "today" ? <TodayFace p={p} home={home} size={s} /> : kind === "clock" ? <ClockFace p={p} size={s} /> : kind === "moon" ? <MoonFace p={p} size={s} /> : kind === "tiles" ? <TilesFace p={p} size={s} /> : kind === "clocks" ? <ClocksFace p={p} size={s} /> : kind === "status" ? <StatusFace p={p} size={s} /> : kind === "twocity" ? <TwoCityFace p={p} /> : kind === "hourline" ? <HourLineFace p={p} size={s} /> : kind === "countdown" ? <CountdownFace p={p} size={s} /> : kind === "panchanga" ? <PanchangaFace p={p} size={s} /> : kind === "month" ? <MonthFace p={p} size={s} /> : <AgendaFace p={p} size={s} />}
    </PaperCtx.Provider>
  );
}
