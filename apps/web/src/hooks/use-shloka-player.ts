import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioCoversAll, isNoteLabel } from "@vedic-patro/features/documents";
import type { Shloka } from "@/lib/documents-api";
import { ShlokaElementEngine } from "@/lib/shloka-element-engine";

/**
 * Verse clips play through an `<audio>` element. The gapless Web Audio engine
 * has to `fetch` the file, and the Rigveda bucket does not send CORS headers,
 * so that fetch fails and a verse tap would never sound. A sukta file is a
 * separate `<audio>` and is what the floating bar plays.
 */
function verseEngine(callbacks: ConstructorParameters<typeof ShlokaElementEngine>[0]) {
  return new ShlokaElementEngine(callbacks);
}

export interface ShlokaPlayerState {
  activeId: number | null;
  playing: boolean;
  /** 0..1 progress of the active verse's audio, for a slim progress bar. */
  progress: number;
  /** Active verse's elapsed time, seconds. */
  currentTime: number;
  /** Active verse's total duration, seconds (0 until decoding completes). */
  duration: number;
  /** Verses whose meaning accordion is currently expanded. Several may be open at once. */
  openMeaningIds: ReadonlySet<number>;
  registerItemRef: (id: number, el: HTMLElement | null) => void;
  play: (id: number) => void;
  pause: () => void;
  /** Pause and drop the highlighted verse, so a sukta recording can take the bar. */
  stop: () => void;
  toggle: (id: number) => void;
  next: () => void;
  prev: () => void;
  /** Seek the active verse's audio to a given time, in seconds. */
  seek: (time: number) => void;
  toggleMeaning: (id: number) => void;
  hasNext: boolean;
  hasPrev: boolean;
  /** Every verse has a recording, so a start button can play straight through. */
  coversAll: boolean;
  /**
   * Override which verse reads as active/playing — for a different playback
   * source (the whole-document recording) to drive this engine's highlight
   * and auto-scroll without actually starting this engine's own audio. Pass
   * `null` to hand display back to whatever this engine is really doing.
   * Calling `play()` also clears it, since the user asking for a specific
   * verse's own clip means this engine should genuinely take over.
   */
  setDisplayOverride: (override: { id: number; progress: number } | null) => void;
  /** Verses whose recording is missing from storage; their play button should go. */
  missingIds: ReadonlySet<number>;
}

/**
 * Drives sample-accurate gapless playback across a whole document's verses
 * via {@link ShlokaAudioEngine} (Web Audio scheduling — see that file for why
 * `<audio>` elements can't do this).
 *
 * Clicking a verse's play button starts its audio, highlights it, and scrolls
 * it to the middle of the screen; when that clip ends playback moves to the
 * next verse automatically — unless the listener has that same verse's
 * meaning accordion open, in which case it just stops (they're reading, not
 * listening straight through). Opening a meaning panel never requires or
 * starts audio — {@link toggleMeaning} is independent of play state, and
 * several verses' meanings may be open at once.
 */
/** Missing recordings in a row that are skipped before the player stops instead. */
const MAX_SKIPS = 3;

/** The file is not there or not audio: the element's MEDIA_ERR_SRC_NOT_SUPPORTED, or play()'s NotSupportedError. */
function isMissingSource(error: unknown): boolean {
  // Chrome reports a fetch that failed offline as an unsupported source too.
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  if (typeof MediaError !== "undefined" && error instanceof MediaError) return error.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED;
  return error instanceof DOMException && error.name === "NotSupportedError";
}

export function useShlokaPlayer(
  shlokas: Shloka[],
  /** Return true when a missing verse clip was handled another way (Rigveda plays that sukta). */
  onClipMissing?: (id: number) => boolean,
  /** False while later pages of the chapter are not loaded yet, so a partial list is not "every verse". */
  complete = true,
): ShlokaPlayerState {
  const itemRefs = useRef(new Map<number, HTMLElement>());
  // "engine*" is what this hook's own ShlokaAudioEngine is actually doing;
  // the publicly returned activeId/playing/progress below fold in
  // `displayOverride` on top of these, so a different playback source can
  // drive highlighting without this engine believing it's playing anything.
  const [engineActiveId, setEngineActiveId] = useState<number | null>(null);
  const [enginePlaying, setEnginePlaying] = useState(false);
  const [engineProgress, setEngineProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [openMeaningIds, setOpenMeaningIds] = useState<ReadonlySet<number>>(() => new Set());
  const [displayOverride, setDisplayOverride] = useState<{ id: number; progress: number } | null>(
    null,
  );

  /** Verses whose recording failed to load (never uploaded); skipped from then on. */
  const [missingIds, setMissingIds] = useState<ReadonlySet<number>>(() => new Set());

  const order = useMemo(() => shlokas.map((s) => s.id), [shlokas]);
  /* Every verse recorded: playback runs straight through. With recordings for a few verses only it
     stops where the recordings stop, instead of jumping (and scrolling) far ahead to the next one. */
  const coversAll = useMemo(() => complete && audioCoversAll(shlokas), [shlokas, complete]);
  /** The verse right after `id` in reading order (note cards skipped), or -1. */
  const neighbourIndex = useCallback(
    (id: number | null, delta: 1 | -1) => {
      const at = id == null ? -1 : order.indexOf(id);
      if (at < 0) return -1;
      for (let i = at + delta; i >= 0 && i < shlokas.length; i += delta) {
        if (!isNoteLabel(shlokas[i]!.verse_label)) return i;
      }
      return -1;
    },
    [order, shlokas],
  );
  const indexOf = useCallback((id: number | null) => (id == null ? -1 : order.indexOf(id)), [order]);

  // Constructed exactly once (useState's lazy initializer form), not per
  // render — the engine owns imperative Web Audio state that has no business
  // being recreated on a re-render. Its callbacks are placeholders here and
  // get their real (always-current) closures wired up by the effect below —
  // `play()`/`pause()` etc. are only ever called from post-mount user
  // interactions, never synchronously during this initializer.
  const onClipMissingRef = useRef(onClipMissing);
  useEffect(() => {
    onClipMissingRef.current = onClipMissing;
  });

  /** Missing clips skipped in a row since something last played (a run of them stops the player). */
  const skippedRef = useRef(0);
  const [engine] = useState(() => verseEngine({
    onActiveChange: () => {},
    onPlayingChange: () => {},
    onTime: () => {},
    shouldHoldAtEnd: () => false,
  }));

  useEffect(() => {
    engine.setCallbacks({
      onActiveChange: setEngineActiveId,
      onPlayingChange: (playing) => {
        if (playing) skippedRef.current = 0;
        setEnginePlaying(playing);
      },
      onTime: (t, d) => {
        setCurrentTime(t);
        setDuration(d);
        setEngineProgress(d > 0 ? t / d : 0);
      },
      shouldHoldAtEnd: (id) => {
        if (openMeaningIds.has(id)) return true;
        if (coversAll) return false;
        // Stop at a gap: the very next verse has no recording.
        const n = neighbourIndex(id, 1);
        const next = n >= 0 ? shlokas[n] : undefined;
        return !next?.audio_url || missingIds.has(next.id);
      },
      onError: (id, error) => {
        /* Only a file that is not there (the element cannot use the source) counts as missing.
           Offline, a blocked autoplay or a load cut short by the next one just stops: treating
           those as missing marked every verse of the chapter and dropped all their buttons. */
        if (!isMissingSource(error)) return;
        // The element's error event and play()'s rejection report the same miss once each.
        if (missingIds.has(id) || skippedRef.current >= MAX_SKIPS) return;
        skippedRef.current += 1;
        /* A recording that was never uploaded: mark it, drop its button, and go on to the
           next verse that has one rather than stopping dead on a silent play button.
           Rigveda hands the miss to the sukta file instead of skipping ahead. */
        setMissingIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
        if (onClipMissingRef.current?.(id)) return;
        const i = shlokas.findIndex((s) => s.id === id);
        const next = shlokas.slice(i + 1).find((s) => s.audio_url && !missingIds.has(s.id));
        if (next) engine.play(next.id);
      },
    });
  }, [engine, openMeaningIds, shlokas, missingIds, coversAll, neighbourIndex]);

  useEffect(() => {
    engine.setTracks(
      shlokas.map((s) => ({
        id: s.id,
        audioUrl: missingIds.has(s.id) ? null : (s.audio_url ?? null),
        title: s.verse_label,
      })),
    );
  }, [engine, shlokas, missingIds]);

  useEffect(() => {
    return () => engine.dispose();
  }, [engine]);

  const registerItemRef = useCallback((id: number, el: HTMLElement | null) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  }, []);

  const play = useCallback(
    (id: number) => {
      setDisplayOverride(null);
      engine.play(id);
    },
    [engine],
  );

  const pause = useCallback(() => {
    engine.pause();
  }, [engine]);

  const stop = useCallback(() => {
    engine.pause();
    setEngineActiveId(null);
    setEnginePlaying(false);
    setDisplayOverride(null);
    setCurrentTime(0);
    setDuration(0);
    setEngineProgress(0);
  }, [engine]);

  const toggle = useCallback(
    (id: number) => {
      // Checked against the engine's own state, not the (possibly
      // overridden) displayed one — a click always means "really play/pause
      // this verse's own clip," regardless of what's shown as active while
      // the full-recording player is driving the display.
      if (id === engineActiveId && enginePlaying) pause();
      else play(id);
    },
    [engineActiveId, enginePlaying, play, pause],
  );

  const advance = useCallback(
    (delta: 1 | -1) => {
      // With gaps in the recordings, only to the neighbouring verse.
      if (!coversAll) {
        const n = neighbourIndex(engineActiveId, delta);
        const s = n >= 0 ? shlokas[n] : undefined;
        if (s?.audio_url && !missingIds.has(s.id)) play(s.id);
        return;
      }
      // Skip verses with no recording, as the engines do when a clip ends.
      for (let i = indexOf(engineActiveId) + delta; i >= 0 && i < shlokas.length; i += delta) {
        const s = shlokas[i]!;
        if (s.audio_url && !missingIds.has(s.id)) {
          play(s.id);
          return;
        }
      }
    },
    [engineActiveId, indexOf, shlokas, missingIds, play, coversAll, neighbourIndex],
  );

  const next = useCallback(() => advance(1), [advance]);
  const prev = useCallback(() => advance(-1), [advance]);

  const seek = useCallback(
    (time: number) => {
      engine.seek(time);
    },
    [engine],
  );

  const toggleMeaning = useCallback((id: number) => {
    setOpenMeaningIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Whatever is shown as active/playing/progressing — the engine's own state,
  // unless a different playback source has claimed display via `setDisplayOverride`.
  const activeId = displayOverride ? displayOverride.id : engineActiveId;
  const playing = displayOverride ? true : enginePlaying;
  const progress = displayOverride ? displayOverride.progress : engineProgress;

  useEffect(() => {
    if (activeId == null) return;
    itemRefs.current.get(activeId)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeId]);

  const activeIndex = indexOf(engineActiveId);

  const hasRecordedNeighbour = (delta: 1 | -1) => {
    const n = neighbourIndex(engineActiveId, delta);
    const s = n >= 0 ? shlokas[n] : undefined;
    return Boolean(s?.audio_url) && !missingIds.has(s!.id);
  };

  return {
    activeId,
    playing,
    progress,
    currentTime,
    duration,
    openMeaningIds,
    registerItemRef,
    play,
    pause,
    stop,
    toggle,
    next,
    prev,
    seek,
    toggleMeaning,
    hasNext: coversAll ? activeIndex >= 0 && activeIndex < order.length - 1 : hasRecordedNeighbour(1),
    hasPrev: coversAll ? activeIndex > 0 : hasRecordedNeighbour(-1),
    coversAll,
    setDisplayOverride,
    missingIds,
  };
}
