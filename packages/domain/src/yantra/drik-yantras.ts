/**
 * Words and numbers inside the yantras drawn after Drik Panchang's yantra collection
 * (drikpanchang.com/vedic-mantra/yantra-collection.html, read 2026-12-01). Each yantra follows its
 * printed picture there: same parts, same centre mantra, same numbers in the same places.
 *
 * The numbers are the avarana puja order Drik prints on its yantras: the inner figure first, then the
 * petals, then the bhupura, where the ten dikpalas take two numbers each (the dikpala, then his
 * weapon) in the order East, SE, S, SW, W, NW, N, NE, Brahma (between NE and E) and Ananta
 * (between SW and W). Yantras are drawn with East at the top. Digits are Devanagari throughout.
 */
import type { YantraIntro, YantraStepText } from "./lakshmi-yantras";

type Bi = { ne: string; en: string };

const DEV = "०१२३४५६७८९";
export const devNum = (n: number) => String(n).replace(/\d/g, (d) => DEV[+d]!);

/** Bhupura places of the ten dikpalas: angle (90° = top/East) and how far out along it (1 = side, √2 = corner). */
export const DIKPALA_PLACES: { deg: number; corner: boolean }[] = [
  { deg: 90, corner: false },
  { deg: 45, corner: true },
  { deg: 0, corner: false },
  { deg: -45, corner: true },
  { deg: -90, corner: false },
  { deg: -135, corner: true },
  { deg: 180, corner: false },
  { deg: 135, corner: true },
  { deg: 112, corner: false },
  { deg: -68, corner: false },
];

/** Numbers written in a hexagram's six points, by angle (90° = top). */
export type PointNumbers = { deg: number; n: number }[];
const pts = (top: number | null, ur: number | null, lr: number | null, bottom: number | null, ll: number | null, ul: number | null): PointNumbers =>
  ([[90, top], [30, ur], [-30, lr], [-90, bottom], [-150, ll], [150, ul]] as const).filter(([, n]) => n !== null).map(([deg, n]) => ({ deg, n: n! }));

/** Eight petals from the top clockwise: [inner number, outer number]. */
export type PetalPairs = [number, number][];

export type DrikYantra = {
  id: string;
  intro: YantraIntro;
  steps: YantraStepText[];
};

// ── Shared step texts ─────────────────────────────────────────────────────────

const EAST_UP: Bi = {
  ne: "यन्त्र पूर्व माथि राखेर कोरिन्छ: माथि पूर्व, दायाँ दक्षिण, तल पश्चिम, बायाँ उत्तर।",
  en: "A yantra is drawn with East at the top: South on the right, West at the bottom, North on the left.",
};
const centreStep: YantraStepText = {
  title: { ne: "केन्द्र र दिशा", en: "Centre and directions" },
  body: { ne: "केन्द्र चिन्ह लगाएर ठाडो र तेर्सो रेखा तान्नुहोस्।", en: "Mark the centre and draw a vertical and a horizontal line through it." },
  geometry: EAST_UP,
};
const circleStep: YantraStepText = {
  title: { ne: "वृत्त", en: "Circle" },
  body: { ne: "केन्द्रबाट वृत्त कोर्नुहोस्। यसको अर्धव्यास (R) नै सबै नापको आधार हो।", en: "Draw a circle from the centre. Its radius R is the unit for every other size." },
};
const shatkonaStep = (numbers: string, bodyNe = "", bodyEn = ""): YantraStepText => ({
  title: { ne: "षट्कोण", en: "Shatkona" },
  body: {
    ne: `वृत्तभित्र दुई समबाहु त्रिकोण कोर्नुहोस्: एउटाको टुप्पो माथि, अर्कोको तल। ${bodyNe}`.trim(),
    en: `Draw two equilateral triangles in the circle, one pointing up and one down. ${bodyEn}`.trim(),
  },
  geometry: { ne: `कुनाहरू वृत्तमा ६०° को फरकमा पर्छन्। ${numbers}`.trim(), en: "The six points fall on the circle 60° apart." },
});
const centreText = (lines: string[]): YantraStepText => ({
  title: { ne: "बीचमा मन्त्र", en: "Mantra in the middle" },
  body: { ne: `षट्कोणको बीचमा लेख्नुहोस्: ${lines.join(" / ")}।`, en: `Write in the middle of the shatkona: ${lines.join(" / ")}.` },
});
const pointNumbers = (p: PointNumbers): YantraStepText => {
  const where: Record<number, Bi> = {
    90: { ne: "माथि", en: "top" }, 30: { ne: "दायाँ माथि", en: "upper right" }, [-30]: { ne: "दायाँ तल", en: "lower right" },
    [-90]: { ne: "तल", en: "bottom" }, [-150]: { ne: "बायाँ तल", en: "lower left" }, 150: { ne: "बायाँ माथि", en: "upper left" },
  };
  const sorted = [...p].sort((a, b) => a.n - b.n);
  return {
    title: { ne: "कुनामा अङ्क", en: "Numbers in the points" },
    body: {
      ne: `षट्कोणका कुनामा पूजाको क्रम लेख्नुहोस्: ${sorted.map((x) => `${devNum(x.n)} ${where[x.deg]!.ne}`).join(", ")}।`,
      en: `Write the puja order in the points: ${sorted.map((x) => `${x.n} ${where[x.deg]!.en}`).join(", ")}.`,
    },
  };
};
const petalStep = (count: number, numbers?: Bi): YantraStepText => ({
  title: { ne: `${devNum(count)} दलको कमल`, en: `Lotus of ${count} petals` },
  body: {
    ne: `वृत्तबाहिर ${devNum(count)} पत्र कोर्नुहोस्, पहिलो माथि।${numbers ? ` हरेक पत्रमा दुई अङ्क: ${numbers.ne}।` : ""}`,
    en: `Draw ${count} petals outside the circle, the first at the top.${numbers ? ` Each petal holds two numbers: ${numbers.en}.` : ""}`,
  },
  geometry: { ne: `हरेक पत्रले ${devNum(360 / count)}° ओगट्छ।`, en: `Each petal spans ${+(360 / count).toFixed(1)}°.` },
});
const bhupuraStep = (lines: number): YantraStepText => ({
  title: { ne: "भूपुर", en: "Bhupura" },
  body: {
    ne: `${["", "एक", "दुई", "तीन"][lines]} रेखाको वर्ग कोर्नुहोस्, चारै दिशामा ढोका।`,
    en: `Draw a square of ${["", "one", "two", "three"][lines]} line${lines > 1 ? "s" : ""} with a gate in each direction.`,
  },
});
const dikpalaNumbers = (first: number): YantraStepText => ({
  title: { ne: "दिक्पालका अङ्क", en: "Dikpala numbers" },
  body: {
    ne: `भूपुरमा दश दिक्पाल र तिनका आयुधको क्रम दुई-दुई अङ्कमा लेख्नुहोस्: पूर्व ${devNum(first)}/${devNum(first + 10)}, आग्नेय ${devNum(first + 1)}/${devNum(first + 11)}, दक्षिण, नैर्ऋत्य, पश्चिम, वायव्य, उत्तर, ईशान, ब्रह्मा (ईशान र पूर्वबीच) र अनन्त (नैर्ऋत्य र पश्चिमबीच) गर्दै ${devNum(first + 9)}/${devNum(first + 19)} सम्म।`,
    en: `In the bhupura write the order of the ten dikpalas and their weapons, two numbers each: East ${first}/${first + 10}, South-east ${first + 1}/${first + 11}, then South, South-west, West, North-west, North, North-east, Brahma (between NE and E) and Ananta (between SW and W), up to ${first + 9}/${first + 19}.`,
  },
  geometry: { ne: "भित्रको अङ्क दिक्पालको, बाहिरको उसको आयुधको।", en: "The inner number is the dikpala's, the outer one his weapon's." },
});
const facts = (...f: [string, string][]): Bi[] => f.map(([ne, en]) => ({ ne, en }));
const pairsText = (pairs: PetalPairs): Bi => ({
  ne: `माथिबाट दक्षिणावर्त ${pairs.map(([a, b]) => `${devNum(a)}/${devNum(b)}`).join(", ")} (भित्र/बाहिर)`,
  en: `clockwise from the top ${pairs.map(([a, b]) => `${a}/${b}`).join(", ")} (inner/outer)`,
});
const FROM_WEST: Bi = { ne: "तलको पत्रबाट दक्षिणावर्त भित्र ७–१४, बाहिर १५–२२", en: "clockwise from the bottom petal, 7–14 inside and 15–22 outside" };

// ── Kubera ───────────────────────────────────────────────────────────────────

export const KUBERA_CENTRE = ["ऐं श्रीं ह्रीं", "टे क्लीं पं", "ॐ यक्षाय", "कुबेराय"];
export const KUBERA_POINTS = pts(6, 1, 2, 5, 3, 4);
export const KUBERA_RING = "॥ वैश्रवणाय धनधान्याधिपतये धनधान्यसमृद्धिं मे देहि दापय स्वाहा";
export const KUBERA_DIKPALA_FIRST = 7;

const KUBERA: DrikYantra = {
  id: "kubera",
  intro: {
    mantra: { ne: "ॐ यक्षाय कुबेराय वैश्रवणाय धनधान्याधिपतये धनधान्यसमृद्धिं मे देहि दापय स्वाहा ॥", en: "Om Yakshaya Kuberaya Vaishravanaya Dhanadhanyadhipataye Dhanadhanyasamriddhim Me Dehi Dapaya Svaha" },
    mantraNote: {
      ne: "कुबेरको मन्त्र। सुरु «ॐ यक्षाय कुबेराय» षट्कोणको बीचमा, बाँकी षट्कोण वरिपरि घेरामा लेखिन्छ।",
      en: "Kubera's mantra. It begins «ॐ यक्षाय कुबेराय» in the middle of the shatkona and runs on round it.",
    },
    facts: facts(
      ["षट्कोण, छवटै कुनामा «सौं» र १–६ अङ्क", "A shatkona with «सौं» and the numbers 1–6 in its six points"],
      ["षट्कोण वरिपरि मन्त्र, एक रेखाको भूपुर", "The mantra round the shatkona, a one-line bhupura"],
      ["भूपुर बाहिर दश दिक्पालका अङ्क ७–२६", "The ten dikpalas' numbers 7–26 outside the bhupura"],
    ),
  },
  steps: [
    centreStep,
    { ...shatkonaStep(""), body: { ne: "केन्द्रबाट R अर्धव्यासको वृत्तमा दुई समबाहु त्रिकोण कोर्नुहोस्: एउटाको टुप्पो माथि, अर्कोको तल। यो यन्त्रमा वृत्त कोरिँदैन।", en: "Draw two equilateral triangles on a circle of radius R, one pointing up and one down. This yantra keeps no circle." } },
    centreText(KUBERA_CENTRE),
    { ...pointNumbers(KUBERA_POINTS), body: { ne: "छवटै कुनामा «सौं» र तल पूजाको क्रम: माथि ६, दायाँ माथि १, दायाँ तल २, बायाँ तल ३, बायाँ माथि ४, तल ५।", en: "In all six points write «सौं» with the puja order below it: top 6, upper right 1, lower right 2, lower left 3, upper left 4, bottom 5." } },
    {
      title: { ne: "मन्त्रको घेरा", en: "Mantra round the shatkona" },
      body: { ne: "षट्कोण वरिपरि माथिबाट दक्षिणावर्त लेख्नुहोस्: «वैश्रवणाय धनधान्याधिपतये धनधान्यसमृद्धिं मे देहि दापय स्वाहा»।", en: "Round the shatkona, clockwise from the top, write «वैश्रवणाय धनधान्याधिपतये धनधान्यसमृद्धिं मे देहि दापय स्वाहा»." },
    },
    bhupuraStep(1),
    dikpalaNumbers(KUBERA_DIKPALA_FIRST),
  ],
};

// ── Shiva (Panchakshari) ─────────────────────────────────────────────────────

export const SHIVA_CENTRE = ["ॐ", "नमः शिवाय"];
export const SHIVA_POINTS = pts(2, null, 3, 4, 5, 1);
/** Numbers in the gaps between the points and the circle, by angle. */
export const SHIVA_GAPS: { deg: number; n: number }[] = [
  { deg: 120, n: 6 },
  { deg: 60, n: 7 },
  { deg: 0, n: 8 },
  { deg: -120, n: 9 },
  { deg: 180, n: 10 },
];
export const SHIVA_PETALS: PetalPairs = [[13, 25], [14, 26], [15, 19], [16, 20], [17, 21], [18, 22], [11, 23], [12, 24]];
export const SHIVA_DIKPALA_FIRST = 27;

const SHIVA: DrikYantra = {
  id: "shiva",
  intro: {
    mantra: { ne: "ॐ नमः शिवाय ॥", en: "Om Namah Shivaya" },
    mantraNote: { ne: "शिवको पञ्चाक्षर मन्त्र। यो यन्त्रलाई शिव पञ्चाक्षरी यन्त्र पनि भनिन्छ।", en: "Shiva's five-syllable mantra. This is also called the Shiva Panchakshari Yantra." },
    facts: facts(
      ["वृत्तभित्र षट्कोण, बीचमा «ॐ नमः शिवाय»", "A shatkona in a circle, «ॐ नमः शिवाय» in its middle"],
      ["आठ पत्रमा दुई-दुई अङ्क (११–२६)", "Two numbers in each of the eight petals (11–26)"],
      ["एक रेखाको भूपुर, बाहिर दिक्पालका अङ्क २७–४६", "A one-line bhupura with the dikpalas' numbers 27–46 outside"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    shatkonaStep(""),
    centreText(SHIVA_CENTRE),
    {
      title: { ne: "१ देखि १० सम्म", en: "Numbers 1 to 10" },
      body: {
        ne: "कुनामा: बायाँ माथि १, माथि २, दायाँ तल ३, तल ४, बायाँ तल ५ (दायाँ माथि खाली)। कुना र वृत्तबीचका खाली ठाउँमा: बायाँ माथि ६, दायाँ माथि ७, दायाँ ८, बायाँ तल ९, बायाँ १०।",
        en: "In the points: upper left 1, top 2, lower right 3, bottom 4, lower left 5 (upper right left empty). In the spaces between the points and the circle: upper left 6, upper right 7, right 8, lower left 9, left 10.",
      },
    },
    petalStep(8, pairsText(SHIVA_PETALS)),
    bhupuraStep(1),
    dikpalaNumbers(SHIVA_DIKPALA_FIRST),
  ],
};

// ── Kamala and Vakratunda Ganesha (the same frame: shatkona 1–6, petals 7–22, bhupura 23–42) ──

/** Petals from the top clockwise; the numbering starts at the bottom (West) petal. */
export const PETALS_7_TO_22: PetalPairs = [[11, 19], [12, 20], [13, 21], [14, 22], [7, 15], [8, 16], [9, 17], [10, 18]];
export const POINTS_1_TO_6 = pts(6, 1, 2, 5, 3, 4);

const KAMALA: DrikYantra = {
  id: "kamala",
  intro: {
    mantra: { ne: "श्रीं ॥", en: "Shreem" },
    mantraNote: { ne: "कमलाको एकाक्षरी मन्त्र, श्रीबीज। यन्त्रको बीचमा यही लेखिन्छ।", en: "Kamala's one-syllable mantra, the Shri bija. It is written in the middle of the yantra." },
    facts: facts(
      ["वृत्तभित्र षट्कोण, बीचमा «श्रीं», कुनामा १–६", "A shatkona in a circle, «श्रीं» in the middle, 1–6 in the points"],
      ["आठ पत्रमा ७–२२", "7–22 in the eight petals"],
      ["दुई रेखाको भूपुर, बाहिर दिक्पालका अङ्क २३–४२", "A two-line bhupura with the dikpalas' numbers 23–42 outside"],
      ["दशमहाविद्यामा कमलाको मूल मन्त्र: «ॐ ह्रीं अष्टमहालक्ष्म्यै नमः»", "As a Dasha Mahavidya, Kamala's root mantra is «ॐ ह्रीं अष्टमहालक्ष्म्यै नमः»"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    shatkonaStep(""),
    centreText(["श्रीं"]),
    pointNumbers(POINTS_1_TO_6),
    petalStep(8, FROM_WEST),
    bhupuraStep(2),
    dikpalaNumbers(23),
  ],
};

export const VAKRATUNDA_CENTRE = ["ॐ", "वक्रतुण्डाय हुम्"];

const VAKRATUNDA: DrikYantra = {
  id: "vakratunda",
  intro: {
    mantra: { ne: "ॐ वक्रतुण्डाय हुम् ॥", en: "Om Vakratundaya Hum" },
    mantraNote: { ne: "वक्रतुण्ड गणेशको षडक्षर मन्त्र। यन्त्रको बीचमा यही लेखिन्छ।", en: "The six-syllable mantra of Vakratunda Ganesha. It is written in the middle of the yantra." },
    facts: facts(
      ["वृत्तभित्र षट्कोण, बीचमा «ॐ वक्रतुण्डाय हुम्», कुनामा १–६", "A shatkona in a circle, «ॐ वक्रतुण्डाय हुम्» in the middle, 1–6 in the points"],
      ["आठ पत्रमा ७–२२, पत्र वरिपरि वृत्त", "7–22 in the eight petals, a circle round the petals"],
      ["दुई रेखाको भूपुर, बाहिर दिक्पालका अङ्क २३–४२", "A two-line bhupura with the dikpalas' numbers 23–42 outside"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    shatkonaStep(""),
    centreText(VAKRATUNDA_CENTRE),
    pointNumbers(POINTS_1_TO_6),
    { ...petalStep(8, FROM_WEST), body: { ne: "वृत्तबाहिर आठ पत्र कोर्नुहोस् र पत्र वरिपरि अर्को वृत्त। हरेक पत्रमा दुई अङ्क: तलको पत्रबाट दक्षिणावर्त भित्र ७–१४, बाहिर १५–२२।", en: "Draw eight petals outside the circle and another circle round them. Each petal holds two numbers: clockwise from the bottom petal, 7–14 inside and 15–22 outside." } },
    bhupuraStep(2),
    dikpalaNumbers(23),
  ],
};

// ── Rama, Krishna, Vishnu: shatkona with numbers, petals, bhupura ────────────

export const RAMA_CENTRE = ["ॐ", "रां रामाय", "नमः"];
export const KRISHNA_CENTRE = ["क्लीं कृष्णाय", "गोविन्दाय", "गोपीजनवल्लभाय", "स्वाहा।"];
export const VISHNU_CENTRE = ["ॐ", "नमो भगवते", "वासुदेवाय"];
export const POINTS_RAMA = pts(5, 1, 2, 6, 3, 4);
export const POINTS_VISHNU = pts(5, 1, 2, null, 3, 4);

const RAMA: DrikYantra = {
  id: "rama",
  intro: {
    mantra: { ne: "ॐ रां रामाय नमः ॥", en: "Om Ram Ramaya Namah" },
    mantraNote: { ne: "रामको बीज मन्त्र। यन्त्रको बीचमा यही लेखिन्छ।", en: "Rama's bija mantra. It is written in the middle of the yantra." },
    facts: facts(
      ["वृत्तभित्र षट्कोण, बीचमा «ॐ रां रामाय नमः»", "A shatkona in a circle, «ॐ रां रामाय नमः» in the middle"],
      ["कुनामा १–६, बाहिर आठ पत्र", "1–6 in the points, eight petals outside"],
      ["एक रेखाको भूपुर", "A one-line bhupura"],
    ),
  },
  steps: [centreStep, circleStep, shatkonaStep(""), centreText(RAMA_CENTRE), pointNumbers(POINTS_RAMA), petalStep(8), bhupuraStep(1)],
};

const KRISHNA: DrikYantra = {
  id: "krishna",
  intro: {
    mantra: { ne: "क्लीं कृष्णाय गोविन्दाय गोपीजनवल्लभाय स्वाहा ॥", en: "Kleem Krishnaya Govindaya Gopijanavallabhaya Svaha" },
    mantraNote: { ne: "कृष्णको अष्टादशाक्षर (अठार अक्षरको) मन्त्र। यन्त्रको बीचमा यही लेखिन्छ।", en: "Krishna's eighteen-syllable mantra. It is written in the middle of the yantra." },
    facts: facts(
      ["वृत्तभित्र षट्कोण, बीचमा अठार अक्षरको मन्त्र", "A shatkona in a circle, the eighteen-syllable mantra in the middle"],
      ["कुनामा १–६, बाहिर आठ पत्र", "1–6 in the points, eight petals outside"],
      ["एक रेखाको भूपुर", "A one-line bhupura"],
    ),
  },
  steps: [centreStep, circleStep, shatkonaStep(""), centreText(KRISHNA_CENTRE), pointNumbers(POINTS_RAMA), petalStep(8), bhupuraStep(1)],
};

const VISHNU: DrikYantra = {
  id: "vishnu",
  intro: {
    mantra: { ne: "ॐ नमो भगवते वासुदेवाय ॥", en: "Om Namo Bhagavate Vasudevaya" },
    mantraNote: { ne: "विष्णुको द्वादशाक्षर (बाह्र अक्षरको) मन्त्र। यन्त्रको बीचमा यही लेखिन्छ।", en: "Vishnu's twelve-syllable mantra. It is written in the middle of the yantra." },
    facts: facts(
      ["वृत्तभित्र षट्कोण, बीचमा द्वादशाक्षर मन्त्र, कुनामा १–५", "A shatkona in a circle, the twelve-syllable mantra in the middle, 1–5 in the points"],
      ["भित्र आठ पत्र, वृत्त, बाहिर बाह्र पत्र", "Eight petals, a circle, then twelve petals"],
      ["एक रेखाको भूपुर", "A one-line bhupura"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    shatkonaStep(""),
    centreText(VISHNU_CENTRE),
    pointNumbers(POINTS_VISHNU),
    petalStep(8),
    { ...petalStep(12), body: { ne: "आठ पत्र वरिपरि वृत्त कोरेर बाहिर बाह्र पत्र कोर्नुहोस्, पहिलो माथि।", en: "Circle the eight petals and draw twelve more petals outside, the first at the top." } },
    bhupuraStep(1),
  ],
};

// ── Hanuman ──────────────────────────────────────────────────────────────────

export const HANUMAN_CENTRE = ["ॐ", "हं हनुमते", "रुद्रात्मकाय", "हुं फट्"];
/** Petals from the top clockwise. */
export const HANUMAN_PETALS = [7, 8, 9, 10, 3, 4, 5, 6];

const HANUMAN: DrikYantra = {
  id: "hanuman",
  intro: {
    mantra: { ne: "ॐ हं हनुमते रुद्रात्मकाय हुं फट् ॥", en: "Om Ham Hanumate Rudratmakaya Hum Phat" },
    mantraNote: { ne: "हनुमानको मन्त्र। यन्त्रको बीचमा यही लेखिन्छ।", en: "Hanuman's mantra. It is written in the middle of the yantra." },
    facts: facts(
      ["वृत्तका दुवै छेउ दुई चापले छुट्टिएका, दायाँ १ र बायाँ २; बीचमा मन्त्र", "Two arcs cut a piece off each side of the circle, 1 on the right and 2 on the left; the mantra in the middle"],
      ["आठ पत्रमा ३–१०", "3–10 in the eight petals"],
      ["तीन रेखाको भूपुर", "A three-line bhupura"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    {
      title: { ne: "दुई चाप", en: "Two arcs" },
      body: { ne: "वृत्तभित्र दायाँ र बायाँ एक-एक चाप कोर्नुहोस्, केन्द्रतिर झुकेको, ताकि वृत्तका दुवै छेउमा एक-एक लेन्स आकारको भाग छुट्टियोस्। दायाँ भागमा १, बायाँमा २ लेख्नुहोस्।", en: "Draw an arc on the right and one on the left inside the circle, each bowing in toward the centre, so a lens-shaped piece is cut off each side of the circle. Write 1 in the right piece and 2 in the left." },
      geometry: { ne: "हरेक चाप वृत्तलाई तेर्सो रेखाभन्दा ३४° माथि र तल छुन्छ, र बीचमा केन्द्रबाट ०.६R सम्म भित्र आउँछ।", en: "Each arc meets the circle 34° above and below the horizontal and comes in to 0.6R from the centre at the middle." },
    },
    { title: { ne: "बीचमा मन्त्र", en: "Mantra in the middle" }, body: { ne: `बीचमा लेख्नुहोस्: ${HANUMAN_CENTRE.join(" / ")}।`, en: `Write in the middle: ${HANUMAN_CENTRE.join(" / ")}.` } },
    { ...petalStep(8), body: { ne: "वृत्तबाहिर आठ पत्र कोर्नुहोस्। तलको पत्रबाट दक्षिणावर्त ३ देखि १० लेख्नुहोस्।", en: "Draw eight petals outside the circle. Write 3 to 10 clockwise from the bottom petal." } },
    bhupuraStep(3),
  ],
};

// ── Durga ────────────────────────────────────────────────────────────────────

const DURGA: DrikYantra = {
  id: "durga",
  intro: {
    mantra: { ne: "ॐ ऐं ह्रीं क्लीं चामुण्डायै विच्चे ॥", en: "Om Aim Hreem Kleem Chamundayai Vichche" },
    mantraNote: {
      ne: "दुर्गाको नवार्ण मन्त्र। यन्त्रभित्र अक्षर लेखिँदैन; मन्त्र यहाँ पूजाका लागि मात्र दिइएको हो।",
      en: "Durga's nine-syllable (Navarna) mantra. Nothing is written inside the yantra; the mantra is given here for the puja only.",
    },
    facts: facts(
      ["बिन्दु, उल्टो त्रिकोण, षट्कोण", "Bindu, a downward triangle, a shatkona"],
      ["आठ पत्र, तीन रेखाको वृत्त", "Eight petals, a circle of three lines"],
      ["एक रेखाको भूपुर", "A one-line bhupura"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    shatkonaStep(""),
    {
      title: { ne: "त्रिकोण र बिन्दु", en: "Triangle and bindu" },
      body: { ne: "षट्कोणभित्रको षट्भुजमा टुप्पो तल भएको त्रिकोण कोर्नुहोस् र केन्द्रमा बिन्दु राख्नुहोस्।", en: "Inside the shatkona's hexagon draw a triangle pointing down and put the bindu at the centre." },
      geometry: { ne: "त्रिकोणका कुना षट्भुजका कुनामा छुन्छन्।", en: "The triangle's corners touch the hexagon's corners." },
    },
    {
      title: { ne: "आठ दलको कमल", en: "Lotus of eight petals" },
      body: { ne: "वृत्तबाहिर आठ पत्र कोर्नुहोस्, हरेक पत्रको टुप्पो षट्कोणका दुई कुनाबीच।", en: "Draw eight petals outside the circle, each tip between two points of the shatkona." },
      geometry: { ne: "टुप्पा अक्षबाट २२.५° सरेका, ४५° को फरकमा।", en: "The tips sit 22.5° off the axes, 45° apart." },
    },
    { title: { ne: "तीन रेखाको वृत्त", en: "Circle of three lines" }, body: { ne: "पत्र वरिपरि तीन वृत्त कोर्नुहोस्।", en: "Draw three circles round the petals." } },
    bhupuraStep(1),
  ],
};

// ── Shri Sukta ───────────────────────────────────────────────────────────────

const SHRI_SUKTA: DrikYantra = {
  id: "shri-sukta",
  intro: {
    mantra: { ne: "ॐ हिरण्यवर्णां हरिणीं सुवर्णरजतस्रजाम् । चन्द्रां हिरण्मयीं लक्ष्मीं जातवेदो म आवह ॥", en: "Om Hiranyavarnam Harinim Suvarnarajatasrajam, Chandram Hiranmayim Lakshmim Jatavedo Ma Avaha" },
    mantraNote: {
      ne: "श्रीसूक्तको पहिलो ऋचा। यो यन्त्रको बीज छैन; पत्रमा श्रीसूक्तका ऋचाले पूजा गरिन्छ।",
      en: "The first verse of the Shri Sukta. This yantra has no bija; its petals are worshipped with the Shri Sukta's verses.",
    },
    facts: facts(
      ["वृत्तभित्र षट्कोण", "A shatkona in a circle"],
      ["८, १२ र १६ पत्रका तीन कमल", "Three lotuses of 8, 12 and 16 petals"],
      ["दुई वीथिका (तीन वृत्त), एक रेखाको भूपुर", "Two vithikas (three circles) and a one-line bhupura"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    shatkonaStep(""),
    petalStep(8),
    { ...petalStep(12), body: { ne: "वृत्त कोरेर बाहिर बाह्र पत्र कोर्नुहोस्।", en: "Draw a circle and twelve petals outside it." } },
    { ...petalStep(16), body: { ne: "वृत्त कोरेर बाहिर सोह्र पत्र कोर्नुहोस्।", en: "Draw a circle and sixteen petals outside it." } },
    { title: { ne: "दुई वीथिका", en: "Two vithikas" }, body: { ne: "पत्र वरिपरि तीन वृत्त कोर्नुहोस्: तिनका बीचका दुई पट्टी वीथिका हुन्।", en: "Draw three circles round the petals: the two bands between them are the vithikas." } },
    bhupuraStep(1),
  ],
};

// ── Number squares ───────────────────────────────────────────────────────────

/** Lakshmi Chauntisa: every row, column and diagonal adds up to 34. */
export const CHAUNTISA_GRID = [
  [16, 9, 4, 5],
  [3, 6, 15, 10],
  [13, 12, 1, 8],
  [2, 7, 14, 11],
];
/**
 * Vyapara Vriddhi «शुभ» square (sum 162). Drik's picture prints the third row as ७९ ४ ८ १ and the last as
 * ४ ४ ७५ ७४, which add to 92 and 87; this is the square those rows break, every line adding to 162.
 */
export const VYAPARA_SHUBHA_GRID = [
  [73, 80, 2, 7],
  [6, 3, 77, 76],
  [79, 74, 8, 1],
  [4, 5, 75, 78],
];
/** «लाभ» square: the 3 × 3 square of 15. */
export const VYAPARA_LABHA_GRID = [
  [8, 1, 6],
  [3, 5, 7],
  [4, 9, 2],
];

const gridStep = (n: number): YantraStepText => ({
  title: { ne: `${devNum(n)} × ${devNum(n)} कोठा`, en: `${n} × ${n} grid` },
  body: { ne: `वर्ग कोरेर ${devNum(n)} × ${devNum(n)} कोठामा बाँड्नुहोस्।`, en: `Draw a square and divide it into ${n} × ${n} cells.` },
});
const gridNumbers = (grid: number[][], sum: number): YantraStepText => ({
  title: { ne: "अङ्क", en: "Numbers" },
  body: {
    ne: `हरफ-हरफ लेख्नुहोस्: ${grid.map((r) => r.map(devNum).join(" ")).join(" / ")}।`,
    en: `Write them row by row: ${grid.map((r) => r.join(" ")).join(" / ")}.`,
  },
  geometry: { ne: `हरेक हरफ, स्तम्भ र विकर्णको जोड ${devNum(sum)}।`, en: `Every row, column and diagonal adds up to ${sum}.` },
});

const CHAUNTISA: DrikYantra = {
  id: "chauntisa",
  intro: {
    mantra: { ne: "ॐ श्रीं ह्रीं श्रीं कमले कमलालये प्रसीद प्रसीद श्रीं ह्रीं श्रीं ॐ महालक्ष्म्यै नमः ॥", en: "Om Shreem Hreem Shreem Kamale Kamalalaye Praseeda Praseeda Shreem Hreem Shreem Om Mahalakshmyai Namah" },
    mantraNote: {
      ne: "चौंतीसा यन्त्र महालक्ष्मीको हो: १ देखि १६ सम्मका अङ्क जताबाट जोडे पनि ३४। मन्त्र पूजाका लागि दिइएको हो।",
      en: "The Chauntisa ('thirty-four') yantra belongs to Mahalakshmi: the numbers 1 to 16 add to 34 whichever way you add them. The mantra is for the puja.",
    },
    facts: facts(
      ["४ × ४ कोठामा १ देखि १६ सम्म एक-एक पटक", "1 to 16, once each, in a 4 × 4 grid"],
      ["हरेक हरफ, स्तम्भ र विकर्णको जोड ३४", "Every row, column and diagonal adds up to 34"],
      ["चार कुनाका चार २ × २ वर्गको जोड पनि ३४", "Each corner 2 × 2 block adds up to 34 too"],
    ),
  },
  steps: [gridStep(4), gridNumbers(CHAUNTISA_GRID, 34)],
};

const VYAPARA_VRIDDHI: DrikYantra = {
  id: "vyapara-vriddhi",
  intro: {
    mantra: { ne: "ॐ श्रीं ह्रीं क्लीं श्रीं लक्ष्मीरागच्छागच्छ मम मन्दिरे तिष्ठ तिष्ठ स्वाहा ॥", en: "Om Shreem Hreem Kleem Shreem Lakshmiragacchagaccha Mama Mandire Tishtha Tishtha Svaha" },
    mantraNote: {
      ne: "व्यापार वृद्धि यन्त्रमा «शुभ» र «लाभ» का दुई यन्त्र र दुई अङ्क वर्ग हुन्छन्। मन्त्र पूजाका लागि दिइएको हो; यन्त्रमा लेखिँदैन।",
      en: "The Vyapara Vriddhi Yantra pairs a «शुभ» and a «लाभ» yantra, each with a number square. The mantra is for the puja; it is not written on the yantra.",
    },
    facts: facts(
      ["शुभ: बाह्र-बाह्र पत्रका तीन तहको कमलभित्र वृत्त र त्रिकोणभित्र त्रिकोण", "Shubha: a circle in a lotus of three layers of twelve petals, with triangles nested inside"],
      ["लाभ: आठ पट्टीको घेराभित्र वृत्त र षट्कोण", "Labha: a circle in a ring of eight bars, with a shatkona inside"],
      ["शुभको ४ × ४ वर्गको जोड १६२, लाभको ३ × ३ वर्गको १५", "Shubha's 4 × 4 square adds up to 162, Labha's 3 × 3 square to 15"],
    ),
  },
  steps: [
    {
      title: { ne: "शुभ यन्त्र", en: "Shubha yantra" },
      body: { ne: "बायाँ माथि वृत्त कोरेर वरिपरि बाह्र-बाह्र पत्रका तीन तह कोर्नुहोस्: सबैभन्दा लामो बाहिर, बीचको तह त्यसका पत्रबीच, सबैभन्दा छोटो भित्र। वृत्तभित्र टुप्पो तल भएको त्रिकोण, त्यसभित्र टुप्पो माथिको, त्यसभित्र फेरि टुप्पो तलको सानो त्रिकोण।", en: "Top left, draw a circle with three layers of twelve petals round it: the longest outside, the middle layer between its petals, the shortest inside. In the circle draw a triangle pointing down, inside it one pointing up, and inside that a small one pointing down." },
    },
    {
      title: { ne: "लाभ यन्त्र", en: "Labha yantra" },
      body: { ne: "दायाँ माथि वृत्त र वरिपरि आठ पट्टी कोर्नुहोस्। वृत्तभित्र षट्कोण।", en: "Top right, draw a circle with eight bars round it and a shatkona inside." },
    },
    { ...gridStep(4), body: { ne: "शुभ यन्त्रमुनि ४ × ४ कोठा कोरेर लेख्नुहोस्: ७३ ८० २ ७ / ६ ३ ७७ ७६ / ७९ ७४ ८ १ / ४ ५ ७५ ७८।", en: "Below the Shubha yantra draw a 4 × 4 grid and write: 73 80 2 7 / 6 3 77 76 / 79 74 8 1 / 4 5 75 78." }, geometry: { ne: "हरेक हरफ, स्तम्भ र विकर्णको जोड १६२।", en: "Every row, column and diagonal adds up to 162." } },
    { ...gridStep(3), body: { ne: "लाभ यन्त्रमुनि ३ × ३ कोठा कोरेर लेख्नुहोस्: ८ १ ६ / ३ ५ ७ / ४ ९ २।", en: "Below the Labha yantra draw a 3 × 3 grid and write: 8 1 6 / 3 5 7 / 4 9 2." }, geometry: { ne: "हरेक हरफ, स्तम्भ र विकर्णको जोड १५।", en: "Every row, column and diagonal adds up to 15." } },
  ],
};

/** The dhyana verse printed on the Lakshmi Ganesha yantra. */
export const LAKSHMI_GANESHA_SHLOKA = "दन्ताभये चक्रवरौ दधानं कराग्रगं स्वर्णघटं त्रिनेत्रम्। धृताब्जयालिङ्गितमब्धिपुत्र्या लक्ष्मीगणेशं कनकाभमीडे॥";

const LAKSHMI_GANESHA: DrikYantra = {
  id: "lakshmi-ganesha",
  intro: {
    mantra: { ne: LAKSHMI_GANESHA_SHLOKA, en: "Dantabhaye Chakravarau Dadhanam Karagragam Svarnaghatam Trinetram, Dhritabjayalingitam Abdhiputrya Lakshmiganesham Kanakabham Ide" },
    mantraNote: {
      ne: "लक्ष्मी-गणेशको ध्यान श्लोक, यन्त्रको बीचमुनि छापिन्छ: हातमा दाँत, अभय, चक्र, वर र सुनको घडा लिएका, तीन आँखा भएका, कमल समातेकी समुद्रकी छोरी (लक्ष्मी) ले अँगालेका, सुनझैँ चम्किला लक्ष्मी-गणेशको स्तुति गर्छु।",
      en: "The dhyana verse of Lakshmi and Ganesha, printed below the middle of the yantra: I praise the golden Lakshmi-Ganesha, three-eyed, holding a tusk, the gesture of fearlessness, a discus, the gesture of boons and a golden pot, embraced by the ocean's daughter (Lakshmi) who holds a lotus.",
    },
    facts: facts(
      ["बायाँ लक्ष्मी यन्त्र: वृत्तभित्र त्रिकोणभित्र त्रिकोण र बिन्दु, आठ र सोह्र पत्र, दुई रेखाको भूपुर", "Left, the Lakshmi yantra: triangles and a bindu in a circle, eight and sixteen petals, a two-line bhupura"],
      ["दायाँ गणेश यन्त्र: वृत्तभित्र षट्कोण, आठ पत्र, दुई रेखाको भूपुर", "Right, the Ganesha yantra: a shatkona in a circle, eight petals, a two-line bhupura"],
      ["माथि बीचमा ३ × ३ वर्ग (जोड १५), बीचमा स्वस्तिक, कुनामा «शुभ» र «लाभ»", "A 3 × 3 square (sum 15) at the top, a swastika in the middle, «शुभ» and «लाभ» in the corners"],
    ),
  },
  steps: [
    {
      title: { ne: "लक्ष्मी यन्त्र", en: "Lakshmi yantra" },
      body: {
        ne: "बायाँ तल वृत्त कोरेर भित्र टुप्पो माथि भएको त्रिकोण, त्यसका भुजाका बीच जोडेर उल्टो त्रिकोण, बीचमा सानो त्रिकोण र बिन्दु कोर्नुहोस्। वृत्तबाहिर आठ पत्र, वृत्त, सोह्र पत्र, दुई वृत्त र दुई रेखाको भूपुर।",
        en: "Bottom left, draw a circle with a triangle pointing up inside, join the midpoints of its sides into a downward triangle, and put a small triangle and the bindu in the middle. Outside: eight petals, a circle, sixteen petals, two circles and a two-line bhupura.",
      },
    },
    {
      title: { ne: "गणेश यन्त्र", en: "Ganesha yantra" },
      body: { ne: "दायाँ तल वृत्तभित्र षट्कोण, वृत्तबाहिर आठ पत्र र दुई रेखाको भूपुर कोर्नुहोस्।", en: "Bottom right, draw a shatkona in a circle, eight petals outside it and a two-line bhupura." },
    },
    { ...gridStep(3), body: { ne: "माथि बीचमा ३ × ३ कोठा कोरेर लेख्नुहोस्: ८ १ ६ / ३ ५ ७ / ४ ९ २।", en: "At the top in the middle draw a 3 × 3 grid and write: 8 1 6 / 3 5 7 / 4 9 2." }, geometry: { ne: "हरेक हरफ, स्तम्भ र विकर्णको जोड १५।", en: "Every row, column and diagonal adds up to 15." } },
    {
      title: { ne: "स्वस्तिक, शुभ र लाभ", en: "Swastika, Shubha and Labha" },
      body: { ne: "बीचमा स्वस्तिक कोर्नुहोस्, माथि बायाँ «शुभ» र दायाँ «लाभ» लेख्नुहोस्।", en: "Draw a swastika in the middle and write «शुभ» top left and «लाभ» top right." },
    },
  ],
};

// ── Dasha Mahavidya (drikpanchang.com/vedic-mantra/goddesses/parvati/mahavidya/mahavidya-yantras.html) ──
// Drik shows each as a picture with its moola mantra and nothing written inside the yantra. All ten
// stand in the same two-line bhupura with four gates. Shodashi is the Shri Chakra (drawn by the Shri Yantra
// guide) and Kamala is the Kamala yantra above.

const st = (ne: string, en: string, bodyNe: string, bodyEn: string, geometry?: Bi): YantraStepText => ({ title: { ne, en }, body: { ne: bodyNe, en: bodyEn }, ...(geometry ? { geometry } : {}) });
const mvIntro = (mantra: string, en: string, noteNe: string, noteEn: string, f: [string, string][]): YantraIntro => ({
  mantra: { ne: `${mantra} ॥`, en },
  mantraNote: { ne: `${noteNe} यन्त्रभित्र अक्षर लेखिँदैन; मन्त्र जपका लागि हो।`, en: `${noteEn} Nothing is written inside the yantra; the mantra is for japa.` },
  facts: facts(...f, ["दुई रेखाको भूपुर, चारै दिशामा ढोका", "A two-line bhupura with a gate on each side"]),
});
const petals8 = st("आठ दलको कमल", "Lotus of eight petals", "वृत्तबाहिर आठ पत्र कोर्नुहोस्, पहिलो माथि।", "Draw eight petals outside the circle, the first at the top.", { ne: "हरेक पत्रले ४५° ओगट्छ।", en: "Each petal spans 45°." });
const bhupura2 = bhupuraStep(2);
const shatkonaIn = st("षट्कोण", "Shatkona", "वृत्तभित्र दुई समबाहु त्रिकोण कोर्नुहोस्: एउटाको टुप्पो माथि, अर्कोको तल।", "Draw two equilateral triangles in the circle, one pointing up and one down.", { ne: "छवटै कुना वृत्तमा, ६०° को फरकमा।", en: "All six points on the circle, 60° apart." });
const innerTriangle = st("भित्री त्रिकोण", "Inner triangle", "षट्कोणभित्रको षट्भुजमा टुप्पो तल भएको त्रिकोण कोर्नुहोस्।", "Inside the shatkona's hexagon draw a triangle pointing down.");

const KALI: DrikYantra = {
  id: "kali",
  intro: mvIntro("ॐ क्रीं क्रीं क्रीं हूँ हूँ ह्रीं ह्रीं दक्षिणे कालिके क्रीं क्रीं क्रीं हूँ हूँ ह्रीं ह्रीं स्वाहा", "Om Kreem Kreem Kreem Hum Hum Hreem Hreem Dakshine Kalike Kreem Kreem Kreem Hum Hum Hreem Hreem Svaha", "दक्षिणकालीको बाईस अक्षरको मूल मन्त्र।", "Dakshina Kali's twenty-two-syllable root mantra.", [
    ["बिन्दु र एकभित्र अर्को पाँच उल्टा त्रिकोण", "A bindu in five nested downward triangles"],
    ["तीन वृत्त, आठ पत्र र बाहिरी वृत्त", "Three circles, eight petals and an outer circle"],
  ]),
  steps: [
    centreStep,
    st("बिन्दु र पाँच त्रिकोण", "Bindu and five triangles", "केन्द्रमा बिन्दु राखेर वरिपरि टुप्पो तल भएका पाँच त्रिकोण कोर्नुहोस्, सानोदेखि ठूलोसम्म, एकभित्र अर्को।", "Put the bindu at the centre and draw five triangles pointing down round it, small to large, one inside the next.", { ne: "पाँचै त्रिकोणको केन्द्र एउटै; सबैभन्दा ठूलोका कुना ०.५८R मा।", en: "All five share one centre; the largest has its corners at 0.58R." }),
    st("तीन वृत्त", "Three circles", "त्रिकोण वरिपरि तीन वृत्त कोर्नुहोस्।", "Draw three circles round the triangles."),
    { ...petals8, body: { ne: "तीन वृत्तबाहिर आठ पत्र कोर्नुहोस्, पहिलो माथि, र पत्रका टुप्पा छुने गरी वृत्त।", en: "Draw eight petals outside the three circles, the first at the top, and a circle touching their tips." } },
    bhupura2,
  ],
};

const TARA: DrikYantra = {
  id: "tara",
  intro: mvIntro("ॐ ह्रीं स्त्रीं हुं फट्", "Om Hreem Streem Hum Phat", "ताराको पञ्चाक्षर मूल मन्त्र; «स्त्रीं» ताराको बीज।", "Tara's five-syllable root mantra; «स्त्रीं» is Tara's bija.", [
    ["वृत्तभित्र एउटा ठूलो उल्टो त्रिकोण", "One large downward triangle in a circle"],
    ["आठ पत्र", "Eight petals"],
  ]),
  steps: [
    centreStep,
    circleStep,
    st("उल्टो त्रिकोण", "Downward triangle", "वृत्तभित्र टुप्पो तल भएको समबाहु त्रिकोण कोर्नुहोस्; तीनै कुना वृत्तमा छुन्छन्।", "Draw an equilateral triangle pointing down in the circle; all three corners touch it."),
    petals8,
    bhupura2,
  ],
};

const BHUVANESHVARI: DrikYantra = {
  id: "bhuvaneshvari",
  intro: mvIntro("ॐ ऐं ह्रीं श्रीं नमः", "Om Aim Hreem Shreem Namah", "भुवनेश्वरीको मूल मन्त्र; «ह्रीं» भुवनेश्वरीको (मायाको) बीज।", "Bhuvaneshvari's root mantra; «ह्रीं» is her bija, the bija of maya.", [
    ["षट्कोणभित्र उल्टो त्रिकोण, वरिपरि वृत्त", "A downward triangle in a shatkona, inside a circle"],
    ["आठ-आठ पत्रका दुई घेरा", "Two rings of eight petals"],
  ]),
  steps: [centreStep, circleStep, shatkonaIn, innerTriangle, petals8, st("बाहिरी आठ पत्र", "Outer eight petals", "भित्री पत्रकै सिधमा, पछाडिपट्टि आठ ठूला पत्र कोर्नुहोस्।", "Behind the inner petals, in line with them, draw eight larger petals."), bhupura2],
};

const TRIPURABHAIRAVI: DrikYantra = {
  id: "tripurabhairavi",
  intro: mvIntro("ॐ ह्रीं भैरवी क्लौं ह्रीं स्वाहा", "Om Hreem Bhairavi Klaum Hreem Svaha", "त्रिपुरभैरवीको मूल मन्त्र।", "Tripurabhairavi's root mantra.", [
    ["बिन्दु र एकभित्र अर्को नौ उल्टा त्रिकोण", "A bindu in nine nested downward triangles"],
    ["वृत्त र आठ पत्र", "A circle and eight petals"],
  ]),
  steps: [
    centreStep,
    circleStep,
    st("बिन्दु र नौ त्रिकोण", "Bindu and nine triangles", "केन्द्रमा बिन्दु राखेर वरिपरि टुप्पो तल भएका नौ त्रिकोण कोर्नुहोस्, एकभित्र अर्को; सबैभन्दा ठूलो वृत्तमा छुन्छ।", "Put the bindu at the centre and draw nine triangles pointing down round it, one inside the next; the largest touches the circle."),
    { ...petals8, body: { ne: "वृत्तबाहिर आठ पत्र कोर्नुहोस् र पत्रका टुप्पा छुने गरी अर्को वृत्त।", en: "Draw eight petals outside the circle and another circle touching their tips." } },
    bhupura2,
  ],
};

const CHHINNAMASTA: DrikYantra = {
  id: "chhinnamasta",
  intro: mvIntro("श्रीं ह्रीं क्लीं ऐं वज्रवैरोचनीयै हूं हूं फट् स्वाहा", "Shreem Hreem Kleem Aim Vajra Vairochaniyai Hum Hum Phat Svaha", "छिन्नमस्ताको मूल मन्त्र; «वज्रवैरोचनी» छिन्नमस्ताकै नाम।", "Chhinnamasta's root mantra; «वज्रवैरोचनी» is her name.", [
    ["वृत्तभित्र ठूलो उल्टो त्रिकोण", "A large downward triangle in a circle"],
    ["त्रिकोणभित्र दुई रेखाको वृत्त र सानो उल्टो त्रिकोण", "Inside it a two-line circle holding a small downward triangle"],
    ["आठ पत्र", "Eight petals"],
  ]),
  steps: [
    centreStep,
    circleStep,
    st("ठूलो त्रिकोण", "Large triangle", "वृत्तभित्र टुप्पो तल भएको समबाहु त्रिकोण कोर्नुहोस्।", "Draw an equilateral triangle pointing down in the circle."),
    st("भित्री वृत्त र सानो त्रिकोण", "Inner circle and small triangle", "त्रिकोणका तीनै भुजा छुने दुई रेखाको वृत्त कोरेर भित्र सानो उल्टो त्रिकोण कोर्नुहोस्।", "Draw a two-line circle touching the triangle's three sides and a small downward triangle inside it.", { ne: "भित्री वृत्तको अर्धव्यास R ÷ २।", en: "The inner circle's radius is R ÷ 2." }),
    petals8,
    bhupura2,
  ],
};

const DHUMAVATI: DrikYantra = {
  id: "dhumavati",
  intro: mvIntro("ॐ धूं धूं धूमावती देव्यै स्वाहा", "Om Dhum Dhum Dhumavati Devyai Svaha", "धूमावतीको मूल मन्त्र; «धूं» धूमावतीको बीज।", "Dhumavati's root mantra; «धूं» is her bija.", [
    ["वृत्तभित्र षट्कोण, षट्भुजभित्र उल्टो त्रिकोण", "A shatkona in a circle, a downward triangle in its hexagon"],
    ["आठ पत्र", "Eight petals"],
  ]),
  steps: [centreStep, circleStep, shatkonaIn, { ...innerTriangle, geometry: { ne: "त्रिकोणका कुना षट्भुजका भुजाको बीचमा छुन्छन्।", en: "The triangle's corners touch the middle of the hexagon's sides." } }, petals8, bhupura2],
};

const BAGALAMUKHI: DrikYantra = {
  id: "bagalamukhi",
  intro: mvIntro("ॐ ह्लीं बगलामुखी देव्यै ह्लीं ॐ नमः", "Om Hleem Bagalamukhi Devyai Hleem Om Namah", "बगलामुखीको मूल मन्त्र; «ह्लीं» बगलामुखीको (स्तम्भनको) बीज।", "Bagalamukhi's root mantra; «ह्लीं» is her bija, the bija of stambhana (stilling).", [
    ["बिन्दु, उल्टो त्रिकोण र षट्कोण", "A bindu, a downward triangle and a shatkona"],
    ["आठ पत्र, दुई वृत्तको पट्टी र सोह्र पत्र", "Eight petals, a band of two circles and sixteen petals"],
  ]),
  steps: [
    centreStep,
    circleStep,
    shatkonaIn,
    { ...innerTriangle, body: { ne: "षट्भुजभित्र टुप्पो तल भएको त्रिकोण कोरेर केन्द्रमा बिन्दु राख्नुहोस्।", en: "Draw a triangle pointing down in the hexagon and put the bindu at the centre." } },
    petals8,
    st("पट्टी र सोह्र पत्र", "Band and sixteen petals", "आठ पत्र वरिपरि दुई वृत्तको पट्टी कोरेर बाहिर सोह्र पत्र कोर्नुहोस्।", "Draw a band of two circles round the eight petals and sixteen petals outside it.", { ne: "हरेक पत्रले २२.५° ओगट्छ।", en: "Each petal spans 22.5°." }),
    bhupura2,
  ],
};

const MATANGI: DrikYantra = {
  id: "matangi",
  intro: mvIntro("ॐ ह्रीं ऐं भगवती मतङ्गेश्वरी श्रीं स्वाहा", "Om Hreem Aim Bhagavati Matangeshvari Shreem Svaha", "मातङ्गीको मूल मन्त्र।", "Matangi's root mantra.", [
    ["षट्कोणभित्र उल्टो त्रिकोण, वरिपरि वृत्त", "A downward triangle in a shatkona, inside a circle"],
    ["आठ पत्र र सोह्र पत्र", "Eight petals and sixteen petals"],
  ]),
  steps: [
    centreStep,
    circleStep,
    shatkonaIn,
    innerTriangle,
    petals8,
    st("सोह्र पत्र", "Sixteen petals", "आठ पत्र वरिपरि वृत्त कोरेर बाहिर सोह्र पत्र कोर्नुहोस्।", "Circle the eight petals and draw sixteen petals outside.", { ne: "हरेक पत्रले २२.५° ओगट्छ।", en: "Each petal spans 22.5°." }),
    bhupura2,
  ],
};

export const SHODASHI_INTRO: YantraIntro = mvIntro("ॐ ऐं ह्रीं श्रीं त्रिपुरसुन्दर्यै नमः", "Om Aim Hreem Shreem Tripurasundaryai Namah", "षोडशी (त्रिपुरसुन्दरी) को मूल मन्त्र। षोडशीको यन्त्र श्रीचक्र नै हो।", "The root mantra of Shodashi (Tripurasundari). Shodashi's yantra is the Shri Chakra itself.", [
  ["षोडशीको यन्त्र श्रीचक्र हो: नौ त्रिकोणबाट बनेका ४३ त्रिकोण", "Shodashi's yantra is the Shri Chakra: 43 triangles made by nine"],
  ["आठ र सोह्र पत्र, तीन वृत्त", "Eight and sixteen petals, three circles"],
]);
/** Dasha Mahavidya Kamala: same yantra as Kamala above, worshipped with this mantra on Drik's Mahavidya page. */
export const KAMALA_MAHAVIDYA_MANTRA = "ॐ ह्रीं अष्टमहालक्ष्म्यै नमः";

// ── Saraswati (Drik's 400px picture on its Saraswati mantra page) ────────────

export const SARASWATI_CENTRE = ["वद वद", "वाग्वादिनी", "स्वाहा"];
/** The six limbs in the shatkona's points, numbered as Drik numbers them (1 upper right … 6 top). */
export const SARASWATI_ANGAS: { deg: number; n: number; lines: string[] }[] = [
  { deg: 30, n: 1, lines: ["हृदयाय", "नमः"] },
  { deg: -30, n: 2, lines: ["शिरसे", "स्वाहा"] },
  { deg: -150, n: 3, lines: ["शिखायै", "वषट्"] },
  { deg: 150, n: 4, lines: ["कवचाय", "हुम्"] },
  { deg: -90, n: 5, lines: ["नेत्रत्रयाय", "वौषट्"] },
  { deg: 90, n: 6, lines: ["अस्त्राय", "फट्"] },
];
/** The eight Matrikas in the petals from the top clockwise, as printed («वाराही नमः ११» at the top). */
export const SARASWATI_PETALS: { name: string; n: number }[] = [
  { name: "वाराही", n: 11 }, { name: "इन्द्राणी", n: 12 }, { name: "चामुण्डा", n: 13 }, { name: "महालक्ष्मी", n: 14 },
  { name: "ब्राह्मी", n: 7 }, { name: "माहेश्वरी", n: 8 }, { name: "कौमारी", n: 9 }, { name: "वैष्णवी", n: 10 },
];
/** The bhupura's twenty lines in dikpala order (E, SE, S, SW, W, NW, N, NE, Brahma, Ananta): dikpala 15–24, weapon 25–34. */
export const SARASWATI_DIKPALAS: [string, string][] = [
  ["लं इन्द्राय नमः", "वं वज्राय नमः"], ["रं अग्नये नमः", "शं शक्तये नमः"], ["मं यमाय नमः", "दं दण्डाय नमः"], ["क्षं निर्ऋतये नमः", "खं खड्गाय नमः"],
  ["वं वरुणाय नमः", "पं पाशाय नमः"], ["यं वायवे नमः", "अं अङ्कुशाय नमः"], ["कुं कुबेराय नमः", "गं गदायै नमः"], ["हं ईशानाय नमः", "त्रिं त्रिशूलाय नमः"],
  ["आं ब्रह्मणे नमः", "पं पद्माय नमः"], ["ह्रीं अनन्ताय नमः", "चं चक्राय नमः"],
];

const SARASWATI: DrikYantra = {
  id: "sarasvati",
  intro: {
    mantra: { ne: "ॐ ऐं सरस्वत्यै नमः ॥", en: "Om Aim Sarasvatyai Namah" },
    mantraNote: {
      ne: "सरस्वतीको मूल मन्त्र, यन्त्रमुनि लेखिन्छ। बीचको «वद वद वाग्वादिनी स्वाहा» सरस्वतीको दशाक्षर मन्त्र हो।",
      en: "Saraswati's root mantra, written below the yantra. The «वद वद वाग्वादिनी स्वाहा» in the centre is her ten-syllable mantra.",
    },
    facts: facts(
      ["षट्कोणभित्र उल्टो त्रिकोणमा दशाक्षर मन्त्र, कुनामा छ अङ्ग (१–६)", "The ten-syllable mantra in a downward triangle inside a shatkona, the six limbs in its points (1–6)"],
      ["आठ पत्रमा अष्टमातृका (७–१४)", "The eight Matrikas in the eight petals (7–14)"],
      ["भूपुरमा दश दिक्पाल (१५–२४) र तिनका आयुध (२५–३४), बीजसहित", "The ten dikpalas (15–24) and their weapons (25–34) in the bhupura, with their bijas"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    shatkonaStep(""),
    st("बीचको त्रिकोण र मन्त्र", "Centre triangle and mantra", "षट्भुजभित्र टुप्पो तल भएको त्रिकोण कोरेर भित्र लेख्नुहोस्: वद वद / वाग्वादिनी / स्वाहा।", "Draw a triangle pointing down in the hexagon and write inside it: वद वद / वाग्वादिनी / स्वाहा."),
    st("कुनामा छ अङ्ग", "The six limbs in the points", "कुनामा अङ्क सहित: दायाँ माथि हृदयाय नमः १, दायाँ तल शिरसे स्वाहा २, बायाँ तल शिखायै वषट् ३, बायाँ माथि कवचाय हुम् ४, तल नेत्रत्रयाय वौषट् ५, माथि अस्त्राय फट् ६।", "With their numbers: upper right हृदयाय नमः 1, lower right शिरसे स्वाहा 2, lower left शिखायै वषट् 3, upper left कवचाय हुम् 4, bottom नेत्रत्रयाय वौषट् 5, top अस्त्राय फट् 6."),
    { ...petals8, body: { ne: "वृत्तबाहिर आठ पत्र कोरेर अष्टमातृका लेख्नुहोस्, तलबाट दक्षिणावर्त: ब्राह्मी ७, माहेश्वरी ८, कौमारी ९, वैष्णवी १०, वाराही ११ (माथि), इन्द्राणी १२, चामुण्डा १३, महालक्ष्मी १४।", en: "Draw eight petals outside the circle and write the eight Matrikas clockwise from the bottom: Brahmi 7, Maheshvari 8, Kaumari 9, Vaishnavi 10, Varahi 11 (top), Indrani 12, Chamunda 13, Mahalakshmi 14." } },
    bhupuraStep(2),
    st("दिक्पाल र आयुध", "Dikpalas and weapons", "भूपुरमा हरेक दिशामा दुई हरफ: भित्र बीजसहित दिक्पाल (पूर्वमा «लं इन्द्राय नमः १५» देखि अनन्त २४ सम्म), बाहिर उसको आयुध («वं वज्राय नमः २५» देखि चक्र ३४ सम्म)।", "Two lines in each direction of the bhupura: inside the dikpala with his bija («लं इन्द्राय नमः» 15 in the East through Ananta 24), outside his weapon («वं वज्राय नमः» 25 through the chakra 34)."),
  ],
};

// ── Mahalakshmi (the 27-syllable Mahalakshmi yantra, numbered 1–49 in avarana order) ─────────

export const MAHALAKSHMI_MANTRA = "ॐ श्रीं ह्रीं श्रीं कमले कमलालये प्रसीद प्रसीद ॐ श्रीं ह्रीं श्रीं महालक्ष्म्यै नमः";
export const MAHALAKSHMI_CENTRE = ["ॐ श्रीं ह्रीं श्रीं", "कमले कमलालये", "प्रसीद प्रसीद श्रीं ह्रीं श्रीं", "महालक्ष्म्यै नमः॥"];
/** The five limbs in the shatkona's points (90° = top); the bottom point stays empty. */
export const MAHALAKSHMI_ANGAS: { deg: number; n: number; lines: string[] }[] = [
  { deg: 30, n: 1, lines: ["हृदयाय", "नमः"] },
  { deg: -30, n: 2, lines: ["शिरसे", "स्वाहा"] },
  { deg: -150, n: 3, lines: ["शिखायै", "वषट्"] },
  { deg: 150, n: 4, lines: ["कवचाय", "हुं"] },
  { deg: 90, n: 5, lines: ["अस्त्राय", "फट्"] },
];
/** Each petal from the top clockwise holds three numbers: inner 6–13, middle 14–21, tip 22–29. */
export const MAHALAKSHMI_PETAL_FIRST = [6, 14, 22] as const;
/** The bhupura's ten dikpalas (30–39) and their weapons (40–49), in dikpala order. */
export const MAHALAKSHMI_DIKPALAS: [string, string][] = [
  ["इन्द्राय नमः", "वज्राय नमः"], ["अग्नये नमः", "शक्तये नमः"], ["यमाय नमः", "दण्डाय नमः"], ["निर्ऋतये नमः", "खड्गाय नमः"],
  ["वरुणाय नमः", "पाशाय नमः"], ["वायवे नमः", "अङ्कुशाय नमः"], ["कुबेराय नमः", "गदायै नमः"], ["ईशानाय नमः", "त्रिशूलाय नमः"],
  ["ब्रह्मणे नमः", "पद्माय नमः"], ["अनन्ताय नमः", "चक्राय नमः"],
];

const MAHALAKSHMI: DrikYantra = {
  id: "mahalakshmi",
  intro: {
    mantra: { ne: `${MAHALAKSHMI_MANTRA} ॥`, en: "Om Shreem Hreem Shreem Kamale Kamalalaye Praseeda Praseeda Om Shreem Hreem Shreem Mahalakshmyai Namah" },
    mantraNote: {
      ne: "महालक्ष्मीको सत्ताईस अक्षरको (सप्तविंशाक्षर) मूल मन्त्र। यही मन्त्र षट्कोणको बीचमा र यन्त्रमुनि लेखिन्छ।",
      en: "Mahalakshmi's twenty-seven-syllable (saptavimshakshara) root mantra. It is written in the middle of the shatkona and again below the yantra.",
    },
    facts: facts(
      ["षट्कोणको बीचमा मूल मन्त्र, कुनामा पाँच अङ्ग (१–५)", "The root mantra in the middle of the shatkona, the five limbs in its points (1–5)"],
      ["आठ पत्र, हरेकमा तीन अङ्क: भित्र ६–१३, बीचमा १४–२१, टुप्पामा २२–२९", "Eight petals, three numbers in each: 6–13 inside, 14–21 in the middle, 22–29 at the tips"],
      ["तीन रेखाको भूपुरमा दश दिक्पाल (३०–३९) र तिनका आयुध (४०–४९)", "The ten dikpalas (30–39) and their weapons (40–49) in a three-line bhupura"],
    ),
  },
  steps: [
    centreStep,
    circleStep,
    shatkonaStep(""),
    centreText(MAHALAKSHMI_CENTRE),
    st("कुनामा पाँच अङ्ग", "The five limbs in the points", "षट्कोणका कुनामा अङ्कसहित लेख्नुहोस्: दायाँ माथि (आग्नेय) हृदयाय नमः १, दायाँ तल (नैर्ऋत्य) शिरसे स्वाहा २, बायाँ तल (वायव्य) शिखायै वषट् ३, बायाँ माथि (ईशान) कवचाय हुं ४, माथि अस्त्राय फट् ५। तलको कुना खाली रहन्छ।", "Write in the shatkona's points with their numbers: upper right (south-east) हृदयाय नमः 1, lower right (south-west) शिरसे स्वाहा 2, lower left (north-west) शिखायै वषट् 3, upper left (north-east) कवचाय हुं 4, top अस्त्राय फट् 5. The bottom point stays empty."),
    { ...petalStep(8), body: { ne: "वृत्तबाहिर आठ पत्र कोरेर पत्रका टुप्पा छुने वृत्त कोर्नुहोस्। माथिको पत्रबाट दक्षिणावर्त हरेक पत्रमा तीन अङ्क: भित्र ६–१३, बीचमा १४–२१, टुप्पामा २२–२९।", en: "Draw eight petals outside the circle and a circle touching their tips. In each petal, clockwise from the top, three numbers: 6–13 inside, 14–21 in the middle, 22–29 at the tip." } },
    bhupuraStep(3),
    st("दिक्पाल र आयुध", "Dikpalas and weapons", "भूपुरभित्र हरेक दिशामा दुई हरफ: भित्र दिक्पाल (पूर्वमा «इन्द्राय नमः ३०» देखि), बाहिर उसको आयुध («वज्राय नमः ४०» देखि)। ब्रह्मा (३८, ४८) भूपुरको बायाँ माथिको कुनाबाहिर र अनन्त (३९, ४९) दायाँ तलको कुनाबाहिर।", "Inside the bhupura, two lines in each direction: the dikpala inside (from «इन्द्राय नमः» 30 in the East), his weapon outside (from «वज्राय नमः» 40). Brahma (38, 48) goes outside the upper-left corner and Ananta (39, 49) outside the lower-right corner."),
    st("मन्त्र यन्त्रमुनि", "The mantra below", "यन्त्रमुनि पूरा मूल मन्त्र लेख्नुहोस्।", "Write the whole root mantra below the yantra."),
  ],
};

export const DRIK_YANTRAS: DrikYantra[] = [MAHALAKSHMI, SARASWATI, KUBERA, VYAPARA_VRIDDHI, LAKSHMI_GANESHA, CHAUNTISA, KAMALA, SHRI_SUKTA, VAKRATUNDA, SHIVA, RAMA, KRISHNA, VISHNU, HANUMAN, DURGA, KALI, TARA, BHUVANESHVARI, TRIPURABHAIRAVI, CHHINNAMASTA, DHUMAVATI, BAGALAMUKHI, MATANGI];
