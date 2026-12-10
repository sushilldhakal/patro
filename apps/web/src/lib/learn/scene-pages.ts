import type { SceneKind } from "@/components/learn/lunar/ScenePage";

/** Learn pages taught beside the shared 3D scene (components/learn/lunar/ScenePage), by kind. */
export const SCENE_PAGES: Record<string, SceneKind> = {
  "solar-system": "lunar",
  "solar-longitude": "lunar",
  "calc-tithi": "lunar",
  "siddhanta-gola": "lunar",
  "how-we-calculate": "lunar",
  eclipses: "lunar",
  "bikram-sambat": "solar",
  hora: "solar",
  "time-scales": "solar",
  "calc-sunrise": "solar",
  precession: "solar",
  "ancient-planetary-motion": "solar",
  "calendar-differences": "solar",
};
