import { View } from "react-native";
import type { PanchangaDay } from "@vedic-patro/api-client";
import { isClockInRange } from "@vedic-patro/domain/panchanga/balam-cards";
import { parseHHMM } from "@vedic-patro/domain/panchanga/time-format";
import { useBalamSection, useNavataraBalamCards, useNivasShoolSection, usePanchakaLagnaSection, type NivasSegmentRow } from "@vedic-patro/features/panchanga";
import { NakshatraGlyphIcon, NowAccordion, RashiGlyphIcon } from "@vedic-patro/ui/kit/panchanga";
import { Text } from "@/components/ui/Text";
import { AccordionChevron } from "./DayElementBoard";
import { useLocale } from "@/lib/i18n";
import { TimeCard, TimeColumns, TimeRow, type TimeTone } from "@vedic-patro/ui/kit/panchanga";

/** पञ्चक रहित and उदय लग्न in the muhurta list's design: one row each, the one on now marked. */
export function PanchakaLagnaCards({ p, clock }: { p: PanchangaDay; clock?: string }) {
  const s = usePanchakaLagnaSection(p, clock);
  const clockMin = parseHHMM(clock);
  if (!s) return null;
  return (
    <View className="gap-4">
      {s.panchaka.length ? (
        <TimeCard title={s.copy.panchaka}>
          <TimeColumns
            items={s.panchaka}
            render={(pr) => (
              <TimeRow
                key={pr.key}
                tone={pr.good ? "good" : "bad"}
                name={pr.label}
                time={pr.time}
                now={clockMin != null && isClockInRange(clockMin, pr.startMin, pr.endMin)}
              />
            )}
          />
        </TimeCard>
      ) : null}
      {s.lagna.length ? (
        <TimeCard title={s.copy.lagna} legend={false}>
          <TimeColumns
            items={s.lagna}
            render={(lg) => (
              <TimeRow
                key={lg.key}
                tone="neutral"
                name={lg.rashi}
                time={lg.time}
                sub={lg.pushkara ? `${s.copy.pushkara} ${lg.pushkara}` : undefined}
                now={lg.isCurrent}
              />
            )}
          />
        </TimeCard>
      ) : null}
    </View>
  );
}

/** निवास र शूल: what each one is, and until when, in the same rows. */
export function NivasShoolCard({ p, fallback, title }: { p: PanchangaDay; fallback?: PanchangaDay | null; title: string }) {
  const { t } = useLocale();
  const rows = useNivasShoolSection(p, fallback);
  if (!rows) return null;
  const line = (seg: NivasSegmentRow) =>
    [seg.fromNight ? `${seg.name} ${seg.fromNight}` : seg.endTime ? `${seg.name} · ${t("now_hero.until", { time: seg.endTime })}` : seg.name, seg.badge, seg.fullNightNote]
      .filter(Boolean)
      .join(" · ");
  // Kumbha chakra says शुभ / अशुभ outright; the rest are places and directions.
  const toneOf = (segs: NivasSegmentRow[]): TimeTone =>
    segs[0]?.badge ? (segs[0].badge === t("sections.nivas_auspicious") ? "good" : "bad") : "neutral";
  const glance = rows.filter((r) => r.kind !== "direction").slice(0, 3).map((r) => `${t(r.labelKey)}: ${r.segments[0]?.name ?? "—"}`).join(" · ");
  return (
    <NowAccordion
      title={title}
      chevron={(open) => <AccordionChevron open={open} />}
      summary={glance ? <Text className="text-sm text-muted-foreground">{glance}</Text> : undefined}
    >
      <TimeColumns
        items={rows}
        render={(row) => (
          <TimeRow
            key={row.key}
            tone={row.kind === "direction" ? "neutral" : toneOf(row.segments)}
            name={t(row.labelKey)}
            sub={row.kind === "direction" ? (row.value ?? "—") : row.segments.map(line).join("\n") || "—"}
          />
        )}
      />
    </NowAccordion>
  );
}

const BALAM_TONE: Record<string, TimeTone> = { best: "good", good: "good", neutral: "neutral", bad: "bad", worst: "bad" };

/** चन्द्रबल and ताराबल: a card each, one row per rashi / nakshatra, the one on now marked. */
export function BalamCards({ p, clock }: { p: PanchangaDay; clock?: string }) {
  const balam = useBalamSection(p);
  if (!balam) return null;
  return (
    <View className="gap-4">
      {balam.blocks.map((block) => (
        <BalamBlockCard key={block.kind} block={block} clock={clock} lang={balam.lang} />
      ))}
    </View>
  );
}

function BalamBlockCard({ block, clock, lang }: { block: NonNullable<ReturnType<typeof useBalamSection>>["blocks"][number]; clock?: string; lang: string }) {
  const items = useNavataraBalamCards({ cards: block.cards, clock, formatName: block.formatName, lang });
  const Glyph = block.kind === "tarabala" ? NakshatraGlyphIcon : RashiGlyphIcon;
  return (
    <TimeCard title={block.label} note={block.moonRef}>
      <TimeColumns
        items={items}
        render={(card) => (
          <TimeRow
            key={card.key}
            tone={BALAM_TONE[card.tone] ?? "neutral"}
            icon={<Glyph name={card.glyph.name} number={card.glyph.number} size={24} />}
            name={card.name}
            time={card.timeRange ?? undefined}
            sub={card.subtitle}
            now={card.isCurrent}
          />
        )}
      />
    </TimeCard>
  );
}
