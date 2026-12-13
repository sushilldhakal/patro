import type { Era } from "@vedic-patro/domain/calendar/era";
import type { PanchangaLocation } from "@/lib/use-panchanga-location";
import type { PatroHeaderTab } from "@vedic-patro/ui/kit/shell";

export type PatroYearBrowseNavProps = {
  era: Era;
  onEraChange: (era: Era) => void;
  year: number;
  onYearChange: (year: number) => void;
  /** API `gregorian_range` for the cross-era headline line. */
  gregorianRange?: { start: string; end: string } | null;
  crossEraSubtitle?: string;
  location?: PanchangaLocation;
  onLocationChange?: (location: PanchangaLocation) => void;
  tabs?: PatroHeaderTab[];
  tabsLabel?: string;
  className?: string;
  /** Override the badge's "go to this year". */
  onToday?: () => void;
};
