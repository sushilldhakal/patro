/**
 * The narrated films, in the order the day track plays them (the नक्षत्र
 * chapter among the पञ्चाङ्ग limbs) — each keyed line
 * by line to one reel's narration (`public/learn/audio/day/<id>.m4a`).
 */

import type { Chapter } from "../chapter-kit";
import { NAKSHATRA_CHAPTER } from "../nakshatra-chapter";
import { ADHIK_KSHAYA_FILM } from "./adhik-kshaya";
import { AYANA_FILM } from "./ayana";
import { AYANA2_FILM } from "./ayana2";
import { BAL_FILM } from "./bal";
import { DRISHTI_FILM } from "./drishti";
import { GATI_FILM } from "./gati";
import { CHANDRA_MAS_FILM } from "./chandra-mas";
import { GRAHAN_FILM } from "./grahan";
import { KARANA_FILM } from "./karana";
import { LAGNA_FILM } from "./lagna";
import { RASHI_FILM } from "./rashi";
import { SAUR_MAS_FILM } from "./saur-mas";
import { PATRO_FILM } from "./what-is-nepali-patro";
import { TITHI_FILM } from "./tithi";
import { VARA_FILM } from "./vara";
import { YOGA_FILM } from "./yoga";
import { YUTI_FILM } from "./yuti";

export const FILMS: Chapter[] = [
  PATRO_FILM,
  TITHI_FILM,
  VARA_FILM,
  NAKSHATRA_CHAPTER,
  YOGA_FILM,
  KARANA_FILM,
  SAUR_MAS_FILM,
  CHANDRA_MAS_FILM,
  ADHIK_KSHAYA_FILM,
  RASHI_FILM,
  LAGNA_FILM,
  AYANA_FILM,
  AYANA2_FILM,
  GRAHAN_FILM,
  GATI_FILM,
  YUTI_FILM,
  DRISHTI_FILM,
  BAL_FILM,
];
