import { useState } from "react";
import { useRouter } from "expo-router";
import { playPlaylistItem, usePlaylists, type PlaylistItem } from "@vedic-patro/features/documents";
import { PlaylistsView, type PlaylistRepeat } from "@vedic-patro/ui/kit/player";
import { MarketListPage } from "@/components/market/MarketListPage";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n";
import { requestSignIn } from "@/lib/menu-request";
import { appPath } from "@/lib/routes";
import { fetchDocumentChapter, fetchDocumentChapterPage, fetchDocumentDetail, flattenShlokas, type Shloka } from "@/lib/documents/api";
import { playQueue, useAudioEngine, useAudioSession } from "@/lib/documents/document-audio-session";

/** The queue the player is on: its session key, which list, and the playlist item behind each verse id. */
let queue: { key: string; playlistId: string; itemOf: Map<number, number> } | null = null;

/** The verses one playlist item stands for: that verse, or the whole chapter (or document). */
async function versesFor(item: PlaylistItem): Promise<Shloka[]> {
  if (item.chapter != null) {
    if (item.verse) {
      const page = await fetchDocumentChapterPage(item.slug, item.chapter, { verse: item.verse, limit: 5 });
      return [...page.verses, ...(page.chapter.shlokas ?? [])].filter((s) => s.verse_label === item.verse).slice(0, 1);
    }
    return (await fetchDocumentChapter(item.slug, item.chapter)).chapter.shlokas;
  }
  const all = flattenShlokas(await fetchDocumentDetail(item.slug));
  return item.verse ? all.filter((s) => s.verse_label === item.verse).slice(0, 1) : all;
}

/** The reader's recitation playlists: a row plays the list from there, in place, and it keeps going. */
export default function PlaylistsScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { lists } = usePlaylists();
  const session = useAudioSession();
  const audio = useAudioEngine()?.audio;
  const [repeat, setRepeat] = useState<PlaylistRepeat>("none");

  const ours = queue != null && session?.key === queue.key && audio ? queue : null;
  const activeId = ours ? audio!.activeShloka?.id : undefined;
  // While its queue plays, the player's repeat wins (the full player can change it too).
  const shownRepeat: PlaylistRepeat = ours ? audio!.repeat : repeat;
  const now = ours ? { playlistId: ours.playlistId, index: activeId != null ? (ours.itemOf.get(activeId) ?? null) : null, playing: audio!.activePlaying } : null;

  const play = async (playlistId: string, from: number) => {
    const list = lists?.find((p) => p.id === playlistId);
    if (!list) return;
    const parts = await Promise.all(list.items.map((item) => versesFor(item).catch(() => [] as Shloka[])));
    // Only verses with a clip of their own can queue; one verse twice plays once (the queue is keyed by verse id).
    const verses: Shloka[] = [];
    const itemOf = new Map<number, number>();
    parts.forEach((part, i) =>
      part.forEach((s) => {
        if (!s.audio_url || itemOf.has(s.id)) return;
        itemOf.set(s.id, i);
        verses.push(s);
      }),
    );
    const start = verses.find((s) => (itemOf.get(s.id) ?? -1) >= from);
    if (!start) {
      // Nothing recorded verse by verse here: open the item's page, which plays its full recording.
      const item = list.items[from];
      if (!item) return;
      const { path, verse } = playPlaylistItem(item);
      router.push(appPath(verse ? `${path}?verse=${encodeURIComponent(verse)}` : path));
      return;
    }
    const key = playQueue({ route: "/playlists", shlokas: verses, fullAudioUrl: null, documentTitle: list.name, complete: true }, (a) => {
      a.setRepeat(repeat);
      a.playVerse(start.id);
    });
    queue = { key, playlistId, itemOf };
  };

  return (
    <MarketListPage title={t("playlists.title")}>
      <PlaylistsView
        signedIn={isAuthenticated}
        onSignIn={requestSignIn}
        onPlay={(_item, index, playlistId) => void play(playlistId, index)}
        onPlayAll={(playlistId) => void play(playlistId, 0)}
        now={now}
        onToggle={() => activeId != null && audio?.toggleVerse(activeId)}
        repeat={shownRepeat}
        onRepeat={() => {
          const next: PlaylistRepeat = shownRepeat === "none" ? "all" : shownRepeat === "all" ? "single" : "none";
          setRepeat(next);
          if (ours) audio?.setRepeat(next);
        }}
      />
    </MarketListPage>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
