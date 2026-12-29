import type { ComponentProps } from "react";
import type { Ionicons } from "@/components/icons/Ionicons";

import {
  LEARN_LIBRARY as DOMAIN_LIBRARY,
  LEARN_SECTIONS as DOMAIN_SECTIONS,
  assertLearnLibrary,
  buildLearnViews,
  type LearnIconKey,
  type LibrarySection as DomainSection,
  type LibraryTopic as DomainTopic,
} from "@vedic-patro/domain/learn/learn-library";

type IoniconName = ComponentProps<typeof Ionicons>["name"];

/** The shared Learn library with the app's Ionicons in place of the site's Lucide icons. */
/** Library icon key → this app's icon. */
export const LEARN_ICONS: Record<LearnIconKey, IoniconName> = {
  ArrowLeftRight: "book-outline",
  Axis3d: "sync-outline",
  Calculator: "calculator-outline",
  CalendarClock: "time-outline",
  CalendarRange: "calendar-outline",
  CircleDot: "ellipse-outline",
  Compass: "compass-outline",
  GitCompare: "git-compare-outline",
  Globe: "globe-outline",
  Hourglass: "book-outline",
  Layers: "book-outline",
  Locate: "book-outline",
  Milestone: "book-outline",
  Moon: "moon-outline",
  Rotate3d: "sync-outline",
  RotateCw: "refresh-outline",
  Ruler: "book-outline",
  ScrollText: "document-text-outline",
  Server: "server-outline",
  Sigma: "moon-outline",
  Sun: "sunny-outline",
  SunMoon: "book-outline",
  Telescope: "telescope-outline",
  Timer: "book-outline",
  Workflow: "layers-outline",
};

type LibraryTopic = DomainTopic<IoniconName>;
type LibrarySection = DomainSection<IoniconName>;

const LEARN_SECTIONS: LibrarySection[] = DOMAIN_SECTIONS.map((s) => ({
  ...s,
  icon: LEARN_ICONS[s.icon],
}));

const LEARN_LIBRARY: LibraryTopic[] = DOMAIN_LIBRARY.map((t) => ({
  ...t,
  icon: LEARN_ICONS[t.icon],
}));

const views = buildLearnViews(LEARN_SECTIONS, LEARN_LIBRARY);

export const LEARN_LIBRARY_BY_SLUG = views.bySlug;

if (__DEV__) assertLearnLibrary(LEARN_SECTIONS, LEARN_LIBRARY);
