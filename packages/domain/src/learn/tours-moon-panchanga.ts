/**
 * Guided tours for the Moon section and the five limbs of the panchanga.
 *
 * Most of what these pages teach is an angle between the Sun and the Moon as
 * seen from the Earth, which the scene draws directly: both sightlines from
 * the Earth, and the Moon walking away from the Sun and back.
 */

import { NAKSHATRA, NEW_MOON, SIGN, SYNODIC, VIEW, tour } from "./tour-kit";

/** One tithi — 12° of the Moon's lead over the Sun — as a fraction of the year. */
const TITHI = SYNODIC / 30;

/* ── Tithi ───────────────────────────────────────────────────────────── */

export const TITHI_TOUR = tour(
  "tithi",
  { ne: "तिथि", en: "The tithi" },
  { ne: "चन्द्रमा सूर्यभन्दा हरेक १२° अघि", en: "Every 12° the Moon gains on the Sun" },
  [
    {
      id: "twelve",
      title: { ne: "तिथि = १२° को दूरी", en: "A tithi is 12° of separation" },
      view: VIEW.moon,
      at: NEW_MOON,
      lines: [
        {
          ne: "अमावस्यामा चन्द्रमा र सूर्य पृथ्वीबाट एउटै दिशामा देखिन्छन् — दुवै रेखा एकै ठाउँमा।",
          en: "At amavasya the Moon and the Sun lie in one direction from the Earth — the two lines run together.",
        },
        {
          ne: "चन्द्रमा सूर्यभन्दा छिटो चल्छ र दिनदिनै टाढिन्छ। दुई रेखाबीचको कोण बढ्दै जान्छ।",
          en: "The Moon moves faster than the Sun and pulls away day by day. The angle between the two lines grows.",
        },
        {
          ne: "हरेक १२° फरक एउटा तिथि हो। ३६०° ÷ १२° = ३० तिथि, एक चान्द्र मासमा।",
          en: "Every 12° of that angle is one tithi. 360° ÷ 12° = 30 tithis in a lunar month.",
        },
        {
          ne: "तिथि कोणबाट नापिन्छ, घडीबाट होइन। त्यसैले एउटा तिथि १९ देखि २६ घण्टासम्मको हुन सक्छ।",
          en: "A tithi is measured by angle, not by clock. So one tithi can last anywhere from about 19 to 26 hours.",
        },
      ],
      gap: 9,
      walk: [
        [NEW_MOON + 3 * TITHI, 4, 20],
        [NEW_MOON + 6 * TITHI, 20, 36],
      ],
      set: [[28, { overlay: "tithi-elongation" }]],
    },
    {
      id: "paksha",
      title: { ne: "शुक्ल र कृष्ण पक्ष", en: "The bright and dark halves" },
      view: VIEW.moon,
      at: NEW_MOON + 6 * TITHI,
      lines: [
        {
          ne: "प्रतिपदादेखि पूर्णिमासम्मका १५ तिथि शुक्ल पक्ष — चन्द्रमा बढ्दै जान्छ।",
          en: "The fifteen tithis from Pratipada to Purnima are shukla paksha — the Moon grows.",
        },
        {
          ne: "पूर्णिमामा चन्द्रमा सूर्यको ठीक उल्टो, १८०° मा हुन्छ।",
          en: "At Purnima the Moon stands opposite the Sun, 180° away.",
        },
        {
          ne: "त्यसपछिका १५ तिथि कृष्ण पक्ष — चन्द्रमा घट्दै अमावस्यामा पुग्छ। तिथिका नाम हरेक पक्षमा दोहोरिन्छन्।",
          en: "The next fifteen are krishna paksha — the Moon shrinks back to amavasya. The tithi names repeat in each half.",
        },
      ],
      gap: 9,
      walk: [
        [NEW_MOON + 15 * TITHI, 2, 12],
        [NEW_MOON + 30 * TITHI, 14, 27],
      ],
      set: [[19, { overlay: "paksha-strip" }]],
    },
  ],
);

/* ── Amavasya and purnima ────────────────────────────────────────────── */

export const AMAVASYA_PURNIMA_TOUR = tour(
  "ampu",
  { ne: "अमावस्या र पूर्णिमा", en: "Amavasya and Purnima" },
  { ne: "चान्द्र मासका दुई टेका", en: "The two hinges of the lunar month" },
  [
    {
      id: "hinges",
      title: { ne: "सँगै र उल्टो", en: "Together, and opposite" },
      view: VIEW.moon,
      at: NEW_MOON,
      lines: [
        {
          ne: "अमावस्या: चन्द्रमा सूर्यसँगै — दुवै रेखा एउटै दिशामा। चन्द्रमाको अँध्यारो भाग हामीतिर, त्यसैले देखिँदैन।",
          en: "Amavasya: the Moon is with the Sun — both lines point one way. Its dark side faces us, so it is not seen.",
        },
        {
          ne: "चन्द्रमा पृथ्वीको वरिपरि अघि बढ्छ र सूर्यबाट टाढिन्छ।",
          en: "The Moon moves on round the Earth, away from the Sun.",
        },
        {
          ne: "पूर्णिमा: चन्द्रमा सूर्यको ठीक उल्टो। रेखाहरू विपरीत दिशामा — पूरै उज्यालो अनुहार हामीतिर।",
          en: "Purnima: the Moon is opposite the Sun. The lines point opposite ways — the whole lit face is towards us.",
        },
        {
          ne: "चान्द्र मास यी दुई बिन्दुमा टेकेको छ। धेरै व्रत र पर्व यिनैमा पर्छन्।",
          en: "The lunar month hinges on these two points. Many vratas and festivals fall on them.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + SYNODIC / 2, 8, 24]],
      set: [[28, { overlay: "moon-phases" }]],
    },
    {
      id: "eclipse",
      title: { ne: "हरेक अमावस्यामा ग्रहण किन हुँदैन", en: "Why not an eclipse every month" },
      view: VIEW.moon,
      at: NEW_MOON,
      lines: [
        {
          ne: "चन्द्रमाको कक्षा पृथ्वीको कक्षाभन्दा करिब ५° ढल्केको छ।",
          en: "The Moon's orbit is tilted about 5° to the Earth's.",
        },
        {
          ne: "त्यसैले धेरैजसो अमावस्यामा चन्द्रमा सूर्यभन्दा माथि वा तलबाट जान्छ, र ग्रहण लाग्दैन।",
          en: "So at most new moons it passes above or below the Sun, and there is no eclipse.",
        },
        {
          ne: "दुई कक्षा काटिने ठाउँ (राहु–केतु) नजिक अमावस्या वा पूर्णिमा पर्दा मात्र ग्रहण हुन्छ।",
          en: "Only when a new or full moon falls near where the two orbits cross — Rahu and Ketu — is there an eclipse.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + SYNODIC, 2, 28]],
      set: [[2, { overlay: "moon-orbit-tilt" }]],
    },
  ],
);

/* ── Adhik and kshaya maas ───────────────────────────────────────────── */

export const ADHIK_MAAS_TOUR = tour(
  "adhik",
  { ne: "अधिक र क्षय मास", en: "Adhik and kshaya maas" },
  { ne: "सूर्य र चन्द्रको हिसाब मिलाउँदा", en: "Keeping the Sun and the Moon in step" },
  [
    {
      id: "gap",
      title: { ne: "हरेक वर्ष ११ दिनको फरक", en: "Eleven days a year" },
      view: { ...VIEW.orbit, moon: true },
      at: 0,
      lines: [
        {
          ne: "सूर्यको एक फेरो — सौर वर्ष — लगभग ३६५ दिन।",
          en: "One lap of the Sun — the solar year — is about 365 days.",
        },
        {
          ne: "त्यही बेलामा चन्द्रमाले १२ पटक सूर्यसँग भेट्छ: १२ चान्द्र मास = ३५४ दिन।",
          en: "In that time the Moon meets the Sun twelve times: twelve lunar months = 354 days.",
        },
        {
          ne: "हरेक वर्ष ११ दिन बाँकी रहन्छ। तीन वर्षमा यो फरक एक महिनाभन्दा बढी हुन्छ।",
          en: "Eleven days are left over every year. In three years the gap is more than a month.",
        },
      ],
      gap: 9,
      walk: [[1, 2, 28]],
      set: [[19, { overlay: "lunar-solar-gap" }]],
    },
    {
      id: "adhik",
      title: { ne: "सङ्क्रान्ति नभएको महिना — अधिक मास", en: "A month with no sankranti — adhik maas" },
      view: VIEW.sky,
      at: 0.02,
      lines: [
        {
          ne: "हरेक चान्द्र मासमा सामान्यतया सूर्य एक पटक राशि फेर्छ — एउटा सङ्क्रान्ति।",
          en: "In a normal lunar month the Sun changes rashi once — one sankranti.",
        },
        {
          ne: "सौर मास ३०.४ दिनको, चान्द्र मास २९.५ दिनको। त्यसैले कहिलेकाहीँ पूरै चान्द्र मास एउटै राशिभित्र पर्छ।",
          en: "A solar month is 30.4 days, a lunar month 29.5. So sometimes a whole lunar month falls inside one rashi.",
        },
        {
          ne: "सङ्क्रान्ति नभएको त्यो चान्द्र मास अधिक मास (मलमास) हुन्छ — करिब ३२–३३ महिनामा एक पटक।",
          en: "That lunar month with no sankranti becomes the adhik (mala) maas — about once every 32–33 months.",
        },
      ],
      gap: 9,
      walk: [[0.02 + SIGN, 2, 28]],
      set: [[19, { overlay: "adhik-maas" }]],
    },
    {
      id: "kshaya",
      title: { ne: "दुई सङ्क्रान्ति — क्षय मास", en: "Two sankrantis — kshaya maas" },
      view: VIEW.sky,
      at: 0.72,
      lines: [
        {
          ne: "जाडोमा सूर्य छिटो चल्छ, र सौर मास चान्द्र मासभन्दा छोटो हुन सक्छ।",
          en: "In winter the Sun moves fast, and a solar month can be shorter than a lunar one.",
        },
        {
          ne: "त्यसबेला एउटै चान्द्र मासमा दुई सङ्क्रान्ति पर्छन्, र एउटा महिनाको नाम हराउँछ — क्षय मास।",
          en: "Then one lunar month holds two sankrantis, and one month's name is lost — kshaya maas.",
        },
        {
          ne: "यो धेरै दुर्लभ छ, र यस्तो वर्षमा दुई अधिक मास पनि पर्छन्।",
          en: "It is very rare, and such a year also has two adhik months.",
        },
      ],
      gap: 9,
      walk: [[0.72 + 2 * SIGN, 2, 28]],
    },
  ],
);

/* ── What is a panchanga ─────────────────────────────────────────────── */

export const PANCHANG_TOUR = tour(
  "panch",
  { ne: "पञ्चाङ्ग — पाँच अङ्ग", en: "The panchanga — five limbs" },
  { ne: "एक दिन, पाँच नाप", en: "One day, five measurements" },
  [
    {
      id: "limbs",
      title: { ne: "पाँच अङ्ग", en: "The five limbs" },
      view: VIEW.moonSky,
      at: NEW_MOON + 0.02,
      lines: [
        {
          ne: "पञ्चाङ्ग भनेको पाँच अङ्ग: तिथि, वार, नक्षत्र, योग र करण।",
          en: "Panchanga means five limbs: tithi, vara, nakshatra, yoga and karana.",
        },
        {
          ne: "तिथि: चन्द्रमा सूर्यभन्दा कति अघि छ — हरेक १२°।",
          en: "Tithi: how far the Moon is ahead of the Sun — every 12°.",
        },
        {
          ne: "नक्षत्र: चन्द्रमा ताराहरूको कुन भागमा छ — २७ भागमध्ये एक।",
          en: "Nakshatra: which part of the stars the Moon is in — one of 27.",
        },
        {
          ne: "योग: सूर्य र चन्द्रको देशान्तरको जोड; करण: तिथिको आधा भाग।",
          en: "Yoga: the Sun's and Moon's longitudes added; karana: half of a tithi.",
        },
        {
          ne: "वार: सूर्योदयदेखि सूर्योदयसम्मको दिन। पाँचै अङ्ग एउटै आकाशलाई फरक कोणबाट पढ्छन्।",
          en: "Vara: the day from sunrise to sunrise. All five read the same sky from different angles.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 0.04, 2, 46]],
    },
  ],
);

/* ── Tithi vriddhi and kshaya ────────────────────────────────────────── */

export const TITHI_VRIDDHI_TOUR = tour(
  "vriddhi",
  { ne: "तिथि वृद्धि र क्षय", en: "Tithi vriddhi and kshaya" },
  { ne: "सूर्योदयमा कुन तिथि", en: "Which tithi holds the sunrise" },
  [
    {
      id: "sunrise",
      title: { ne: "दिनको तिथि सूर्योदयबाट", en: "A day takes the tithi at sunrise" },
      view: { ...VIEW.earth, moon: true, sightline: true, moonSightline: true },
      at: NEW_MOON + 2 * TITHI,
      lines: [
        {
          ne: "पृथ्वी घुम्छ, र हरेक बिहान सूर्योदय हुन्छ। त्यस बिहान जुन तिथि चलिरहेको छ, त्यो दिनको तिथि हो।",
          en: "The Earth turns, and every morning there is a sunrise. Whatever tithi is running at that sunrise is the day's tithi.",
        },
        {
          ne: "तर तिथि घडीको २४ घण्टा होइन — १९ देखि २६ घण्टासम्मको हुन्छ।",
          en: "But a tithi is not 24 clock hours — it runs from about 19 to 26.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 4 * TITHI, 2, 18]],
    },
    {
      id: "both",
      title: { ne: "वृद्धि र क्षय", en: "Repeated, and skipped" },
      view: { ...VIEW.earth, moon: true, sightline: true, moonSightline: true },
      at: NEW_MOON + 4 * TITHI,
      lines: [
        {
          ne: "लामो तिथि दुई सूर्योदयमा पर्न सक्छ — त्यो तिथि दुई दिन दोहोरिन्छ। यो तिथि वृद्धि हो।",
          en: "A long tithi can span two sunrises — it repeats on two days. That is tithi vriddhi.",
        },
        {
          ne: "छोटो तिथि दुई सूर्योदयको बीचमै सकिन सक्छ — कुनै बिहान त्यो तिथिमा पर्दैन, र पात्रोबाट छुट्छ। यो तिथि क्षय हो।",
          en: "A short tithi can begin and end between two sunrises — no morning lands on it, and it drops from the calendar. That is tithi kshaya.",
        },
        {
          ne: "दुवै एउटै नियमका दुई पाटा: दिनको तिथि सूर्योदयले तय गर्छ।",
          en: "Both are sides of one rule: the sunrise decides the day's tithi.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 7 * TITHI, 2, 28]],
      set: [
        [2, { overlay: "sunrise-vriddhi" }],
        [10, { overlay: "sunrise-kshaya" }],
        [19, { overlay: "" }],
      ],
    },
  ],
);

/* ── Nakshatra ───────────────────────────────────────────────────────── */

export const NAKSHATRA_TOUR = tour(
  "nak",
  { ne: "नक्षत्र", en: "The nakshatras" },
  { ne: "चन्द्रमाको २७ बास", en: "The Moon's twenty-seven mansions" },
  [
    {
      id: "mansions",
      title: { ne: "२७ भाग, १३°२०′ हरेक", en: "27 parts of 13°20′" },
      view: VIEW.moonSky,
      at: 0,
      lines: [
        {
          ne: "चन्द्रमाले ताराहरूको बीच एक फेरो लगभग २७.३ दिनमा लगाउँछ।",
          en: "The Moon goes once round the stars in about 27.3 days.",
        },
        {
          ne: "त्यसैले आकाशलाई २७ भागमा बाँडिएको छ — हरेक भाग १३°२०′, एक नक्षत्र। लगभग दिनको एक।",
          en: "So the sky is cut into 27 parts — each 13°20′, one nakshatra. About one a day.",
        },
        {
          ne: "अश्विनीबाट सुरु, रेवतीमा अन्त्य। रेखाले देखाउँछ चन्द्रमा अहिले कुन नक्षत्रमा छ।",
          en: "They start at Ashvini and end at Revati. The line shows which nakshatra the Moon is in now.",
        },
        {
          ne: "हरेक नक्षत्रका चार पाद छन्, हरेक ३°२०′। नौ पाद मिलेर एक राशि बन्छ।",
          en: "Each nakshatra has four padas of 3°20′. Nine padas make one rashi.",
        },
      ],
      gap: 9,
      walk: [[3 * NAKSHATRA * (27.321661 / 365.256363), 2, 37]],
      set: [[28, { overlay: "table-nakshatra" }]],
    },
  ],
);

/* ── Yoga ────────────────────────────────────────────────────────────── */

export const YOGA_TOUR = tour(
  "yoga",
  { ne: "योग", en: "The yoga" },
  { ne: "सूर्य र चन्द्रको जोड", en: "The Sun and the Moon added" },
  [
    {
      id: "sum",
      title: { ne: "देशान्तरको जोड", en: "A sum of longitudes" },
      view: { ...VIEW.moonSky, sightline: true, rashiBelt: true, nakshatraBelt: false },
      at: NEW_MOON,
      lines: [
        {
          ne: "तिथि सूर्य र चन्द्रबीचको फरक हो। योग भने दुवैको देशान्तर जोडेर निकालिन्छ।",
          en: "A tithi is the difference between the Sun and the Moon. A yoga adds their longitudes instead.",
        },
        {
          ne: "दुवै रेखाले देखाएका कोण जोडेर १३°२०′ ले भाग गरिन्छ — २७ योग।",
          en: "The two angles the lines point to are added and divided by 13°20′ — 27 yogas.",
        },
        {
          ne: "विष्कम्भदेखि वैधृतिसम्म। दुवै गति जोडिने भएकाले योग तिथिभन्दा छिटो बदलिन्छ।",
          en: "From Vishkambha to Vaidhriti. Because both motions add up, a yoga changes faster than a tithi.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 0.05, 2, 28]],
      set: [[19, { overlay: "table-yoga" }]],
    },
  ],
);

/* ── Karana ──────────────────────────────────────────────────────────── */

export const KARANA_TOUR = tour(
  "karana",
  { ne: "करण", en: "The karana" },
  { ne: "तिथिको आधा", en: "Half a tithi" },
  [
    {
      id: "half",
      title: { ne: "हरेक ६°", en: "Every 6°" },
      view: VIEW.moon,
      at: NEW_MOON,
      lines: [
        {
          ne: "तिथि चन्द्रमाले सूर्यभन्दा १२° अघि बढ्दा पूरा हुन्छ। करण त्यसको आधा — ६°।",
          en: "A tithi is complete when the Moon gains 12° on the Sun. A karana is half of that — 6°.",
        },
        {
          ne: "त्यसैले हरेक तिथिमा दुई करण, र एक चान्द्र मासमा ६० करण।",
          en: "So every tithi has two karanas, and a lunar month has sixty.",
        },
        {
          ne: "करण ११ वटा: बव, बालव, कौलव, तैतिल, गर, वणिज र विष्टि — यी सात घुमिरहन्छन्।",
          en: "There are eleven: Bava, Balava, Kaulava, Taitila, Gara, Vanija and Vishti — these seven keep cycling.",
        },
        {
          ne: "शकुनि, चतुष्पद, नाग र किंस्तुघ्न — यी चार स्थिर करण अमावस्याको वरिपरि मात्र पर्छन्।",
          en: "Shakuni, Chatushpada, Naga and Kimstughna — these four fixed ones fall only around amavasya.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 4 * TITHI, 2, 37]],
      set: [[19, { overlay: "table-karana" }]],
    },
  ],
);

/* ── Vara ────────────────────────────────────────────────────────────── */

export const VARA_TOUR = tour(
  "vara",
  { ne: "वार", en: "The vara" },
  { ne: "सात वार, सात ग्रह", en: "Seven days, seven grahas" },
  [
    {
      id: "day",
      title: { ne: "सूर्योदयदेखि सूर्योदयसम्म", en: "Sunrise to sunrise" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीको एक फन्को एक दिन। पञ्चाङ्गमा वार सूर्योदयबाट सुरु हुन्छ, मध्यरातबाट होइन।",
          en: "One turn of the Earth is a day. In the panchanga the vara begins at sunrise, not midnight.",
        },
        {
          ne: "दिनलाई २४ होरामा बाँडिन्छ, र हरेक होराको एउटा स्वामी ग्रह हुन्छ।",
          en: "The day is divided into 24 horas, each ruled by a graha.",
        },
      ],
      gap: 9,
      walk: [[1 / 13, 2, 18]],
    },
    {
      id: "order",
      title: { ne: "वारहरू यही क्रममा किन", en: "Why the days run in this order" },
      view: VIEW.orbit,
      at: 0,
      lines: [
        {
          ne: "ग्रहहरू पुरानो क्रममा: शनि, बृहस्पति, मङ्गल, सूर्य, शुक्र, बुध, चन्द्र — पृथ्वीबाट सबैभन्दा टाढादेखि।",
          en: "The grahas in the old order: Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon — from the farthest to the nearest.",
        },
        {
          ne: "दिनको पहिलो होराको स्वामीले वारको नाम दिन्छ। २४ होरापछि यो क्रममा तीन ग्रह छोडिन्छन्।",
          en: "The lord of a day's first hora names that day. After 24 horas the sequence has moved on by three.",
        },
        {
          ne: "त्यसैले आइतबार (सूर्य) पछि सोमबार (चन्द्र), त्यसपछि मङ्गलबार — सातै वार यसरी नै बन्छन्।",
          en: "So Sunday (Sun) is followed by Monday (Moon), then Tuesday (Mars) — all seven days come out this way.",
        },
      ],
      gap: 9,
      walk: [[0.1, 2, 28]],
      set: [[2, { overlay: "hora-weekday-cycle" }]],
    },
  ],
);

/* ── Hora ────────────────────────────────────────────────────────────── */

export const HORA_TOUR = tour(
  "hora",
  { ne: "होरा र चौघडिया", en: "Hora and choghadiya" },
  { ne: "दिनका भाग र तिनका स्वामी", en: "The parts of the day and their lords" },
  [
    {
      id: "hours",
      title: { ne: "दिनका २४ होरा", en: "The day's twenty-four horas" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीको एक फन्को २४ होरामा बाँडिन्छ — लगभग एक-एक घण्टा।",
          en: "One turn of the Earth is divided into 24 horas — about an hour each.",
        },
        {
          ne: "पहिलो होरा वारको स्वामीको हुन्छ, अनि ग्रहहरूको क्रम दोहोरिन्छ: शनि, बृहस्पति, मङ्गल, सूर्य, शुक्र, बुध, चन्द्र।",
          en: "The first hora belongs to the day's lord, then the graha order repeats: Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon.",
        },
        {
          ne: "यहाँ आजको होरा तालिका छ — अहिले कुन ग्रहको होरा चलिरहेको छ, हेर्नुहोस्।",
          en: "Here is today's hora table — see whose hora is running now.",
        },
      ],
      gap: 9,
      walk: [[1 / 13, 2, 28]],
      set: [[19, { overlay: "hora-live" }]],
    },
    {
      id: "choghadiya",
      title: { ne: "चौघडिया", en: "Choghadiya" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "चौघडियाले दिन (सूर्योदयदेखि सूर्यास्त) लाई आठ भागमा र रातलाई अर्को आठ भागमा बाँड्छ।",
          en: "Choghadiya splits the daytime (sunrise to sunset) into eight parts, and the night into eight more.",
        },
        {
          ne: "हरेक भाग झन्डै चार घडी — करिब डेढ घण्टा। दिन लामो हुँदा भाग पनि लामा।",
          en: "Each part is about four ghadis — roughly an hour and a half. Longer days make longer parts.",
        },
        {
          ne: "हरेक भागलाई अमृत, शुभ, लाभ, चर, रोग, काल वा उद्वेग भनिन्छ — काम सुरु गर्ने समय छान्न प्रयोग हुन्छ।",
          en: "Each part is named Amrit, Shubh, Labh, Char, Rog, Kaal or Udveg — used to choose a time to begin a task.",
        },
      ],
      gap: 9,
      walk: [[1 / 13, 2, 28]],
    },
  ],
);
