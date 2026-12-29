// The muhurta board's shared logic (web and native).
import type { MuhurtaBoard as Board } from "@vedic-patro/features/panchanga-element";

type Phase = Board["phases"][number];

/** The phase to open on: the one the clock is in (night after sunset), else the day. */
export function startPhase(board: Board): Phase["id"] {
  return board.phases.find((p) => p.slots.some((s) => s.state === "now"))?.id ?? board.phases[0]?.id ?? "day";
}
