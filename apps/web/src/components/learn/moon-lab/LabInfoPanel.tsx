/**
 * The lab's educational panel: what is happening now (phase, frame, the
 * angles behind it), the five "why" questions, and the real astronomical
 * values the drawing scale stands in for.
 */
import { useState } from "react";
import { useTranslation } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { ASTRO, SYNODIC_MONTH_DAYS, type LabState } from "@vedic-patro/domain/learn/moon-lab";
import { useLocaleDigits } from "@/i18n/digits";
import type { LabSim } from "./lab-sim";

type Tab = "now" | "why" | "values";
const WHY = ["solar_eclipse", "lunar_eclipse", "months", "eastward", "same_side"] as const;

export function LabInfoPanel({ state, sim }: { state: LabState; sim: Pick<LabSim, "frame" | "view"> }) {
  const { t } = useTranslation();
  const digits = useLocaleDigits();
  const [tab, setTab] = useState<Tab>("now");
  const fix = (n: number, d = 1) => digits(n.toFixed(d));
  const km = (n: number) => t("learn.moon_lab.unit_km", { n: digits(n.toLocaleString("en-US")) });
  const days = (n: number) => t("learn.moon_lab.unit_days", { n: digits(n.toFixed(2)) });
  const h = Math.floor(ASTRO.siderealDayHours);
  const m = Math.round((ASTRO.siderealDayHours - h) * 60);

  const readouts: [string, string][] = [
    [t("learn.moon_lab.illuminated"), `${digits(Math.round(state.illuminated * 100))}%`],
    [t("learn.moon_lab.elongation"), `${fix(state.elongation)}°`],
    [t("learn.moon_lab.separation"), `${fix(state.separation)}°`],
    [t("learn.moon_lab.phase_angle"), `${fix(state.phaseAngle)}°`],
    [t("learn.moon_lab.latitude"), `${state.moonLat >= 0 ? "+" : "−"}${fix(Math.abs(state.moonLat), 2)}°`],
    [t("learn.moon_lab.timeline"), t("learn.moon_lab.age", { days: fix(state.age) })],
  ];
  const values: [string, string][] = [
    [t("learn.moon_lab.values_sun_distance"), km(ASTRO.sunDistanceKm)],
    [t("learn.moon_lab.values_moon_distance"), km(ASTRO.moonDistanceKm)],
    [t("learn.moon_lab.values_sidereal_month"), days(ASTRO.siderealMonthDays)],
    [t("learn.moon_lab.values_synodic_month"), days(SYNODIC_MONTH_DAYS)],
    [t("learn.moon_lab.values_year"), days(ASTRO.siderealYearDays)],
    [t("learn.moon_lab.values_sidereal_day"), t("learn.moon_lab.unit_hm", { h: digits(h), m: digits(m) })],
    [t("learn.moon_lab.values_tilt"), `${digits(ASTRO.earthTiltDeg)}°`],
    [t("learn.moon_lab.values_inclination"), `${digits(ASTRO.moonInclinationDeg)}°`],
  ];
  const frameNote = sim.view === "observe" ? "observe_note" : sim.frame === "geo" ? "frame_geo_note" : "frame_helio_note";

  return (
    <div className="mt-3 rounded-2xl border border-[var(--tm-border)] bg-[var(--tm-card)] p-4 sm:p-5">
      <div role="tablist" className="mb-4 flex gap-1 rounded-full bg-[var(--tm-ink)]/5 p-1 text-sm">
        {(["now", "why", "values"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              "flex-1 rounded-full px-3 py-1.5 transition-colors",
              tab === k ? "bg-[var(--tm-card)] font-semibold text-[var(--tm-ink)] shadow-sm" : "text-[var(--tm-ink-faint)]",
            )}
          >
            {t(`learn.moon_lab.tab_${k}`)}
          </button>
        ))}
      </div>

      {tab === "now" && (
        <div aria-live="polite">
          <h4 className="text-lg font-semibold text-[var(--tm-ink)]">{t(`learn.moon_lab.phase_${state.phase}`)}</h4>
          <p className="mt-1 text-sm leading-relaxed text-[var(--tm-ink-dim)]">{t(`learn.moon_lab.note_${state.phase}`)}</p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--tm-ink-faint)]">{t(`learn.moon_lab.${frameNote}`)}</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
            {readouts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-[var(--tm-ink-faint)]">{k}</dt>
                <dd className="font-num text-[var(--tm-ink)]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {tab === "why" && (
        <div className="divide-y divide-[var(--tm-border)]">
          {WHY.map((k) => (
            <details key={k} className="group py-2.5">
              <summary className="cursor-pointer list-none text-sm font-semibold text-[var(--tm-ink)] marker:hidden">
                <span className="mr-2 inline-block text-[var(--tm-ink-faint)] transition-transform group-open:rotate-90">›</span>
                {t(`learn.moon_lab.why_${k}`)}
              </summary>
              <p className="mt-2 pl-5 text-sm leading-relaxed text-[var(--tm-ink-dim)]">{t(`learn.moon_lab.why_${k}_body`)}</p>
            </details>
          ))}
        </div>
      )}

      {tab === "values" && (
        <div>
          <dl className="grid gap-y-2 text-sm sm:grid-cols-2 sm:gap-x-6">
            {values.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b border-[var(--tm-border)] pb-1.5">
                <dt className="text-[var(--tm-ink-dim)]">{k}</dt>
                <dd className="font-num text-[var(--tm-ink)]">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-[var(--tm-ink-faint)]">{t("learn.moon_lab.scale_note")}</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--tm-ink-faint)]">{t("learn.moon_lab.model_note")}</p>
        </div>
      )}
    </div>
  );
}
