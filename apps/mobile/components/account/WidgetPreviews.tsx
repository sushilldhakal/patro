// The widgets are pictures of iOS's own views, so they draw in the system font at the widget's sizes.
import type { ComponentProps, ReactNode } from "react";
import { Pressable, Text as SystemText, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { brand } from "@vedic-patro/design-tokens";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import type { HomeStyle, LockStyle, TodayWidgetProps, WidgetCell, WidgetItem } from "@/widgets/today-widget-props";

type IonName = ComponentProps<typeof Ionicons>["name"];
type P = TodayWidgetProps | null;

// A wallpaper sample, the Lock Screen's white ink, and the widgets' own colours (widgets/*.ios.tsx, light).
const WALL = ["#3D3F63", "#7A6577", "#9A7C83"] as const; // design-ok: a wallpaper sample
const INK = { full: "#FFFFFF", dim: "#FFFFFFB8", disc: "#FFFFFF2E", faint: "#FFFFFF40" } as const; // design-ok: the Lock Screen's own ink
const DAY = { bg: "#FBF8F2", text: "#1F1D1A", muted: "#7A7368", teal: "#0E5C5E", red: brand.vermilion, sun: "#B68A12", edge: "#00000014" } as const; // design-ok: the widget's colours
const NIGHT = { bg: "#141A3A", ink: "#EEF0FA", muted: "#C9CFF2", moon: "#F4D58D", phone: "#1B1E2E" } as const; // design-ok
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
// iOS's own sizes: a small and a medium Home Screen widget, a circular Lock Screen widget, and size marks.
export const SMALL = 158; // design-ok: a small widget's side
export const MEDIUM = 338; // design-ok: a medium widget's width
const IOS = {
  small: { width: SMALL, height: SMALL, borderRadius: 24, padding: 14, borderWidth: 1, borderColor: DAY.edge }, // design-ok: a small widget
  medium: { width: MEDIUM, height: SMALL, borderRadius: 24, padding: 14, borderWidth: 1, borderColor: DAY.edge }, // design-ok: a medium widget
  lock: { width: 264, borderRadius: 24, overflow: "hidden" }, // design-ok: a strip of Lock Screen
  clock: { fontSize: 38, fontWeight: "600", letterSpacing: -1, lineHeight: 42 }, // design-ok: the Lock Screen clock
  disc: { width: 58, height: 58, borderRadius: 29 }, // design-ok: a circular widget
  left: { width: 130 }, // design-ok: the medium widgets' left column
  label: { width: 58 }, // design-ok
  phone: { width: 46, height: 84, borderRadius: 11, borderWidth: 2, borderColor: "#2E3245", backgroundColor: NIGHT.phone }, // design-ok: a phone drawn small
  notch: { width: 14, height: 4, borderRadius: 2, backgroundColor: "#000000" }, // design-ok
  thumbCard: { width: 34, height: 16, borderRadius: 4, backgroundColor: INK.disc }, // design-ok
  thumbApp: { width: 6, height: 6, borderRadius: 2, backgroundColor: INK.faint }, // design-ok
} as const;
const MARKS = {
  home: [
    { width: 14, height: 14, borderRadius: 4 }, // design-ok: small
    { width: 30, height: 14, borderRadius: 4 }, // design-ok: medium
    { width: 18, height: 18, borderRadius: 5 }, // design-ok: large
  ],
  lock: [
    { width: 14, height: 14, borderRadius: 7 }, // design-ok: circular
    { width: 30, height: 14, borderRadius: 4 }, // design-ok: rectangular
    { width: 30, height: 5, borderRadius: 3 }, // design-ok: inline
  ],
} as const;
const CLS = {
  pill: "flex-row items-center gap-1.5 rounded-md px-1.5 py-1",
  thumbRow: "flex-row items-center gap-4 rounded-3xl border border-border bg-card px-4 py-3",
  thumbBox: "h-[84px] w-[72px] items-center justify-center",
  phone: "items-center gap-1.5 overflow-hidden pt-1.5",
  apps: "w-full flex-row flex-wrap justify-between gap-y-1 px-2",
} as const;

function T({ s, size, bold, color, lines }: { s: string; size: number; bold?: boolean; color: string; lines?: number }) {
  return s ? (
    <SystemText style={{ color, fontSize: size, fontWeight: bold ? "700" : "400" }} numberOfLines={lines ?? 1}>
      {s}
    </SystemText>
  ) : null;
}

const firstItem = (p: TodayWidgetProps) => [...(p.days[0]?.items ?? []), ...(p.days[1]?.items ?? [])].find((i) => i.kind !== "sun");
const entries = (items: WidgetItem[] | undefined) => (items ?? []).filter((i) => i.kind !== "sun" && i.kind !== "shubh" && i.kind !== "ashubh");

/** A widget drawn at its real size `w`×`h` and shown at `s` of it. */
export function Scaled({ w, h, s, children }: { w: number; h: number; s: number; children: ReactNode }) {
  return (
    <View style={{ width: w * s, height: h * s }}>
      <View style={{ width: w, height: h, transform: [{ translateX: (-w * (1 - s)) / 2 }, { translateY: (-h * (1 - s)) / 2 }, { scale: s }] }}>{children}</View>
    </View>
  );
}

/** A Lock Screen strip in the picked style: the line over the clock, then a round widget and the wide one. */
export function LockFace({ p, lock }: { p: P; lock: LockStyle }) {
  const now = new Date();
  const clock = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
  const tithi = p ? p.tithiFull || p.tithi : "";
  const dateLine = p ? `${p.month} ${p.day} · ${p.weekday}` : "";
  const next = p ? firstItem(p) : undefined;
  const inline =
    lock === "sun" && p?.sunrise ? `↑ ${p.sunrise}  ↓ ${p.sunset}` : lock === "festival" && p?.festival ? `${p.festival} · ${p.festivalWhen}` : lock === "date" && p ? `${p.month} ${p.day} · ${tithi}` : tithi;
  const disc = (icon: IonName, text: string) => (
    <View className="items-center justify-center" style={[IOS.disc, { backgroundColor: INK.disc }]}>
      <Ionicons name={icon} size={text ? 15 : 30} color={INK.full} />
      <T s={text} size={12} bold color={INK.full} />
    </View>
  );
  const round =
    lock === "moon" ? disc("moon", "") : lock === "tithi" ? disc("moon", p?.tithi ?? "") : lock === "sun" ? disc("sunny", p?.sunrise ?? "") : lock === "festival" ? disc("sparkles", p?.festivalWhen || p?.day || "") : (
      <View className="items-center justify-center" style={[IOS.disc, { backgroundColor: INK.disc }]}>
        <T s={p?.month ?? ""} size={10} bold color={INK.full} />
        <T s={p?.day ?? ""} size={22} bold color={INK.full} />
      </View>
    );
  const label = (icon: IonName, s: string) => (
    <View className="flex-row items-center gap-1">
      <Ionicons name={icon} size={12} color={INK.full} />
      <T s={s} size={13} bold color={INK.full} />
    </View>
  );
  const lines: Record<LockStyle, ReactNode> = {
    date: (
      <>
        <T s={dateLine} size={14} bold color={INK.full} />
        <T s={tithi} size={13} color={INK.dim} />
        <T s={next ? `${next.time} ${next.title}`.trim() : ""} size={13} color={INK.dim} />
      </>
    ),
    tithi: (
      <>
        <T s={tithi} size={15} bold color={INK.full} />
        <T s={p?.tithiUntil ?? ""} size={13} color={INK.dim} />
        <T s={dateLine} size={13} color={INK.dim} />
      </>
    ),
    moon: (
      <View className="flex-row items-center gap-2">
        <Ionicons name="moon" size={30} color={INK.full} />
        <View className="min-w-0 flex-1">
          <T s={tithi} size={14} bold color={INK.full} />
          <T s={p?.tithiUntil ?? ""} size={13} color={INK.dim} />
          <T s={p?.moonrise ? `${p.labels.moonrise} ${p.moonrise}` : ""} size={13} color={INK.dim} />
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
    festival: (
      <>
        {label("sparkles", p?.festivalWhen || dateLine)}
        <T s={p?.festival || tithi} size={15} bold color={INK.full} />
        <T s={dateLine} size={13} color={INK.dim} />
      </>
    ),
  };
  return (
    <LinearGradient colors={[...WALL]} style={IOS.lock}>
      <View className="items-center gap-1 p-3.5">
        <T s={inline} size={12} bold color={INK.dim} />
        <SystemText style={[IOS.clock, { color: INK.full }]}>{clock}</SystemText>
        <View className="mt-1 w-full flex-row items-center gap-3">
          {round}
          <View className="min-w-0 flex-1">{lines[lock]}</View>
        </View>
      </View>
    </LinearGradient>
  );
}

/** The small Today widget in a Home Screen look. */
export function HomeFace({ p, home }: { p: P; home: HomeStyle }) {
  const tithi = p ? p.tithiFull || p.tithi : "";
  const next = p ? firstItem(p) : undefined;
  if (home === "night") {
    return (
      <View className="justify-between" style={[IOS.small, { backgroundColor: NIGHT.bg }]}>
        <Ionicons name="moon" size={34} color={NIGHT.moon} />
        <View>
          <T s={p ? `${p.month} ${p.day} · ${p.weekday}` : ""} size={11} bold color={NIGHT.muted} />
          <T s={tithi} size={17} bold color={NIGHT.moon} lines={2} />
          <T s={p?.tithiUntil ?? ""} size={10} color={NIGHT.muted} />
        </View>
      </View>
    );
  }
  if (home === "minimal") {
    return (
      <View className="justify-between" style={[IOS.small, { backgroundColor: DAY.bg }]}>
        <View>
          <T s={p?.weekday ?? ""} size={13} bold color={DAY.red} />
          <T s={p?.day ?? ""} size={52} bold color={DAY.text} />
          <T s={p ? `${p.month} ${p.year}` : ""} size={14} bold color={DAY.text} />
        </View>
        <T s={tithi} size={12} color={DAY.muted} lines={2} />
      </View>
    );
  }
  const [fg, bg] = PILL[next?.kind ?? "event"];
  return (
    <View className="justify-between" style={[IOS.small, { backgroundColor: DAY.bg }]}>
      <View>
        <T s={p?.weekday ?? ""} size={11} bold color={DAY.red} />
        <View className="flex-row items-end gap-1.5">
          <T s={p?.day ?? ""} size={36} bold color={DAY.teal} />
          <View className="pb-1.5">
            <T s={p?.month ?? ""} size={12} bold color={DAY.text} />
            <T s={p?.year ?? ""} size={10} color={DAY.muted} />
          </View>
        </View>
        <T s={tithi} size={11} bold color={DAY.text} lines={2} />
      </View>
      {next ? (
        <View className={CLS.pill} style={{ backgroundColor: bg }}>
          <T s={next.title} size={12} bold color={fg} />
        </View>
      ) : (
        <T s={p?.sunrise ? `↑ ${p.sunrise}  ↓ ${p.sunset}` : ""} size={11} color={DAY.sun} />
      )}
    </View>
  );
}

/** An entry as the widgets draw it: a tinted bar with its title and its time or date. */
function Row({ item }: { item: WidgetItem }) {
  const [fg, bg] = PILL[item.kind];
  return (
    <View className={CLS.pill} style={{ backgroundColor: bg }}>
      <View className="min-w-0 flex-1">
        <T s={item.title} size={12} bold color={fg} />
      </View>
      <T s={item.time} size={10.5} color={fg} />
    </View>
  );
}

/** The medium Panchanga widget: the tithi on the left; nakshatra, yoga, karana and moon sign with their end times. */
export function PanchangaFace({ p }: { p: P }) {
  return (
    <View className="flex-row gap-3" style={[IOS.medium, { backgroundColor: DAY.bg }]}>
      <View className="justify-between" style={IOS.left}>
        <View>
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="moon" size={22} color={DAY.sun} />
            <View>
              <T s={p?.weekday ?? ""} size={11} bold color={DAY.red} />
              <T s={p ? `${p.month} ${p.day}` : ""} size={11} color={DAY.muted} />
            </View>
          </View>
          <T s={p ? p.tithiFull || p.tithi : ""} size={15} bold color={DAY.teal} lines={2} />
          <T s={p?.tithiUntil ?? ""} size={10} color={DAY.muted} />
        </View>
        <T s={p?.sunrise ? `↑ ${p.sunrise}  ↓ ${p.sunset}` : ""} size={10.5} color={DAY.muted} />
      </View>
      <View className="min-w-0 flex-1 gap-2">
        {(p?.angas ?? []).slice(0, 4).map((a) => (
          <View key={a.label} className="flex-row items-baseline gap-1.5">
            <View style={IOS.label}>
              <T s={a.label} size={11} color={DAY.muted} />
            </View>
            <View className="min-w-0 flex-1">
              <T s={a.value} size={13} bold color={DAY.text} />
            </View>
            <T s={a.until} size={10} color={DAY.muted} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** The month as Apple's month widget draws it: one number a day, today circled, holidays and Saturdays red. */
function MonthGrid({ p, size }: { p: TodayWidgetProps; size: number }) {
  const weeks: WidgetCell[][] = [];
  for (let i = 0; i < p.cells.length; i += 7) weeks.push(p.cells.slice(i, i + 7));
  const has = (c: WidgetCell, flag: string) => c.k.includes(flag);
  return (
    <View style={{ gap: size * 0.25 }}>
      <View className="flex-row">
        {p.heads.map((h, i) => (
          <View key={`h${i}`} className="flex-1 items-center">
            <T s={h} size={size * 0.78} bold color={i === 6 ? DAY.red : DAY.muted} />
          </View>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={`w${w}`} className="flex-row">
          {week.map((c, i) => (
            <View key={`c${i}`} className="flex-1 items-center justify-center">
              {has(c, "t") ? (
                <View className="items-center justify-center" style={{ width: size * 1.75, height: size * 1.75, borderRadius: size, backgroundColor: DAY.red }}>
                  <T s={c.d} size={size} bold color={INK.full} />
                </View>
              ) : (
                <T s={has(c, "o") ? " " : c.d} size={size} color={has(c, "h") || has(c, "s") ? DAY.red : DAY.text} />
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** The Month widget: small is the month; medium adds today and the festivals to come. */
export function MonthFace({ p, medium }: { p: P; medium?: boolean }) {
  const grid = p?.cells.length ? (
    <View className="gap-1">
      <T s={p.monthTitle} size={12} bold color={DAY.red} />
      <MonthGrid p={p} size={p.cells.length > 35 ? 10 : 11} />
    </View>
  ) : null;
  if (!medium) return <View style={[IOS.small, { backgroundColor: DAY.bg }]}>{grid}</View>;
  const rows = [...entries(p?.days[0]?.items).slice(0, 2), ...(p?.upcoming ?? []).filter((u) => u.time !== p?.days[0]?.title)].slice(0, 3);
  return (
    <View className="flex-row gap-3.5" style={[IOS.medium, { backgroundColor: DAY.bg }]}>
      <View style={IOS.left}>{grid}</View>
      <View className="min-w-0 flex-1 gap-1.5">
        <View className="flex-row items-end gap-1.5">
          <T s={p?.day ?? ""} size={22} bold color={DAY.teal} />
          <View className="min-w-0 flex-1">
            <T s={p?.weekday ?? ""} size={11} bold color={DAY.red} />
            <T s={p ? p.tithiFull || p.tithi : ""} size={11} color={DAY.muted} />
          </View>
        </View>
        {rows.map((item, i) => (
          <Row key={i} item={item} />
        ))}
      </View>
    </View>
  );
}

/** The medium Agenda widget: today on the left, the next days with entries on the right. */
export function AgendaFace({ p }: { p: P }) {
  const today = entries(p?.days[0]?.items).slice(0, 2);
  const later = (p?.agenda ?? []).filter((d) => d.title !== p?.days[0]?.title && d.items.length > 0);
  const lines: { key: string; head?: string; item?: WidgetItem }[] = [];
  for (const d of later) {
    if (lines.length >= 3) break;
    lines.push({ key: `h${lines.length}`, head: d.title });
    for (const item of d.items) if (lines.length < 4) lines.push({ key: `r${lines.length}`, item });
  }
  return (
    <View className="flex-row gap-3" style={[IOS.medium, { backgroundColor: DAY.bg }]}>
      <View className="gap-1" style={IOS.left}>
        <T s={p?.weekday ?? ""} size={11.5} bold color={DAY.red} />
        <View className="flex-row items-baseline gap-1.5">
          <T s={p?.day ?? ""} size={36} bold color={DAY.teal} />
          <T s={p?.month ?? ""} size={13} bold color={DAY.text} />
        </View>
        {today.length ? today.map((item, i) => <Row key={i} item={item} />) : <T s={p?.empty ?? ""} size={11.5} color={DAY.muted} />}
      </View>
      <View className="min-w-0 flex-1 gap-1">
        {lines.length === 0 ? <T s={p?.labels.noEntries ?? ""} size={12} color={DAY.muted} /> : null}
        {lines.map((l) => (l.head ? <T key={l.key} s={l.head} size={11} bold color={DAY.muted} /> : <Row key={l.key} item={l.item!} />))}
      </View>
    </View>
  );
}

/** The sizes a widget comes in, as marks: small, medium, large (Home Screen) or round, wide, inline (Lock Screen). */
export function SizeMarks({ kind }: { kind: keyof typeof MARKS }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-1.5" accessible={false}>
      {MARKS[kind].map((m, i) => (
        <View key={i} style={[m, { backgroundColor: colors.mutedForeground }]} />
      ))}
    </View>
  );
}

/** A phone drawn small: with the card under the clock, or with a widget among the apps. */
export function PhoneThumb({ show }: { show: "card" | "apps" }) {
  return (
    <View className={CLS.phone} style={IOS.phone}>
      <View style={IOS.notch} />
      {show === "card" ? (
        <>
          <T s="1:48" size={10} bold color={INK.full} />
          <View className="mb-2 mt-auto" style={IOS.thumbCard} />
        </>
      ) : (
        <View className={CLS.apps}>
          <View className="w-full" style={[IOS.thumbCard, { backgroundColor: DAY.bg }]} />
          {Array.from({ length: 12 }, (_, i) => (
            <View key={i} style={IOS.thumbApp} />
          ))}
        </View>
      )}
    </View>
  );
}

/** A settings row as its own card: a picture of what it opens, its name, its state and a chevron. */
export function ThumbRow({ thumb, title, subtitle, onPress }: { thumb: ReactNode; title: string; subtitle: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`} className={CLS.thumbRow}>
      <View className={CLS.thumbBox}>{thumb}</View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="text-lg text-foreground" style={nepaliTextStyle(17)}>
          {title}
        </Text>
        <Text className="text-sm text-muted-foreground" style={nepaliTextStyle(14)} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} />
    </Pressable>
  );
}
