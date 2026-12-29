/**
 * Every guided tour's narration lines, titles and part headings, by key.
 *
 * Each tour carries its own lines beside the scenes that show them; this file
 * only gathers them so the player can look one up.
 */

import type { Captions } from "./chapter-kit";
import { PAGE_TOURS } from "./page-tours";
import { SOLAR_CAPTIONS } from "./solar-chapters";

export const CHAPTER_CAPTIONS: Captions = Object.assign(
  { ...SOLAR_CAPTIONS },
  ...Object.values(PAGE_TOURS).map((t) => t.captions),
);
