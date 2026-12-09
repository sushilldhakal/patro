/**
 * Learn pages played as steps inside the Sun–Earth–Moon lab.
 *
 * Every page tour (see {@link ./page-tours}) is written as scenes: a view, an
 * opening position in the year, narration lines, walks of the Earth along its
 * orbit and pictures raised at set seconds. The lab reads those same scenes,
 * so a page's words are written once; only the view is translated into the
 * lab's own camera presets and layers, and the toy-year position into a lab
 * day with the same Sun sign (and, where the Moon is the subject, the same
 * Moon phase).
 */
import { PAGE_TOURS } from "./page-tours";
import { moonPhaseAt, type Scene } from "./tour-kit";
import { ASTRO, SYNODIC_MONTH_DAYS } from "./moon-lab";

type Bi = { ne: string; en: string };

/** Ayanamsha the lab's rashi and nakshatra rings are set back by (Lahiri, about 2026). */
export const LAB_AYANAMSHA_DEG = 24.2;

export type LabPreset = "orbit" | "belt" | "sky" | "moon" | "moonSky" | "earth" | "edge";

export type LabLayers = {
  rashi: boolean;
  nakshatra: boolean;
  /** Earth→Sun sightline out to the belt. */
  sunLine: boolean;
  /** Earth→Moon sightline out to the belt. */
  moonLine: boolean;
  /** The Sun–Moon angle at the Earth, marked every 12° (one tithi). */
  tithiArc: boolean;
};

export const NO_LAYERS: LabLayers = { rashi: false, nakshatra: false, sunLine: false, moonLine: false, tithiArc: false };

export type LabStep = {
  id: string;
  title: Bi;
  part?: Bi;
  preset: LabPreset;
  layers: LabLayers;
  /** Lab day the step opens on. */
  startDay: number;
  /** `{ toDay, from, to }`: time runs to `toDay` between those seconds into the step. */
  walks: { toDay: number; from: number; to: number }[];
  lines: Bi[];
  /** Seconds each line stays current. */
  gap: number;
  /** Pictures (Learn diagram ids) raised `at` seconds into the step. */
  overlays: { at: number; id: string }[];
};

export type LabPage = { title: Bi; subtitle: Bi; steps: LabStep[] };

type ViewFlags = {
  cameraTarget?: string;
  rashiBelt?: boolean;
  nakshatraBelt?: boolean;
  moon?: boolean;
  sightline?: boolean;
  moonSightline?: boolean;
  axis?: boolean;
  primeMeridian?: boolean;
};

/** The lab preset a tour view stands for, read from its flags (views are often spread and amended). */
export function presetForView(v: ViewFlags): LabPreset {
  if (v.cameraTarget === "planet") {
    if (v.moon && v.nakshatraBelt) return "moonSky";
    if (v.moon) return "moon";
    if (v.rashiBelt || v.nakshatraBelt) return "sky";
    return "earth";
  }
  if (v.rashiBelt || v.nakshatraBelt) return "belt";
  if (v.axis) return "edge";
  return "orbit";
}

export function layersForView(v: ViewFlags): LabLayers {
  const moon = Boolean(v.moon || v.moonSightline);
  return {
    rashi: Boolean(v.rashiBelt),
    nakshatra: Boolean(v.nakshatraBelt),
    sunLine: Boolean(v.sightline),
    moonLine: Boolean(v.moonSightline),
    tithiArc: moon && Boolean(v.sightline && v.moonSightline),
  };
}

/**
 * The lab day standing for a tour position (a fraction of the toy year, 0 =
 * the Sun entering Mesha). The Sun's sidereal longitude is matched; with
 * `matchMoon` the Moon's phase is matched exactly and the Sun to within half
 * a synodic month.
 */
export function labDayForTour(position: number, matchMoon: boolean): number {
  const tropicalLon = 360 * position + LAB_AYANAMSHA_DEG;
  const sunDay = (tropicalLon / 360) * ASTRO.siderealYearDays;
  if (!matchMoon) return sunDay;
  const phaseDay = moonPhaseAt(position) * SYNODIC_MONTH_DAYS;
  return phaseDay + SYNODIC_MONTH_DAYS * Math.round((sunDay - phaseDay) / SYNODIC_MONTH_DAYS);
}

/** A tour's scenes as lab steps. */
export function labStepsFromScenes(scenes: Scene[]): LabStep[] {
  return scenes.map((scene) => {
    const view = scene.view as ViewFlags;
    const preset = presetForView(view);
    const matchMoon = preset === "moon" || preset === "moonSky" || Boolean(view.moon);
    const at = scene.at ?? 0;
    const startDay = labDayForTour(at, matchMoon);
    let prev = at;
    let prevDay = startDay;
    const walks = (scene.walk ?? []).map(([to, from, until]) => {
      // Time is continuous: the walk's length in the toy year is the same fraction of the real year.
      const toDay = prevDay + (to - prev) * ASTRO.siderealYearDays;
      prev = to;
      prevDay = toDay;
      return { toDay, from, to: until };
    });
    const overlays = (scene.set ?? []).flatMap(([at, state]) => {
      const id = (state as { overlay?: string }).overlay;
      return id ? [{ at, id }] : [];
    });
    return {
      id: scene.id,
      title: scene.title,
      part: scene.part,
      preset,
      layers: layersForView(view),
      startDay,
      walks,
      lines: scene.lines,
      gap: scene.gap ?? 8,
      overlays,
    };
  });
}

const S = SYNODIC_MONTH_DAYS;
const Y = ASTRO.siderealYearDays;

/** The Solar System page, written for the lab (its old tour was a separate track). */
const SOLAR_SYSTEM: LabPage = {
  title: { ne: "सौर्यमण्डल", en: "The solar system" },
  subtitle: { ne: "सूर्य, पृथ्वी र चन्द्र", en: "Sun, Earth and Moon" },
  steps: [
    {
      id: "year",
      title: { ne: "पृथ्वी सूर्यको वरिपरि — एक वर्ष", en: "Earth round the Sun — one year" },
      preset: "orbit",
      layers: NO_LAYERS,
      startDay: 0,
      walks: [{ toDay: Y, from: 2, to: 26 }],
      lines: [
        { ne: "सूर्य केन्द्रमा छ। पृथ्वी यसको वरिपरि घुम्छ — एक फेरो झन्डै ३६५.२५ दिन।", en: "The Sun is at the centre. Earth goes round it — one lap is about 365.25 days." },
        { ne: "यही एक फेरो वर्ष हो। पृथ्वी आफ्नो झुकेको अक्षमा दिनमा एक पटक घुम्दै पनि जान्छ।", en: "That one lap is the year. All the while Earth also spins once a day on its tilted axis." },
        { ne: "चन्द्रमा पृथ्वीसँगै जान्छ, पृथ्वीको वरिपरि घुम्दै।", en: "The Moon travels along with Earth, circling it as it goes." },
      ],
      gap: 9,
      overlays: [],
    },
    {
      id: "moon-orbit",
      title: { ne: "चन्द्र पृथ्वीको वरिपरि", en: "The Moon round the Earth" },
      preset: "moon",
      layers: { ...NO_LAYERS, sunLine: true, moonLine: true },
      startDay: 0,
      walks: [{ toDay: S, from: 2, to: 26 }],
      lines: [
        { ne: "चन्द्रमा पृथ्वीको वरिपरि घुम्छ। सुनौलो रेखा सूर्यतिर, सेतो रेखा चन्द्रतिर।", en: "The Moon circles Earth. The gold line points to the Sun, the white line to the Moon." },
        { ne: "चन्द्रको कक्षा क्रान्तिवृत्तसँग झन्डै ५° झुकेको छ — रातो धर्का पात (राहु–केतु) रेखा हो।", en: "The Moon's orbit is tilted about 5° to the ecliptic — the red dashes are the line of nodes (Rahu–Ketu)." },
        { ne: "चन्द्रको एउटै पाटो सधैं पृथ्वीतिर फर्केको हुन्छ: यो एक फेरोमा एक पटक आफ्नो अक्षमा घुम्छ।", en: "The same face of the Moon always faces Earth: it turns once on its axis in each lap." },
      ],
      gap: 9,
      overlays: [],
    },
    {
      id: "two-months",
      title: { ne: "२७.३ दिन कि २९.५ दिन?", en: "27.3 days or 29.5?" },
      preset: "moonSky",
      layers: { ...NO_LAYERS, nakshatra: true, sunLine: true, moonLine: true },
      startDay: 0,
      walks: [
        { toDay: ASTRO.siderealMonthDays, from: 2, to: 16 },
        { toDay: S, from: 19, to: 25 },
      ],
      lines: [
        { ne: "औंसीबाट सुरु: चन्द्र र सूर्य एउटै नक्षत्रतिर।", en: "Start at new moon: Moon and Sun toward the same nakshatra." },
        { ne: "२७.३ दिनमा चन्द्र उही तारामा फर्कन्छ — नाक्षत्र मास। तर सूर्य यसबीच झन्डै २७° अघि बढिसक्यो।", en: "After 27.3 days the Moon is back at the same star — the sidereal month. But the Sun has moved on about 27°." },
        { ne: "सूर्यलाई भेट्न थप २ दिन लाग्छ: औंसीदेखि औंसीसम्म २९.५ दिन — चान्द्र मास।", en: "Catching the Sun takes 2 more days: new moon to new moon is 29.5 days — the synodic month." },
      ],
      gap: 9,
      overlays: [],
    },
    {
      id: "phases",
      title: { ne: "चन्द्रका कला", en: "Phases of the Moon" },
      preset: "moon",
      layers: { ...NO_LAYERS, sunLine: true, moonLine: true, tithiArc: true },
      startDay: 0,
      walks: [{ toDay: S, from: 2, to: 34 }],
      lines: [
        { ne: "चन्द्र आफैं चम्किँदैन; सूर्यको प्रकाश परावर्तन गर्छ। आधा भाग सधैं उज्यालो हुन्छ।", en: "The Moon has no light of its own; it reflects sunlight. One half is always lit." },
        { ne: "हामीले त्यो उज्यालो आधाको कति भाग देख्छौं भन्ने सूर्य–पृथ्वी–चन्द्रको कोणमा भर पर्छ। दायाँको सानो चित्र पृथ्वीबाट देखिने चन्द्र हो।", en: "How much of that lit half we see depends on the Sun–Earth–Moon angle. The small picture on the right is the Moon as seen from Earth." },
        { ne: "औंसीमा उज्यालो भाग उतापट्टि; पूर्णिमामा पूरै हामीतिर। बीचमा अर्धचन्द्र र अधिकांश।", en: "At new moon the lit half faces away; at full moon it all faces us. In between: crescent, half and gibbous." },
        { ne: "सुनौलो चापमा हरेक खण्ड १२° — एउटा तिथि।", en: "Each segment of the gold arc is 12° — one tithi." },
      ],
      gap: 8,
      overlays: [],
    },
    {
      id: "from-earth",
      title: { ne: "पृथ्वीबाट हेर्दा", en: "Seen from Earth" },
      preset: "sky",
      layers: { ...NO_LAYERS, rashi: true, sunLine: true },
      startDay: 0,
      walks: [{ toDay: Y, from: 2, to: 28 }],
      lines: [
        { ne: "उही स्थितिहरू, अब पृथ्वीलाई केन्द्र मानेर। सूर्य वर्षमा एक पटक राशिहरू घुम्दै आएको देखिन्छ।", en: "The same positions, now measured from Earth. The Sun appears to go once round the rashis in a year." },
        { ne: "यो पृथ्वीको आफ्नै परिक्रमाको प्रतिबिम्ब हो — पृथ्वी स्थिर भएको दाबी होइन।", en: "That is Earth's own orbit, seen from Earth — not a claim that Earth stands still." },
      ],
      gap: 10,
      overlays: [],
    },
  ],
};

/** Every Learn page the lab plays, keyed by slug. The day page keeps its narrated tour. */
export const LAB_PAGES: Record<string, LabPage> = {
  "solar-system": SOLAR_SYSTEM,
  ...Object.fromEntries(
    Object.entries(PAGE_TOURS).map(([slug, t]) => {
      const cap = t.captions;
      return [
        slug,
        {
          title: cap[t.titleKey] ?? { ne: "", en: "" },
          subtitle: cap[t.subtitleKey] ?? { ne: "", en: "" },
          steps: labStepsFromScenes(t.scenes),
        } satisfies LabPage,
      ];
    }),
  ),
};

export const labPageFor = (slug: string): LabPage | undefined => LAB_PAGES[slug];
