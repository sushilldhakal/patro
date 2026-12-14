/**
 * One verse of a document, shared by the website's and the app's
 * `components/documents/ShlokaCard.tsx`: whether it can play (its own clip or
 * a timestamp within the full recording), its kind (verse, closing line or
 * procedure note), citation, meaning, the word sounding now, and copy. Each
 * app draws the card and wires its own player.
 */
import { useMemo } from "react";
import { VERSE_DETAIL_KINDS, type Shloka, type VerseDetailKind } from "@vedic-patro/api-client";
import { bilingualText } from "@vedic-patro/domain/locale";
import { formatVedaCite } from "@vedic-patro/domain/learn/veda-cite";
import { svaraPieces } from "@vedic-patro/domain/learn/svara-marks";
import { activeTokenAt, buildWordTrack } from "@vedic-patro/domain/learn/word-tracking";
import { useLocale } from "@vedic-patro/i18n/react";

/** Closing lines ("iti ...", "dhyanam") are set apart from the verses. */
const CLOSING_PREFIX = "\u0907\u0924\u093f"; // copy-ok
const CLOSING_LABEL = "\u0927\u094d\u092f\u093e\u0928\u092e\u094d"; // copy-ok
/** Procedure text (tika / samagri lists) is instructions, not a mantra. */
const NOTE_LABEL = /^(\u091f\u0940\u0915\u093e|\u0938\u093e\u092e\u0917\u094d\u0930\u0940)/; // copy-ok
/** Strip trailing numbers from note labels — "टीका 1.1" → "टीका". */
const NOTE_NUMBER_SUFFIX = /\s*[\d\u0966-\u096F]+(?:[.\-][\d\u0966-\u096F]+)*\s*$/;
const COMMENTARY_TITLE = {
  ranganatha: "documents.commentary_ranganatha",
  pandey: "documents.commentary_pandey",
  kapileshwar: "documents.commentary_kapileshwar",
  mishra: "documents.commentary_mishra",
  padya: "documents.commentary_padya",
  shankara: "documents.commentary_shankara",
  ramatirtha: "documents.commentary_ramatirtha",
  shankarananda: "documents.commentary_shankarananda",
  narayana: "documents.commentary_narayana",
} as const;

/** A verse with no clip of its own plays from its timestamp in the document's full recording. */
/** A "what to do" note card (टीका / सामग्री), not a verse: it has no recording of its own. */
export function isNoteLabel(label: string): boolean {
  return NOTE_LABEL.test(label);
}

export function playsFromFullRecording(shloka: Shloka, hasFullRecording: boolean): boolean {
  return !shloka.audio_url && hasFullRecording && shloka.full_audio_start != null;
}

export function useShlokaCard({
  shloka,
  isActive,
  isPlaying,
  playsFromFull,
  progress,
  clip,
}: {
  shloka: Shloka;
  isActive: boolean;
  /** Whether sound is actually coming from this verse right now. */
  isPlaying: boolean;
  playsFromFull: boolean;
  /** 0..1 position inside the sounding verse. */
  progress: number;
  /** The verse's own clip position, when the app's player reports it separately. */
  clip?: { currentTime: number; duration: number };
}) {
  const { t, lang } = useLocale();
  const rawLabel = shloka.verse_label;
  const isNote = NOTE_LABEL.test(rawLabel);
  // Notes are "what to do" cards — never show a verse number on them.
  const label = isNote ? rawLabel.replace(NOTE_NUMBER_SUFFIX, "").trim() || rawLabel : rawLabel;

  // Estimated word timing; see domain/word-tracking.
  const wordTrack = useMemo(() => buildWordTrack(shloka.sanskrit), [shloka.sanskrit]);
  // From the full recording there is no per-clip time, only the verse's
  // progress between its start and end timestamps.
  const fraction = playsFromFull || !clip ? progress : clip.duration > 0 ? clip.currentTime / clip.duration : -1;

  return {
    canPlay: Boolean(shloka.audio_url) || playsFromFull,
    label,
    /** Anchor id — notes share the bare label, so pin uniqueness on the row id. */
    domId: isNote ? `shloka-note-${shloka.id}` : `shloka-${label.replace(/\s+/g, "-")}`,
    isClosing: rawLabel.startsWith(CLOSING_PREFIX) || rawLabel === CLOSING_LABEL,
    isNote,
    vedaCite: formatVedaCite(shloka.veda_cite, lang),
    tokens: wordTrack.tokens,
    /** Pitch digits above the Samaveda mantra. Empty for every other text. */
    svaraLine: svaraPieces(shloka.sanskrit_swara ?? ""),
    activeTokenIndex: isPlaying ? activeTokenAt(wordTrack, fraction) : -1,
    /** Transliteration is shown only in the English interface. */
    transliteration: lang !== "ne" && shloka.transliteration ? shloka.transliteration : null,
    progressPct: isActive ? Math.round(Math.min(1, Math.max(0, progress)) * 100) : 0,
    /** देवता, ऋषि, छन्द, स्वर — each a link to every mantra that shares it. Empty when not collected. */
    details: VERSE_DETAIL_KINDS.flatMap((kind): { kind: VerseDetailKind; label: string; value: string }[] => {
      const value = shloka[kind]?.trim();
      return value ? [{ kind, label: t(`documents.detail_${kind}`), value }] : [];
    }),
    meaning: bilingualText(lang, shloka.meaning_ne, shloka.meaning_en, ""),
    /** Each book's commentary, then the worked sum, each under its own heading. */
    sections: [
      ...(shloka.commentaries ?? []).flatMap((c) => {
        const body = bilingualText(lang, c.ne, c.en, "");
        const title = COMMENTARY_TITLE[c.key as keyof typeof COMMENTARY_TITLE];
        return body && title ? [{ key: c.key, title: t(title), body, working: false }] : [];
      }),
      ...(() => {
        const legacy = bilingualText(lang, shloka.commentary_ne, shloka.commentary_en, "");
        return legacy && !shloka.commentaries?.length ? [{ key: "ranganatha", title: t("documents.commentary_ranganatha"), body: legacy, working: false }] : [];
      })(),
      ...(() => {
        const body = bilingualText(lang, shloka.working_ne, shloka.working_en, "");
        return body ? [{ key: "working", title: t("documents.working"), body, working: true }] : [];
      })(),
    ],
    /** A worked example (BPHS), shown under the verse at all times like a Surya Siddhanta figure. */
    example: (() => {
      const c = shloka.commentaries?.find((x) => x.key === "example");
      const body = c ? bilingualText(lang, c.ne, c.en, "") : "";
      return body ? { title: t("documents.commentary_example"), body, chart: c?.chart ?? null } : null;
    })(),
    meaningIsNepali: lang === "ne",
    copy: {
      play: isPlaying ? t("documents.pause_verse") : t("documents.play_verse"),
      meaning: t("documents.meaning"),
      swaraLess: t("documents.swara_less"),
    },
  };
}
