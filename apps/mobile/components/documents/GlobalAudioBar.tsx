import { usePathname } from "expo-router";
import { haptics } from "@vedic-patro/ui/motion";
import { PlaybackBar } from "@/components/documents/PlaybackBar";
import { closeDocumentAudio, useAudioEngine, useAudioSession } from "@/lib/documents/document-audio-session";
import { useLocale } from "@/lib/i18n";

/**
 * The mini player: a document's recording keeps playing on every other page. It is the same bar the
 * document page shows — play / pause, the seek slider (or previous / next for verses) — plus an X to
 * stop it, and its title opens the full player (FullPlayerHost). Hidden on the page the recording belongs to (that page
 * shows its own bar) and once the player is closed.
 */
export function GlobalAudioBar() {
  const session = useAudioSession();
  const engine = useAudioEngine();
  const pathname = usePathname();
  const { t } = useLocale();

  const audio = engine && session && engine.key === session.key ? engine.audio : null;
  // A playlist queue has no page of its own showing a bar, so its bar shows everywhere, the Playlists page too.
  if (!audio || !session || audio.mode == null || (pathname === session.route && !session.key.startsWith("queue:"))) return null;

  return (
    <PlaybackBar
      audio={audio}
      documentTitle={session.documentTitle ?? session.chapterTitle ?? ""}
      chapterTitle={session.documentTitle ? session.chapterTitle : undefined}
      close={{
        label: t("documents.close_player"),
        onPress: () => {
          haptics.tick();
          closeDocumentAudio();
        },
      }}
    />
  );
}
