import { useElementPage, type MuhurtaSlot } from "@vedic-patro/features/panchanga-element";
import type { PanchangaLocation } from "@vedic-patro/read-models/geography/panchanga-location";
import { MuhurtaBoardAccordion } from "@vedic-patro/ui/kit/panchanga";
import { Ionicons } from "@/components/icons/Ionicons";
import {
  ElementDayRowIcon,
  NakshatraGlyphIcon,
  RashiGlyphIcon,
} from "@/components/panchanga/element/ElementGlyphIcon";
import { useThemeColors } from "@/lib/theme-context";

/** A board row's glyph: its rashi or nakshatra, or the hora planet. */
export function SlotGlyph({ slot, elementId }: { slot: MuhurtaSlot; elementId: string }) {
  if (slot.glyph?.kind === "nakshatra") return <NakshatraGlyphIcon name={slot.glyph.name} number={slot.glyph.number} size={26} />;
  if (slot.glyph) return <RashiGlyphIcon name={slot.glyph.name} number={slot.glyph.number} size={26} />;
  if (elementId === "hora") return <ElementDayRowIcon elementId={elementId} row={slot.raw} size={26} />;
  return null;
}

/** Month is only read by span elements; the day boards (choghadiya, hora, balam) never use it. */
const NO_MONTH = { era: "bs", year: 0, month: 0 } as const;

/** The accordion's open / close arrow. */
export function AccordionChevron({ open }: { open: boolean }) {
  const colors = useThemeColors();
  return <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.mutedForeground} />;
}

/** One day board (choghadiya, hora, panchak rahita, lagna, chandrabala, tarabala) as an accordion: what is on now, a day | night switch, the whole list on open. */
export function DayElementBoard({ name, location, dateAd, atMin }: { name: string; location: PanchangaLocation; dateAd: string; atMin?: number }) {
  const colors = useThemeColors();
  const page = useElementPage({ name, location, month: NO_MONTH, day: { dateAd }, atMin });
  const board = page.table?.kind === "board" ? page.table.board : page.balam?.board;
  if (!board) return null;
  return (
    <MuhurtaBoardAccordion
      title={page.copy.title}
      board={board}
      chevron={(open) => <AccordionChevron open={open} />}
      leading={(slot) => <SlotGlyph slot={slot} elementId={name} />}
      icons={{
        day: <Ionicons name="sunny-outline" size={18} color={colors.warning} />,
        night: <Ionicons name="moon-outline" size={18} color={colors.mutedForeground} />,
      }}
    />
  );
}
