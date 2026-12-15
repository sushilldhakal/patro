/**
 * The asides a running chapter can raise over its scene — a Learn diagram
 * panel, a still picture with its caption, and a one-line tip. Both apps draw
 * them from `@vedic-patro/ui/kit/learn` (`ChapterOverlay`, `ChapterStill`,
 * `ChapterTip`). The app's overlay file only binds the id to its diagram registry.
 */

import { useEffect, useState } from "react";
import { useLocale } from "@vedic-patro/i18n/react";
import { CHAPTER_CAPTIONS } from "@vedic-patro/domain/learn/chapter-captions";
import { moonLitPath, moonPhaseAt } from "@vedic-patro/domain/learn/tour-kit";
import { TITHI_NAMES, TITHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";

/** How long a chapter tip stays up before it retires itself. */
export const CHAPTER_TIP_MS = 6000;

/** The diagram panel: only its close button carries copy. */
export function useChapterOverlay() {
  const { t } = useLocale();
  return { closeLabel: t("common.close") };
}

/**
 * A still picture. Mount the component with `key={src}`: the "did it load"
 * flag has to start false again for each new picture, and a fresh mount is how
 * that is said without an effect that resets state on a prop change — one
 * missing file would otherwise suppress every still after it.
 */
export function useChapterStill(src: string, captionKey: string | undefined) {
  const { t } = useLocale();
  const [broken, setBroken] = useState(false);
  return {
    /** Missing files draw nothing rather than an alt-text box. */
    visible: Boolean(src) && !broken,
    caption: captionKey ? t(captionKey) : "",
    closeLabel: t("common.close"),
    onError: () => setBroken(true),
  };
}

/**
 * The chapter's own hint. Mount the component with `key={tipKey}`.
 *
 * It retires itself after a few seconds rather than waiting for the next
 * keyframe to clear it: a tip is an aside, and one that sits there for the rest
 * of a chapter reads as a warning instead. The key re-arms the timer.
 */
export function useChapterTip(tipKey: string): string | null {
  const { t } = useLocale();
  const [done, setDone] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setDone(true), CHAPTER_TIP_MS);
    return () => clearTimeout(id);
  }, []);

  return !tipKey || done ? null : t(tipKey);
}

/** The chapter's on-screen line (`typed`), in the reader's language, or null. */
export function useChapterTyped(typedKey: string): string | null {
  const { t } = useLocale();
  return typedKey ? t(typedKey) : null;
}

/** The narration line a chapter is showing now, in the reader's language. */
export function useChapterCaption(captionKey: string): string {
  const { lang } = useLocale();
  const line = CHAPTER_CAPTIONS[captionKey];
  return line ? (lang === "en" ? line.en : line.ne) : "";
}

/**
 * The Moon as the Earth sees it, for a phase from `moonPhaseAt`: the lit
 * shape, the tithi running, and which paksha it belongs to.
 */
export function useMoonPhaseHud(phase: number) {
  const { t, lang } = useLocale();
  const tithi = Math.min(29, Math.floor(phase * 30)); // 0..29
  const shukla = tithi < 15;
  const inPaksha = tithi % 15;
  const name =
    !shukla && inPaksha === 14
      ? t("learn.amavasya")
      : ((lang === "en" ? TITHI_NAMES : TITHI_NAMES_NE)[inPaksha] ?? "");
  return {
    litPath: moonLitPath(phase, 28, 24),
    shukla,
    pakshaLabel: t(shukla ? "learn.diagrams.paksha_shukla" : "learn.diagrams.paksha_krishna"),
    shuklaShort: t("learn.shukla"),
    krishnaShort: t("learn.krishna"),
    tithiLabel: name,
    /** Marker position along the month bar, 0..1. */
    phase,
  };
}

/**
 * The Moon's phase, read off the sim clock every frame.
 *
 * The scene's sampled snapshot arrives only every twelfth frame, so on a slow
 * device the panel fell seconds behind the Moon it describes. Re-renders only
 * when the phase has moved a visible amount.
 */
export function useLiveMoonPhase(clock: { current: { day: number } }, daysPerYear: number): number {
  const [phase, setPhase] = useState(() => moonPhaseAt(clock.current.day / daysPerYear));
  useEffect(() => {
    let id = 0;
    const tick = () => {
      const next = moonPhaseAt(clock.current.day / daysPerYear);
      setPhase((prev) => (Math.abs(prev - next) > 0.002 ? next : prev));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [clock, daysPerYear]);
  return phase;
}
