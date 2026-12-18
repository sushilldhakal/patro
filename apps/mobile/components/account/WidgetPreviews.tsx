// The widgets are pictures of iOS's own views, so they draw in the system font at the widget's sizes.
import type { ComponentProps, ReactNode } from "react";
import { Text as SystemText, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { brand } from "@vedic-patro/design-tokens";
import { Ionicons } from "@/components/icons/Ionicons";
import type { HomeStyle, LockStyle, TodayWidgetProps, WidgetItem } from "@/widgets/today-widget-props";

type IonName = ComponentProps<typeof Ionicons>["name"];

// A wallpaper sample, the Lock Screen's white ink, and the widget's own colours (widgets/TodayWidget.ios.tsx, light).
const WALL = ["#3D3F63", "#7A6577", "#9A7C83"] as const; // design-ok: a wallpaper sample
const INK = { full: "#FFFFFF", dim: "#FFFFFFB8", disc: "#FFFFFF2E" } as const; // design-ok: the Lock Screen's own ink
const DAY = { bg: "#FBF8F2", text: "#1F1D1A", muted: "#7A7368", teal: "#0E5C5E", red: brand.vermilion, sun: "#B68A12" } as const; // design-ok: the widget's colours
const NIGHT = { bg: "#141A3A", ink: "#EEF0FA", muted: "#C9CFF2", moon: "#F4D58D" } as const; // design-ok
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
// iOS's own sizes: the Lock Screen clock, a circular widget, a small Home Screen widget and its corner.
const IOS = {
  clock: { fontSize: 54, fontWeight: "600", letterSpacing: -1, lineHeight: 60 }, // design-ok: the Lock Screen clock
  disc: { width: 58, height: 58, borderRadius: 29 }, // design-ok: a circular widget
  small: { width: 158, height: 158, borderRadius: 24, padding: 14 }, // design-ok: a small widget
  wall: { borderRadius: 24, overflow: "hidden" }, // design-ok
} as const;
const CLS = {
  wall: "items-center gap-2 px-4 pb-4 pt-3",
  pill: "flex-row items-center gap-1.5 rounded-md px-1.5 py-1",
} as const;

function T({ s, size, bold, color, lines }: { s: string; size: number; bold?: boolean; color: string; lines?: number }) {
  return s ? (
    <SystemText style={{ color, fontSize: size, fontWeight: bold ? "700" : "400" }} numberOfLines={lines ?? 1}>
      {s}
    </SystemText>
  ) : null;
}

const firstItem = (p: TodayWidgetProps) => [...(p.days[0]?.items ?? []), ...(p.days[1]?.items ?? [])].find((i) => i.kind !== "sun");

/** The Lock Screen with the Today widget in the picked style: the line over the clock, a round one and the wide one. */
export function LockWidgetPreview({ p, lock }: { p: TodayWidgetProps | null; lock: LockStyle }) {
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
    <LinearGradient colors={[...WALL]} style={IOS.wall}>
      <View className={CLS.wall}>
        <T s={inline} size={13} bold color={INK.dim} />
        <SystemText style={[IOS.clock, { color: INK.full }]}>{clock}</SystemText>
        <View className="w-full flex-row items-center gap-3">
          {round}
          <View className="min-w-0 flex-1">{lines[lock]}</View>
        </View>
      </View>
    </LinearGradient>
  );
}

/** The small Home Screen widget in the picked look. */
export function HomeWidgetPreview({ p, home }: { p: TodayWidgetProps | null; home: HomeStyle }) {
  const tithi = p ? p.tithiFull || p.tithi : "";
  const next = p ? firstItem(p) : undefined;
  let face: ReactNode;
  if (home === "night") {
    face = (
      <View className="justify-between" style={[IOS.small, { backgroundColor: NIGHT.bg }]}>
        <Ionicons name="moon" size={34} color={NIGHT.moon} />
        <View>
          <T s={p ? `${p.month} ${p.day} · ${p.weekday}` : ""} size={11} bold color={NIGHT.muted} />
          <T s={tithi} size={17} bold color={NIGHT.moon} lines={2} />
          <T s={p?.tithiUntil ?? ""} size={10} color={NIGHT.muted} />
        </View>
      </View>
    );
  } else if (home === "minimal") {
    face = (
      <View className="justify-between" style={[IOS.small, { backgroundColor: DAY.bg }]}>
        <View>
          <T s={p?.weekday ?? ""} size={13} bold color={DAY.red} />
          <T s={p?.day ?? ""} size={52} bold color={DAY.text} />
          <T s={p ? `${p.month} ${p.year}` : ""} size={14} bold color={DAY.text} />
        </View>
        <T s={tithi} size={12} color={DAY.muted} lines={2} />
      </View>
    );
  } else {
    const [fg, bg] = PILL[next?.kind ?? "event"];
    face = (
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
  return (
    <LinearGradient colors={[...WALL]} style={IOS.wall}>
      <View className={CLS.wall}>{face}</View>
    </LinearGradient>
  );
}
