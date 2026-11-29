import { View } from "react-native";
import { useRef, useState } from "react";
import { useRouter } from "expo-router";
import { useEclipsePage, type EclipseKind } from "@vedic-patro/features/graha";
import { getCurrentBs } from "@vedic-patro/domain/calendar/bs-calendar";
import { grahaClasses } from "@vedic-patro/design-tokens/classes/graha-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { AppShell } from "@/components/AppShell";
import { AllElementsLink, GrahaBanner, GrahaDescription, GrahaYearOverview } from "@vedic-patro/ui/kit/panchanga";
import { Text } from "@vedic-patro/ui";
import { EclipseCard, EmptyHint } from "@/components/graha/GrahaEventCards";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { PageTabs } from "@/components/navigation/PageTabs";
import { PatroYearNavBlock } from "@/components/patro-date/PatroYearNavBlock";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";
import { usePatroYearBrowse } from "@/lib/use-patro-year-browse";
import { ECLIPSE_PAGE } from "@/lib/joined-pages";
import { useLocale } from "@/lib/i18n";
import { useBreakpoint } from "@/lib/responsive";

/** Solar and lunar eclipses, one page with a tab each — the app's drawing of `useEclipsePage` (@vedic-patro/features). */
export function EclipseYearView({ kind: initial }: { kind: EclipseKind }) {
  const { t } = useLocale();
  const [kind, setKind] = useState(initial);
  const router = useRouter();
  const { width } = useBreakpoint();
  const { location, setLocation } = usePanchangaLocation();
  const { era, setEra, year, setYear } = usePatroYearBrowse();
  const page = useEclipsePage(kind, { year, era, location: location.params });
  // The year's AD range is the same for both tabs: keep it while the other one loads, so the header's line stays.
  const range = useRef<{ key: string; value: typeof page.gregorianRange }>({ key: "", value: undefined });
  const rangeKey = `${era}${year}`;
  if (page.gregorianRange || range.current.key !== rangeKey) range.current = { key: rangeKey, value: page.gregorianRange };
  const cols = width >= 768 ? 2 : 1;

  return (
    <AppShell title={page.copy.title} showHeader={false}>
      <PageTabs
        options={ECLIPSE_PAGE.tabs.map((x, i) => {
          const k: EclipseKind = i === 0 ? "solar" : "lunar";
          return { key: k, label: t(x.labelKey), navIcon: x.icon, active: k === kind, onPress: () => setKind(k) };
        })}
      />
      <PatroYearNavBlock
        era={era}
        onEraChange={setEra}
        year={year}
        onYearChange={setYear}
        gregorianRange={range.current.value}
        location={location}
        onLocationChange={setLocation}
        onToday={() => setYear(getCurrentBs().year)}
      />

      {page.status === "loading" ? (
        <LoadingState />
      ) : page.status === "error" ? (
        <ErrorState />
      ) : !page.cards.length ? (
        <EmptyHint text={page.copy.none} />
      ) : (
        <>
          {page.overview ? <GrahaYearOverview overview={page.overview} tone="eclipse" /> : null}
          <View className={cn("flex-row flex-wrap", grahaClasses.eclipseGrid)}>
            {page.cards.map((card) => (
              <View
                key={card.key}
                style={{ width: cols === 2 ? "48%" : "100%" }}
                className={cn("gap-1.5", card.state === "past" && "opacity-50", card.state === "next" && "rounded-2xl border-2 border-primary/60")}
              >
                {card.countdown ? (
                  <View className="flex-row">
                    <View className={cn("rounded-full px-2.5 py-0.5", card.state === "next" ? "bg-primary" : "bg-surface-inset")}>
                      <Text className={cn("text-xs font-bold", card.state === "next" ? "text-primary-foreground" : "text-muted-foreground")}>
                        {card.state === "next" ? `${page.nextLabel} · ${card.countdown}` : card.countdown}
                      </Text>
                    </View>
                  </View>
                ) : null}
                <EclipseCard card={card} />
              </View>
            ))}
          </View>
        </>
      )}

      <GrahaDescription pageId={page.descriptionPageId} />
      <AllElementsLink onPress={() => router.push("/panchanga/details" as never)} />
    </AppShell>
  );
}
