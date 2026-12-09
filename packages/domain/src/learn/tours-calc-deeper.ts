/**
 * Guided tours for the calculation pages, the deeper astronomy and the
 * comparisons with other calendars.
 *
 * Where the subject is a calculation rather than a motion, the scene still
 * shows the motion being calculated and the page's own diagram is raised over
 * it at the step the narration is on.
 */

import { NEW_MOON, SIGN, SYNODIC, VIEW, tour } from "./tour-kit";

const TITHI = SYNODIC / 30;
const DAY = 1 / 13;

/* ── Time scales ─────────────────────────────────────────────────────── */

export const TIME_SCALES_TOUR = tour(
  "time",
  { ne: "समयका मापन", en: "Time scales" },
  { ne: "कुन घडीमा गणना गर्ने", en: "Which clock the sky is computed in" },
  [
    {
      id: "clocks",
      title: { ne: "पृथ्वीको घडी र परमाणु घडी", en: "The Earth's clock and the atomic clock" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "दिनलाई पृथ्वीको घुमाइले नाप्छौँ। तर पृथ्वीको घुमाइ बिस्तारै ढिलो हुँदैछ — चन्द्रमाको ज्वारभाटाले।",
          en: "We measure the day by the Earth's turning. But that turning is slowly getting slower — tidal braking by the Moon.",
        },
        {
          ne: "त्यसैले दुई घडी चाहिन्छ: पृथ्वीको घुमाइमा आधारित UT, र एकनासे चल्ने परमाणु घडीमा आधारित TT।",
          en: "So two clocks are needed: UT, which follows the Earth's turning, and TT, which runs evenly on atomic time.",
        },
        {
          ne: "ग्रहहरूको गति TT मा गणना हुन्छ; सूर्योदय र स्थानीय समय UT मा। अहिले दुईबीच करिब ६९ सेकेन्ड फरक छ।",
          en: "Planet motions are computed in TT; sunrise and local time in UT. Today the two differ by about 69 seconds.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 28]],
    },
    {
      id: "jd",
      title: { ne: "जुलियन दिन", en: "The Julian Day" },
      view: VIEW.orbit,
      at: 0,
      lines: [
        {
          ne: "गणनाका लागि सबै मितिलाई एउटै लामो गन्तीमा बदलिन्छ — जुलियन दिन।",
          en: "For calculation every date is turned into one long count of days — the Julian Day.",
        },
        {
          ne: "तपाईंको स्थान र समय क्षेत्रबाट स्थानीय समय UT मा, अनि जुलियन दिनमा बदलिन्छ। त्यसपछि मात्र ग्रहको स्थिति निकालिन्छ।",
          en: "Your place and time zone turn local time into UT, then into a Julian Day. Only then are the positions computed.",
        },
      ],
      gap: 9,
      walk: [[0.15, 2, 18]],
    },
  ],
);

/* ── Solar longitude ─────────────────────────────────────────────────── */

export const SOLAR_LONGITUDE_TOUR = tour(
  "slong",
  { ne: "सूर्य र चन्द्रको देशान्तर", en: "Solar and lunar longitude" },
  { ne: "पात्रोको मूल सङ्ख्या", en: "The calendar's core number" },
  [
    {
      id: "sun",
      title: { ne: "सूर्यको देशान्तर", en: "The Sun's longitude" },
      view: VIEW.sky,
      at: 0,
      lines: [
        {
          ne: "देशान्तर भनेको मेषको सुरुबाट नापेको कोण हो — सूर्य राशिचक्रमा कति डिग्री अघि छ।",
          en: "Longitude is the angle measured from the start of Mesha — how many degrees along the zodiac the Sun stands.",
        },
        {
          ne: "हरेक ३०° मा सूर्य नयाँ राशिमा पस्छ — त्यही सङ्क्रान्ति हो, र नयाँ महिना।",
          en: "Every 30° the Sun enters a new rashi — that is the sankranti, and a new month.",
        },
        {
          ne: "सूर्य सधैँ एकनासे चल्दैन। औसत (मध्यम) स्थितिमा संशोधन जोडेर साँचो (स्पष्ट) स्थिति निकालिन्छ।",
          en: "The Sun does not move evenly. A correction is added to the mean (madhyama) position to get the true (spashta) one.",
        },
      ],
      gap: 9,
      walk: [[SIGN + 0.02, 2, 28]],
    },
    {
      id: "moon",
      title: { ne: "चन्द्रको देशान्तर", en: "The Moon's longitude" },
      view: VIEW.moonSky,
      at: NEW_MOON,
      lines: [
        {
          ne: "चन्द्रमा सूर्यभन्दा झन्डै १३ गुणा छिटो चल्छ — दिनको करिब १३°।",
          en: "The Moon moves about thirteen times faster than the Sun — some 13° a day.",
        },
        {
          ne: "यसको गति सूर्य र पृथ्वी दुवैको तानले बदलिरहन्छ, त्यसैले यसको गणना सबैभन्दा कठिन छ।",
          en: "Both the Sun's and the Earth's pull keep changing its speed, which makes it the hardest body to compute.",
        },
        {
          ne: "सूर्य र चन्द्रको देशान्तरबाटै तिथि, नक्षत्र, योग र करण सबै निस्कन्छन्।",
          en: "Tithi, nakshatra, yoga and karana all come from these two longitudes.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 4 * TITHI, 2, 28]],
    },
  ],
);

/* ── Sunrise ─────────────────────────────────────────────────────────── */

export const CALC_SUNRISE_TOUR = tour(
  "sunrise",
  { ne: "सूर्योदयको गणना", en: "Computing sunrise" },
  { ne: "दिन कहिले सुरु हुन्छ", en: "When the day begins" },
  [
    {
      id: "edge",
      title: { ne: "सूर्योदय कहिले गनिन्छ", en: "When sunrise counts" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "पृथ्वी घुम्दा तपाईंको स्थान अँध्यारोबाट उज्यालोतिर आउँछ। त्यो सीमा पार गर्ने क्षण सूर्योदय हो।",
          en: "As the Earth turns, your place comes round from the dark side into the light. The moment it crosses that edge is sunrise.",
        },
        {
          ne: "सूर्योदय सूर्यको माथिल्लो किनारा क्षितिजमा देखिँदा गनिन्छ। वायुमण्डलले प्रकाश मोड्ने भएकाले सूर्य अलि अघि देखिन्छ।",
          en: "It counts when the Sun's upper edge reaches the horizon. The air bends the light, so the Sun shows a little early.",
        },
        {
          ne: "सूर्योदय र सूर्यास्तबीचको समय दिनमान, अनि बाँकी रात्रिमान। यिनलाई अक्षांश र ऋतुले बदल्छन्।",
          en: "Sunrise to sunset is the dinamana, the rest is the ratrimana. Latitude and season change both.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 28]],
      set: [[19, { overlay: "day-length-hour-angle" }]],
    },
  ],
);

/* ── Moonrise ────────────────────────────────────────────────────────── */

export const CALC_MOONRISE_TOUR = tour(
  "moonrise",
  { ne: "चन्द्रोदयको गणना", en: "Computing moonrise" },
  { ne: "हरेक दिन करिब ५० मिनेट ढिलो", en: "About fifty minutes later each day" },
  [
    {
      id: "slip",
      title: { ne: "चन्द्रोदय सर्दै जान्छ", en: "Moonrise slips later" },
      view: { ...VIEW.earth, moon: true, moonSightline: true },
      at: NEW_MOON + 5 * TITHI,
      lines: [
        {
          ne: "पृथ्वी एक फन्को घुम्दासम्म चन्द्रमा आफ्नो कक्षामा करिब १३° अघि बढिसक्छ।",
          en: "By the time the Earth has turned once, the Moon has moved about 13° along its orbit.",
        },
        {
          ne: "त्यो थप कोण घुम्न पृथ्वीलाई करिब ५० मिनेट लाग्छ — त्यसैले चन्द्रोदय दिनदिनै ढिलो हुन्छ।",
          en: "The Earth needs about 50 more minutes to turn through that angle — so moonrise comes later every day.",
        },
        {
          ne: "कहिलेकाहीँ चन्द्रोदय मध्यरातपछि पर्छ, र त्यो दिन चन्द्रोदय नै हुँदैन।",
          en: "Sometimes moonrise slips past midnight, and that calendar day has no moonrise at all.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 8 * TITHI, 2, 28]],
      set: [[19, { overlay: "moonrise-slip" }]],
    },
  ],
);

/* ── Tithi, nakshatra, yoga, karana in numbers ──────────────────────── */

export const CALC_TITHI_TOUR = tour(
  "calctithi",
  { ne: "तिथि र अरू अङ्गको गणना", en: "Computing tithi and the other limbs" },
  { ne: "कोणबाट सङ्ख्या, सङ्ख्याबाट दिन", en: "From an angle to a number to a day" },
  [
    {
      id: "number",
      title: { ne: "तिथि सङ्ख्या", en: "The tithi number" },
      view: VIEW.moon,
      at: NEW_MOON,
      lines: [
        {
          ne: "चन्द्रको देशान्तरबाट सूर्यको देशान्तर घटाउनुहोस्, र १२° ले भाग गर्नुहोस् — त्यही तिथि सङ्ख्या हो।",
          en: "Subtract the Sun's longitude from the Moon's and divide by 12° — that is the tithi number.",
        },
        {
          ne: "कठिन भाग भनेको सीमाको समय: कोण ठ्याक्कै १२° को गुणन हुने क्षण खोज्नुपर्छ।",
          en: "The hard part is the boundary: finding the moment the angle is exactly a multiple of 12°.",
        },
        {
          ne: "त्यसपछि सूर्योदयमा जुन तिथि चलिरहेको छ, त्यो दिनलाई दिइन्छ।",
          en: "Then the tithi running at sunrise is given to that day.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 3 * TITHI, 2, 28]],
      set: [[19, { overlay: "tithi-elongation" }]],
    },
    {
      id: "others",
      title: { ne: "नक्षत्र, योग र करण", en: "Nakshatra, yoga and karana" },
      view: VIEW.moonSky,
      at: NEW_MOON + 3 * TITHI,
      lines: [
        {
          ne: "नक्षत्र: चन्द्रको देशान्तर ÷ १३°२०′। चन्द्र छिटो चल्ने भएकाले नक्षत्र दिनमै बदलिन सक्छ।",
          en: "Nakshatra: the Moon's longitude ÷ 13°20′. The Moon is fast, so the nakshatra can change mid-day.",
        },
        {
          ne: "योग: सूर्य र चन्द्रको देशान्तरको जोड ÷ १३°२०′ — फरक होइन, जोड।",
          en: "Yoga: the Sun's and Moon's longitudes added, ÷ 13°20′ — a sum, not a difference.",
        },
        {
          ne: "करण: तिथिको आधा, ६°। महिनामा ६० करण, तर नाम ११ मात्र। विष्टि करणलाई भद्रा भनिन्छ।",
          en: "Karana: half a tithi, 6°. Sixty a month, but only eleven names. The Vishti karana is called Bhadra.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 6 * TITHI, 2, 28]],
      set: [[19, { overlay: "table-karana" }]],
    },
  ],
);

/* ── Sankranti and month calculation ─────────────────────────────────── */

export const CALC_SANKRANTI_TOUR = tour(
  "calcsank",
  { ne: "सङ्क्रान्ति र महिनाको गणना", en: "Computing sankranti and months" },
  { ne: "कोण ठ्याक्कै ३०° को गुणन हुने क्षण", en: "The moment the angle is exactly a multiple of 30°" },
  [
    {
      id: "instant",
      title: { ne: "सङ्क्रान्तिको क्षण", en: "The instant of sankranti" },
      view: VIEW.sky,
      at: SIGN - 0.03,
      lines: [
        {
          ne: "सङ्क्रान्ति: सूर्यको देशान्तर ठ्याक्कै ०°, ३०°, ६०° … हुने क्षण।",
          en: "Sankranti: the instant the Sun's longitude is exactly 0°, 30°, 60° …",
        },
        {
          ne: "पहिले सीमाको दुवैतिरका दुई समय लिइन्छ, अनि बीचमा बारम्बार साँघुरो पार्दै ठ्याक्कै क्षण भेटिन्छ।",
          en: "Two times on either side of the boundary are taken, and the gap between them is narrowed again and again until the instant is found.",
        },
        {
          ne: "त्यो क्षण कुन दिनमा पर्छ, नेपालको नियम अनुसार महिनाको पहिलो दिन तय हुन्छ।",
          en: "Which day that instant falls on, by Nepal's rule, fixes the first day of the month.",
        },
      ],
      gap: 9,
      walk: [[SIGN + 0.03, 2, 28]],
    },
    {
      id: "lunar",
      title: { ne: "चान्द्र मासको नाम", en: "Naming the lunar month" },
      view: { ...VIEW.sky, moon: true, moonSightline: true },
      at: NEW_MOON,
      lines: [
        {
          ne: "चान्द्र मास एक अमावस्यादेखि अर्को अमावस्यासम्म चल्छ।",
          en: "A lunar month runs from one new moon to the next.",
        },
        {
          ne: "त्यस बीचमा सूर्य जुन राशिमा पस्छ, त्यसबाट महिनाको नाम राखिन्छ।",
          en: "It takes its name from the rashi the Sun enters during it.",
        },
        {
          ne: "कुनै सङ्क्रान्ति नपरे अधिक मास; दुई परे क्षय मास।",
          en: "No sankranti in it makes an adhik maas; two make a kshaya maas.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + SYNODIC, 2, 28]],
      set: [[19, { overlay: "adhik-maas" }]],
    },
  ],
);

/* ── Why location matters ────────────────────────────────────────────── */

export const LOCATION_TOUR = tour(
  "place",
  { ne: "स्थान किन फरक पार्छ", en: "Why location matters" },
  { ne: "एउटै क्षण, फरक सूर्योदय", en: "One instant, different sunrises" },
  [
    {
      id: "sunrises",
      title: { ne: "हरेक ठाउँको आफ्नै सूर्योदय", en: "Every place has its own sunrise" },
      view: { ...VIEW.earth, moon: true, moonSightline: true },
      at: NEW_MOON + 4 * TITHI,
      lines: [
        {
          ne: "तिथि बदलिने क्षण संसारभरि एउटै हो — चन्द्र र सूर्यको कोणले तय गर्छ।",
          en: "The instant a tithi changes is the same for the whole world — the angle decides it.",
        },
        {
          ne: "तर पृथ्वी घुम्दा सूर्योदय पूर्वमा पहिले, पश्चिममा पछि हुन्छ।",
          en: "But as the Earth turns, sunrise comes first in the east and later in the west.",
        },
        {
          ne: "त्यसैले एउटै बिहान काठमाडौँमा एउटा तिथि र अर्को देशमा अर्कै तिथि हुन सक्छ।",
          en: "So on the same morning Kathmandu can have one tithi and another country a different one.",
        },
        {
          ne: "यो पात्रोले तपाईंकै स्थानको सूर्योदयबाट तिथि दिन्छ।",
          en: "This calendar gives the tithi from the sunrise at your own place.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 5 * TITHI, 2, 37]],
      set: [
        [10, { overlay: "sunrise-samples-tithi" }],
        [19, { overlay: "tithi-across-zones" }],
      ],
    },
  ],
);

/* ── Gochar and eclipses ─────────────────────────────────────────────── */

export const GOCHAR_TOUR = tour(
  "gochar",
  { ne: "गोचर र ग्रहणको गणना", en: "Computing gochar and eclipses" },
  { ne: "ग्रहहरू राशि फेर्दा", en: "When grahas change rashi" },
  [
    {
      id: "transit",
      title: { ne: "गोचर — राशि परिवर्तन", en: "Gochar — a change of rashi" },
      view: VIEW.sky,
      at: 2 * SIGN - 0.03,
      lines: [
        {
          ne: "गोचर भनेको ग्रह एक राशिबाट अर्कोमा जानु हो — सूर्यको सङ्क्रान्ति जस्तै।",
          en: "Gochar is a graha moving from one rashi to the next — just like the Sun's sankranti.",
        },
        {
          ne: "हरेक ग्रहको देशान्तर ३०° को सीमा पार गर्ने क्षण खोजिन्छ। ढिला ग्रहलाई महिनौँ, चन्द्रलाई सवा दुई दिन मात्र।",
          en: "The instant each graha's longitude crosses a 30° line is found. Slow grahas take months; the Moon only about two and a quarter days.",
        },
      ],
      gap: 9,
      walk: [[2 * SIGN + 0.03, 2, 18]],
    },
    {
      id: "eclipse",
      title: { ne: "ग्रहणको गणना", en: "Computing an eclipse" },
      view: VIEW.moon,
      at: NEW_MOON,
      lines: [
        {
          ne: "ग्रहणका लागि दुई कुरा चाहिन्छ: अमावस्या वा पूर्णिमा, र चन्द्रमा राहु वा केतुको नजिक।",
          en: "An eclipse needs two things: a new or full moon, and the Moon near Rahu or Ketu.",
        },
        {
          ne: "त्यसपछि छायाँको आकार र तपाईंको स्थानबाट ग्रहण देखिने समय निकालिन्छ।",
          en: "Then the shadow's size and the times seen from your place are worked out.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + SYNODIC / 2, 2, 18]],
      set: [[2, { overlay: "eclipse-season-window" }]],
    },
  ],
);

/* ── Siddhanta gola ──────────────────────────────────────────────────── */

export const SIDDHANTA_GOLA_TOUR = tour(
  "gola",
  { ne: "सिद्धान्तको गोल", en: "The siddhanta sphere" },
  { ne: "सूर्य सिद्धान्तको विधि, पाइलापाइला", en: "The Surya Siddhanta's method, step by step" },
  [
    {
      id: "wheel",
      title: { ne: "कुम्हालेको चक्का", en: "The potter's wheel" },
      part: { ne: "गति", en: "Motion" },
      view: VIEW.sky,
      at: 0,
      lines: [
        {
          ne: "सिद्धान्तमा आकाश कुम्हालेको चक्काझैँ पश्चिमतिर घुम्छ, र ग्रहहरू त्यसमाथि बिस्तारै पूर्वतिर हिँड्छन्।",
          en: "In the siddhanta the sky turns west like a potter's wheel, and the grahas creep east upon it.",
        },
        {
          ne: "त्यसैले सूर्य हरेक दिन ताराहरूभन्दा अलि पछि उदाउँछ — नाक्षत्र दिनभन्दा सौर दिन करिब ४ मिनेट लामो।",
          en: "So the Sun rises a little later than the stars each day — the solar day is about 4 minutes longer than the sidereal day.",
        },
      ],
      gap: 9,
      walk: [[0.08, 2, 18]],
      set: [
        [2, { overlay: "ss-potter-wheel" }],
        [10, { overlay: "ss-solar-day" }],
      ],
    },
    {
      id: "months",
      title: { ne: "तीन महिना र अधिक मास", en: "Three months and the adhik month" },
      part: { ne: "समय", en: "Time" },
      view: { ...VIEW.orbit, moon: true },
      at: 0,
      lines: [
        {
          ne: "सावन मास ३० दिनको, सौर मास सूर्यको एक राशि, चान्द्र मास अमावस्यादेखि अमावस्यासम्म।",
          en: "The savana month is 30 days, the solar month one rashi of the Sun, the lunar month new moon to new moon.",
        },
        {
          ne: "हरेक सौर मासमा चान्द्र मासभन्दा अलिकति बढी समय थुप्रिन्छ। त्यो थुप्रो पूरा चान्द्र मास पुगेपछि अधिक मास हुन्छ।",
          en: "Each solar month piles up a little more time than a lunar month. When the pile reaches a whole lunar month, an adhik month falls.",
        },
        {
          ne: "त्यसै गरी तिथि दिनभन्दा छोटो भएकाले बेलाबेला एउटा तिथि छुट्छ — अवम।",
          en: "In the same way a tithi is shorter than a day, so now and then one is left out — the avama.",
        },
      ],
      gap: 9,
      walk: [[0.3, 2, 28]],
      set: [
        [2, { overlay: "ss-month-bars" }],
        [10, { overlay: "ss-adhik-slip" }],
        [19, { overlay: "ss-avama-fill" }],
      ],
    },
    {
      id: "count",
      title: { ne: "अहर्गण र स्थान", en: "The ahargana and the place" },
      part: { ne: "समय", en: "Time" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "अहर्गण भनेको युगको सुरुदेखि आजसम्मका दिनको गन्ती हो। यसैबाट हरेक ग्रहको औसत स्थिति निस्कन्छ।",
          en: "The ahargana is the count of days since the start of the age. Every graha's mean position comes from it.",
        },
        {
          ne: "अनि ठाउँ पूर्व वा पश्चिम भएअनुसार देशान्तर संशोधन लगाइन्छ — पूर्वमा सूर्योदय छिटो।",
          en: "Then a correction for the place is applied — further east, sunrise comes sooner.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 18]],
      set: [
        [2, { overlay: "ss-ahargana" }],
        [10, { overlay: "ss-meridian" }],
      ],
    },
    {
      id: "true",
      title: { ne: "औसतबाट साँचो स्थिति", en: "From mean to true" },
      part: { ne: "ग्रह", en: "The grahas" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "ज्याको तालिकाले कोणलाई लम्बाइमा बदल्छ — भुज र कोटि।",
          en: "The sine table turns an angle into a length — the bhuja and the koti.",
        },
        {
          ne: "मन्द फलले ग्रहको असमान गति मिलाउँछ, र शीघ्र फलले पृथ्वीबाट हेर्दाको फरक — वक्री गति पनि यसैबाट।",
          en: "The manda correction fixes a graha's uneven speed, and the shighra correction the view from the Earth — retrograde motion comes from it.",
        },
        {
          ne: "अन्त्यमा ग्रहण: छायाँको शङ्कु र लम्बनबाट। अब पञ्चाङ्गका सबै अङ्ग गणना गर्न सकिन्छ।",
          en: "And last the eclipse, from the shadow cone and parallax. With these, every limb of the panchanga can be computed.",
        },
      ],
      gap: 9,
      walk: [[0.3, 2, 28]],
      set: [
        [2, { overlay: "ss-sine-circle" }],
        [10, { overlay: "ss-shighra" }],
        [19, { overlay: "ss-eclipse-cone" }],
      ],
    },
  ],
);

/* ── How we calculate ────────────────────────────────────────────────── */

export const HOW_WE_CALCULATE_TOUR = tour(
  "howcalc",
  { ne: "यो पात्रो कसरी गणना गर्छ", en: "How this calendar calculates" },
  { ne: "स्थान र समयदेखि पञ्चाङ्गसम्म", en: "From place and time to the panchanga" },
  [
    {
      id: "steps",
      title: { ne: "गणनाका चरण", en: "The steps" },
      view: { ...VIEW.sky, moon: true, moonSightline: true },
      at: NEW_MOON,
      lines: [
        {
          ne: "पहिले तपाईंको स्थान र मिति: अक्षांश, देशान्तर र समय क्षेत्र।",
          en: "First your place and date: latitude, longitude and time zone.",
        },
        {
          ne: "त्यो दिनका लागि सूर्य, चन्द्र र ग्रहहरूको स्थिति खगोलीय तालिकाबाट निकालिन्छ।",
          en: "The positions of the Sun, the Moon and the grahas for that day are taken from astronomical tables.",
        },
        {
          ne: "तपाईंकै स्थानको सूर्योदय निकालेर, त्यस बेलाका तिथि, नक्षत्र, योग र करण पढिन्छन्।",
          en: "Sunrise is worked out for your place, and the tithi, nakshatra, yoga and karana at that moment are read.",
        },
        {
          ne: "सङ्क्रान्तिबाट महिना, र तिथिबाट पर्वहरू तय हुन्छन् — सबै तपाईंकै ठाउँका लागि।",
          en: "Months come from the sankrantis, festivals from the tithis — all for your own place.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + 0.05, 2, 37]],
      set: [[19, { overlay: "computation-reference" }]],
    },
  ],
);

/* ── Retrograde motion ───────────────────────────────────────────────── */

export const RETROGRADE_TOUR = tour(
  "retro",
  { ne: "वक्री गति", en: "Retrograde motion" },
  { ne: "ग्रह किन पछाडि हिँडेजस्तो देखिन्छ", en: "Why a planet seems to walk backwards" },
  [
    {
      id: "overtake",
      title: { ne: "उछिन्दा पछाडि सरेजस्तो", en: "Overtaking makes it look backwards" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "ग्रहहरू सामान्यतया राशिचक्रमा पूर्वतिर हिँड्छन्। तर कहिलेकाहीँ रोकिएर उल्टो हिँडेजस्तो देखिन्छ — वक्री।",
          en: "Planets normally move east through the zodiac. But sometimes one seems to stop and walk backwards — vakri.",
        },
        {
          ne: "भित्री कक्षामा पृथ्वी छिटो चल्छ, बाहिरी कक्षामा मङ्गल ढिलो।",
          en: "The Earth runs fast on the inner orbit, Mars slowly on the outer one.",
        },
        {
          ne: "पृथ्वीले मङ्गललाई उछिन्दा पृथ्वीबाट मङ्गलतिरको रेखा केही समय पछाडि सर्छ — सडकमा गाडी उछिन्दा जस्तै।",
          en: "As the Earth overtakes Mars, the line from the Earth to Mars swings back for a while — like passing a car on the road.",
        },
        {
          ne: "मङ्गल साँच्चै पछाडि जाँदैन; दृश्य मात्र हो। सिद्धान्तहरूले यसलाई शीघ्र संशोधनले गणना गरे।",
          en: "Mars never really goes backwards; it is only how it looks. The siddhantas computed it with the shighra correction.",
        },
      ],
      gap: 9,
      walk: [[0.4, 2, 37]],
      set: [[2, { overlay: "retrograde-loop" }]],
    },
  ],
);

/* ── Precession ──────────────────────────────────────────────────────── */

export const PRECESSION_TOUR = tour(
  "prec",
  { ne: "अयन-चलन", en: "Precession" },
  { ne: "पृथ्वीको अक्ष लट्टुझैँ", en: "The Earth's axis, like a top" },
  [
    {
      id: "top",
      title: { ne: "लट्टु जस्तै", en: "Like a spinning top" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "घुमिरहेको लट्टुको डाँठ बिस्तारै गोलो घुम्छ। पृथ्वीको अक्ष पनि त्यसै गरी घुम्छ।",
          en: "A spinning top's stem slowly circles round. The Earth's axis does the same.",
        },
        {
          ne: "एक पूरा घेरा लगभग २६,००० वर्षमा — वर्षको करिब ५०″।",
          en: "One full circle takes about 26,000 years — some 50″ a year.",
        },
        {
          ne: "अक्ष घुम्दा विषुव बिन्दु ताराहरूमा पछाडि सर्छ, र ध्रुव तारा पनि बदलिन्छ।",
          en: "As the axis turns, the equinox slides back through the stars, and the pole star changes too.",
        },
        {
          ne: "प्राचीन ज्योतिषीहरूले पनि विषुवको यो सराइ याद गरेका थिए — यसैलाई अयनांशले नाप्छ।",
          en: "The ancient astronomers noticed this drift of the equinox too — the ayanamsha measures it.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 37]],
      set: [
        [2, { overlay: "precession-cone" }],
        [19, { overlay: "equinox-precession" }],
      ],
    },
  ],
);

/* ── Pole star ───────────────────────────────────────────────────────── */

export const POLE_STAR_TOUR = tour(
  "pole",
  { ne: "ध्रुव तारा बदलिन्छ", en: "The pole star changes" },
  { ne: "अक्ष घुम्दा आकाशको केन्द्र सर्छ", en: "As the axis turns, the sky's centre moves" },
  [
    {
      id: "fixed",
      title: { ne: "ध्रुव तारा किन स्थिर देखिन्छ", en: "Why the pole star seems fixed" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीको अक्ष आकाशको एउटा बिन्दुतिर देखाउँछ। अरू सबै तारा त्यसको वरिपरि घुमेजस्ता देखिन्छन्।",
          en: "The Earth's axis points at one spot in the sky. Every other star seems to circle round it.",
        },
        {
          ne: "अहिले त्यो बिन्दुनजिक ध्रुव तारा छ, त्यसैले यो रातभर नसरी एकै ठाउँमा देखिन्छ।",
          en: "Today the pole star sits near that spot, so it stays in one place all night.",
        },
        {
          ne: "तर अक्ष २६,००० वर्षमा एक घेरा घुम्छ। करिब ५,००० वर्ष पहिले ध्रुव तारा थुबान थियो; १२,००० वर्षपछि अभिजित (वेगा) हुनेछ।",
          en: "But the axis circles once in 26,000 years. About 5,000 years ago the pole star was Thuban; in 12,000 years it will be Abhijit (Vega).",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 28]],
      set: [[10, { overlay: "precession-sky" }]],
    },
  ],
);

/* ── Eclipses ────────────────────────────────────────────────────────── */

export const ECLIPSES_TOUR = tour(
  "eclipse",
  { ne: "ग्रहण", en: "Eclipses" },
  { ne: "राहु, केतु र छायाँ", en: "Rahu, Ketu and the shadows" },
  [
    {
      id: "nodes",
      title: { ne: "राहु र केतु बिन्दु हुन्", en: "Rahu and Ketu are points" },
      view: VIEW.moon,
      at: NEW_MOON,
      lines: [
        {
          ne: "चन्द्रमाको कक्षा करिब ५° ढल्केको छ। दुई कक्षा काटिने दुई बिन्दु राहु र केतु हुन् — ग्रह होइनन्।",
          en: "The Moon's orbit is tilted about 5°. The two points where it crosses the Earth's are Rahu and Ketu — points, not planets.",
        },
        {
          ne: "अमावस्या वा पूर्णिमा यी बिन्दुनजिक परे मात्र सूर्य, पृथ्वी र चन्द्र एउटै रेखामा आउँछन्।",
          en: "Only when a new or full moon falls near these points do the Sun, the Earth and the Moon come into one line.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + SYNODIC / 2, 2, 18]],
      set: [[2, { overlay: "moon-orbit-tilt" }]],
    },
    {
      id: "lunar",
      title: { ne: "चन्द्रग्रहण", en: "The lunar eclipse" },
      view: VIEW.moon,
      at: NEW_MOON + SYNODIC * 0.42,
      lines: [
        {
          ne: "पूर्णिमामा चन्द्रमा पृथ्वीको छायाँभित्र पस्दा चन्द्रग्रहण हुन्छ।",
          en: "At a full moon, when the Moon passes into the Earth's shadow, there is a lunar eclipse.",
        },
        {
          ne: "रातको आकाशमा चन्द्र देखिने जहाँसुकैबाट यो देखिन्छ, र खाली आँखाले हेर्न सुरक्षित छ।",
          en: "It is seen from everywhere the Moon is up, and it is safe to watch with bare eyes.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + SYNODIC * 0.55, 2, 18]],
      set: [[2, { overlay: "lunar-eclipse" }]],
    },
    {
      id: "solar",
      title: { ne: "सूर्यग्रहण", en: "The solar eclipse" },
      view: VIEW.moon,
      at: NEW_MOON - SYNODIC * 0.08,
      lines: [
        {
          ne: "अमावस्यामा चन्द्रमाको छायाँ पृथ्वीमा पर्दा सूर्यग्रहण हुन्छ।",
          en: "At a new moon, when the Moon's shadow falls on the Earth, there is a solar eclipse.",
        },
        {
          ne: "छायाँ सानो भएकाले यो पृथ्वीको साँघुरो पट्टीबाट मात्र पूरा देखिन्छ। सूर्यलाई खाली आँखाले कहिल्यै नहेर्नुहोस्।",
          en: "The shadow is small, so it is total only along a narrow path. Never look at the Sun with bare eyes.",
        },
        {
          ne: "ग्रहणहरू जोडीमा आउँछन् — करिब १८ वर्ष ११ दिनमा (सारोस) उस्तै ग्रहण दोहोरिन्छ।",
          en: "Eclipses come in pairs and seasons — and about every 18 years 11 days (the saros) a similar one returns.",
        },
      ],
      gap: 9,
      walk: [[NEW_MOON + SYNODIC * 0.08, 2, 18]],
      set: [
        [2, { overlay: "solar-eclipse" }],
        [19, { overlay: "eclipse-season-window" }],
      ],
    },
  ],
);

/* ── Ancient planetary motion ────────────────────────────────────────── */

export const ANCIENT_MOTION_TOUR = tour(
  "ancient",
  { ne: "प्राचीन ग्रह-गणना", en: "Planets in the ancient method" },
  { ne: "मन्द र शीघ्र संशोधन", en: "The manda and shighra corrections" },
  [
    {
      id: "uneven",
      title: { ne: "ग्रहहरू एकनासे चल्दैनन्", en: "Planets do not move evenly" },
      view: { ...VIEW.belt, eccentricity: 0.06 },
      at: 0,
      lines: [
        {
          ne: "ग्रहहरू राशिचक्रमा कहिले छिटो, कहिले ढिलो, कहिले उल्टो हिँडेजस्ता देखिन्छन्।",
          en: "The grahas move through the zodiac now fast, now slow, sometimes even backwards.",
        },
        {
          ne: "मन्द संशोधन: ग्रहको आफ्नै कक्षाको असमान गति — यहाँ पृथ्वी सूर्यनजिक छिटो चलेको हेर्नुहोस्।",
          en: "The manda correction: the uneven speed on the graha's own orbit — watch the Earth speed up near the Sun here.",
        },
        {
          ne: "शीघ्र संशोधन: पृथ्वी आफैँ चलिरहेकाले हेर्ने ठाउँ सर्दा देखिने फरक।",
          en: "The shighra correction: the difference made by watching from a moving Earth.",
        },
        {
          ne: "यी दुई संशोधन र ज्याको तालिकाले सिद्धान्तहरूले ग्रहको स्थिति निकाले।",
          en: "With these two corrections and a sine table, the siddhantas found where each graha stands.",
        },
      ],
      gap: 9,
      walk: [[1, 2, 37]],
      set: [[19, { overlay: "manda-shighra" }]],
    },
  ],
);

/* ── Calendar differences ────────────────────────────────────────────── */

export const CALENDAR_DIFFERENCES_TOUR = tour(
  "caldiff",
  { ne: "पात्रोहरूका फरक", en: "How calendars differ" },
  { ne: "सौर, चान्द्र र चान्द्र-सौर", en: "Solar, lunar and lunisolar" },
  [
    {
      id: "three",
      title: { ne: "तीन पात्रो, तीन आधार", en: "Three calendars, three bases" },
      view: { ...VIEW.orbit, moon: true },
      at: 0,
      lines: [
        {
          ne: "ग्रेगोरियन पात्रो सौर हो: पृथ्वीको एक फेरो, ऋतुसँग बाँधिएको, र नियमले बनेको।",
          en: "The Gregorian calendar is solar: one lap of the Earth, tied to the seasons, made by rule.",
        },
        {
          ne: "हिजरी पात्रो शुद्ध चान्द्र हो: १२ चान्द्र मास, ३५४ दिन — त्यसैले ऋतुभरि घुमिरहन्छ।",
          en: "The Hijri calendar is purely lunar: twelve lunar months, 354 days — so it wanders through the seasons.",
        },
        {
          ne: "विक्रम संवत् र पञ्चाङ्ग चान्द्र-सौर हो: महिना सूर्यबाट, तिथि र पर्व चन्द्रबाट, र अधिक मासले दुवैलाई जोड्छ।",
          en: "Bikram Sambat and the panchanga are lunisolar: months from the Sun, tithis and festivals from the Moon, held together by the adhik maas.",
        },
        {
          ne: "अर्को फरक: ग्रेगोरियन नियमले चल्छ, पञ्चाङ्ग आकाशको वास्तविक गणनाले।",
          en: "One more difference: the Gregorian calendar runs by rule, the panchanga by computing the real sky.",
        },
      ],
      gap: 9,
      walk: [[1, 2, 37]],
    },
  ],
);

/* ── Leap years ──────────────────────────────────────────────────────── */

export const LEAP_YEARS_TOUR = tour(
  "leap",
  { ne: "लिप वर्ष", en: "Leap years" },
  { ne: "बाँकी रहने चौथाइ दिन", en: "The quarter day left over" },
  [
    {
      id: "remainder",
      title: { ne: "बाँकी समयको समस्या", en: "The problem of the remainder" },
      view: VIEW.orbit,
      at: 0,
      lines: [
        {
          ne: "पृथ्वीको एक फेरो ३६५ दिन ठ्याक्कै होइन — करिब ३६५¼ दिन।",
          en: "The Earth's lap is not exactly 365 days — it is about 365¼.",
        },
        {
          ne: "३६५ दिनमा फेरो अझै पूरा भएको हुँदैन; चार वर्षमा एक दिन बाँकी जम्मा हुन्छ। ग्रेगोरियनले दोस्रो महिनामा एक दिन थप्छ।",
          en: "After 365 days the lap is not quite done; in four years a whole day piles up. The Gregorian calendar adds one in February.",
        },
        {
          ne: "जुलियन पात्रोले हरेक चार वर्षमा थप्थ्यो — अलि धेरै। १५८२ सम्म १० दिन फरक परिसकेको थियो, र एकै पटक १० दिन हटाइयो।",
          en: "The Julian calendar added one every four years — slightly too many. By 1582 it was 10 days off, and 10 days were dropped at once.",
        },
        {
          ne: "विक्रम संवत्लाई लिप दिन चाहिँदैन: महिनाको लम्बाइ सूर्यकै गतिले तय हुने भएकाले बाँकी समय आफैँ मिलिन्छ।",
          en: "Bikram Sambat needs no leap day: its month lengths follow the Sun itself, so the remainder settles on its own.",
        },
      ],
      gap: 9,
      walk: [[1.02, 2, 20]],
      set: [[19, { overlay: "gregorian-jump" }]],
    },
  ],
);

/* ── Surya Siddhanta ─────────────────────────────────────────────────── */

export const SURYA_SIDDHANTA_TOUR = tour(
  "ss",
  { ne: "सूर्य सिद्धान्त", en: "The Surya Siddhanta" },
  { ne: "पञ्चाङ्गको प्राचीन आधार", en: "The ancient basis of the panchanga" },
  [
    {
      id: "text",
      title: { ne: "आकाशको गणित", en: "A mathematics of the sky" },
      view: VIEW.belt,
      at: 0,
      lines: [
        {
          ne: "सूर्य सिद्धान्त भारतीय खगोलशास्त्रको प्रमुख ग्रन्थ हो — ग्रहको गति, समय र ग्रहण गणना गर्ने विधि।",
          en: "The Surya Siddhanta is a leading text of Indian astronomy — a method for the motion of the grahas, time and eclipses.",
        },
        {
          ne: "यसमा हरेक ग्रहको एक युगमा हुने फेराको सङ्ख्या दिइएको छ। दिनको गन्ती (अहर्गण) बाट औसत स्थिति निस्कन्छ।",
          en: "It gives how many laps each graha makes in an age. From the count of days (ahargana) comes each mean position.",
        },
        {
          ne: "मन्द र शीघ्र संशोधनले त्यसलाई साँचो स्थितिमा बदल्छ। यसको वर्ष ३६५.२५८८ दिनको — आजको नाक्षत्र वर्षको नजिक।",
          en: "The manda and shighra corrections turn it into the true position. Its year is 365.2588 days — close to today's sidereal year.",
        },
        {
          ne: "धेरै परम्परागत पात्रो अझै यही विधिले बन्छन्, त्यसैले तिनका समय आधुनिक गणनाबाट केही मिनेट फरक पर्न सक्छन्।",
          en: "Many traditional calendars are still made this way, so their times can differ by a few minutes from modern computation.",
        },
      ],
      gap: 9,
      walk: [[0.5, 2, 37]],
      set: [
        [10, { overlay: "ss-ahargana" }],
        [19, { overlay: "ss-manda" }],
      ],
    },
  ],
);

/* ── Ancient calendars ───────────────────────────────────────────────── */

export const ANCIENT_CALENDARS_TOUR = tour(
  "ancal",
  { ne: "घडीबिनाको समय", en: "Time without a clock" },
  { ne: "प्राचीन समयका एकाइ", en: "The traditional units of time" },
  [
    {
      id: "units",
      title: { ne: "घडी, पल र विपल", en: "Ghadi, pala and vipala" },
      view: VIEW.earth,
      at: 0,
      lines: [
        {
          ne: "घडी नहुँदा पनि समय आकाशबाट नापिन्थ्यो: पृथ्वीको एक फन्को — एक अहोरात्र।",
          en: "Without clocks, time was measured by the sky: one turn of the Earth — one ahoratra, a day and night.",
        },
        {
          ne: "एक अहोरात्र = ६० घडी; एक घडी = ६० पल (२४ मिनेट); एक पल = ६० विपल।",
          en: "One ahoratra = 60 ghadis; one ghadi = 60 palas (24 minutes); one pala = 60 vipalas.",
        },
        {
          ne: "दिनमा छायाँको लम्बाइ र रातमा ताराहरूको उदय हेरेर समय भनिन्थ्यो — र पानीघडीले गनिन्थ्यो।",
          en: "By day the length of a shadow, by night the rising of stars told the time — and a water clock kept count.",
        },
      ],
      gap: 9,
      walk: [[DAY, 2, 28]],
    },
  ],
);
