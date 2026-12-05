import { shriYantraGeometry } from "@vedic-patro/domain/yantra/shri-yantra";
import { SHRI_TRIANGLE_NAMES, SHRI_YANTRA_INTRO, SHRI_YANTRA_STEPS } from "@vedic-patro/domain/yantra/shri-yantra-steps";
import { SHRI_LAKSHMI_INTRO, SHRI_LAKSHMI_STEPS, type YantraIntro, type YantraStepText } from "@vedic-patro/domain/yantra/lakshmi-yantras";
import { BUNCE_YANTRAS, bunceSteps } from "@vedic-patro/domain/yantra/bunce-yantras";
import { DRIK_YANTRAS, SHODASHI_INTRO } from "@vedic-patro/domain/yantra/drik-yantras";
import { YANTRA_PUJA, type YantraPuja } from "@vedic-patro/domain/yantra/yantra-puja";
import { YANTRA_CATEGORIES, type Yantra } from "@vedic-patro/domain/yantra/yantras";
import { bunceYantraFrame } from "@vedic-patro/drawing/yantra/bunce-yantras-drawing";
import { drikYantraFrame } from "@vedic-patro/drawing/yantra/drik-yantras-drawing";
import { shriLakshmiFrame } from "@vedic-patro/drawing/yantra/lakshmi-yantras-drawing";
import { shriYantraFrame } from "@vedic-patro/drawing/yantra/shri-yantra-drawing";
import type { YantraFrame } from "@vedic-patro/drawing/yantra/yantra-frame";

type Bi = { ne: string; en: string };

/** Everything a yantra's drawing page shows: the finished yantra, its mantra and facts, an optional table, and the steps. */
export type YantraGuide = {
  yantra: Yantra;
  intro: YantraIntro;
  table?: { title: Bi; rows: { label: Bi; traditional: number; exact: string }[]; note: Bi };
  steps: YantraStepText[];
  /** What the words and numbers mean and how to worship the yantra, where known. */
  puja?: YantraPuja;
  frame: (stage: number | "final") => YantraFrame;
};

const yantraById = (id: string) => YANTRA_CATEGORIES.flatMap((c) => c.yantras).find((y) => y.id === id)!;

const GUIDES: Record<string, () => YantraGuide> = {
  "shri-chakra": () => ({
    yantra: yantraById("shri-chakra"),
    intro: SHRI_YANTRA_INTRO,
    table: {
      title: SHRI_YANTRA_INTRO.marksTitle,
      note: SHRI_YANTRA_INTRO.marksNote,
      rows: Object.values(shriYantraGeometry().triangles)
        .sort((a, b) => a.mark - b.mark)
        .map((t) => ({ label: SHRI_TRIANGLE_NAMES[t.id]!, traditional: t.mark, exact: t.exactMark.toFixed(2) })),
    },
    steps: SHRI_YANTRA_STEPS,
    frame: shriYantraFrame,
  }),
  // Shodashi and Lalita Tripurasundari are worshipped in the Shri Chakra itself.
  shodashi: () => ({ ...GUIDES["shri-chakra"]!(), yantra: yantraById("shodashi"), intro: SHODASHI_INTRO }),
  "lalita-tripurasundari": () => ({ ...GUIDES["shri-chakra"]!(), yantra: yantraById("lalita-tripurasundari"), intro: SHODASHI_INTRO }),
  "shri-lakshmi": () => ({ yantra: yantraById("shri-lakshmi"), intro: SHRI_LAKSHMI_INTRO, steps: SHRI_LAKSHMI_STEPS, frame: shriLakshmiFrame }),
  ...Object.fromEntries(
    DRIK_YANTRAS.map((d) => [d.id, () => ({ yantra: yantraById(d.id), intro: d.intro, steps: d.steps, frame: (stage: number | "final") => drikYantraFrame(d.id, stage)! })]),
  ),
  // Bunce's plates, for yantras Drik Panchang does not draw.
  ...Object.fromEntries(
    BUNCE_YANTRAS.map((y) => [y.id, () => ({ yantra: yantraById(y.id), intro: y.intro, steps: bunceSteps(y), frame: (stage: number | "final") => bunceYantraFrame(y.id, stage)! })]),
  ),
};

export const hasYantraGuide = (id: string) => id in GUIDES;
/** The Yantra page's list: only yantras that have a drawing, and only categories that keep one. */
export const YANTRA_LIST = YANTRA_CATEGORIES.map((c) => ({ ...c, yantras: c.yantras.filter((y) => y.id in GUIDES) })).filter((c) => c.yantras.length > 0);
export const yantraGuide = (id: string): YantraGuide | null => {
  const guide = GUIDES[id]?.();
  return guide ? { ...guide, puja: YANTRA_PUJA[id] } : null;
};
export const YANTRA_GUIDE_IDS = Object.keys(GUIDES);
/** One group of the Yantra page (Lakshmi, Shiva, Vishnu …) by id, with only the yantras that have a drawing. */
export const yantraGroup = (id: string) => YANTRA_LIST.find((c) => c.id === id) ?? null;
