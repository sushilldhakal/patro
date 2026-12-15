import type { LearnKit } from "../contract";
import { ArticleBody } from "./ArticleBody";
import { ChapterOverlay } from "./ChapterOverlay";
import { ChapterCaption, ChapterStill, ChapterTip, ChapterTyped, MoonPhaseHud } from "./ChapterAsides";
import { LearnTopicCard } from "./LearnCards";
import { EotGraph } from "./EotGraph";
import { EarthRotationDiagram } from "./EarthRotationDiagram";
import { ServerPipelineDiagram } from "./ServerPipelineDiagram";
import { CompassControl } from "./CompassControl";
import { SkyTimeSheet } from "./SkyTimeSheet";
import {
  GrahaReferenceTable,
  KaranaReferenceTable,
  NakshatraReferenceTable,
  RashiReferenceTable,
  TithiReferenceTable,
  YogaReferenceTable,
} from "./ReferenceTables";
import { DayChapterBar, DayChapterWelcome } from "./DayChapterChrome";
import { TwoSystemsPanel } from "./TwoSystemsPanel";

export type {
  ArticleBodyProps,
  ChapterOverlayProps,
  ChapterStillProps,
  ChapterTipProps,
  ChapterTypedProps,
  ChapterCaptionProps,
  MoonPhaseHudProps,
  LearnTopicCardProps,
  EotGraphProps,
  EarthRotationDiagramProps,
  ServerPipelineDiagramProps,
  CompassControlProps,
  SkyTimeSheetProps,
  DayChapterWelcomeProps,
  DayChapterBarProps,
  TwoSystemsPanelProps,
} from "../contract";
export {
  ArticleBody,
  ChapterOverlay,
  ChapterStill,
  ChapterTip,
  ChapterTyped,
  ChapterCaption,
  MoonPhaseHud,
  LearnTopicCard,
  EotGraph,
  EarthRotationDiagram,
  ServerPipelineDiagram,
  CompassControl,
  SkyTimeSheet,
  RashiReferenceTable,
  GrahaReferenceTable,
  NakshatraReferenceTable,
  TithiReferenceTable,
  YogaReferenceTable,
  KaranaReferenceTable,
  DayChapterWelcome,
  DayChapterBar,
  TwoSystemsPanel,
};

export const learnKit = {
  ArticleBody,
  ChapterOverlay,
  ChapterStill,
  ChapterTip,
  ChapterTyped,
  ChapterCaption,
  MoonPhaseHud,
  LearnTopicCard,
  EotGraph,
  EarthRotationDiagram,
  ServerPipelineDiagram,
  CompassControl,
  SkyTimeSheet,
  RashiReferenceTable,
  GrahaReferenceTable,
  NakshatraReferenceTable,
  TithiReferenceTable,
  YogaReferenceTable,
  KaranaReferenceTable,
  DayChapterWelcome,
  DayChapterBar,
  TwoSystemsPanel,
} satisfies LearnKit;
