// Dasha lord colours both DashaTrees use (web and native).
import type { DashaSystem } from "@vedic-patro/api-client";
import type { DashaLord } from "@vedic-patro/domain/jyotish/dasha";

export const LORD_ACCENT: Record<DashaLord, string> = {
  sun: "border-amber-500/35 bg-amber-500/[0.08]",
  moon: "border-slate-400/35 bg-slate-400/[0.08]",
  mars: "border-red-500/35 bg-red-500/[0.08]",
  mercury: "border-emerald-500/35 bg-emerald-500/[0.08]",
  jupiter: "border-yellow-600/35 bg-yellow-600/[0.08]",
  venus: "border-pink-500/35 bg-pink-500/[0.08]",
  saturn: "border-violet-500/35 bg-violet-500/[0.08]",
  rahu: "border-neutral-500/35 bg-neutral-500/[0.08]",
  ketu: "border-orange-600/35 bg-orange-600/[0.08]",
};

export const YOGINI_ACCENT: Record<string, string> = {
  mangala: "border-rose-500/35 bg-rose-500/[0.08]",
  pingala: "border-orange-500/35 bg-orange-500/[0.08]",
  dhanya: "border-amber-500/35 bg-amber-500/[0.08]",
  bhramari: "border-yellow-600/35 bg-yellow-600/[0.08]",
  bhadrika: "border-lime-600/35 bg-lime-600/[0.08]",
  ulka: "border-cyan-500/35 bg-cyan-500/[0.08]",
  siddha: "border-sky-500/35 bg-sky-500/[0.08]",
  sankata: "border-violet-500/35 bg-violet-500/[0.08]",
};

export const LORD_DOT: Record<DashaLord, string> = {
  sun: "bg-amber-500", moon: "bg-slate-400", mars: "bg-red-500", mercury: "bg-emerald-500",
  jupiter: "bg-yellow-600", venus: "bg-pink-500", saturn: "bg-violet-500", rahu: "bg-neutral-500", ketu: "bg-orange-600",
};

export const YOGINI_DOT: Record<string, string> = {
  mangala: "bg-rose-500", pingala: "bg-orange-500", dhanya: "bg-amber-500", bhramari: "bg-yellow-600",
  bhadrika: "bg-lime-600", ulka: "bg-cyan-500", siddha: "bg-sky-500", sankata: "bg-violet-500",
};

export function accent(lord: string, system: DashaSystem) {
  if (system === "yogini") return YOGINI_ACCENT[lord] ?? "border-border/50 bg-muted/20";
  return LORD_ACCENT[(lord as DashaLord) in LORD_ACCENT ? (lord as DashaLord) : "ketu"];
}

export function dot(lord: string, system: DashaSystem) {
  if (system === "yogini") return YOGINI_DOT[lord] ?? "bg-muted-foreground";
  return LORD_DOT[(lord as DashaLord) in LORD_DOT ? (lord as DashaLord) : "ketu"];
}
