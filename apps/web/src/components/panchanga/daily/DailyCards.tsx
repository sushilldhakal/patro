import type { ReactNode } from "react";
import { ArrowRight, Moon, Sun } from "lucide-react";
import type { PanchangaDay } from "@vedic-patro/api-client";
import { illustration } from "@vedic-patro/design-tokens";
import { isClockInRange } from "@vedic-patro/domain/panchanga/balam-cards";
import { parseHHMM } from "@vedic-patro/domain/panchanga/time-format";
import {
  useBalamSection,
  useMuhurtaDay,
  useNavataraBalamCards,
  useNivasShoolSection,
  usePadaSection,
  usePanchakaLagnaSection,
  usePanchangCoreSection,
  useRituSection,
  useSunMoonSamvatSection,
  type AngaValue,
  type DualValue,
  type NivasSegmentRow,
} from "@vedic-patro/features/panchanga";
import { useElementPage } from "@vedic-patro/features/panchanga-element";
import type { PanchangaLocation } from "@vedic-patro/read-models/geography/panchanga-location";
import { MuhurtaBoardAccordion, NakshatraGlyphIcon, NowAccordion, RashiGlyphIcon } from "@vedic-patro/ui/kit/panchanga";
import { FactIcon, MoonPhaseIcon } from "@vedic-patro/ui/kit/weather";
import { SlotGlyph } from "@/components/panchanga/SlotGlyph";
import { useLocale } from "@/i18n/locale";
import { Tile, TimeCard, TimeColumns, TimeRow, toneColor, type TimeTone } from "@vedic-patro/ui/kit/panchanga";

/** The strip's colour for each anga, so a tile and its band in the strip read as one thing. */
const ANGA_COLOR = { tithi: illustration.amber40, nakshatra: illustration.teal36, yoga: illustration.orange36, karana: illustration.sky31 } as const;

const BigValue = ({ children }: { children: ReactNode }) => <div className="text-lg font-bold leading-snug text-foreground">{children}</div>;
const SmallNote = ({ children }: { children: ReactNode }) => <div className="text-xs text-muted-foreground">{children}</div>;
const TileRow = ({ children }: { children: ReactNode }) => <div className="flex gap-2">{children}</div>;

function AngaTile({ kind, label, anga, icon }: { kind: keyof typeof ANGA_COLOR; label: string; anga: AngaValue | null; icon?: ReactNode }) {
  const { t } = useLocale();
  return (
    <Tile label={label} color={ANGA_COLOR[kind]} icon={icon}>
      <BigValue>{anga?.name ?? "—"}</BigValue>
      {anga?.endTime ? <SmallNote>{t("now_hero.until", { time: anga.endTime })}</SmallNote> : null}
      {anga?.next ? (
        <div className="mt-1 flex items-start gap-1 border-t border-foreground/10 pt-1.5">
          <ArrowRight className="mt-1 size-3 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-foreground">{anga.next.name}</div>
            {anga.next.endTime ? <SmallNote>{t("now_hero.until", { time: anga.next.endTime })}</SmallNote> : null}
          </div>
        </div>
      ) : null}
    </Tile>
  );
}

/** A heading over loose content: no box round it. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="m-0 px-1 text-base font-bold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

/** Facts as tiles, two to a row (a lone last one keeps half the width). */
function FactTiles({ rows, color }: { rows: { key: string; label: string; value: string; note?: string }[]; color?: string }) {
  const pairs: (typeof rows)[] = [];
  for (let i = 0; i < rows.length; i += 2) pairs.push(rows.slice(i, i + 2));
  return (
    <div className="flex flex-col gap-2">
      {pairs.map((pair) => (
        <TileRow key={pair[0]!.key}>
          {pair.map((r) => (
            <Tile key={r.key} label={r.label} color={color}>
              <BigValue>{r.value}</BigValue>
              {r.note ? <SmallNote>{r.note}</SmallNote> : null}
            </Tile>
          ))}
          {pair.length === 1 ? <div className="flex-1" /> : null}
        </TileRow>
      ))}
    </div>
  );
}

/** तिथि, नक्षत्र, योग, करण as coloured tiles, then वार and पक्ष. */
export function AngaCard({ p }: { p: PanchangaDay }) {
  const { t } = useLocale();
  const s = usePanchangCoreSection(p);
  const moon = <MoonPhaseIcon tithiIndex={s.tithiIndex} size={16} />;
  return (
    <Section title={t("sections.panchang_core")}>
      <div className="flex flex-col gap-2">
        <TileRow>
          <AngaTile kind="tithi" label={t("tithi")} anga={s.tithi} icon={moon} />
          <AngaTile kind="nakshatra" label={t("nakshatra")} anga={s.nakshatra} />
        </TileRow>
        <TileRow>
          <AngaTile kind="yoga" label={t("sections.yoga")} anga={s.yoga} />
          <AngaTile kind="karana" label={t("sections.karana")} anga={s.karana} />
        </TileRow>
        <TileRow>
          <Tile label={t("sections.weekday")}>
            <BigValue>{s.weekday}</BigValue>
          </Tile>
          <Tile label={t("sections.paksha")} icon={moon}>
            <BigValue>{s.paksha}</BigValue>
          </Tile>
        </TileRow>
      </div>
    </Section>
  );
}

/** Sunrise, sunset, moonrise, moonset as tiles with their Meteocons, then the samvats. */
export function SunMoonCard({ p }: { p: PanchangaDay }) {
  const { t } = useLocale();
  const s = useSunMoonSamvatSection(p);
  const moon = <MoonPhaseIcon tithiIndex={s.tithiIndex} size={18} />;
  const sky = (label: string, value: string, icon: ReactNode, color: string) => (
    <Tile label={label} icon={icon} color={color}>
      <BigValue>{value}</BigValue>
    </Tile>
  );
  const rows = [
    { key: "vikram", label: t("sections.vikram"), value: s.vikram },
    { key: "samvatsara", label: t("sections.samvatsara"), value: s.samvatsara },
    { key: "shaka", label: t("sections.shaka"), value: s.shaka },
    { key: "nepal", label: t("sections.nepal_sambat"), value: s.nepalSambat },
    ...(s.belaantar ? [{ key: "eot", label: t("sections.equation_of_time"), value: s.belaantar }] : []),
    ...(s.deshaantar ? [{ key: "lon", label: t("sections.longitude_correction"), value: s.deshaantar }] : []),
  ];
  return (
    <Section title={t("sections.sun_moon_samvat")}>
      <div className="flex flex-col gap-2">
        <TileRow>
          {sky(t("sections.sunrise"), s.sunrise, <FactIcon icon={{ kind: "icon", name: "sunrise" }} size={18} />, illustration.amber40)}
          {sky(t("sections.sunset"), s.sunset, <FactIcon icon={{ kind: "icon", name: "sunset" }} size={18} />, illustration.orange36)}
        </TileRow>
        <TileRow>
          {sky(t("sections.moonrise"), s.moonrise, moon, illustration.sky31)}
          {sky(t("sections.moonset"), s.moonset, moon, illustration.sky31)}
        </TileRow>
      </div>
      <FactTiles rows={rows} />
      {s.note ? (
        <div className="px-1">
          <SmallNote>{s.note}</SmallNote>
        </div>
      ) : null}
    </Section>
  );
}

function DualTile({ label, value }: { label: string; value: DualValue | null }) {
  return (
    <Tile label={label} color={illustration.green40}>
      <BigValue>{value?.value ?? "—"}</BigValue>
      {value?.note ? <SmallNote>{value.note}</SmallNote> : null}
    </Tile>
  );
}

/** ऋतु and अयन as tiles, then the day's and night's length and midday as tiles too. */
export function RituCard({ p }: { p: PanchangaDay }) {
  const { t } = useLocale();
  const s = useRituSection(p);
  return (
    <Section title={t("sections.ritu_ayana")}>
      <TileRow>
        <DualTile label={t("sections.ritu")} value={s.ritu} />
        <DualTile label={t("sections.ayana")} value={s.ayana} />
      </TileRow>
      <FactTiles
        rows={[
          { key: "din", label: t("sections.dinamana"), value: s.dinamana },
          { key: "ratri", label: t("sections.ratrimana"), value: s.ratrimana },
          { key: "madhya", label: t("sections.madhyahna"), value: s.madhyahna },
        ]}
      />
    </Section>
  );
}

/** The nakshatra's padas through the day: a tile each (nakshatra, pada, until when). */
export function PadaCard({ p }: { p: PanchangaDay }) {
  const { t } = useLocale();
  const rows = usePadaSection(p);
  if (!rows) return null;
  const tiles = rows.map((r) => {
    const [name, pada] = r.label.split(" — ");
    return { key: r.key, label: pada ? name! : r.label, value: `${pada ?? r.label}${r.letter ? ` · ${r.letter}` : ""}`, note: r.value };
  });
  return (
    <Section title={t("sections.pada_detail")}>
      <FactTiles rows={tiles} color={ANGA_COLOR.nakshatra} />
    </Section>
  );
}

/** The day's शुभ / अशुभ windows: the ones on now in a line, every window of the day when opened. */
export function MuhurtaTimeline({ p, nowMin, isVedicToday }: { p?: PanchangaDay; nowMin?: number; isVedicToday: boolean }) {
  const { t } = useLocale();
  const day = useMuhurtaDay(p, nowMin, isVedicToday);
  if (!day) return <div className="h-20 rounded-2xl bg-muted/40" />;
  const tone = (kind: "shubh" | "ashubh"): TimeTone => (kind === "shubh" ? "good" : "bad");
  const summary = day.live ? (
    <span className="flex flex-col gap-0.5 text-sm">
      {day.current.length ? (
        day.current.map((r) => (
          <span key={r.id} className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-bold" style={{ color: toneColor(tone(r.kind)) }}>{r.name}</span>
            <span className="font-num tabular-nums text-muted-foreground">{`${r.time} · ${r.left ?? ""}`}</span>
          </span>
        ))
      ) : (
        <span className="text-muted-foreground">{t("ui.panchanga.nothing_now")}</span>
      )}
      {day.nextGood ? (
        <span className="text-muted-foreground">
          {t("ui.panchanga.muhurta_next_good")}: <span className="font-semibold" style={{ color: toneColor("good") }}>{day.nextGood.name}</span> <span className="font-num tabular-nums">{day.nextGood.time}</span>
        </span>
      ) : null}
    </span>
  ) : undefined;
  return (
    <NowAccordion title={t("ui.panchanga.muhurta_day")} summary={summary}>
      <TimeColumns items={day.rows} render={(r) => <TimeRow key={r.id} tone={tone(r.kind)} name={r.name} time={r.time} now={r.now} past={r.past} />} />
    </NowAccordion>
  );
}

/** पञ्चक रहित and उदय लग्न: one row each, the one on now marked. */
export function PanchakaLagnaCards({ p, clock }: { p: PanchangaDay; clock?: string }) {
  const s = usePanchakaLagnaSection(p, clock);
  const clockMin = parseHHMM(clock);
  if (!s) return null;
  return (
    <div className="flex flex-col gap-4">
      {s.panchaka.length ? (
        <TimeCard title={s.copy.panchaka}>
          <TimeColumns
            items={s.panchaka}
            render={(pr) => (
              <TimeRow key={pr.key} tone={pr.good ? "good" : "bad"} name={pr.label} time={pr.time} now={clockMin != null && isClockInRange(clockMin, pr.startMin, pr.endMin)} />
            )}
          />
        </TimeCard>
      ) : null}
      {s.lagna.length ? (
        <TimeCard title={s.copy.lagna} legend={false}>
          <TimeColumns
            items={s.lagna}
            render={(lg) => (
              <TimeRow key={lg.key} tone="neutral" name={lg.rashi} time={lg.time} sub={lg.pushkara ? `${s.copy.pushkara} ${lg.pushkara}` : undefined} now={lg.isCurrent} />
            )}
          />
        </TimeCard>
      ) : null}
    </div>
  );
}

/** निवास र शूल: what each one is, and until when. */
export function NivasShoolCard({ p, fallback }: { p: PanchangaDay; fallback?: PanchangaDay | null }) {
  const { t } = useLocale();
  const rows = useNivasShoolSection(p, fallback);
  if (!rows) return null;
  const line = (seg: NivasSegmentRow) =>
    [seg.fromNight ? `${seg.name} ${seg.fromNight}` : seg.endTime ? `${seg.name} · ${t("now_hero.until", { time: seg.endTime })}` : seg.name, seg.badge, seg.fullNightNote]
      .filter(Boolean)
      .join(" · ");
  // Kumbha chakra says शुभ / अशुभ outright; the rest are places and directions.
  const toneOf = (segs: NivasSegmentRow[]): TimeTone => (segs[0]?.badge ? (segs[0].badge === t("sections.nivas_auspicious") ? "good" : "bad") : "neutral");
  const glance = rows.filter((r) => r.kind !== "direction").slice(0, 3).map((r) => `${t(r.labelKey)}: ${r.segments[0]?.name ?? "—"}`).join(" · ");
  return (
    <NowAccordion title={t("sections.nivas_shool")} summary={glance ? <span className="text-sm text-muted-foreground">{glance}</span> : undefined}>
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

/** चन्द्रबल and ताराबल: a card each, one row per rashi / nakshatra. */
export function BalamCards({ p, clock }: { p: PanchangaDay; clock?: string }) {
  const balam = useBalamSection(p);
  if (!balam) return null;
  return (
    <div className="flex flex-col gap-4">
      {balam.blocks.map((block) => (
        <BalamBlockCard key={block.kind} block={block} clock={clock} lang={balam.lang} />
      ))}
    </div>
  );
}

/** Month is only read by span elements; the day boards never use it. */
const NO_MONTH = { era: "bs", year: 0, month: 0 } as const;

/** One day board (choghadiya, hora, panchak rahita, lagna, chandrabala, tarabala) as an accordion: what is on now, a day | night switch, the whole list on open. */
export function DayElementBoard({ name, location, dateAd, atMin }: { name: string; location: PanchangaLocation; dateAd: string; atMin?: number }) {
  const page = useElementPage({ name, location, month: NO_MONTH, day: { dateAd }, atMin });
  const board = page.table?.kind === "board" ? page.table.board : page.balam?.board;
  if (!board) return null;
  return (
    <MuhurtaBoardAccordion
      title={page.copy.title}
      board={board}
      leading={(slot) => <SlotGlyph slot={slot} elementId={name} />}
      icons={{ day: <Sun className="size-5" />, night: <Moon className="size-5" /> }}
    />
  );
}
