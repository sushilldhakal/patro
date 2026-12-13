import type { ComponentProps } from "react";
import type { Ionicons } from "@/components/icons/Ionicons";
import type { RashifalPeriod } from "@/lib/api";

export type RashifalDomainIcon = ComponentProps<typeof Ionicons>["name"];

export const RASHIFAL_PERIOD_ICON: Record<RashifalPeriod, RashifalDomainIcon> = {
  daily: "sunny-outline",
  weekly: "calendar-outline",
  monthly: "calendar-number-outline",
  yearly: "planet-outline",
};
