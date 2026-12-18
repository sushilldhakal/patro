import { useEffect, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { cn } from "@vedic-patro/design-tokens/cn";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { useWidgetStylePick } from "@/components/account/SettingsPanel";
import { AgendaFace, HomeFace, LockFace, MEDIUM, MonthFace, PanchangaFace, PhoneThumb, Scaled, SizeMarks, SMALL, ThumbRow } from "@/components/account/WidgetPreviews";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { refreshWidgets } from "@/lib/notifications/sync";
import { useTodayPreview } from "@/lib/widgets/today-widget";
import { HOME_STYLES, LOCK_STYLES } from "@/widgets/today-widget-props";

const SCALE = { small: 0.82, medium: 0.78 } as const; // design-ok: the gallery shows the widgets a little smaller
const CLS = {
  steps: "gap-4 rounded-3xl border border-border bg-card p-4",
  num: "h-7 w-7 items-center justify-center rounded-full bg-secondary/15",
} as const;

/** A shelf of the studio: its name, a line on what a tap does, and its widgets side by side. */
function Shelf({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text className="text-xl text-foreground" style={nepaliTextStyle(20)}>
          {title}
        </Text>
        {body ? (
          <Text className="text-sm text-muted-foreground" style={nepaliTextStyle(14)}>
            {body}
          </Text>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4" contentContainerClassName="items-start gap-4 px-4">
        {children}
      </ScrollView>
    </View>
  );
}

/** One widget of a shelf, its size marks under it; a look that can be picked has its name there, filled when picked. */
function Card({ label, on, marks, onPress, children }: { label: string; on?: boolean; marks: "home" | "lock"; onPress: () => void; children: ReactNode }) {
  const colors = useThemeColors();
  const pickable = on !== undefined;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={pickable ? "radio" : "button"}
      accessibilityState={pickable ? { selected: on } : undefined}
      accessibilityLabel={label}
      className="items-start gap-2.5"
    >
      <View className="rounded-3xl p-1" style={{ borderWidth: 2, borderColor: on ? colors.secondary : "transparent" }}>
        {children}
      </View>
      <View className="flex-row items-center gap-2.5 px-1">
        <SizeMarks kind={marks} />
        {pickable ? (
          <View className={cn("rounded-full px-3 py-1", on ? "bg-secondary" : "bg-muted")}>
            <Text className={cn("text-sm", on ? "text-secondary-foreground" : "text-foreground")} style={nepaliTextStyle(14)}>
              {label}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Preferences → Widgets → Widget Studio: every widget drawn with today's content; the Today widget's looks are picked here. */
export function WidgetStudio() {
  const { t, lang } = useLocale();
  const router = useRouter();
  const { style, pick } = useWidgetStylePick();
  const p = useTodayPreview();
  // Opened before the app's first widget refresh (a deep link at launch, or Expo Go): build today's content now.
  useEffect(() => {
    if (!p) void refreshWidgets(lang === "en" ? "en" : "ne", { preview: true }).catch(() => {});
  }, [p, lang]);
  const help = () => router.push("/account/widget-help");
  const small = (face: ReactNode) => (
    <Scaled w={SMALL} h={SMALL} s={SCALE.small}>
      {face}
    </Scaled>
  );
  const medium = (face: ReactNode) => (
    <Scaled w={MEDIUM} h={SMALL} s={SCALE.medium}>
      {face}
    </Scaled>
  );
  return (
    <View className={cn("w-full gap-8 pb-8", accountClasses.column)}>
      <Shelf title={t("ui.settings.studio_today")} body={t("ui.settings.widgets_home_body")}>
        {HOME_STYLES.map((id) => (
          <Card key={id} label={t(`ui.settings.widgets_home_${id}`)} on={style.home === id} marks="home" onPress={() => pick({ home: id })}>
            {small(<HomeFace p={p} home={id} />)}
          </Card>
        ))}
      </Shelf>
      {Platform.OS === "ios" ? (
        <Shelf title={t("ui.settings.widgets_lock")} body={t("ui.settings.widgets_lock_body")}>
          {LOCK_STYLES.map((id) => (
            <Card key={id} label={t(`ui.settings.widgets_lock_${id}`)} on={style.lock === id} marks="lock" onPress={() => pick({ lock: id })}>
              <LockFace p={p} lock={id} />
            </Card>
          ))}
        </Shelf>
      ) : null}
      <Shelf title={t("ui.settings.studio_panchanga")}>
        <Card label={t("ui.settings.studio_panchanga")} marks="home" onPress={help}>
          {medium(<PanchangaFace p={p} />)}
        </Card>
      </Shelf>
      <Shelf title={t("ui.settings.studio_month")}>
        <Card label={t("ui.settings.studio_month")} marks="home" onPress={help}>
          {small(<MonthFace p={p} />)}
        </Card>
        <Card label={t("ui.settings.studio_month")} marks="home" onPress={help}>
          {medium(<MonthFace p={p} medium />)}
        </Card>
      </Shelf>
      <Shelf title={t("ui.settings.studio_agenda")}>
        <Card label={t("ui.settings.studio_agenda")} marks="home" onPress={help}>
          {medium(<AgendaFace p={p} />)}
        </Card>
      </Shelf>
      <ThumbRow thumb={<PhoneThumb show="apps" />} title={t("ui.settings.widget_help")} subtitle={t("ui.settings.widget_help_body")} onPress={help} />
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
