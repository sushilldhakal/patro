/**
 * The app's half of the guided-chapter clock: an expo-audio player for the
 * narration and `AppState` for "the app was backgrounded". The clock itself is
 * shared with the website — see `@vedic-patro/features/learn` `useChapterTrack`.
 *
 * Only the Day chapters have recordings so far (web's `public/learn/audio`);
 * every other chapter, and any recording that fails to load or start, takes
 * the timer path.
 */

import { AppState } from "react-native";
import { createAudioPlayer, type AudioPlayer, type AudioStatus } from "expo-audio";
import { LEGAL_SITE } from "@vedic-patro/domain/identity/legal-copy";
import type { ChapterTrack } from "@vedic-patro/domain/learn/chapter-tracks";
import {
  useChapterTrack as useSharedChapterTrack,
  type ChapterAudio,
  type ChapterTrackPlatform,
  type DayChapterPlayer,
} from "@vedic-patro/features/learn";

export { chapterDurationMs, type DayChapterPlayer } from "@vedic-patro/features/learn";

/*
 * Under plain `tsc` this project's `moduleSuffixes` (".web" first) resolves
 * expo-audio's *web* AudioPlayer type even for this native-only file, and that
 * variant doesn't reflect the EventEmitter surface (`addListener`) the real
 * native player has. Casting here is the same narrow, contained workaround
 * D1Chart.tsx uses for the equivalent react-native-svg issue.
 */
function audioPlayerEvents(player: AudioPlayer): {
  addListener: (event: "playbackStatusUpdate", listener: (status: AudioStatus) => void) => { remove: () => void };
} {
  return player;
}

/* A recording that hasn't loaded (or started moving) by then is treated as
   missing, so the chapter runs on its own timer instead of freezing at 00:00. */
const LOAD_TIMEOUT_MS = 8000;
const START_TIMEOUT_MS = 4000;

function createAudio(): ChapterAudio {
  const player = createAudioPlayer(null, { updateInterval: 100 });
  let events: Parameters<ChapterAudio["subscribe"]>[0] | null = null;
  let loading: ReturnType<typeof setTimeout> | null = null;
  let ready = false;
  const clearLoading = () => {
    if (loading) clearTimeout(loading);
    loading = null;
  };
  return {
    load: (src) => {
      clearLoading();
      ready = false;
      if (!src) return;
      player.replace(src);
      /* Ready is reported from `playbackStatusUpdate` once `isLoaded` — not here,
         where AVPlayer has only been handed a URL. */
      loading = setTimeout(() => {
        loading = null;
        if (!ready) events?.onError();
      }, LOAD_TIMEOUT_MS);
    },
    play: (from) => {
      void player.seekTo(from);
      player.play();
      /* Reject (→ timer fallback) if the position never moves. */
      return new Promise<void>((resolve, reject) => {
        const startedAt = player.currentTime;
        const deadline = Date.now() + START_TIMEOUT_MS;
        const check = () => {
          if (player.playing && player.currentTime !== startedAt) return resolve();
          if (Date.now() > deadline) {
            player.pause();
            return reject(new Error("narration did not start"));
          }
          setTimeout(check, 200);
        };
        check();
      });
    },
    pause: () => player.pause(),
    seek: (s) => {
      void player.seekTo(s);
    },
    /* Polled every frame once loaded; `playbackStatusUpdate` alone is ~10Hz. */
    currentTime: () => (player.isLoaded ? player.currentTime : null),
    setVolume: (v) => {
      player.volume = v;
    },
    subscribe: (next) => {
      events = next;
      const sub = audioPlayerEvents(player).addListener("playbackStatusUpdate", (status: AudioStatus) => {
        if (status.isLoaded && !ready) {
          ready = true;
          clearLoading();
          next.onReady();
        }
        next.onTime(status.currentTime);
        if (status.didJustFinish) next.onEnded();
      });
      return () => {
        events = null;
        clearLoading();
        sub.remove();
      };
    },
    dispose: () => {
      clearLoading();
      player.remove();
    },
  };
}

const APP_PLATFORM: ChapterTrackPlatform = {
  createAudio,
  audioRoot: `${LEGAL_SITE}/learn/audio`,
  onBackground: (onHide) => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active") onHide();
    });
    return () => sub.remove();
  },
};

export function useChapterTrack(track: ChapterTrack | null): DayChapterPlayer | null {
  return useSharedChapterTrack(track, APP_PLATFORM);
}
