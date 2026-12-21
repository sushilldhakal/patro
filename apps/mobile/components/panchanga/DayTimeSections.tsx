import type { PanchangaDay } from "@vedic-patro/api-client";
import { useNivasShoolSection, type NivasSegmentRow } from "@vedic-patro/features/panchanga";
import { NowAccordion } from "@vedic-patro/ui/kit/panchanga";
import { Text } from "@/components/ui/Text";
import { AccordionChevron } from "./DayElementBoard";
import { useLocale } from "@/lib/i18n";
import { TimeColumns, TimeRow, type TimeTone } from "@vedic-patro/ui/kit/panchanga";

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
