import { createContext, useContext, type ComponentType } from "react";
import type { PickedFile } from "@vedic-patro/features/banshabali";
import type { RangeSliderProps } from "./contract";

/** What only a platform can do for the shared family screens. */
export type FamilyPlatform = {
  /** A picture filling its box. */
  Picture: ComponentType<{ uri: string; label: string }>;
  /** Opens a document outside the page. */
  open: (url: string) => void;
  /** The platform's file picker; null when nothing was chosen. */
  pickFile: (what: "photo" | "document") => Promise<PickedFile | null>;
};

/** The platform's parts and the kit's own for it. */
export type KitPlatform = FamilyPlatform & { RangeSlider: ComponentType<RangeSliderProps> };

export const FamilyPlatformContext = createContext<KitPlatform | null>(null);

export function useFamilyPlatform(): KitPlatform {
  const platform = useContext(FamilyPlatformContext);
  if (!platform) throw new Error("the family screens need a FamilyPlatformContext");
  return platform;
}
