// Planner text both PlannerViews print (web and native).
import { hhmm, personalReasonPhrase, usePlannerText, type BestSlot, type SlotMark } from "@vedic-patro/features/events";

export { hhmm };
export type PlannerText = ReturnType<typeof usePlannerText>;


export function rangeClock(tx: PlannerText, start: number, end: number): string {
  const endText = end >= 1440 ? tx.digits("24:00") : tx.clock(end);
  return `${tx.clock(start)}–${endText}`;
}

export function slotCopy(slot: BestSlot, mark: SlotMark, tx: PlannerText): { intent: string; short: string; names: string; clock: string; title: string; suggested: string; reason: string } {
  const names = slot.sources.map((s) => (tx.lang === "en" ? s.nameEn : s.nameNe)).join(" · ");
  const clock = rangeClock(tx, slot.startMin, slot.endMin);
  const base = tx.t(slot.intent === "material" ? "calendar.best_material" : "calendar.best_spiritual");
  const baseShort = tx.t(slot.intent === "material" ? "calendar.best_material_short" : "calendar.best_spiritual_short");
  const intent = mark.kind === "routine" ? tx.t("calendar.personal_routine") : mark.kind === "review" ? tx.t("calendar.personal_review") : base;
  const short = mark.kind === "routine" ? tx.t("calendar.personal_routine_short") : mark.kind === "review" ? tx.t("calendar.personal_review_short") : baseShort;
  const reason = reasonText(mark, tx);
  const badge = mark.kind === "best" ? tx.t("calendar.personal_best") : "";
  const suggested = mark.kind === "routine" || mark.kind === "review" ? intent : names;
  return { intent, short, names, clock, reason, suggested, title: [badge, intent, reason, clock].filter(Boolean).join(" · ") };
}

export function reasonText(mark: SlotMark, tx: PlannerText): string {
  if (mark.kind === "plain") return "";
  return mark.reasons.map((reason) => personalReasonPhrase(reason, tx)).join(" · ");
}
