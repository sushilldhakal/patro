import { Fragment, useMemo, useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter, Redirect } from "expo-router";
import { useElementPage, type ElementPage, type MuhurtaSlot, type ToneRowView } from "@vedic-patro/features/panchanga-element";
import { AppShell } from "@/components/AppShell";
import { AllElementsLink, ElementDescription } from "@vedic-patro/ui/kit/panchanga";
import { PageTabs } from "@/components/navigation/PageTabs";
import { PatroMonthYearNavBlock } from "@/components/patro-date/PatroMonthYearNavBlock";
import {
  ElementDayRowIcon,
  NakshatraGlyphIcon,
  RashiGlyphIcon,
} from "@/components/panchanga/element/ElementGlyphIcon";
import { MuhurtaBoard, NavataraBalamCardGrid, SpanTimeline } from "@vedic-patro/ui/kit/panchanga";
import { Ionicons } from "@/components/icons/Ionicons";
import { elementHref } from "@/lib/element-routes";
import { ELEMENT_PAGES } from "@/lib/joined-pages";
import { PanchangaDateNav } from "@/components/panchanga/PanchangaDateNav";
import { Card } from "@/components/ui/Card";
import { Grid } from "@vedic-patro/ui";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useBreakpoint } from "@/lib/responsive";
import { cn } from "@vedic-patro/design-tokens/cn";
import { civilIsoFromDate } from "@vedic-patro/domain/calendar/patro-day";
import { useThemeColors } from "@/lib/theme-context";
import { formatPatroMonthCrossEraSubtitle } from "@vedic-patro/domain/calendar/patro-headline-subtitle";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";
import { usePatroMonthBrowse } from "@/lib/use-patro-month-browse";
import { resolveTimeZone, todayAdStringInTimezone } from "@vedic-patro/domain/calendar/zoned-time";
import { useBrowsedDay } from "@vedic-patro/features/patro-date";

/*
 * Column counts match the web grid at each breakpoint. `Grid` measures the
 * column it sits in, so tiles keep exact widths beside the iPad sidebar rail
 * (percent widths plus gaps wrapped the last tile onto its own row there).
 */
const SPAN_COLS = { base: 1, sm: 2, lg: 4 } as const;
const ROW_COLS = { base: 1, sm: 2, lg: 3 } as const;
const BALA_COLS = { base: 1, sm: 2, lg: 4 } as const;

/** A board row's glyph: its rashi or nakshatra, or the hora planet. */
function SlotGlyph({ slot, elementId }: { slot: MuhurtaSlot; elementId: string }) {
  if (slot.glyph?.kind === "nakshatra") return <NakshatraGlyphIcon name={slot.glyph.name} number={slot.glyph.number} size={26} />;
  if (slot.glyph) return <RashiGlyphIcon name={slot.glyph.name} number={slot.glyph.number} size={26} />;
  if (elementId === "hora") return <ElementDayRowIcon elementId={elementId} row={slot.raw} size={26} />;
  return null;
}

/* ── table (per-day) view ──────────────────────────────────────────────── */

function ToneRow({ row, elementId }: { row: ToneRowView; elementId: string }) {
  const colors = useThemeColors();
  const tone = row.bad
    ? { bg: undefined, cls: "bg-danger/10", fg: colors.danger }
    : row.good
      ? { bg: undefined, cls: "bg-success/12", fg: colors.success }
      : { bg: colors.surfaceInset, cls: "", fg: colors.foreground };
  const leading: ReactNode = row.glyph ? (
    row.glyph.kind === "nakshatra" ? (
      <NakshatraGlyphIcon name={row.glyph.name} number={row.glyph.number} size={24} />
    ) : (
      <RashiGlyphIcon name={row.glyph.name} number={row.glyph.number} size={24} />
    )
  ) : (
    <ElementDayRowIcon elementId={elementId} row={row.raw} size={24} />
  );

  return (
    <View
      style={{ backgroundColor: tone.bg }}
      className={cn("flex-row items-center justify-between gap-2 rounded-lg px-3 py-2", tone.cls)}
    >
      <View className="min-w-0 flex-1 flex-row items-center gap-2">
        {leading}
        <Text numberOfLines={2} style={{ color: tone.fg, ...nepaliTextStyle(14) }} className="text-sm shrink font-semibold">
          {row.label}
        </Text>
        {row.badge ? (
          <View className="rounded-full bg-secondary/20 px-1.5 py-px">
            <Text style={{ color: colors.secondary, ...nepaliTextStyle(12) }} className="text-sm font-bold">
              {row.badge}
            </Text>
          </View>
        ) : null}
      </View>
      {row.trailing ? (
        <Text style={{ color: tone.fg, ...nepaliTextStyle(14) }} className="text-sm shrink-0 font-num opacity-90">
          {row.trailing}
        </Text>
      ) : null}
    </View>
  );
}

function TableView({ table, elementId }: { table: NonNullable<ElementPage["table"]>; elementId: string }) {
  if (table.kind === "board") return null;
  if (table.kind === "message") {
    return (
      <Text className="text-sm text-muted-foreground" style={nepaliTextStyle(14)}>
        {table.text}
      </Text>
    );
  }
  const rows = (cols: typeof ROW_COLS | typeof BALA_COLS) => (
    <Grid cols={cols} gap={6}>
      {table.rows.map((row) => (
        <ToneRow key={row.key} row={row} elementId={elementId} />
      ))}
    </Grid>
  );
  if (table.kind === "strength") {
    return (
      <View className="gap-2">
        {table.anchor ? (
          <Text className="text-sm text-muted-foreground" style={nepaliTextStyle(14)}>
            {table.anchor.label}: <Text className="font-bold text-foreground">{table.anchor.value}</Text>
          </Text>
        ) : null}
        {rows(BALA_COLS)}
      </View>
    );
  }
  return rows(ROW_COLS);
}

function BalamView({ balam, clock }: { balam: NonNullable<ElementPage["balam"]>; clock?: string }) {
  const { lang } = useLocale();
  if (balam.empty) {
    return (
      <Text className="text-sm text-muted-foreground" style={nepaliTextStyle(14)}>
        {balam.empty}
      </Text>
    );
  }
  return (
    <View className="gap-2">
      {balam.moonRef ? (
        <Text className="text-sm text-center text-muted-foreground" style={nepaliTextStyle(13)}>
          {balam.moonRef}
        </Text>
      ) : null}
      <NavataraBalamCardGrid cards={balam.cards} clock={clock} formatName={balam.cardName} lang={lang} variant={balam.variant} />
    </View>
  );
}

/* ── screen ────────────────────────────────────────────────────────────── */

export default function ElementScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  return <ElementScreenView key={name} name={name} />;
}

/** An element's page, or the elements that belong together as tabs (lib/joined-pages). */
export function ElementScreenView({ name: initial }: { name: string | undefined }) {
  const { t } = useLocale();
  const [name, setName] = useState(initial);
  // Here, so the month and the day stay when the tab changes.
  const browse = usePatroMonthBrowse();
  const { location } = usePanchangaLocation();
  const todayAd = todayAdStringInTimezone(new Date(), resolveTimeZone(undefined, location.params.timezone));
  const day = useBrowsedDay(() => new Date(`${todayAd}T12:00:00`));
  const joined = name ? ELEMENT_PAGES.find((p) => p.tabs.some((x) => x.href === elementHref(name))) : undefined;
  return (
    <>
      {joined ? (
        <PageTabs
          options={joined.tabs.map((x) => {
            const id = x.href.slice(x.href.lastIndexOf("/") + 1);
            return { key: id, label: t(x.labelKey), navIcon: x.icon, active: id === name, onPress: () => setName(id) };
          })}
        />
      ) : null}
      {/* No key: the header must stay mounted when the tab changes. */}
      <ElementView name={name} browse={browse} day={day} todayAd={todayAd} />
    </>
  );
}

/**
 * A panchanga element — the app's drawing of `useElementPage` (@vedic-patro/features).
 * Shared by `/panchanga/element/[name]` and the static `/panchanga/<table>` routes.
 */
function ElementView({
  name,
  browse,
  day,
  todayAd,
}: {
  name: string | undefined;
  browse: ReturnType<typeof usePatroMonthBrowse>;
  day: ReturnType<typeof useBrowsedDay>;
  todayAd: string;
}) {
  const { lang, digits } = useLocale();
  const router = useRouter();
  const colors = useThemeColors();
  const { location, setLocation } = usePanchangaLocation();
  const { era, setEra, year, setYear, month, setMonth, stepMonth, goToday } = browse;
  const [date, setDate] = day;
  const dateAd = civilIsoFromDate(date);

  const page = useElementPage({ name, location, month: { era, year, month }, day: { dateAd } });
  const { meta, copy } = page;

  const crossEraSubtitle = useMemo(
    () => formatPatroMonthCrossEraSubtitle(era, year, month, lang, digits),
    [era, year, month, lang, digits],
  );

  if (page.redirectTo) {
    return <Redirect href={`/panchanga/element/${page.redirectTo}`} />;
  }

  if (!meta) {
    return (
      <AppShell title={copy.unknown}>
        <Pressable onPress={() => router.push("/panchanga/details" as never)}>
          <Text style={{ color: colors.primary }} className="text-sm underline">
            {copy.backToDetails}
          </Text>
        </Pressable>
      </AppShell>
    );
  }

  const body = () => {
    if (page.status === "loading") return <LoadingState />;
    if (page.status === "error") return <ErrorState />;
    if (page.kind === "span") return <SpanTimeline elementId={meta.id} spans={page.spans} udaya={page.udaya} current={page.current} nowLabel={page.copy.now} />;
    const board = page.table?.kind === "board" ? page.table.board : page.balam?.board;
    if (board) {
      return (
        <MuhurtaBoard
          board={board}
          leading={(slot) => <SlotGlyph slot={slot} elementId={meta.id} />}
          icons={{
            day: <Ionicons name="sunny-outline" size={18} color={colors.warning} />,
            night: <Ionicons name="moon-outline" size={18} color={colors.mutedForeground} />,
          }}
        />
      );
    }
    return (
      <Card className="p-3.5">
        {page.kind === "balam" && page.balam ? (
          <BalamView balam={page.balam} clock={page.clock} />
        ) : page.table ? (
          <TableView table={page.table} elementId={meta.id} />
        ) : null}
      </Card>
    );
  };

  return (
    <AppShell title={copy.title} showHeader={false}>

      {page.kind === "span" ? (
        <PatroMonthYearNavBlock
          era={era}
          onEraChange={setEra}
          year={year}
          month={month}
          onMonthChange={setMonth}
          onYearChange={setYear}
          location={location}
          onLocationChange={setLocation}
          crossEraSubtitle={crossEraSubtitle}
          onToday={() => goToday(todayAd)}
          onPrev={() => stepMonth(-1)}
          onNext={() => stepMonth(1)}
        />
      ) : (
        <PanchangaDateNav
          className="mb-4"
          date={date}
          onDateChange={setDate}
          todayAd={todayAd}
          adDateStr={dateAd}
          location={location}
          onLocationChange={setLocation}
                  />
      )}

      <Fragment key={meta.id}>{body()}</Fragment>

      <ElementDescription elementId={meta.id} />

      <AllElementsLink onPress={() => router.push("/panchanga/details" as never)} />
    </AppShell>
  );
}
