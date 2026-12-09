/**
 * Guided tours for the sky pages and the two sun-and-moon pages.
 *
 * These replace the first silent versions of the same tours: the scenes are
 * the same kind, but each now says what it is showing.
 */

import { NEW_MOON, SIDEREAL, SIGN, SYNODIC, VIEW, tour } from "./tour-kit";

const DAY = 1 / 13;

/* ── Celestial sphere ────────────────────────────────────────────────── */

export const SPHERE_TOUR = tour(
  "sphere",
  { ne: "आकाशीय गोल", en: "The celestial sphere" },
  { ne: "आकाशलाई एउटा गोलाको रूपमा", en: "The sky as one great sphere" },
  [
    {
      id: "sphere",
      title: { ne: "आकाश एउटा गोला", en: "The sky as a sphere" },
      view: { ...VIEW.earth, primeMeridian: false },
      at: 0,
      lines: [
        {
          ne: "पृथ्वीबाट हेर्दा सबै तारा र ग्रह एउटा ठूलो गोलाको भित्री सतहमा टाँसिएजस्ता देखिन्छन्।",
          en: "From the Earth, every star and planet looks fixed to the inside of one huge sphere.",
        },
        {
          ne: "यो गोलामा दूरी हुँदैन, दिशा मात्र — 'सूर्य मेषमा छ' भन्नु एउटा दिशा बताउनु हो।",
          en: "On this sphere there is no distance, only direction — 'the Sun is in Mesha' names a direction.",
        },
        {
          ne: "पृथ्वीको अक्ष लम्ब्याउँदा आकाशका दुई ध्रुव, र भूमध्यरेखा लम्ब्याउँदा आकाशीय विषुवत् वृत्त बन्छ।",
          en: "Extend the Earth's axis and you get the sky's two poles; extend its equator and you get the celestial equator.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 28]],
    },
    {
      id: "two-circles",
      title: { ne: "दुई ठूला वृत्त", en: "The two great circles" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "दोस्रो वृत्त सूर्यको वार्षिक बाटो हो — क्रान्तिवृत्त। राशिहरू यसैमा छन्।",
          en: "The second circle is the Sun's yearly road — the ecliptic. The rashis lie along it.",
        },
        {
          ne: "क्रान्तिवृत्त विषुवत् वृत्तसँग २३.४४° ढल्केको छ — पृथ्वीको अक्षको झुकाव जत्तिकै।",
          en: "The ecliptic is tilted 23.44° to the celestial equator — the same as the tilt of the Earth's axis.",
        },
        {
          ne: "दुई वृत्त काटिने दुई बिन्दु विषुव हुन्। सूर्य त्यहाँ पुग्दा दिन र रात लगभग बराबर हुन्छन्।",
          en: "The two points where the circles cross are the equinoxes. When the Sun reaches them, day and night are nearly equal.",
        },
        {
          ne: "सबै ग्रह यही क्रान्तिवृत्तको नजिकै हिँड्छन्, त्यसैले राशिचक्र नै तिनको बाटो हो।",
          en: "Every planet keeps close to the ecliptic, so the zodiac is their road too.",
        },
      ],
      gap: 9,
      walk: [[1, 2, 37]],
      set: [
        [10, { overlay: "ecliptic-equator-cross" }],
        [28, { overlay: "ecliptic-belt" }],
      ],
    },
    {
      id: "lagna",
      title: { ne: "ताराको घडी र लग्न", en: "The star clock and the lagna" },
      view: { ...VIEW.earth, rashiBelt: true, sightline: true, hud: true },
      at: 0,
      lines: [
        {
          ne: "पृथ्वी घुम्दा राशिचक्रका भागहरू पालैपालो पूर्वी क्षितिजमा उदाउँछन्।",
          en: "As the Earth turns, the rashis rise one after another on the eastern horizon.",
        },
        {
          ne: "कुनै क्षण पूर्वमा उदाइरहेको राशि लग्न हो। एउटा फन्कोमा बाह्रै उदाउँछन्, त्यसैले लग्न करिब दुई घण्टामा बदलिन्छ।",
          en: "The rashi rising in the east at a given moment is the lagna. All twelve rise in one turn, so the lagna changes about every two hours.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 18]],
    },
  ],
);

/* ── Sky rotation ────────────────────────────────────────────────────── */

export const ROTATION_TOUR = tour(
  "rotation",
  { ne: "आकाश किन घुमेजस्तो देखिन्छ", en: "Why the sky seems to turn" },
  { ne: "घुम्ने त पृथ्वी हो", en: "It is the Earth that turns" },
  [
    {
      id: "turn",
      title: { ne: "पृथ्वी घुम्छ, आकाश घुमेजस्तो", en: "The Earth turns, the sky seems to" },
      view: { ...VIEW.earth, primeMeridian: true },
      at: 0,
      lines: [
        {
          ne: "रातभर तारा पूर्वबाट पश्चिमतिर सरेजस्ता देखिन्छन् — घण्टाको १५°।",
          en: "Through the night the stars drift from east to west — 15° an hour.",
        },
        {
          ne: "तर घुम्ने त पृथ्वी हो, पश्चिमबाट पूर्वतिर। रेखाले देखाएको ठाउँ घुम्दै गएको हेर्नुहोस्।",
          en: "But it is the Earth that turns, west to east. Watch the marked place go round.",
        },
        {
          ne: "सबै तारा आकाशीय ध्रुवको वरिपरि वृत्तमा घुम्छन्; ध्रुवनजिकका तारा कहिल्यै अस्ताउँदैनन्।",
          en: "Every star circles the celestial pole; those near the pole never set.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 28]],
      set: [[19, { overlay: "circumpolar-sky" }]],
    },
    {
      id: "latitude",
      title: { ne: "अक्षांशले दृश्य बदल्छ", en: "Latitude changes the view" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "आकाशीय ध्रुव क्षितिजभन्दा ठ्याक्कै तपाईंको अक्षांशजति उचाइमा हुन्छ।",
          en: "The celestial pole stands above the horizon by exactly your latitude.",
        },
        {
          ne: "काठमाडौँ (२७.७° उत्तर) बाट ध्रुव तारा क्षितिजभन्दा २७.७° माथि देखिन्छ।",
          en: "From Kathmandu at 27.7° N, the pole star stands 27.7° above the horizon.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 18]],
    },
    {
      id: "belt",
      title: { ne: "राशिचक्र — ग्रहहरूको बाटो", en: "The zodiac — the planets' lane" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "सूर्य वर्षभरि राशिचक्रभित्रै हिँड्छ — रेखाले देखाउँछ ऊ कुन राशिमा छ।",
          en: "All year the Sun walks inside the zodiac — the line shows which rashi it is in.",
        },
        {
          ne: "चन्द्र र ग्रहहरू पनि यही साँघुरो पट्टीभित्र रहन्छन्, क्रान्तिवृत्तको दुवैतिर केही डिग्रीमा।",
          en: "The Moon and the planets keep to the same narrow band, a few degrees either side of the ecliptic.",
        },
        {
          ne: "त्यसैले एउटा ग्रहको स्थिति बताउन दुई नाप चाहिन्छ: बाटोमा कति अघि (देशान्तर), र बाटोभन्दा कति माथि-तल (शर)।",
          en: "So a body's place needs two numbers: how far along the road (longitude), and how far above or below it (latitude).",
        },
      ],
      gap: 9,
      walk: [[0.5, 2, 28]],
      set: [[19, { overlay: "zodiac-belt-width" }]],
    },
  ],
);

/* ── Why seasons ─────────────────────────────────────────────────────── */

export const SEASONS_TOUR = tour(
  "seasons",
  { ne: "ऋतु किन फेरिन्छन्", en: "Why the seasons change" },
  { ne: "दूरी होइन, झुकाव", en: "Tilt, not distance" },
  [
    {
      id: "not-distance",
      title: { ne: "दूरीले होइन", en: "Not the distance" },
      view: VIEW.orbit,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीको कक्षा झन्डै गोलो छ — सूर्यबाट दूरी वर्षभरि करिब ३% मात्र फरक पर्छ।",
          en: "The Earth's orbit is nearly a circle — its distance from the Sun changes by only about 3% in a year.",
        },
        {
          ne: "पृथ्वी जनवरीमा सूर्यको सबैभन्दा नजिक हुन्छ — त्यतिबेला हामीकहाँ जाडो हुन्छ।",
          en: "The Earth is closest to the Sun in January — when it is winter here.",
        },
        {
          ne: "त्यसैले ऋतुको कारण दूरी होइन।",
          en: "So distance is not what makes the seasons.",
        },
      ],
      gap: 9,
      walk: [[0.5, 2, 28]],
    },
    {
      id: "tilt",
      title: { ne: "२३.४४° को झुकाव", en: "The 23.44° tilt" },
      view: VIEW.edge,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीको अक्ष २३.४४° ढल्केको छ, र वर्षभरि एउटै दिशातिर ढल्किरहन्छ।",
          en: "The Earth's axis is tilted 23.44°, and keeps leaning the same way all year.",
        },
        {
          ne: "त्यसैले आधा वर्ष सूर्य भूमध्यरेखाभन्दा उत्तरमा, आधा वर्ष दक्षिणमा देखिन्छ।",
          en: "So for half the year the Sun stands north of the equator, and for half the year south.",
        },
        {
          ne: "सूर्य उत्तरमा हुँदा उत्तरी गोलार्धमा घाम सिधा पर्छ र दिन लामो हुन्छ — गर्मी।",
          en: "With the Sun in the north, its light falls straighter on the northern half and the days are long — summer.",
        },
        {
          ne: "ढल्केको घाम उही प्रकाश ठूलो क्षेत्रमा फैलाउँछ, र दिन छोटो — जाडो।",
          en: "A slanting Sun spreads the same light over more ground, and the days are short — winter.",
        },
      ],
      gap: 9,
      walk: [[1, 4, 37]],
      set: [[19, { overlay: "sun-ray-angle" }]],
    },
    {
      id: "four-points",
      title: { ne: "विषुव, अयनान्त र छ ऋतु", en: "Equinoxes, solstices and six ritus" },
      view: VIEW.edge,
      at: 0,
      lines: [
        {
          ne: "सूर्य भूमध्यरेखा पार गर्दा विषुव, सबैभन्दा उत्तर वा दक्षिण पुग्दा अयनान्त।",
          en: "When the Sun crosses the equator it is an equinox; at its farthest north or south, a solstice.",
        },
        {
          ne: "अयनान्तमा सूर्य फर्कन्छ: उत्तरायण र दक्षिणायनको सीमा यही हो।",
          en: "At a solstice the Sun turns back: these are the hinges of uttarayana and dakshinayana.",
        },
        {
          ne: "वैदिक परम्परामा वर्ष छ ऋतुमा बाँडिन्छ: वसन्त, ग्रीष्म, वर्षा, शरद्, हेमन्त र शिशिर।",
          en: "The Vedic year has six ritus: vasanta, grishma, varsha, sharad, hemanta and shishira.",
        },
      ],
      gap: 9,
      walk: [[1, 2, 28]],
      set: [
        [2, { overlay: "declination-year" }],
        [19, { overlay: "ritu-wheel" }],
      ],
    },
  ],
);

/* ── Sankranti ───────────────────────────────────────────────────────── */

export const SANKRANTI_TOUR = tour(
  "sank",
  { ne: "सङ्क्रान्ति", en: "Sankranti" },
  { ne: "सूर्य नयाँ राशिमा पस्ने क्षण", en: "The moment the Sun enters a new rashi" },
  [
    {
      id: "crossing",
      title: { ne: "एक राशिबाट अर्कोमा", en: "From one rashi to the next" },
      view: VIEW.sky,
      at: SIGN - 0.025,
      lines: [
        {
          ne: "पृथ्वीबाट हेर्दा सूर्य मेषको अन्त्यतिर छ। कुनामा राशि र महिना हेर्नुहोस्।",
          en: "Seen from the Earth, the Sun is near the end of Mesha. Watch the rashi and the month in the corner.",
        },
        {
          ne: "सूर्य वृषमा पस्ने क्षण — त्यही सङ्क्रान्ति हो। नाम बदलियो: वैशाख सकियो, जेठ सुरु भयो।",
          en: "The moment the Sun enters Vrisha is the sankranti. The name has changed: Baisakh is over, Jestha has begun.",
        },
        {
          ne: "सङ्क्रान्ति एउटा क्षण हो; त्यो क्षण कुन दिनमा पर्छ भन्ने नियमले महिनाको पहिलो गते तय गर्छ।",
          en: "A sankranti is an instant; which day it falls on, by rule, fixes the first day of the month.",
        },
      ],
      gap: 9,
      walk: [[SIGN + 0.025, 4, 22]],
    },
    {
      id: "notable",
      title: { ne: "मेष, कर्कट र मकर", en: "Mesha, Karka and Makara" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "मेष सङ्क्रान्ति: नयाँ वर्ष, वैशाख १।",
          en: "Mesha Sankranti: the new year, Baisakh 1.",
        },
        {
          ne: "कर्कट सङ्क्रान्ति: साउन १ — वर्षाको बीच।",
          en: "Karka Sankranti: Shrawan 1 — the heart of the monsoon.",
        },
        {
          ne: "मकर सङ्क्रान्ति: माघ १, माघे सङ्क्रान्ति। यो अयनान्त होइन — अयनान्त करिब २४ दिन पहिले, पुसमा पर्छ।",
          en: "Makara Sankranti: Magh 1, Maghe Sankranti. It is not the solstice — that falls about 24 days earlier, in Poush.",
        },
      ],
      gap: 9,
      walk: [
        [3 * SIGN + 0.01, 2, 12],
        [9 * SIGN + 0.01, 12, 26],
      ],
    },
  ],
);

/* ── Lunar month ─────────────────────────────────────────────────────── */

export const LUNAR_MONTH_TOUR = tour(
  "lunar",
  { ne: "चान्द्र मास", en: "The lunar month" },
  { ne: "अमावस्यादेखि अमावस्यासम्म", en: "New moon to new moon" },
  [
    {
      id: "laps",
      title: { ne: "एक फेरो र थप बाटो", en: "One lap and the extra arc" },
      view: { ...VIEW.moon, moonLap: true, sightline: false, moonSightline: false },
      at: NEW_MOON,
      lines: [
        {
          ne: "अमावस्या: चन्द्रमा सूर्यकै दिशामा।",
          en: "Amavasya: the Moon in the Sun's direction.",
        },
        {
          ne: "२७.३ दिनमा चन्द्रमा ताराहरूको सापेक्ष एक फेरो पूरा गर्छ — नाक्षत्र मास।",
          en: "In 27.3 days the Moon completes one lap against the stars — the sidereal month.",
        },
        {
          ne: "तर पृथ्वी अघि बढिसकेकाले सूर्य भेट्न थप बाटो चाहिन्छ: अमावस्यादेखि अमावस्यासम्म २९.५ दिन।",
          en: "But the Earth has moved on, so it needs an extra arc to meet the Sun: new moon to new moon is 29.5 days.",
        },
      ],
      gap: 9,
      walk: [
        [NEW_MOON + SIDEREAL, 4, 18],
        [NEW_MOON + SYNODIC, 20, 26],
      ],
    },
    {
      id: "tithis",
      title: { ne: "३० तिथि, दुई पक्ष", en: "Thirty tithis, two pakshas" },
      view: VIEW.moon,
      at: NEW_MOON,
      lines: [
        {
          ne: "त्यो २९.५ दिनलाई ३० तिथिमा बाँडिन्छ — १५ शुक्ल पक्ष, १५ कृष्ण पक्ष।",
          en: "Those 29.5 days are cut into 30 tithis — 15 in shukla paksha, 15 in krishna paksha.",
        },
        {
          ne: "तिथि कोणले नापिने भएकाले ३० तिथि ३० दिन होइनन्।",
          en: "Tithis are measured by angle, so thirty tithis are not thirty days.",
        },
        {
          ne: "चान्द्र मासको नाम त्यस बेला सूर्य पस्ने राशिबाट राखिन्छ — चैत्र, वैशाख …",
          en: "A lunar month is named after the rashi the Sun enters during it — Chaitra, Vaishakha …",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + SYNODIC, 2, 28]],
      set: [[10, { overlay: "paksha-strip" }]],
    },
  ],
);
