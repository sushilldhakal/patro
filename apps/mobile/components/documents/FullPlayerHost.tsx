import { useState } from "react";
import { Share } from "react-native";
import { useRouter } from "expo-router";
import { closeFullPlayer, useFullPlayerOpen, type PlaylistItem } from "@vedic-patro/features/documents";
import { FullPlayer, PlayerShell, SavePlaylistSheet } from "@vedic-patro/ui/kit/player";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SeekSlider } from "@/components/documents/PlaybackBar";
import { useAuth } from "@/lib/auth/AuthContext";
import { useAudioEngine, useAudioSession } from "@/lib/documents/document-audio-session";
import { requestSignInAfterSheet } from "@/lib/menu-request";
import { appPath } from "@/lib/routes";
import { useThemeColors } from "@/lib/theme-context";

/** The full player over every page, and its "Save to playlist" sheet. Mounted once at the root. */
export function FullPlayerHost() {
  const open = useFullPlayerOpen();
  const session = useAudioSession();
  const engine = useAudioEngine();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const [saving, setSaving] = useState<PlaylistItem | null>(null);

  const audio = engine && session && engine.key === session.key ? engine.audio : null;
  const { activeShloka } = audio ?? {};
  return (
    <>
      {audio && session ? (
        <PlayerShell open={open && audio.mode != null} onClose={closeFullPlayer} insetTop={insets.top} insetBottom={insets.bottom}>
          {(slots) => (
            <FullPlayer
              slots={slots}
              onCollapse={closeFullPlayer}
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
              repeat={audio.repeat}
              onRepeat={() => audio.setRepeat(audio.repeat === "none" ? "all" : audio.repeat === "all" ? "single" : "none")}
              onPlayShloka={(id) => {
                const s = session.shlokas.find((x) => x.id === id);
                if (s?.audio_url) audio.playVerse(id);
                else audio.playFullAt(id);
              }}
              // The system's share sheet (it has Copy too). The player is a plain view, not a modal, so iOS can show it on top.
              onShare={({ text, url }) => void Share.share({ message: `${text}\n\n${url}` }).catch(() => {})}
              onSave={setSaving}
              onOpenText={() => {
                closeFullPlayer();
                router.push(appPath(session.route));
              }}
              renderSeek={(args) => <SeekSlider {...args} track={colors.border} thumb={colors.foreground} />}
            />
          )}
        </PlayerShell>
      ) : null}
      <SavePlaylistSheet
        item={saving}
        onClose={() => setSaving(null)}
        signedIn={isAuthenticated}
        onSignIn={() => {
          setSaving(null);
          requestSignInAfterSheet();
        }}
      />
    </>
  );
}
