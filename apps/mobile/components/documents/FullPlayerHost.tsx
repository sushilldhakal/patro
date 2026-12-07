import { useState } from "react";
import { Share } from "react-native";
import { useRouter } from "expo-router";
import { closeFullPlayer, useFullPlayerOpen, type PlaylistItem } from "@vedic-patro/features/documents";
import { FullPlayer, SavePlaylistSheet } from "@vedic-patro/ui/kit/player";
import { SeekSlider } from "@/components/documents/PlaybackBar";
import { useAuth } from "@/lib/auth/AuthContext";
import { useAudioEngine, useAudioSession } from "@/lib/documents/document-audio-session";
import { requestSignIn } from "@/lib/menu-request";
import { appPath } from "@/lib/routes";
import { useThemeColors } from "@/lib/theme-context";

/** The full player over every page, and its "Save to playlist" sheet. Mounted once at the root. */
export function FullPlayerHost() {
  const open = useFullPlayerOpen();
  const session = useAudioSession();
  const engine = useAudioEngine();
  const router = useRouter();
  const colors = useThemeColors();
  const { isAuthenticated } = useAuth();
  const [saving, setSaving] = useState<PlaylistItem | null>(null);

  const audio = engine && session && engine.key === session.key ? engine.audio : null;
  const { activeShloka } = audio ?? {};
  return (
    <>
      {audio && session ? (
        <FullPlayer
          open={open && audio.mode != null}
          onClose={closeFullPlayer}
          shlokas={session.shlokas}
          route={session.route}
          mode={audio.mode}
          hasFullRecording={audio.full.available}
          hasSuktaAudio={audio.hasSuktaAudio}
          suktaNumber={audio.suktaNumber}
          suktaLabel={audio.suktaLabel}
          documentTitle={session.documentTitle ?? session.chapterTitle ?? ""}
          chapterTitle={session.documentTitle ? session.chapterTitle : undefined}
          onStartFull={audio.startFull}
          onPlayThrough={audio.canPlayThrough ? audio.startPlayThrough : undefined}
          fullPlaying={audio.full.playing}
          fullCurrentTime={audio.full.currentTime}
          fullDuration={audio.full.duration}
          onToggleFull={audio.toggleFull}
          onSeekFull={audio.seekFull}
          activeShloka={audio.activeShloka}
          versePlaying={audio.verse.playing}
          verseCurrentTime={audio.verse.currentTime}
          verseDuration={audio.verse.duration}
          hasNext={audio.hasNext}
          hasPrev={audio.hasPrev}
          onToggleVerse={() => activeShloka && audio.toggleVerse(activeShloka.id)}
          onNext={audio.nextVerse}
          onPrev={audio.prevVerse}
          hasPrevFull={audio.hasPrevFull}
          hasNextFull={audio.hasNextFull}
          onPrevFull={audio.prevFull}
          onNextFull={audio.nextFull}
          onPlayShloka={(id) => {
            const s = session.shlokas.find((x) => x.id === id);
            if (s?.audio_url) audio.playVerse(id);
            else audio.playFullAt(id);
          }}
          onShare={({ text, url }) => void Share.share({ message: `${text}\n\n${url}` }).catch(() => {})}
          onSave={(item) => {
            closeFullPlayer();
            setSaving(item);
          }}
          onOpenText={() => {
            closeFullPlayer();
            router.push(appPath(session.route));
          }}
          renderSeek={(args) => <SeekSlider {...args} track={colors.border} />}
        />
      ) : null}
      <SavePlaylistSheet
        item={saving}
        onClose={() => setSaving(null)}
        signedIn={isAuthenticated}
        onSignIn={() => {
          setSaving(null);
          requestSignIn();
        }}
      />
    </>
  );
}
