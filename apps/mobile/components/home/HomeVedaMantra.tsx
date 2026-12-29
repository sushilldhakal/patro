import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { useRouter } from "expo-router";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useAudioAvailable, useHomeVedaMantra } from "@vedic-patro/features/home";
import { HomeVedaMantra as HomeVedaMantraView } from "@vedic-patro/ui/kit/shell";

type Mantra = Extract<ReturnType<typeof useHomeVedaMantra>, { ready: true }>;

/** Today's Veda mantra. The player stays here; the card is `@vedic-patro/ui/kit/shell`.
    The audio player is made on the first tap, not at launch: making it (and loading the clip)
    for every home visit slowed Android's cold start, where most people never press play. */
export function HomeVedaMantra({ dateAd }: { dateAd: string | undefined }) {
  const mantra = useHomeVedaMantra(dateAd, { offlineDays: 6 });
  const audioUrl = mantra.audioUrl;
  /* Some days' recordings were never uploaded; no button beats one that does nothing. */
  const hasRecording = useAudioAvailable(audioUrl);
  const [armed, setArmed] = useState(false);

  if (!mantra.ready) return null;
  if (armed && audioUrl && hasRecording) return <MantraWithPlayer mantra={mantra} audioUrl={audioUrl} />;
  return <MantraCard mantra={mantra} playing={false} progress={-1} onToggle={audioUrl && hasRecording ? () => setArmed(true) : undefined} />;
}

/** Mounted on the first tap: plays at once, then the button pauses and resumes. */
function MantraWithPlayer({ mantra, audioUrl }: { mantra: Mantra; audioUrl: string }) {
  const player = useAudioPlayer({ uri: audioUrl }, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    player.play();
  }, [player]);

  // This clip is only for the home card. It must not change the shared audio
  // session: turning background playback off here also stops a chapter that is
  // playing after the app is minimised.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") player.pause();
    });
    return () => sub.remove();
  }, [player]);

  const progress = status.playing && status.duration > 0 ? status.currentTime / status.duration : -1;
  return (
    <MantraCard
      mantra={mantra}
      playing={status.playing}
      progress={progress}
      onToggle={() => {
        if (status.playing) {
          player.pause();
          return;
        }
        if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.1)) {
          void player.seekTo(0);
        }
        player.play();
      }}
    />
  );
}

function MantraCard({
  mantra,
  playing,
  progress,
  onToggle,
}: {
  mantra: Mantra;
  playing: boolean;
  progress: number;
  onToggle: (() => void) | undefined;
}) {
  const router = useRouter();
  const { copy, read } = mantra;
  return (
    <HomeVedaMantraView
      title={copy.title}
      tokens={mantra.tokens}
      activeToken={mantra.activeTokenAt(progress)}
      source={mantra.source}
      readMore={copy.readMore}
      playLabel={copy.play}
      pauseLabel={copy.pause}
      playing={playing}
      onToggle={onToggle}
      onOpenPassage={() =>
        router.push({
          pathname: "/documents/[slug]/[chapter]",
          params: { slug: read.slug, chapter: read.chapter, verse: read.verse },
        })
      }
    />
  );
}
