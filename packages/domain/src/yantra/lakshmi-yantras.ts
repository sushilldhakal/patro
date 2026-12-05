/**
 * Words written inside the Shri Lakshmi yantra, and the page copy for drawing them.
 *
  * Shri Lakshmi Yantra: as the printed yantra the owner gave (2026-12-01): the ten-syllable Kamalavasini
 * mantra in the centre of a shatkona, bija syllables in five of its points, eight petals numbered
 * ६–१३, «श्री» in the four corners, a three-line bhupura with four gates.
 */

type Bi = { ne: string; en: string };
export type YantraStepText = { title: Bi; body: Bi; geometry?: Bi };
export type YantraIntro = { mantra: Bi; mantraNote: Bi; facts: Bi[] };

export const SHRI_LAKSHMI_MANTRA = "ॐ नमः कमलवासिन्यै स्वाहा";
/** The centre of the shatkona, line by line. */
export const SHRI_LAKSHMI_CENTRE = ["नमः", "कमलवासिन्यै", "स्वाहा"];
/** Shatkona points by angle (90° = top); the bottom point is left empty, as on the printed yantra. */
export const SHRI_LAKSHMI_POINTS: { deg: number; text: string }[] = [
  { deg: 90, text: "ॐ" },
  { deg: 30, text: "चं" },
  { deg: -30, text: "पं" },
  { deg: -150, text: "हैं" },
  { deg: 150, text: "ह्रीं" },
];
/** Petal numbers from the top clockwise. */
export const SHRI_LAKSHMI_PETALS = ["६", "७", "८", "९", "१०", "११", "१२", "१३"];

const EAST_UP: Bi = {
  ne: "यन्त्र पूर्व माथि राखेर कोरिन्छ: माथि पूर्व, दायाँ दक्षिण, तल पश्चिम, बायाँ उत्तर।",
  en: "A yantra is drawn with East at the top: South on the right, West at the bottom, North on the left.",
};

export const SHRI_LAKSHMI_INTRO: YantraIntro = {
  mantra: { ne: `${SHRI_LAKSHMI_MANTRA} ॥`, en: "Om Namah Kamalavasinyai Svaha" },
  mantraNote: {
    ne: "कमलवासिनी लक्ष्मीको दशाक्षर मन्त्र। यन्त्रको षट्कोणको बीचमा यही लेखिन्छ।",
    en: "The ten-syllable mantra of Lakshmi who dwells in the lotus. It is written in the middle of the yantra's shatkona.",
  },
  facts: [
    { ne: "वृत्तभित्र षट्कोण, बीचमा «नमः कमलवासिन्यै स्वाहा»", en: "A shatkona in a circle, «नमः कमलवासिन्यै स्वाहा» in its middle" },
    { ne: "षट्कोणका पाँच कुनामा बीज अक्षर", en: "Bija syllables in five of the shatkona's points" },
    { ne: "आठ पत्रमा ६ देखि १३ सम्मका अङ्क, चार कुनामा «श्री»", en: "The numbers 6 to 13 in the eight petals, «श्री» in the four corners" },
  ],
};

export const SHRI_LAKSHMI_STEPS: YantraStepText[] = [
  {
    title: { ne: "केन्द्र र दिशा", en: "Centre and directions" },
    body: { ne: "केन्द्र चिन्ह लगाएर ठाडो र तेर्सो रेखा तान्नुहोस्।", en: "Mark the centre and draw a vertical and a horizontal line through it." },
    geometry: EAST_UP,
  },
  {
    title: { ne: "वृत्त", en: "Circle" },
    body: { ne: "केन्द्रबाट वृत्त कोर्नुहोस्। यसको अर्धव्यास (R) नै सबै नापको आधार हो।", en: "Draw a circle from the centre. Its radius R is the unit for every other size." },
  },
  {
    title: { ne: "षट्कोण", en: "Shatkona" },
    body: {
      ne: "वृत्तभित्र दुई समबाहु त्रिकोण कोर्नुहोस्: एउटाको टुप्पो माथि, अर्कोको तल। छवटै कुना वृत्तमा छुन्छन्।",
      en: "Draw two equilateral triangles in the circle, one pointing up and one down. All six points touch the circle.",
    },
    geometry: {
      ne: "कुनाहरू वृत्तमा ६०° को फरकमा पर्छन्; बीचको षट्भुजको अर्धव्यास R ÷ √३।",
      en: "The points fall on the circle 60° apart; the hexagon in the middle has radius R ÷ √3.",
    },
  },
  {
    title: { ne: "बीचमा मन्त्र", en: "Mantra in the middle" },
    body: { ne: "षट्भुजको बीचमा तीन हरफमा लेख्नुहोस्: नमः / कमलवासिन्यै / स्वाहा।", en: "In the middle of the hexagon write three lines: नमः / कमलवासिन्यै / स्वाहा." },
  },
  {
    title: { ne: "कुनामा बीज अक्षर", en: "Bija syllables in the points" },
    body: {
      ne: "माथिको कुनामा ॐ, दायाँ माथि चं, दायाँ तल पं, बायाँ तल हैं, बायाँ माथि ह्रीं लेख्नुहोस्; तलको कुना खाली।",
      en: "Write ॐ in the top point, चं upper right, पं lower right, हैं lower left and ह्रीं upper left; the bottom point stays empty.",
    },
  },
  {
    title: { ne: "अष्टदल र अङ्क", en: "Eight petals and numbers" },
    body: {
      ne: "वृत्तबाहिर आठ पत्र कोर्नुहोस्, पहिलो माथि। माथिबाट दक्षिणावर्त ६, ७, ८, ९, १०, ११, १२, १३ लेख्नुहोस्।",
      en: "Draw eight petals outside the circle, the first at the top. Write 6, 7, 8, 9, 10, 11, 12, 13 clockwise from the top.",
    },
    geometry: { ne: "पत्रको टुप्पो १.४२R मा पुग्छ।", en: "The petal tips reach 1.42R." },
  },
  {
    title: { ne: "भूपुर", en: "Bhupura" },
    body: {
      ne: "तीन रेखाको वर्ग कोर्नुहोस्। हरेक भुजाको बीचमा ढोका: रेखा बाहिर निस्केर लामो T आकार बनाउँछ।",
      en: "Draw a square of three lines. Each side has a gate in its middle: the lines step out into a long T.",
    },
    geometry: { ne: "भित्री वर्गको आधा भुजा १.४R; ढोका २R सम्म।", en: "The inner square's half-side is 1.4R; the gates reach 2R." },
  },
  {
    title: { ne: "कुनामा श्री", en: "Shri in the corners" },
    body: { ne: "भूपुरका चारै कुनामा, पत्रबाहिर «श्री» लेख्नुहोस्।", en: "Write «श्री» in all four corners of the bhupura, outside the petals." },
  },
];
