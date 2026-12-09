/**
 * Guided tours for the opening page and the Sun section of Learn.
 *
 * Each tour is told on the shared scene, in the order of its page: the scene
 * shows the motion, the narration line under it says what is happening, and a
 * diagram from the page comes up over the scene where a picture says it better
 * than the model can.
 */

import { SIGN, VIEW, tour } from "./tour-kit";

/* ── Bikram Sambat ───────────────────────────────────────────────────── */

export const BIKRAM_SAMBAT_TOUR = tour(
  "bs",
  { ne: "विक्रम संवत् कसरी बन्छ", en: "How Bikram Sambat is made" },
  { ne: "आकाशका गतिबाट दिन, महिना र वर्ष", en: "Days, months and the year, from motions in the sky" },
  [
    {
      id: "units",
      title: { ne: "आकाशका गति, समयका एकाइ", en: "Sky motions, units of time" },
      part: { ne: "आधार", en: "The foundation" },
      view: { ...VIEW.orbit, moon: true },
      at: 0,
      lines: [
        {
          ne: "विक्रम संवत् दिनहरूको सूची मात्र होइन — यसको हरेक एकाइ आकाशको कुनै वास्तविक गतिबाट आउँछ।",
          en: "Bikram Sambat is not just a count of days — each of its units comes from a real motion in the sky.",
        },
        {
          ne: "पृथ्वी आफ्नो अक्षमा एक फन्को घुम्दा एक दिन हुन्छ।",
          en: "One turn of the Earth on its axis gives a day.",
        },
        {
          ne: "चन्द्रमा सूर्यसँग फेरि भेट्न लाग्ने समयले चान्द्र मास र तिथि दिन्छ।",
          en: "The Moon's return to the Sun gives the lunar month and its tithis.",
        },
        {
          ne: "र सूर्यको वरिपरि पृथ्वीको एक फेरोले वर्ष दिन्छ। विक्रम संवत्ले यी सबैलाई एकसाथ जोड्छ।",
          en: "And the Earth's lap round the Sun gives the year. Bikram Sambat ties all of them together.",
        },
      ],
      gap: 8,
      walk: [[0.35, 2, 33]],
      set: [[24, { overlay: "calendar-hierarchy" }]],
    },
    {
      id: "months",
      title: { ne: "महिना = सूर्य एउटा राशिमा", en: "A month = the Sun in one rashi" },
      part: { ne: "आधार", en: "The foundation" },
      view: VIEW.sky,
      at: 0.005,
      lines: [
        {
          ne: "पृथ्वीबाट हेर्दा सूर्य राशिचक्रमा अघि बढ्छ। सूर्य मेष राशिमा पस्ने दिन — मेष सङ्क्रान्ति — वैशाख र नयाँ वर्ष सुरु हुन्छ।",
          en: "Seen from the Earth, the Sun moves along the zodiac. The day it enters Mesha — Mesha Sankranti — Baisakh and the new year begin.",
        },
        {
          ne: "सूर्य मेषमा रहुन्जेल वैशाख। वृषमा पस्दा जेठ सुरु हुन्छ — कुनामा राशि र महिनाको नाम सँगै बदलिन्छ।",
          en: "While the Sun is in Mesha it is Baisakh. When it enters Vrisha, Jestha begins — the corner shows the rashi and the month change together.",
        },
        {
          ne: "यसरी बाह्र राशि, बाह्र महिना। विक्रम संवत्को महिना सूर्यमा आधारित सौर महिना हो।",
          en: "So twelve rashis make twelve months. A Bikram Sambat month is a solar month, set by the Sun.",
        },
        {
          ne: "सूर्य सधैँ एउटै गतिमा चल्दैन, त्यसैले महिनाहरू २९ देखि ३२ दिनसम्मका हुन्छन्।",
          en: "The Sun does not always move at the same pace, so the months run from 29 to 32 days.",
        },
      ],
      gap: 9,
      walk: [[2 * SIGN + 0.01, 3, 34]],
    },
    {
      id: "two-clocks",
      title: { ne: "सूर्य र चन्द्र — दुई घडी", en: "Sun and Moon — two clocks" },
      part: { ne: "दुई घडी", en: "Two clocks" },
      view: VIEW.moon,
      at: 0,
      lines: [
        {
          ne: "चन्द्रमाले अर्कै घडी चलाउँछ: अमावस्यादेखि अमावस्यासम्म लगभग २९.५ दिन।",
          en: "The Moon runs a second clock: new moon to new moon, about 29.5 days.",
        },
        {
          ne: "बाह्र चान्द्र महिना ३५४ दिनका हुन्छन् — सौर वर्षभन्दा लगभग ११ दिन छोटो।",
          en: "Twelve lunar months make 354 days — about 11 days short of the solar year.",
        },
        {
          ne: "पर्व र तिथि चन्द्रमाबाट, महिना र वर्ष सूर्यबाट। दुवैलाई मिलाउन बेलाबेला अधिक मास थपिन्छ।",
          en: "Festivals and tithis come from the Moon, months and the year from the Sun. An adhik maas is added now and then to keep the two together.",
        },
      ],
      gap: 9,
      walk: [[0.28, 2, 28]],
      set: [[19, { overlay: "sun-earth-moon" }]],
    },
    {
      id: "not-fixed",
      title: { ne: "किन पहिल्यै तालिका बन्दैन", en: "Why it cannot be printed in advance" },
      part: { ne: "दुई घडी", en: "Two clocks" },
      view: VIEW.belt,
      at: 0.95,
      lines: [
        {
          ne: "महिनाको लम्बाइ सूर्यको वास्तविक गतिले तय गर्छ, नियमले होइन।",
          en: "A month's length is set by the Sun's real motion, not by a rule.",
        },
        {
          ne: "त्यसैले विक्रम संवत्को पात्रो हरेक वर्ष खगोल गणना गरेर बनाइन्छ — ग्रेगोरियनजस्तो एउटै ढाँचा दोहोर्‍याइँदैन।",
          en: "So every Bikram Sambat year is computed from astronomy — it is not one fixed pattern repeated like the Gregorian calendar.",
        },
      ],
      gap: 9,
      walk: [[1.06, 2, 18]],
    },
  ],
);

/* ── Sayana and nirayana year ────────────────────────────────────────── */

export const SAYANA_NIRAYANA_YEAR_TOUR = tour(
  "year",
  { ne: "वर्ष कति लामो हुन्छ", en: "How long is a year" },
  { ne: "सायन र निरयन वर्ष", en: "The tropical and the sidereal year" },
  [
    {
      id: "lap",
      title: { ne: "वर्ष = राशिचक्रको एक फेरो", en: "A year = one lap of the zodiac" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीबाट हेर्दा सूर्य राशिचक्रमा एक फेरो लगाउँछ। त्यही फेरो एक वर्ष हो।",
          en: "Seen from the Earth, the Sun makes one lap of the zodiac. That lap is a year.",
        },
        {
          ne: "तर 'उही ठाउँमा फर्कियो' भन्न कुनै सुरुको बिन्दु चाहिन्छ — कहाँबाट नाप्ने?",
          en: "But to say the Sun is 'back in the same place' you need a starting point — measured from where?",
        },
        {
          ne: "ताराहरूबाट नापे निरयन (नाक्षत्र) वर्ष: लगभग ३६५.२५६ दिन।",
          en: "Measured from the stars, it is the sidereal (nirayana) year: about 365.256 days.",
        },
        {
          ne: "वसन्त विषुवबाट नापे सायन वर्ष: लगभग ३६५.२४२ दिन — करिब २० मिनेट छोटो।",
          en: "Measured from the spring equinox, it is the tropical (sayana) year: about 365.242 days — some 20 minutes shorter.",
        },
      ],
      gap: 9,
      walk: [[1, 2, 36]],
      set: [[28, { overlay: "year-length-ladder" }]],
    },
    {
      id: "drift",
      title: { ne: "२० मिनेट जम्मा हुँदै जान्छ", en: "Twenty minutes add up" },
      view: VIEW.orbit,
      at: 0,
      lines: [
        {
          ne: "विषुव बिन्दु ताराहरूको तुलनामा बिस्तारै पछाडि सर्छ — यसलाई अयन-चलन भनिन्छ।",
          en: "The equinox point slides slowly backwards against the stars — this is precession.",
        },
        {
          ne: "त्यसैले सायन वर्ष निरयनभन्दा अलि छिट्टै पूरा हुन्छ। फरक हरेक वर्ष २० मिनेट, ७१ वर्षमा लगभग एक दिन।",
          en: "So the tropical year closes a little before the sidereal one. The gap is 20 minutes a year — about a day every 71 years.",
        },
        {
          ne: "विक्रम संवत् निरयन वर्षमा चल्छ। त्यसैले यसका महिना ऋतुहरूबाट बिस्तारै टाढिँदै जान्छन्।",
          en: "Bikram Sambat runs on the sidereal year. So its months slowly drift away from the seasons.",
        },
      ],
      gap: 9,
      walk: [[0.3, 2, 28]],
      set: [[2, { overlay: "equinox-precession" }]],
    },
  ],
);

/* ── Rashi ───────────────────────────────────────────────────────────── */

export const RASHI_TOUR = tour(
  "rashi",
  { ne: "राशि", en: "The rashis" },
  { ne: "आकाशका बाह्र ३०° भाग", en: "Twelve 30° slices of the sky" },
  [
    {
      id: "belt",
      title: { ne: "सूर्यको बाटो, बाह्र भाग", en: "The Sun's road, in twelve parts" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीबाट हेर्दा सूर्य वर्षभरि ताराहरूको बीच एउटै बाटोमा हिँड्छ। यो बाटो क्रान्तिवृत्त हो।",
          en: "Seen from the Earth, the Sun walks one road among the stars all year. That road is the ecliptic.",
        },
        {
          ne: "यो ३६०° को घेरालाई बराबर बाह्र भागमा बाँडिन्छ — हरेक भाग ३०°, एउटा राशि।",
          en: "This 360° circle is cut into twelve equal parts — each 30°, one rashi.",
        },
        {
          ne: "मेषबाट सुरु: मेष, वृष, मिथुन, कर्कट, सिंह, कन्या, तुला, वृश्चिक, धनु, मकर, कुम्भ, मीन।",
          en: "Starting from Mesha: Mesha, Vrisha, Mithuna, Karkata, Simha, Kanya, Tula, Vrishchika, Dhanu, Makara, Kumbha, Mina.",
        },
        {
          ne: "रेखाले देखाउँछ सूर्य अहिले कुन राशिमा छ। एक राशि पार गर्न सूर्यलाई लगभग एक महिना लाग्छ।",
          en: "The line shows which rashi the Sun is in now. The Sun takes about a month to cross one.",
        },
      ],
      gap: 9,
      walk: [[1, 2, 37]],
    },
    {
      id: "not-stars",
      title: { ne: "राशि र तारामण्डल फरक", en: "A rashi is not a constellation" },
      view: VIEW.sky,
      at: 0.1,
      lines: [
        {
          ne: "राशिको नाम ताराहरूको समूहबाट आएको हो, तर राशि ठ्याक्कै ३०° को भाग हो।",
          en: "Each rashi is named after a group of stars, but the rashi itself is an exact 30° slice.",
        },
        {
          ne: "आकाशका तारामण्डल ठूला-साना हुन्छन्; राशि सबै बराबर। गणना राशिबाट हुन्छ।",
          en: "The star groups are of all sizes; the rashis are all equal. Calculation uses the rashis.",
        },
      ],
      gap: 9,
      walk: [[0.2, 2, 18]],
      set: [[2, { overlay: "rashi-from-stars" }]],
    },
    {
      id: "lords",
      title: { ne: "राशिका स्वामी", en: "The rashi lords" },
      view: VIEW.belt,
      at: 0.3,
      lines: [
        {
          ne: "हरेक राशिको एउटा स्वामी ग्रह हुन्छ — जस्तै सिंहको सूर्य र कर्कटको चन्द्र।",
          en: "Every rashi has a ruling graha — Simha is ruled by the Sun, Karkata by the Moon.",
        },
        {
          ne: "तलको तालिकामा सबै बाह्र राशिका तत्त्व, स्वभाव र स्वामी छन्।",
          en: "The table holds all twelve, with their element, nature and lord.",
        },
      ],
      gap: 9,
      walk: [[0.45, 2, 18]],
      set: [[2, { overlay: "table-rashi" }]],
    },
  ],
);

/* ── Sidereal vs tropical ────────────────────────────────────────────── */

export const SIDEREAL_TROPICAL_TOUR = tour(
  "sidtrop",
  { ne: "सायन र निरयन राशिचक्र", en: "Tropical and sidereal zodiac" },
  { ne: "एउटै आकाश, दुई शून्य बिन्दु", en: "One sky, two zero points" },
  [
    {
      id: "zero",
      title: { ne: "कहाँबाट नाप्ने?", en: "Where does the count start?" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "राशिचक्र नाप्न ०° कहाँ राख्ने भन्ने प्रश्न छ।",
          en: "To measure the zodiac you have to choose where 0° goes.",
        },
        {
          ne: "निरयन (साइडेरियल) पद्धतिले ०° ताराहरूमा बाँध्छ — मेषको सुरु तारासँगै रहन्छ।",
          en: "The sidereal (nirayana) zodiac ties 0° to the stars — the start of Mesha stays with the stars.",
        },
        {
          ne: "सायन (ट्रपिकल) पद्धतिले ०° वसन्त विषुवमा राख्छ — जहाँ सूर्य भूमध्यरेखा पार गर्छ।",
          en: "The tropical (sayana) zodiac puts 0° at the spring equinox — where the Sun crosses the equator.",
        },
      ],
      gap: 9,
      walk: [[0.12, 2, 28]],
      set: [[19, { overlay: "two-zero-points" }]],
    },
    {
      id: "ayanamsha",
      title: { ne: "अयनांश — दुई शून्यबीचको फरक", en: "The ayanamsha — the gap between the zeros" },
      view: VIEW.orbit,
      at: 0,
      lines: [
        {
          ne: "विषुव बिन्दु ताराहरूको तुलनामा वर्षको लगभग ५०″ पछाडि सर्छ।",
          en: "The equinox slides back against the stars by about 50″ a year.",
        },
        {
          ne: "त्यो जम्मा फरकलाई अयनांश भनिन्छ। अहिले यो करिब २४° छ।",
          en: "The accumulated gap is the ayanamsha. Today it is about 24°.",
        },
        {
          ne: "त्यसैले एउटै ग्रह सायनमा एउटा राशि र निरयनमा अर्को राशिमा पर्न सक्छ। पञ्चाङ्गले निरयन प्रयोग गर्छ।",
          en: "So the same planet can fall in one rashi tropically and another sidereally. The panchanga uses the sidereal one.",
        },
      ],
      gap: 9,
      walk: [[0.2, 2, 28]],
      set: [[2, { overlay: "ayanamsha-wheel" }]],
    },
    {
      id: "cone",
      title: { ne: "अयन-चलन किन", en: "Why it drifts" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीको अक्ष लट्टु जस्तै बिस्तारै घुम्छ — एक फेरो लगभग २६,००० वर्षमा।",
          en: "The Earth's axis wobbles slowly like a top — one circle in about 26,000 years.",
        },
        {
          ne: "अक्ष घुम्दा विषुव बिन्दु पनि सर्छ। त्यही कारणले दुई राशिचक्रबीचको फरक बढ्दै जान्छ।",
          en: "As the axis turns, the equinox moves with it. That is why the gap between the two zodiacs keeps growing.",
        },
      ],
      gap: 9,
      walk: [[1 / 13, 2, 18]],
      set: [[2, { overlay: "precession-cone" }]],
    },
  ],
);

/* ── The year begins in Baisakh ──────────────────────────────────────── */

export const YEAR_BEGINS_TOUR = tour(
  "baisakh",
  { ne: "वर्ष वैशाखबाट किन", en: "Why the year begins in Baisakh" },
  { ne: "मेष सङ्क्रान्ति र महिनाको लम्बाइ", en: "Mesha Sankranti and the length of the months" },
  [
    {
      id: "mesha",
      title: { ne: "मेष सङ्क्रान्ति — नयाँ वर्ष", en: "Mesha Sankranti — the new year" },
      view: VIEW.sky,
      at: 0.95,
      lines: [
        {
          ne: "सूर्य मीन राशिको अन्त्यतिर छ — वर्षको अन्तिम महिना चैत।",
          en: "The Sun is near the end of Mina — Chaitra, the last month of the year.",
        },
        {
          ne: "सूर्य मेषमा पस्ने क्षण मेष सङ्क्रान्ति हो। यहीँबाट वैशाख र नयाँ वर्ष सुरु हुन्छ।",
          en: "The moment the Sun enters Mesha is Mesha Sankranti. Baisakh and the new year begin here.",
        },
        {
          ne: "धेरै पहिले यही बिन्दुमा सूर्य भूमध्यरेखा पार गर्थ्यो — वसन्त विषुव। त्यसैले मेष पहिलो राशि बन्यो।",
          en: "Long ago this was where the Sun crossed the equator — the spring equinox. That is why Mesha became the first rashi.",
        },
        {
          ne: "अयन-चलनले अहिले विषुव करिब २४ दिन अघि, मार्च २०–२१ तिर पर्छ; मेष सङ्क्रान्ति अप्रिलको मध्यमा।",
          en: "Precession has since moved the equinox about 24 days earlier, to 20–21 March; Mesha Sankranti now falls in mid-April.",
        },
      ],
      gap: 9,
      walk: [[1.05, 2, 20]],
      set: [[19, { overlay: "two-zero-points" }]],
    },
    {
      id: "lengths",
      title: { ne: "महिना २९ देखि ३२ दिनसम्म", en: "Months of 29 to 32 days" },
      view: { ...VIEW.belt, eccentricity: 0.06 },
      at: 0,
      lines: [
        {
          ne: "पृथ्वीको कक्षा अलिकति अण्डाकार छ। सूर्यबाट टाढा हुँदा पृथ्वी बिस्तारै चल्छ।",
          en: "The Earth's orbit is slightly oval. Far from the Sun the Earth moves more slowly.",
        },
        {
          ne: "त्यसैले जेठ–साउनतिर सूर्यलाई एक राशि पार गर्न बढी दिन लाग्छ — ३१ वा ३२ दिनका महिना।",
          en: "So around Jestha to Shrawan the Sun needs more days per rashi — months of 31 or 32 days.",
        },
        {
          ne: "जाडोमा पृथ्वी सूर्यनजिक छिटो चल्छ, र पुस–माघ २९–३० दिनका हुन्छन्। (यहाँ अण्डाकार बढाएर देखाइएको छ।)",
          en: "In winter the Earth runs faster near the Sun, and Poush and Magh have 29–30 days. (The oval is exaggerated here.)",
        },
      ],
      gap: 9,
      walk: [[1, 2, 28]],
      set: [[19, { overlay: "solar-month-lengths" }]],
    },
    {
      id: "seasons",
      title: { ne: "ऋतु सायन, महिना निरयन", en: "Seasons are tropical, months sidereal" },
      view: VIEW.edge,
      at: 0,
      lines: [
        {
          ne: "ऋतुहरू विषुव र अयनान्तले चल्छन्; महिना राशिले।",
          en: "The seasons follow the equinoxes and solstices; the months follow the rashis.",
        },
        {
          ne: "दुवैलाई एकसाथ स्थिर राख्न सकिँदैन। विक्रम संवत्ले राशि रोज्छ, त्यसैले ऋतु बिस्तारै सर्दै जान्छन्।",
          en: "Both cannot be held still at once. Bikram Sambat keeps the rashis, so the seasons slowly move through it.",
        },
      ],
      gap: 9,
      walk: [[0.5, 2, 18]],
      set: [[10, { overlay: "apsides-seasons" }]],
    },
  ],
);
