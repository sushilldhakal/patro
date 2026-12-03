import type { MuhurtaSlot } from "@vedic-patro/features/panchanga-element";
import { ElementDayRowIcon, NakshatraGlyphIcon, RashiGlyphIcon } from "@/components/panchanga/element/ElementGlyphIcon";

/** A board row's glyph: its rashi or nakshatra, or the hora planet. */
export function SlotGlyph({ slot, elementId }: { slot: MuhurtaSlot; elementId: string }) {
  if (slot.glyph?.kind === "nakshatra") return <NakshatraGlyphIcon name={slot.glyph.name} number={slot.glyph.number} size={26} />;
  if (slot.glyph) return <RashiGlyphIcon name={slot.glyph.name} number={slot.glyph.number} size={26} />;
  if (elementId === "hora") return <ElementDayRowIcon elementId={elementId} row={slot.raw} size={26} />;
  return null;
}
