import { createPortal } from "react-dom";
import {
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  DayChapterBar as DayChapterBarView,
  DayChapterWelcome as DayChapterWelcomeView,
  type DayChapterBarProps,
  type DayChapterWelcomeProps,
} from "@vedic-patro/ui/kit/learn";
import type { ChapterVolumeLevel } from "@vedic-patro/features/learn";

const volumeIcon = (level: ChapterVolumeLevel) => {
  const Icon = level === "mute" ? VolumeX : level === "low" ? Volume1 : Volume2;
  return <Icon size={18} />;
};

export function DayChapterWelcome({ player }: Omit<DayChapterWelcomeProps, "playIcon">) {
  return (
    <DayChapterWelcomeView
      player={player}
      playIcon={<Play size={40} fill="currentColor" strokeWidth={0} className="ml-1.5" />}
    />
  );
}

/**
 * Where the chapter list has to be mounted.
 *
 * A menu portalled to `document.body` paints above the page, and that is the
 * right place until the scene asks the browser for real fullscreen. The
 * fullscreen element is a top layer: anything left on `body` is outside it, so
 * the list opened and sat where no click could reach it. Mounting into the
 * fullscreen element keeps the list in the layer the reader is actually looking
 * at. When fullscreen was refused (iOS), there is no such element and `body`
 * is correct again.
 */
function chapterListParent(): HTMLElement {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  const fs = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
  return fs instanceof HTMLElement ? fs : document.body;
}

export function DayChapterBar({ player }: Omit<DayChapterBarProps, "icons" | "portal">) {
  return (
    <DayChapterBarView
      player={player}
      portal={(node) => createPortal(node, chapterListParent())}
      icons={{
        play: <Play size={28} fill="currentColor" strokeWidth={0} className="ml-0.75" />,
        pause: <Pause size={28} fill="currentColor" strokeWidth={0} />,
        replay: <RotateCcw size={26} />,
        prev: <SkipBack size={22} fill="currentColor" />,
        next: <SkipForward size={22} fill="currentColor" />,
        chevron: <ChevronUp size={14} />,
        close: <X size={16} />,
        volume: volumeIcon,
      }}
    />
  );
}
