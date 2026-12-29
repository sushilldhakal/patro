/**
 * Sample-accurate gapless playback across a document's verses.
 *
 * HTML5 `<audio>` elements — even fully preloaded — pay a small but audible
 * handoff cost (tens to hundreds of ms) whenever playback switches from one
 * element to another; that's a browser-level limitation of the element, not
 * something preloading can remove. The only way to get an actually seamless
 * transition is to decode both clips to raw PCM ahead of time and schedule
 * the next one to start on the Web Audio hardware clock at the exact sample
 * where the current one ends — scheduling that the audio rendering thread
 * honors regardless of any jitter on the JS main thread.
 *
 * Requires the audio host to allow cross-origin `fetch()` (CORS) — decoding
 * needs the raw bytes, unlike `<audio src>` playback which doesn't.
 */

export interface ShlokaAudioTrack {
  id: number;
  audioUrl: string | null;
  /** Lock-screen title (verse label) — used by the `<audio>` engine only. */
  title?: string;
}

export interface ShlokaEngineCallbacks {
  onActiveChange: (id: number | null) => void;
  onPlayingChange: (playing: boolean) => void;
  onTime: (currentTime: number, duration: number) => void;
  /** True if the given verse's meaning panel is open — holds instead of auto-advancing. */
  shouldHoldAtEnd: (id: number) => boolean;
  onError?: (id: number, error: unknown) => void;
}
