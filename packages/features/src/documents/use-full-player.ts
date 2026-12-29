/**
 * The full player (the mini bar pulled up), shared by the app and the website: which verse is
 * sounding, the verses after it ("Up next"), the Shloka panel's verses, what Share sends and what
 * Save puts in a playlist. Each app binds its own audio engine and draws it with the kit's FullPlayer.
 */
import { useSyncExternalStore } from "react";
import type { Shloka } from "@vedic-patro/api-client";
import { bilingualText } from "@vedic-patro/domain/locale";
import { useLocale } from "@vedic-patro/i18n/react";
import { playlistItemFromRoute, type PlaylistItem } from "./playlists";
import { shlokaAnchor } from "./use-document-jump-form";

const SITE = "https://www.vedicpatro.com";
/** How many verses "Up next" lists. */
const UP_NEXT = 8;

/** Whether the full player is up: the mini bar (or a page's own bar) opens it, a drag down closes it. */
let open = false;
const openListeners = new Set<() => void>();
const setOpen = (next: boolean) => {
  open = next;
  openListeners.forEach((l) => l());
};
export const openFullPlayer = () => setOpen(true);
export const closeFullPlayer = () => setOpen(false);
const subscribeOpen = (l: () => void) => {
  openListeners.add(l);
  return () => {
    openListeners.delete(l);
  };
};
const getOpen = () => open;
export const useFullPlayerOpen = () => useSyncExternalStore(subscribeOpen, getOpen, () => false);

export type FullPlayerVerse = { id: number; label: string; sanskrit: string; meaning: string; canPlay: boolean };

/** The verse a whole-chapter recording is on, from the verses' measured starts. */
export function verseAtTime(shlokas: Shloka[], seconds: number): Shloka | null {
  let at: Shloka | null = null;
  for (const s of shlokas) {
    if (s.full_audio_start == null) continue;
    if (s.full_audio_start > seconds) break;
    at = s;
  }
  return at;
}

export function useFullPlayer({
  shlokas,
  activeShloka,
  mode,
  fullCurrentTime,
  hasFullRecording,
  suktaNumber,
  documentTitle,
  chapterTitle,
  route,
}: {
  /** The session's verses (the page that started the recording). */
  shlokas: Shloka[];
  activeShloka: Shloka | null;
  mode: "full" | "verse" | null;
  fullCurrentTime: number;
  /** One recording for the whole chapter, with each verse's start inside it. */
  hasFullRecording: boolean;
  /** Rigveda: the sukta file sounding now. */
  suktaNumber?: number | null;
  documentTitle?: string;
  chapterTitle?: string;
  /** The page the recording belongs to, `/documents/<slug>[/<chapter>]`. */
  route: string;
}) {
  const { t, lang, digits } = useLocale();
  const localLabel = (label: string) => label.replace(/\d/g, (d) => digits(Number(d)));

  // Verse by verse: the verse playing. Whole chapter: where the recording is. A sukta file: none
  // (its verses carry no times), so the panel lists that sukta's verses.
  const current = activeShloka ?? (mode === "full" && hasFullRecording ? verseAtTime(shlokas, fullCurrentTime) : null);
  const at = current ? shlokas.findIndex((s) => s.id === current.id) : -1;
  const pool = at < 0 && suktaNumber != null ? shlokas.filter((s) => s.sukta_number === suktaNumber) : shlokas;
  const upcoming = at >= 0 ? shlokas.slice(at + 1, at + 1 + UP_NEXT) : pool.slice(0, UP_NEXT);

  const view = (s: Shloka): FullPlayerVerse => ({
    id: s.id,
    label: localLabel(s.verse_label),
    sanskrit: s.sanskrit,
    meaning: bilingualText(lang, s.meaning_ne, s.meaning_en, ""),
    canPlay: Boolean(s.audio_url) || (hasFullRecording && s.full_audio_start != null),
  });

  const title = documentTitle ?? chapterTitle ?? "";
  const subtitle = current ? localLabel(current.verse_label) : documentTitle ? (chapterTitle ?? "") : "";
  const chapterName = [documentTitle, chapterTitle].filter(Boolean).join(" · ");
  const verseOnly = mode === "verse" && current;
  const item: PlaylistItem | null = playlistItemFromRoute(
    route,
    verseOnly ? `${chapterName} ${localLabel(current.verse_label)}`.trim() : chapterName || title,
    verseOnly ? current.verse_label : undefined,
  );

  const url = `${SITE}${route}${current ? `#${shlokaAnchor(current.verse_label)}` : ""}`;
  const meaning = current ? bilingualText(lang, current.meaning_ne, current.meaning_en, "") : "";
  const shareText = current
    ? [`${chapterName} ${localLabel(current.verse_label)}`.trim(), current.sanskrit, meaning].filter(Boolean).join("\n\n")
    : chapterName || title;

  return {
    title,
    subtitle,
    current: current ? view(current) : null,
    upcoming: upcoming.map(view),
    /** The Shloka panel's list: every verse of the page (a sukta file: that sukta's), the one sounding marked. */
    verses: (at >= 0 ? shlokas : pool).map(view),
    /** What Save adds: this verse while verses play one by one, else the whole chapter. */
    item,
    share: { text: shareText, url },
    copy: {
      collapse: t("documents.player_collapse"),
      shloka: t("documents.player_shloka"),
      upNext: t("documents.player_up_next"),
      share: t("documents.player_share"),
      save: t("documents.player_save"),
      openText: t("documents.open_player"),
      noVerse: t("documents.player_no_verse"),
      playVerse: t("documents.play_verse"),
      meaning: t("documents.meaning"),
    },
  };
}
