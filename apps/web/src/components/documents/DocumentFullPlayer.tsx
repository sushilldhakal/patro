import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { closeFullPlayer, useFullPlayerOpen, usePlaylistsSync, type PlaylistItem } from "@vedic-patro/features/documents";
import { FullPlayer, SavePlaylistSheet } from "@vedic-patro/ui/kit/player";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { useAuth } from "@/lib/auth/AuthContext";
import { useAudioEngine, useAudioSession } from "@/lib/document-audio-session";

/** Hands the verse to the phone's share sheet, else copies it. */
async function share(text: string, url: string) {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    await navigator.share({ text, url }).catch(() => undefined);
    return;
  }
  await navigator.clipboard.writeText(`${text}\n\n${url}`).catch(() => undefined);
}

/** The full player over every page, its "Save to playlist" sheet, and the account's playlists. Mounted once at the root. */
export function DocumentFullPlayer() {
  const open = useFullPlayerOpen();
  const session = useAudioSession();
  const engine = useAudioEngine();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  usePlaylistsSync(isAuthenticated);
  const [saving, setSaving] = useState<PlaylistItem | null>(null);
  const [signIn, setSignIn] = useState(false);

  const playback = engine && session && engine.key === session.key ? engine.playback : null;
  return (
    <>
      {playback && session ? (
        <FullPlayer
          open={open && playback.mode != null}
          onClose={closeFullPlayer}
          shlokas={session.shlokas}
          route={session.route}
          mode={playback.mode}
          hasFullRecording={Boolean(session.fullAudioUrl)}
          hasSuktaAudio={playback.hasSuktaAudio}
          suktaNumber={playback.mode === "full" ? playback.suktaNumber : null}
          suktaLabel={playback.mode === "full" ? playback.suktaLabel : null}
          documentTitle={session.documentTitle ?? session.chapterTitle ?? ""}
          chapterTitle={session.documentTitle ? session.chapterTitle : undefined}
          onStartFull={playback.startFull}
          fullPlaying={playback.fullAudio.playing}
          fullCurrentTime={playback.fullAudio.currentTime}
          fullDuration={playback.fullAudio.duration}
          onToggleFull={playback.fullAudio.toggle}
          onSeekFull={playback.fullAudio.seek}
          activeShloka={playback.activeShloka}
          versePlaying={playback.mode === "verse" && playback.player.playing}
          verseCurrentTime={playback.player.currentTime}
          verseDuration={playback.player.duration}
          hasNext={playback.player.hasNext}
          hasPrev={playback.player.hasPrev}
          onToggleVerse={() => playback.activeShloka && playback.versePlayer.toggle(playback.activeShloka.id)}
          onNext={playback.versePlayer.next}
          onPrev={playback.versePlayer.prev}
          hasPrevFull={playback.hasPrevFull}
          hasNextFull={playback.hasNextFull}
          onPrevFull={playback.prevFull}
          onNextFull={playback.nextFull}
          onPlayShloka={(id) => {
            const s = session.shlokas.find((x) => x.id === id);
            if (s?.audio_url) playback.versePlayer.play(id);
            else playback.fullRecordingControls?.toggleAt(id);
          }}
          onShare={({ text, url }) => void share(text, url)}
          onSave={(item) => {
            closeFullPlayer();
            setSaving(item);
          }}
          onOpenText={() => {
            closeFullPlayer();
            void navigate({ to: session.route });
          }}
          renderSeek={({ value, max, fillPct, label, onChange }) => (
            <input
              type="range"
              className="shloka-scrub w-full cursor-pointer outline-none"
              style={{ ["--fill" as string]: `${fillPct}%` }}
              min={0}
              max={max}
              step={0.1}
              value={Math.min(value, max)}
              onChange={(e) => onChange(Number(e.target.value))}
              aria-label={label}
            />
          )}
        />
      ) : null}
      <SavePlaylistSheet
        item={saving}
        onClose={() => setSaving(null)}
        signedIn={isAuthenticated}
        onSignIn={() => {
          setSaving(null);
          setSignIn(true);
        }}
      />
      {signIn ? <AuthDialog open={signIn} onOpenChange={setSignIn} initialMode="login" /> : null}
    </>
  );
}
