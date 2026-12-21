import { useEffect, useRef, useState } from "react";
import { useTranslation } from "@vedic-patro/i18n/react";
import { Pause, Play } from "lucide-react";
import { moonIllumination, WHEEL_TITHIS, tithiIndexFromElongation, tithiNum, tithiPaksha, tithiPakshaEn } from "@vedic-patro/domain/panchanga/tithi-wheel-data";
import { ElongationDiagram, EARTH_ARC_SYNODIC, earthOrbitDegFromLunarDay } from "./ElongationDiagram";
import { SYNODIC_MONTH } from "@vedic-patro/features/_learn-math/sun-earth-moon-math";
import { edScrub } from "@/lib/diagram-classes";
import { useLocale, bilingualText } from "@/i18n/locale";
import { tmCardPadLg, edControls, edPlayBtn, edPresets, edPreset, edReadout, edRo, edRoK, edRoV, edScrubWrap } from "@/lib/learn-classes";
import { tFor } from "@vedic-patro/i18n/runtime";
import { lunarDayFromElongation } from "@vedic-patro/features/_learn-math/elongation-diagram-figure";
import { elongationFromLunarDay } from "@vedic-patro/features/_learn-math/elongation-diagram-figure";

const PRESETS = [
  { get ne() { return tFor("ne", "ui.tithi_mechanics.aaushi"); }, get en() { return tFor("en", "ui.tithi_mechanics.aaushi"); }, day: 0 },
  { get ne() { return tFor("ne", "ui.tithi_mechanics.shukla_ashtami"); }, get en() { return tFor("en", "ui.tithi_mechanics.shukla_ashtami"); }, day: (90 / 360) * SYNODIC_MONTH },
  { get ne() { return tFor("ne", "learn.purnima"); }, get en() { return tFor("en", "learn.purnima"); }, day: (174 / 360) * SYNODIC_MONTH },
  { get ne() { return tFor("ne", "ui.tithi_mechanics.krishna_ashtami"); }, get en() { return tFor("en", "ui.tithi_mechanics.krishna_ashtami"); }, day: (270 / 360) * SYNODIC_MONTH },
];

/** One simulated day per second — full two-month run ~60 s. */
const LUNAR_DAYS_PER_SEC = 1;

/** ~30 fps — smooth motion without React choking on 60 full SVG rebuilds/sec. */
const ANIM_FRAME_MS = 33;

export interface ElongationStudyProps {
  /** How many synodic months to play before looping (default 2 for solar-system). */
  animMonths?: number;
  /** Dashed Earth guide arc span in lunar months (default matches animMonths). */
  earthPathMonths?: number;
}

export function ElongationStudy({ animMonths = 2, earthPathMonths }: ElongationStudyProps) {
  const { t } = useTranslation();
  const pathMonths = earthPathMonths ?? animMonths;
  const { lang, digits } = useLocale();
  const [lunarDay, setLunarDay] = useState((87 / 360) * SYNODIC_MONTH);
  const [playing, setPlaying] = useState(false);
  const raf = useRef(0);
  const animDayRef = useRef(lunarDay);
  const fmt = (n: number) => digits(n);
  const animSpan = SYNODIC_MONTH * animMonths;
  const E = elongationFromLunarDay(lunarDay);
  const lunarMonthNum = Math.floor(lunarDay / SYNODIC_MONTH) + 1;
  const dayInMonth = lunarDay % SYNODIC_MONTH;

  useEffect(() => {
    animDayRef.current = lunarDay;
  }, [lunarDay]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let lastPaint = last;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      animDayRef.current = (animDayRef.current + dt * LUNAR_DAYS_PER_SEC) % animSpan;
      if (now - lastPaint >= ANIM_FRAME_MS) {
        lastPaint = now;
        setLunarDay(animDayRef.current);
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, animSpan]);

  const idx = tithiIndexFromElongation(E);
  const wheelTithi = WHEEL_TITHIS[idx]!;
  const paksha = bilingualText(lang, tithiPaksha(idx), tithiPakshaEn(idx));
  const tno = tithiNum(idx);
  const illum = moonIllumination(E);
  const tithiLabel = wheelTithi.moon === "full" ? t("learn.purnima") : wheelTithi.moon === "new" ? t("learn.aunsi") : bilingualText(lang, wheelTithi.ne, wheelTithi.en);
  const earthArc = earthOrbitDegFromLunarDay(lunarDay);
  const monthStart = Math.floor(lunarDay / SYNODIC_MONTH) * SYNODIC_MONTH;

  return (
    <div className={tmCardPadLg}>
      <ElongationDiagram
        E={E}
        lunarDay={lunarDay}
        earthPathMonths={pathMonths}
        onE={(v) => {
          setPlaying(false);
          setLunarDay(lunarDayFromElongation(v, monthStart));
        }}
      />
      <div className={edControls}>
        <div className={edReadout}>
          {animMonths > 1 && (
            <div className={edRo}>
              <span className={edRoK}>{t("learn.total_days_2_lunar_months")}</span>
              <span className={edRoV({ mono: true })}>
                {fmt(Math.round(lunarDay * 10) / 10)} / ~{fmt(Math.round(animSpan))}
              </span>
            </div>
          )}
          <div className={edRo}>
            <span className={edRoK}>
              {animMonths > 1
                ? t("learn.lunar_month_day")
                : t("learn.day_of_lunar_month")}
            </span>
            <span className={edRoV({ amber: animMonths > 1 && lunarMonthNum === 2 })}>
              {animMonths > 1
                ? `${fmt(lunarMonthNum)} · ${fmt(Math.round(dayInMonth * 10) / 10)} / ~${fmt(Math.round(SYNODIC_MONTH))}`
                : `${fmt(Math.round(lunarDay * 10) / 10)} / ~${fmt(Math.round(SYNODIC_MONTH))}`}
            </span>
          </div>
          <div className={edRo}>
            <span className={edRoK}>{t("learn.elongation")}</span>
            <span className={edRoV({ mono: true })}>{fmt(Math.round(E))}°</span>
          </div>
          <div className={edRo}>
            <span className={edRoK}>{t("learn.month_paksha")}</span>
            <span className={edRoV()}>{t("learn.ashadh")} {paksha}</span>
          </div>
          <div className={edRo}>
            <span className={edRoK}>{t("learn.tithi")}</span>
            <span className={edRoV({ amber: true })}>
              {tithiLabel} · {fmt(tno)}
            </span>
          </div>
          <div className={edRo}>
            <span className={edRoK}>{t("learn.illumination")}</span>
            <span className={edRoV({ mono: true })}>{fmt(illum)}%</span>
          </div>
          <div className={edRo}>
            <span className={edRoK}>{t("learn.earth_arc")}</span>
            <span className={edRoV({ mono: true })}>
              {fmt(Math.round(earthArc))}° / ~{fmt(Math.round(EARTH_ARC_SYNODIC * pathMonths))}°
            </span>
          </div>
        </div>
        <div className={edScrubWrap}>
          <button
            type="button"
            className={edPlayBtn}
            onClick={() => setPlaying((p) => !p)}
            title={playing ? t("learn.pause") : t("learn.play")}
            aria-label={playing ? t("learn.pause") : t("learn.play")}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <input
            className={edScrub}
            type="range"
            min={0}
            max={animSpan}
            step={0.05}
            value={lunarDay}
            style={{ "--fill": `${(lunarDay / animSpan) * 100}%` } as React.CSSProperties}
            onChange={(e) => {
              setPlaying(false);
              setLunarDay(+e.target.value);
            }}
          />
        </div>
        <div className={edPresets}>
          {PRESETS.map((p) => (
            <button
              key={p.ne}
              type="button"
              className={edPreset(Math.abs(lunarDay - p.day) < 0.8 || Math.abs(lunarDay - (p.day + SYNODIC_MONTH)) < 0.8)}
              onClick={() => {
                setPlaying(false);
                setLunarDay(p.day);
              }}
            >
              {bilingualText(lang, p.ne, p.en)}
            </button>
          ))}
          {animMonths > 1 && (
            <button
              type="button"
              className={edPreset(Math.abs(lunarDay - SYNODIC_MONTH) < 0.8)}
              onClick={() => {
                setPlaying(false);
                setLunarDay(SYNODIC_MONTH);
              }}
            >
              {t("learn.month_2_aaushi")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
