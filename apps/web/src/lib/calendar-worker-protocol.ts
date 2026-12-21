import type { DrikAyanamsha } from "@vedic-patro/domain/astronomy/ayanamsha-modes";
import type { SkySystem } from "@vedic-patro/domain/astronomy/sky";

/** Main thread → calendar worker. */
export type CalendarWorkerRequest =
  | { type: "init"; baseUrl: string; dataBaseUrl: string }
  | {
      type: "call";
      id: number;
      method: string;
      args: unknown[];
      system: { system: SkySystem; ayanamsha: DrikAyanamsha } | null;
      enabled: boolean;
    };

/** Calendar worker → main thread. */
export type CalendarWorkerReply =
  | { type: "result"; id: number; value: unknown }
  | { type: "failure"; id: number; message: string }
  | { type: "engine-error"; message: string }
  | { type: "notice"; approximate: boolean };
