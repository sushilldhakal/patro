import { useEffect, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { cn } from "@vedic-patro/design-tokens/cn";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { boxOf, FACE_KINDS, FACE_SIZES, LockFace, WidgetFace, type FaceKind, type FaceSize } from "@/components/account/WidgetFaces";
import { PhoneThumb, Scaled, SizeMarks, ThumbRow } from "@/components/account/WidgetPreviews";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { refreshWidgets } from "@/lib/notifications/sync";
import { shapeFor } from "@/lib/widgets/widget-content";
import { useWidgetStyle } from "@/lib/widgets/widget-style";
import { useTodayPreview } from "@/lib/widgets/today-widget";
import { useDailyVerse } from "@/lib/widgets/daily-verse";
import { todayIn } from "@vedic-patro/domain/calendar/event-time";

// The gallery shows the widgets a little smaller, a large one at half size so a shelf stays short.
const SCALE = { small: 0.78, medium: 0.78, large: 0.5 } as const; // design-ok
const CLS = {
  steps: "gap-4 rounded-3xl border border-border bg-card p-4",
  num: "h-7 w-7 items-center justify-center rounded-full bg-secondary/15",
} as const;
/** Each widget's name in the studio and its editor. */
export const FACE_TITLE: Record<FaceKind, string> = {
  today: "ui.settings.studio_today",
  lock: "ui.settings.widgets_lock",
  verse: "ui.settings.studio_verse",
  clock: "ui.settings.studio_clock",
  weather: "ui.settings.studio_weather",
  panchanga: "ui.settings.studio_panchanga",
  month: "ui.settings.studio_month",
  agenda: "ui.settings.studio_agenda",
};
/** The Today widget's content picks also shape its Lock Screen widgets (one widget, all its sizes) and the verse's. */
export const contentOf = (kind: FaceKind) => (kind === "lock" || kind === "verse" ? "today" : kind);
/** Lock Screen widgets, and the clock (Android widgets cannot tick), are iOS only. */
const IOS_ONLY = new Set<FaceKind>(["lock", "verse", "clock"]);
const lockLike = (kind: FaceKind) => kind === "lock" || kind === "verse";

/** A shelf of the studio: a widget's name, then its sizes side by side. */
function Shelf({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text className="text-xl text-foreground" style={nepaliTextStyle(20)}>
        {title}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4" contentContainerClassName="items-start gap-4 px-4">
        {children}
      </ScrollView>
    </View>
  );
}

/** A widget at one size, its size mark and name under it; a tap opens it in the editor. */
function Card({ label, a11y, marks, mark, onPress, children }: { label: string; a11y: string; marks: "home" | "lock"; mark: number; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} className="items-start gap-2.5">
      {children}
      <View className="flex-row items-center gap-2 px-1">
        <SizeMarks kind={marks} on={mark} />
        <Text className="text-sm text-muted-foreground" style={nepaliTextStyle(14)}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** Preferences → Widgets → Widget Studio: every widget in every size, drawn with today's content as the reader set it;
 *  a tap opens that widget in the editor. */
export function WidgetStudio() {
  const { t, lang } = useLocale();
  const router = useRouter();
  const style = useWidgetStyle();
  const today = useTodayPreview();
  // Opened before the app's first widget refresh (a deep link at launch, or Expo Go): build today's content now.
  useEffect(() => {
    if (!today) void refreshWidgets(lang === "en" ? "en" : "ne", { preview: true }).catch(() => {});
  }, [today, lang]);
  // The Daily verse shelf draws today's verse of the picked document (the Gita until one is picked).
  const day = todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const verse = useDailyVerse(Platform.OS === "ios" ? (style.verseDoc ?? "bhagavad-gita") : null, style.verseFrom || day, day, style.verseText, lang === "en" ? "en" : "ne");
  const open = (kind: FaceKind, size: FaceSize) => router.push({ pathname: "/account/widget-editor", params: { kind, size } });
  return (
    <View className={cn("w-full gap-8 pb-8", accountClasses.column)}>
      <Text className="text-base text-muted-foreground" style={nepaliTextStyle(15)}>
        {t("ui.settings.studio_body")}
      </Text>
      {FACE_KINDS.filter((kind) => !IOS_ONLY.has(kind) || Platform.OS === "ios").map((kind) => {
        const p = today ? { ...shapeFor(contentOf(kind), today, style), verse: verse ?? today.verse } : null;
        return (
          <Shelf key={kind} title={t(FACE_TITLE[kind])}>
            {FACE_SIZES[kind].map((size, i) => (
              <Card
                key={size}
                label={t(`ui.settings.size_${size}`)}
                a11y={`${t(FACE_TITLE[kind])}, ${t(`ui.settings.size_${size}`)}`}
                marks={lockLike(kind) ? "lock" : "home"}
                mark={i}
                onPress={() => open(kind, size)}
              >
                {lockLike(kind) ? (
                  <LockFace p={p} lock={kind === "verse" ? "verse" : style.lock} family={size as "circular" | "rectangular" | "inline"} om={kind === "verse"} />
                ) : (
                  <Scaled {...boxOf(size as "small" | "medium" | "large")} s={SCALE[size as "small" | "medium" | "large"]}>
                    <WidgetFace kind={kind} size={size} p={p} home={style.home} lock={style.lock} look={lockLike(kind) ? undefined : style.looks[contentOf(kind)]} />
                  </Scaled>
                )}
              </Card>
            ))}
          </Shelf>
        );
      })}
      <ThumbRow thumb={<PhoneThumb show="apps" />} title={t("ui.settings.widget_help")} subtitle={t("ui.settings.widget_help_body")} onPress={() => router.push("/account/widget-help")} />
    </View>
  );
}

/** One way of adding a widget: where, then the steps in order. */
function Steps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <View className="gap-2">
      <Text className="px-1 text-sm text-muted-foreground" style={nepaliTextStyle(14)}>
        {title}
      </Text>
      <View className={CLS.steps}>
        {steps.map((s, i) => (
          <View key={i} className="flex-row items-start gap-3">
            <View className={CLS.num}>
              <Text className="text-sm font-semibold text-secondary">{String(i + 1)}</Text>
            </View>
            <Text className="min-w-0 flex-1 text-base text-foreground" style={nepaliTextStyle(15)}>
              {s}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Preferences → Widgets → How to add: an app can't place a widget itself, so these are the system's steps. */
export function WidgetHelp() {
  const { t } = useLocale();
  const n = [1, 2, 3, 4] as const;
  if (Platform.OS === "android") return <Steps title={t("ui.settings.help_home")} steps={n.map((i) => t(`ui.settings.help_android_${i}`))} />;
  return (
    <View className="gap-6">
      <Steps title={t("ui.settings.help_home")} steps={n.map((i) => t(`ui.settings.help_home_${i}`))} />
      <Steps title={t("ui.settings.help_lock")} steps={n.map((i) => t(`ui.settings.help_lock_${i}`))} />
    </View>
  );
}
