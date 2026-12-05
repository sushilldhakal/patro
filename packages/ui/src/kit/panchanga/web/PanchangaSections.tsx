import type { PanchangaDay } from "@vedic-patro/api-client";
import { GrahaStatusBadges } from "./GrahaStatusBadges";
import {
  useBalamSection,
  useDinVisheshSection,
  useMuhurtaTimingsSection,
  useNivasShoolSection,
  usePadaSection,
  usePanchakaLagnaSection,
  usePanchangCoreSection,
  usePlanetsPanel,
  useRituSection,
  useSunMoonSamvatSection,
  type AngaValue,
  type DualValue,
  type MuhurtaTiming,
  type NivasSegmentRow,
} from "@vedic-patro/features/panchanga";
import {
  PanchangaFieldCell,
  PanchangaGroupLabel,
  PanchangaLagnaCard,
  PanchangaSection,
  PanchangaTableBody,
  PanchangaTimingCard,
  TimingRange,
  UptoValue,
} from "./PanchangaLayout";
import { panchangaCardGrid, panchangaSectionNote } from "@vedic-patro/design-tokens";
import { panchangaPageClasses } from "@vedic-patro/design-tokens/classes/panchanga-page-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { NavataraBalamCardGrid } from "./NavataraBalamCardGrid";
import { NowAccordion } from "./MuhurtaBoard";
import { usePanchangaLayoutCopy } from "@vedic-patro/features/panchanga-drawing";
import { CalendarMoonPhaseIcon } from "./CalendarMoonPhaseIcon";

const sc = panchangaPageClasses.sections;

function AngaCell({ anga }: { anga: AngaValue | null }) {
  if (!anga) return <span>—</span>;
  return (
    <>
      <UptoValue name={anga.name} endTime={anga.endTime} />
      {anga.next ? (
        // The next anga carries its own end time — on a kshaya-tithi day this
        // is where the skipped tithi's ending shows.
        <UptoValue name={anga.next.name} endTime={anga.next.endTime} />
      ) : null}
    </>
  );
}

export function SunMoonSamvatSection({ p }: { p: PanchangaDay }) {
  const s = useSunMoonSamvatSection(p);

  return (
    <PanchangaSection titleKey="sections.sun_moon_samvat">
      <PanchangaTableBody>
        <PanchangaFieldCell labelKey="sections.sunrise" nowrap>
          <span>🌅</span>
          <span className={sc.mono}>{s.sunrise}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.sunset" nowrap>
          <span>🌇</span>
          <span className={sc.mono}>{s.sunset}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.moonrise" nowrap>
          <CalendarMoonPhaseIcon tithiIndex={s.tithiIndex} className="size-4 shrink-0" />
          <span className={sc.mono}>{s.moonrise}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.moonset" nowrap>
          <CalendarMoonPhaseIcon tithiIndex={s.tithiIndex} className="size-4 shrink-0" />
          <span className={sc.mono}>{s.moonset}</span>
        </PanchangaFieldCell>
        {s.belaantar ? (
          <PanchangaFieldCell labelKey="sections.equation_of_time" nowrap>
            <span className={sc.mono}>{s.belaantar}</span>
          </PanchangaFieldCell>
        ) : null}
        {s.deshaantar ? (
          <PanchangaFieldCell labelKey="sections.longitude_correction" nowrap>
            <span className={sc.mono}>{s.deshaantar}</span>
          </PanchangaFieldCell>
        ) : null}
        <PanchangaFieldCell labelKey="sections.paksha" nowrap>
          <span className={sc.strong}>{s.paksha}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.vikram" nowrap>
          <span className={sc.strong}>{s.vikram}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.samvatsara" nowrap>
          <span className={sc.strong}>{s.samvatsara}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.shaka" nowrap>
          <span className={sc.strong}>{s.shaka}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.nepal_sambat" nowrap>
          <span className={sc.strong}>{s.nepalSambat}</span>
        </PanchangaFieldCell>
      </PanchangaTableBody>
      {s.note ? <p className={panchangaSectionNote}>{s.note}</p> : null}
    </PanchangaSection>
  );
}

export function PanchangCoreSection({ p }: { p: PanchangaDay }) {
  const s = usePanchangCoreSection(p);

  return (
    <PanchangaSection titleKey="sections.panchang_core">
      <PanchangaTableBody>
        <PanchangaFieldCell labelKey="tithi">
          <AngaCell anga={s.tithi} />
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="nakshatra">
          <AngaCell anga={s.nakshatra} />
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.yoga">
          <AngaCell anga={s.yoga} />
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.karana">
          <AngaCell anga={s.karana} />
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.weekday" nowrap>
          {/* The full weekday is wide for a half-width card; the short one on phones. */}
          <span className={cn(sc.strong, "sm:hidden")}>{s.weekdayShort}</span>
          <span className={cn("hidden", sc.strong, "sm:inline")}>{s.weekday}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.paksha" nowrap>
          <CalendarMoonPhaseIcon tithiIndex={s.tithiIndex} className="size-4 shrink-0" />
          <span className={sc.strong}>{s.paksha}</span>
        </PanchangaFieldCell>
      </PanchangaTableBody>
    </PanchangaSection>
  );
}

export function RashiSection({ p }: { p: PanchangaDay }) {
  const rows = usePadaSection(p);
  if (!rows) return null;

  return (
    <PanchangaSection titleKey="sections.pada_detail">
      <PanchangaTableBody>
        {rows.map((row) => (
          <PanchangaFieldCell key={row.key} label={row.label} nowrap>
            <span className={sc.mono}>{row.value}</span>
          </PanchangaFieldCell>
        ))}
      </PanchangaTableBody>
    </PanchangaSection>
  );
}

export function BalamSection({ p, clock }: { p: PanchangaDay; clock?: string }) {
  const balam = useBalamSection(p);
  if (!balam) return null;

  return (
    <PanchangaSection titleKey="sections.balam">
      {balam.blocks.map((block) => (
        <div key={block.kind} className={cn("flex flex-col", sc.balamBlock)}>
          <PanchangaGroupLabel className="px-0 pt-0">{block.label}</PanchangaGroupLabel>
          {block.moonRef ? <p className={sc.moonRef}>{block.moonRef}</p> : null}
          <NavataraBalamCardGrid cards={block.cards} clock={clock} formatName={block.formatName} lang={balam.lang} />
        </div>
      ))}
    </PanchangaSection>
  );
}

export function PanchakaLagnaSection({ p, clock }: { p: PanchangaDay; clock?: string }) {
  const s = usePanchakaLagnaSection(p, clock);
  if (!s) return null;

  return (
    <PanchangaSection titleKey="sections.panchaka_lagna">
      <PanchangaTableBody>
        {s.panchaka.length > 0 ? (
          <>
            <PanchangaGroupLabel>{s.copy.panchaka}</PanchangaGroupLabel>
            {s.panchaka.map((pr) => (
              <PanchangaTimingCard key={pr.key} label={pr.label} time={pr.time} highlight={pr.good} />
            ))}
          </>
        ) : null}
        {s.lagna.length > 0 ? (
          <>
            <PanchangaGroupLabel className={s.panchaka.length > 0 ? "pt-3" : undefined}>
              {s.copy.lagna}
            </PanchangaGroupLabel>
            <div className={panchangaCardGrid}>
              {s.lagna.map((lg) => (
                <PanchangaLagnaCard
                  key={lg.key}
                  isCurrent={lg.isCurrent}
                  titleLine={
                    <>
                      {lg.rashi}
                      {lg.time ? (
                        <>
                          {" "}
                          <span className={sc.monoTabular}>{lg.time}</span>
                        </>
                      ) : null}
                    </>
                  }
                  footerLine={
                    lg.pushkara ? (
                      <>
                        {s.copy.pushkara} <span className={sc.monoPlain}>{lg.pushkara}</span>
                      </>
                    ) : undefined
                  }
                />
              ))}
            </div>
          </>
        ) : null}
      </PanchangaTableBody>
    </PanchangaSection>
  );
}

function DualValueDisplay({ value }: { value: DualValue | null }) {
  if (!value) return <span>—</span>;
  return (
    <div className={cn("flex flex-col", sc.dual)}>
      {value.struck ? <span className={sc.strike}>{value.struck}</span> : null}
      <span className={sc.strong}>{value.value}</span>
      {value.note ? <span className="text-xs text-muted-foreground">{value.note}</span> : null}
    </div>
  );
}

export function RituSection({ p }: { p: PanchangaDay }) {
  const s = useRituSection(p);

  return (
    <PanchangaSection titleKey="sections.ritu_ayana">
      <PanchangaTableBody>
        <PanchangaFieldCell labelKey="sections.ritu">
          <DualValueDisplay value={s.ritu} />
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.ayana">
          <DualValueDisplay value={s.ayana} />
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.dinamana" nowrap>
          <span className={sc.mono}>{s.dinamana}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.ratrimana" nowrap>
          <span className={sc.mono}>{s.ratrimana}</span>
        </PanchangaFieldCell>
        <PanchangaFieldCell labelKey="sections.madhyahna" nowrap>
          <span className={sc.mono}>{s.madhyahna}</span>
        </PanchangaFieldCell>
      </PanchangaTableBody>
    </PanchangaSection>
  );
}

function MuhurtaTimingValue({ timing, variant }: { timing: MuhurtaTiming; variant: "good" | "bad" }) {
  if (timing.range) {
    return <TimingRange start={timing.range.start} end={timing.range.end} variant={variant} />;
  }
  return (
    <div className={cn("flex flex-col", variant === "good" ? sc.timingGood : sc.timingBad)}>
      {timing.lines.map((line) => (
        <span key={line} className={sc.timingLine}>
          {line}
        </span>
      ))}
    </div>
  );
}

function MuhurtaRows({ rows, variant }: { rows: MuhurtaTiming[]; variant: "good" | "bad" }) {
  return (
    <>
      {rows.map((row) => (
        <PanchangaFieldCell key={row.label} label={row.label}>
          <MuhurtaTimingValue timing={row} variant={variant} />
        </PanchangaFieldCell>
      ))}
    </>
  );
}

export function MuhurtaTimingsSection({ p }: { p: PanchangaDay }) {
  const s = useMuhurtaTimingsSection(p);
  if (!s) return null;

  if (s.combined) {
    return (
      <PanchangaSection titleNe={s.copy.combinedTitle}>
        <PanchangaTableBody>
          <PanchangaGroupLabel>{s.copy.good}</PanchangaGroupLabel>
          <MuhurtaRows rows={s.good} variant="good" />
          <PanchangaGroupLabel className="pt-3">{s.copy.bad}</PanchangaGroupLabel>
          <MuhurtaRows rows={s.bad} variant="bad" />
        </PanchangaTableBody>
      </PanchangaSection>
    );
  }

  return (
    <>
      {s.good.length > 0 && (
        <PanchangaSection titleNe={s.copy.goodTitle}>
          <PanchangaTableBody>
            <MuhurtaRows rows={s.good} variant="good" />
          </PanchangaTableBody>
        </PanchangaSection>
      )}
      {s.bad.length > 0 && (
        <PanchangaSection titleNe={s.copy.badTitle}>
          <PanchangaTableBody>
            <MuhurtaRows rows={s.bad} variant="bad" />
          </PanchangaTableBody>
        </PanchangaSection>
      )}
    </>
  );
}

function NivasTimedSegments({ segments }: { segments: NivasSegmentRow[] }) {
  if (!segments.length) return <span>—</span>;
  return (
    <div className={cn("flex flex-col", sc.nivasList)}>
      {segments.map((seg) => (
        <div key={seg.key} className={sc.nivasItem}>
          {seg.fromNight ? (
            <span className={sc.strong}>
              {seg.name} <span className={sc.nivasTime}>{seg.fromNight}</span>
            </span>
          ) : (
            <UptoValue name={seg.name} endTime={seg.endTime} badge={seg.badge} />
          )}
          {seg.fullNightNote ? <span className={sc.nivasTime}>{seg.fullNightNote}</span> : null}
        </div>
      ))}
    </div>
  );
}

export function NivasShoolSection({
  p,
  fallback,
}: {
  p: PanchangaDay;
  fallback?: PanchangaDay | null;
}) {
  const rows = useNivasShoolSection(p, fallback);
  if (!rows) return null;

  return (
    <PanchangaSection titleKey="sections.nivas_shool">
      <PanchangaTableBody>
        {rows.map((row) => (
          <PanchangaFieldCell key={row.key} labelKey={row.labelKey} nowrap={row.nowrap}>
            {row.kind === "direction" ? (
              row.value ? <span className={sc.strong}>{row.value}</span> : <span>—</span>
            ) : (
              <NivasTimedSegments segments={row.segments} />
            )}
          </PanchangaFieldCell>
        ))}
      </PanchangaTableBody>
    </PanchangaSection>
  );
}

type DinVishesh = ReturnType<typeof useDinVisheshSection>;

function SaitBlock({ row }: { row: NonNullable<DinVishesh["festivals"][number]["sait"]> }) {
  return (
    <div className={sc.festivalSait}>
      <p className={sc.festivalSaitLabel}>{row.label}</p>
      {row.times.map((slot) => (
        <div key={slot.key} className={sc.festivalSaitRow}>
          <span className={sc.festivalSaitTime}>{slot.time}</span>
          {slot.detail ? <span className={sc.festivalSaitDetail}>{slot.detail}</span> : null}
        </div>
      ))}
      {row.facing ? <p className={sc.festivalSaitFacing}>{row.facing}</p> : null}
    </div>
  );
}

/** दिन विशेष: one card per festival (what, when, how, sait), then the day's other markers. */
/** दिन विशेष. `accordion`: a closed heading naming the day's festivals, the full detail on open. */
export function DinVisheshSection({ p, accordion = false }: { p: PanchangaDay; accordion?: boolean }) {
  const day = useDinVisheshSection(p);
  const title = usePanchangaLayoutCopy().sectionTitle("sections.special_observances");
  if (day.empty) return null;

  const list = (
      <div className={sc.festivalList}>
        {day.festivals.map((f) => (
          <article key={f.id} className="overflow-hidden rounded-2xl border border-danger/25 bg-danger/5">
            <div className="flex flex-col gap-1.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="m-0 min-w-0 flex-1 text-xl font-extrabold leading-snug text-danger">{f.name}</h3>
                {f.holiday ? <span className="shrink-0 rounded-full bg-danger px-2.5 py-0.5 text-xs font-bold text-background">{day.copy.holiday}</span> : null}
              </div>
              {f.when ? <p className="m-0 text-sm font-semibold text-foreground">{f.when}</p> : null}
              {f.about ? <p className="m-0 text-sm text-muted-foreground">{f.about}</p> : null}
            </div>
            {f.sait ? (
              <div className="border-t border-danger/15 bg-card px-4 py-3">
                <SaitBlock row={f.sait} />
              </div>
            ) : null}
            {f.steps.length ? (
              <div className="flex flex-col gap-2 border-t border-danger/15 bg-card px-4 py-3">
                <p className="m-0 text-sm font-bold text-foreground">{day.copy.vidhi}</p>
                <ol className="m-0 flex list-none flex-col gap-2 p-0">
                  {f.steps.map((step) => (
                    <li key={step.key} className="flex gap-2.5">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-danger/10 font-num text-xs font-bold text-danger">{step.number}</span>
                      <span className="min-w-0 flex-1 text-sm text-foreground">{step.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </article>
        ))}
        {day.ceremonies.length ? (
          <article className={sc.festivalCard}>
            <h3 className={sc.festivalName}>{day.copy.ceremonies}</h3>
            {day.ceremonies.map((row) => (
              <SaitBlock key={row.key} row={row} />
            ))}
          </article>
        ) : null}
        {day.copy.note ? <p className={sc.festivalNote}>{day.copy.note}</p> : null}
        {day.markers.length ? (
          <div className={sc.festivalMarkers}>
            {day.markers.map((label) => (
              <span key={label} className={sc.chipFestival}>
                {label}
              </span>
            ))}
          </div>
        ) : null}
      </div>
  );
  if (!accordion) return <PanchangaSection titleKey="sections.special_observances">{list}</PanchangaSection>;
  const names = day.festivals.map((f) => f.name).join(" · ");
  return (
    <NowAccordion title={title} summary={names ? <span className="text-sm font-semibold text-foreground">{names}</span> : undefined}>
      {list}
    </NowAccordion>
  );
}

export function PlanetsPanel({ p }: { p: PanchangaDay }) {
  const panel = usePlanetsPanel(p);
  if (!panel) return null;

  return (
    <div
      className={cn(
        sc.planetsPanel,
        "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]",
      )}
    >
      <div className={cn("flex flex-col", sc.planetsHead)}>
        <h2 className={sc.planetsTitle}>{panel.title}</h2>
        <span className={cn(sc.planetsAnchor, "break-words [overflow-wrap:anywhere]")}>{panel.anchor}</span>
      </div>
      <div className={cn("flex", sc.planetsList)}>
        {panel.lagna && (
          <div className={cn("flex", sc.lagnaRow)}>
            <span
              className={cn(
                "flex",
                sc.lagnaBadge,
                "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]",
              )}
            >
              {panel.lagna.badge}
            </span>
            <div className={sc.lagnaBody}>
              <div className={sc.lagnaTitle}>{panel.lagna.title}</div>
              <div className={sc.lagnaSign}>{panel.lagna.sign}</div>
            </div>
            {panel.lagna.degree && (
              <span className={cn(sc.planetCoords, "break-all [overflow-wrap:anywhere]")}>{panel.lagna.degree}</span>
            )}
          </div>
        )}
        {panel.planets.map((planet) => (
          <div key={planet.key} className={cn("flex", sc.planetRow)}>
            <div className={sc.planetBody}>
              <div className={cn("flex", sc.planetNameRow, sc.planetName, "break-words")}>
                {planet.name}
                <GrahaStatusBadges planetKey={planet.key} isRetrograde={planet.isRetrograde} isCombust={planet.isCombust} />
              </div>
              {planet.rashi && <div className={cn(sc.planetRashi, "break-words")}>{planet.rashi}</div>}
            </div>
            <span className={cn(sc.planetCoords, "break-all [overflow-wrap:anywhere]")}>{planet.coords}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
