/**
 * The birth chart a verse's worked example describes (Brihat Parashara Hora Shastra), shared
 * by the website's and the app's verse card. At rest it shows the whole chart; Play rebuilds it
 * step by step like the Surya Siddhanta figures: the lagna first, then each graha in the order
 * the example names it, with a line saying which sign and which house from the lagna it is in.
 */
import { useEffect, useMemo, useState } from "react";
import type { ShlokaCommentary } from "@vedic-patro/api-client";
import { buildBhavaChart, rashiToHouse } from "@vedic-patro/domain/jyotish/bhava";
import { GRAHA_NAME, type GrahaKey } from "@vedic-patro/domain/jyotish/graha-details";
import { bilingualText } from "@vedic-patro/domain/locale";
import { formatRashiByNumber } from "@vedic-patro/domain/panchanga/rashi-i18n";
import { useLocale } from "@vedic-patro/i18n/react";

export type ExampleChart = NonNullable<ShlokaCommentary["chart"]>;

const STEP_MS = 1200;

export function useExampleChart(chart: ExampleChart) {
  const { t, lang, digits } = useLocale();
  const total = chart.planets.length;
  // Steps 0..total: step n shows the lagna and the first n grahas.
  const [step, setStep] = useState(total);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (step >= total) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setStep((s) => s + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [playing, step, total]);

  const houses = useMemo(
    () =>
      buildBhavaChart(
        chart.lagna,
        chart.planets.slice(0, step).map(([key, rashi]) => ({ key, rashi, labelNe: GRAHA_NAME[key as GrahaKey]?.ne ?? key })),
      ),
    [chart, step],
  );

  const rashi = (n: number) => `${digits(n)} ${formatRashiByNumber(n, lang)}`;
  const lines = [
    t("documents.example_lagna", { rashi: rashi(chart.lagna) }),
    ...chart.planets.map(([key, r]) => {
      const name = GRAHA_NAME[key as GrahaKey];
      return t("documents.example_graha", {
        graha: bilingualText(lang, name?.ne, name?.en, key),
        rashi: rashi(r),
        house: digits(rashiToHouse(r, chart.lagna)),
      });
    }),
  ];

  return {
    houses,
    /** The lines shown so far; the last one is the step just drawn while playing. */
    lines: lines.slice(0, step + 1),
    activeLine: playing ? step : -1,
    canPlay: total > 0,
    playing,
    playLabel: playing ? t("documents.figure_pause") : t("documents.example_play"),
    onPlayToggle: () => {
      if (playing) return setPlaying(false);
      if (step >= total) setStep(0);
      setPlaying(true);
    },
  };
}
