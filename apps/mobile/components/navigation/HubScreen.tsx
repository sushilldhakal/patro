import { useState, type ReactNode } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { AppShell } from "@/components/AppShell";
import { PageTopBarTitle } from "@/components/navigation/PageTopBarTitle";
import { AppNavIcon } from "@/components/icons/AppNavIcon";
import { Ionicons } from "@/components/icons/Ionicons";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useTodayPanchanga } from "@/lib/learn/hora-live";
import { useLocale } from "@/lib/i18n";
import { HUBS, type HubId, type HubLink, type HubSection } from "@/lib/nav-hubs";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import type { PanchangaAnga } from "@/lib/api";
import { getPanchangaDetail, getSunriseDisplay, getSunsetDisplay } from "@vedic-patro/read-models/panchanga/panchanga-format";
import { formatBsDate } from "@vedic-patro/domain/calendar/bs-date-format";
import { resolveRashiDisplay } from "@vedic-patro/domain/panchanga/rashi-i18n";

/** Cards a section shows before its "see all"; one more row than that is simply shown. */
const SECTION_PREVIEW = 6;
const SECTION_FOLD_FROM = 10;
const GAP = 8;

/** One hub page: a summary card on top (not on tools), then each section as a grid of cards. */
export function HubScreen({ id }: { id: HubId }) {
  const { t } = useLocale();
  const hub = HUBS.find((h) => h.id === id)!;
  return (
    <AppShell title={t(hub.titleKey)} showHeader={false}>
      <PageTopBarTitle title={t(hub.tabKey)} withPlace={id !== "tools"} />
      <View className="gap-5">
        {id === "panchanga" ? <PanchangaSummary /> : id === "jyotish" ? <JyotishSummary /> : null}
        {hub.sections.map((section) => (
          <HubSectionGrid key={section.id} section={section} />
        ))}
      </View>
    </AppShell>
  );
}

/** A wrapping row that takes the most of `columns` whose cells stay at least `minCell` wide (wider with
 *  larger system text), from the width it is given: a small phone, a phone, an iPad, half an iPad. */
function FitRow({ columns, minCell, children }: { columns: number[]; minCell: number; children: (cellWidth: number) => ReactNode }) {
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const cell = (n: number) => (width - GAP * (n - 1)) / n - 0.01;
  const n = columns.filter((c) => cell(c) >= minCell * Math.max(1, fontScale)).pop() ?? columns[0]!;
  return (
    <View className="flex-row flex-wrap" style={{ gap: GAP }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? children(cell(n)) : null}
    </View>
  );
}

function HubSectionGrid({ section }: { section: HubSection }) {
  const { t } = useLocale();
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const folds = section.links.length >= SECTION_FOLD_FROM;
  const links = open || !folds ? section.links : section.links.slice(0, SECTION_PREVIEW);
  return (
    <View>
      <View className="mb-2 flex-row items-center justify-between">
        <Text className="text-base font-bold text-foreground" style={nepaliTextStyle()}>
          {t(section.titleKey)}
        </Text>
        {folds ? (
          <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" hitSlop={8}>
            <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.mutedForeground} />
          </Pressable>
        ) : null}
      </View>
      <FitRow columns={[2, 3, 4, 6]} minCell={100}>
        {(width) => links.map((link) => <HubCard key={link.href} link={link} width={width} />)}
      </FitRow>
    </View>
  );
}

function HubCard({ link, width }: { link: HubLink; width: number }) {
  const { t } = useLocale();
  const router = useRouter();
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={() => router.push(link.href as never)}
      accessibilityRole="button"
      accessibilityLabel={t(link.labelKey)}
      className="items-center justify-center gap-2 rounded-2xl border border-border bg-card px-1.5 py-3 active:opacity-70"
      style={{ width, minHeight: 88 }}
    >
      {link.icon ? (
        <AppNavIcon name={link.icon} size={24} color={colors.danger} />
      ) : (
        <Ionicons name={link.ion as never} size={24} color={colors.danger} />
      )}
      <Text numberOfLines={2} className="text-center text-sm font-semibold text-foreground" style={nepaliTextStyle()}>
        {t(link.labelKey)}
      </Text>
    </Pressable>
  );
}

/** A label over a value, one cell of a summary card. */
type Fact = { label: string; value?: string | null };

function SummaryCard({ title, href, facts }: { title?: string; href: string; facts: Fact[] }) {
  const { t } = useLocale();
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push(href as never)} accessibilityRole="link">
      <Card className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text numberOfLines={1} className="shrink text-lg font-bold text-foreground" style={nepaliTextStyle()}>
            {title ?? ""}
          </Text>
          <Text className="text-sm font-semibold text-secondary" style={nepaliTextStyle()}>
            {t("ui.home.full_detail")}
          </Text>
        </View>
        {/* Six facts: every choice of columns fills its rows. */}
        <FitRow columns={[2, 3, 6]} minCell={92}>
          {(width) =>
            facts.map((f) => (
              <View key={f.label} className="gap-0.5 py-0.5" style={{ width }}>
                <Text numberOfLines={1} className="text-xs text-muted-foreground" style={nepaliTextStyle()}>
                  {f.label}
                </Text>
                <Text numberOfLines={2} className="text-base font-semibold text-foreground" style={nepaliTextStyle()}>
                  {f.value || "—"}
                </Text>
              </View>
            ))
          }
        </FitRow>
      </Card>
    </Pressable>
  );
}

function usePick() {
  const { pick } = useLocale();
  return {
    anga: (a?: PanchangaAnga) => (a ? pick(a.name_ne ?? a.name, a.name ?? a.name_ne) : undefined),
    pick,
  };
}

function PanchangaSummary() {
  const { t } = useLocale();
  const { p } = useTodayPanchanga();
  const { lang, digits } = useLocale();
  const { anga } = usePick();
  // The day's vaara in the reader's language: `p.weekday` is the Nepali name, which showed in English too.
  const vaara = p ? (getPanchangaDetail(p)?.vaara as { name_ne?: string; name_english?: string } | undefined) : undefined;
  const weekday = lang === "en" ? (vaara?.name_english ?? p?.weekday) : (vaara?.name_ne ?? p?.weekday);
  const title = p ? [p.bs_date ? formatBsDate(p.bs_date, lang, digits) : null, weekday].filter(Boolean).join(" · ") : t("ui.home.today_s_panchanga");
  return (
    <SummaryCard title={title} href="/panchanga"
      facts={[
        { label: t("panchanga_elements.tithi.title"), value: anga(p?.tithi) },
        { label: t("panchanga_elements.nakshatra.title"), value: anga(p?.nakshatra) },
        { label: t("panchanga_elements.yoga.title"), value: anga(p?.yoga) },
        { label: t("panchanga_elements.karana.title"), value: anga(p?.karana) },
        { label: t("sun_times.col_sunrise"), value: p ? getSunriseDisplay(p, lang) : undefined },
        { label: t("sun_times.col_sunset"), value: p ? getSunsetDisplay(p, lang) : undefined },
      ]}
    />
  );
}

function JyotishSummary() {
  const { t } = useLocale();
  const { p } = useTodayPanchanga();
  const { lang } = useLocale();
  const { anga, pick } = usePick();
  // The client normalises these to a plain name plus `_ne` (lib/api.ts); older payloads keep an object.
  const rashi = (r: unknown, ne?: string) =>
    typeof r === "object" && r
      ? resolveRashiDisplay((r as { name_ne?: string }).name_ne, (r as { name?: string }).name, lang)
      : resolveRashiDisplay(ne, typeof r === "string" ? r : undefined, lang);
  const ritu = typeof p?.ritu === "string" ? pick(p.ritu_ne ?? p.ritu, p.ritu) : pick(p?.ritu_ne ?? p?.ritu?.name_ne, p?.ritu?.name);
  return (
    <SummaryCard title={t("nav.jyotish_rashifal")} href="/rashifal"
      facts={[
        { label: t("ui.hubs.moon_sign"), value: rashi(p?.chandra_rashi, (p as { chandra_rashi_ne?: string } | undefined)?.chandra_rashi_ne) },
        { label: t("panchanga_elements.nakshatra.title"), value: anga(p?.nakshatra) },
        { label: t("ui.hubs.sun_sign"), value: rashi(p?.surya_rashi, p?.surya_rashi_ne) },
        { label: t("ui.hubs.season"), value: ritu },
        { label: t("panchanga_elements.tithi.title"), value: anga(p?.tithi) },
        { label: t("panchanga_elements.yoga.title"), value: anga(p?.yoga) },
      ]}
    />
  );
}
