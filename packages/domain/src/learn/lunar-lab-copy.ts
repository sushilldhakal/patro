/**
 * Words for /learn/lunar-month: the lesson cards, readouts and scene labels
 * beside the page's six sections. Pure data in both languages. Every figure
 * the cards show is computed (./lunar-lab). Dates in Nepali are BS dates.
 */
import type { Bi } from "./article-schema";

const b = (ne: string, en: string): Bi => ({ ne, en });

export const LUNAR_INTRO = b(
  "चान्द्र महिना चन्द्र र सूर्यबीचको कोणले बन्छ। तलको त्रिआयामिक दृश्यमा पृथ्वीसँगै चन्द्र घुम्छ; सूर्यतिरको रेखा र चन्द्रतिरको रेखाबीचको चाप नै सूर्य–चन्द्र कोण हो — हरेक १२° एक तिथि। बाहिरको घेरा २७ नक्षत्र। हरेक अंक गणना गरिएको हो।",
  "A lunar month is made by the angle between the Moon and the Sun. In the 3D view below the Moon circles the Earth as it orbits; the arc between the line to the Sun and the line to the Moon is the Sun–Moon angle — every 12° one tithi. The outer dial is the 27 nakshatras. Every figure is computed.",
);

export const LUNAR_STAGE_TITLES: Record<number, Bi> = {
  1: b("तिथि, पक्ष र महिना", "Tithi, paksha and month"),
  2: b("चन्द्रले के तोक्छ", "What the Moon decides"),
  3: b("शुद्ध चान्द्र पात्रोको सीमा", "The limit of a pure lunar calendar"),
  4: b("औंसीदेखि औंसीसम्म", "New moon to new moon"),
  5: b("३० तिथि, ३० दिन होइन", "30 tithis, not 30 days"),
  6: b("महिनाका नाम", "The month names"),
};

/** What is in the 3D view at each lesson. */
export const LUNAR_LOOK: Record<number, Bi[]> = {
  1: [
    b("पृथ्वीबाट सूर्यतिर र चन्द्रतिर दुई रेखा; बीचको चाप सूर्य–चन्द्र कोण।", "Two lines from the Earth, to the Sun and to the Moon; the arc between is the Sun–Moon angle."),
    b("भित्री घेराका ३० खण्ड — हरेक १२° एक तिथि; उज्यालो खण्ड अहिलेको तिथि।", "The inner dial's 30 segments — 12° each, one tithi; the lit one is the tithi now."),
  ],
  2: [b("चलाउनुहोस् — कोण ०° (औंसी) बाट १८०° (पूर्णिमा) हुँदै ३६०° पुग्छ।", "Press play — the angle runs from 0° (new moon) through 180° (full moon) to 360°.")],
  3: [b("एक वर्षमा चन्द्रले पृथ्वीको १२ फेरा र अलिकति लगाउँछ — १२ चान्द्र महिना सौर वर्षभन्दा ११ दिन छोटो।", "In a year the Moon goes round the Earth 12 times and a bit — 12 lunar months fall 11 days short of the solar year.")],
  4: [
    b("बाहिरको घेरामा चन्द्र ताराको उही ठाउँ फर्कन २७.३ दिन लाग्छ।", "On the outer dial the Moon is back at the same stars in 27.3 days."),
    b("तर त्यतिबेलासम्म पृथ्वी कक्षामा अघि बढिसक्छ, सूर्यतिरको रेखा घुमिसक्छ — चन्द्रले अझै करिब २ दिन पछ्याउनुपर्छ।", "But by then the Earth has moved along its orbit and the line to the Sun has turned — the Moon has about 2 more days to catch up."),
  ],
  5: [b("तिथिका खण्ड बराबर १२° का छन्, तर चन्द्रको गति घटबढ हुन्छ — त्यसैले हरेक तिथिको समय फरक।", "The tithi segments are an equal 12° each, but the Moon's speed varies — so each tithi takes a different time.")],
  6: [b("पूर्णिमामा चन्द्र बाहिरी घेराको कुन नक्षत्रमा छ — त्यसैबाट महिनाको नाम आयो।", "At the full moon, which nakshatra of the outer dial the Moon is in — that is where the month's name came from.")],
};

/** The shared scene on the other Learn pages: the Moon pages and the Sun pages. */
export const SCENE_INTRO = {
  lunar: b(
    "तलको त्रिआयामिक दृश्यमा पृथ्वीसँगै चन्द्र घुम्छ। सूर्यतिरको र चन्द्रतिरको रेखाबीचको चाप सूर्य–चन्द्र कोण हो — भित्री घेराका ३० खण्ड तिथि, बाहिरी घेरा २७ नक्षत्र। पढ्दै जाँदा दृश्य सोही भागमा पुग्छ; चलाउनुहोस् वा मिति बदल्नुहोस् — हरेक अंक गणना गरिएको हो।",
    "In the 3D view below the Moon circles the Earth as it orbits. The arc between the line to the Sun and the line to the Moon is the Sun–Moon angle — the inner dial's 30 segments are the tithis, the outer dial the 27 nakshatras. The view follows the part you read; play it or change the date — every figure is computed.",
  ),
  solar: b(
    "तलको त्रिआयामिक दृश्यमा सूर्य, कक्षामा घुम्ने पृथ्वी, र पृथ्वीबाट सूर्य देखिने दिशा छ। सुनौलो घेरा निरयन राशि — सूर्य जुन राशिमा देखिन्छ, त्यही सौर महिना। चलाउनुहोस् वा मिति बदल्नुहोस् — हरेक अंक गणना गरिएको हो।",
    "In the 3D view below are the Sun, the Earth on its orbit, and the line along which the Earth sees the Sun. The gold ring is the sidereal rashis — the rashi the Sun appears in is the solar month. Play it or change the date — every figure is computed.",
  ),
};
export const SCENE_LOOK = {
  lunar: [
    b("पृथ्वीबाट सूर्यतिर र चन्द्रतिर दुई रेखा; बीचको गुलाबी चाप सूर्य–चन्द्र कोण।", "Two lines from the Earth, to the Sun and to the Moon; the pink arc between is the Sun–Moon angle."),
    b("भित्री घेराको उज्यालो खण्ड अहिलेको तिथि (१२°), बाहिरी घेराको उज्यालो खण्ड चन्द्रको नक्षत्र (१३°२०′)।", "The lit segment of the inner dial is the tithi now (12°), the lit segment of the outer dial the Moon's nakshatra (13°20′)."),
  ],
  solar: [
    b("पृथ्वीबाट सूर्यतिरको रेखा सुनौलो घेरामा जहाँ पुग्छ, सूर्य त्यही राशिमा देखिन्छ।", "Where the line from the Earth through the Sun meets the gold ring is the rashi the Sun appears in."),
    b("उज्यालो चाप यो सौर महिनामा सूर्यले पार गरेको भाग; चलाउँदा अर्को सङ्क्रान्तितिर बढ्छ।", "The lit arc is how far the Sun has come this solar month; play and it moves on to the next sankranti."),
  ],
};

/** /learn/what-is-panchang: the five limbs on one page, each shown in the scene in turn. */
export const PANCHANGA_INTRO = b(
  "पञ्चाङ्गका पाँचै अङ्ग एउटै आकाशबाट आउँछन्। तलको त्रिआयामिक दृश्यमा पृथ्वीसँगै चन्द्र घुम्छ; पढ्दै जाँदा दृश्यले त्यही अङ्ग देखाउँछ — तिथि (सूर्य–चन्द्र कोण, १२°), करण (आधा तिथि, ६°), नक्षत्र (चन्द्र ताराबीच, १३°२०′), योग (सूर्य र चन्द्र जोड, १३°२०′) र वार (पृथ्वीको घुमाइ, सूर्योदयदेखि सूर्योदय)। हरेक अंक गणना गरिएको हो।",
  "All five limbs of the panchanga come from one sky. In the 3D view below the Moon circles the Earth as it orbits; as you read, the view shows that limb — tithi (the Sun–Moon angle, 12°), karana (half a tithi, 6°), nakshatra (the Moon among the stars, 13°20′), yoga (the Sun and Moon added, 13°20′) and vāra (the Earth's turning, sunrise to sunrise). Every figure is computed.",
);
export const PANCHANGA_LOOK = {
  all: [b("पाँचै घेरा सँगै: भित्र तिथि र करण, बीचमा नक्षत्र, बाहिर योग।", "All the dials together: tithi and karana inside, the nakshatras in the middle, the yogas outside.")],
  tithi: [b("भित्री घेराका ३० खण्ड तिथि; गुलाबी चाप सूर्य–चन्द्र कोण, उज्यालो खण्ड अहिलेको तिथि।", "The inner dial's 30 segments are the tithis; the pink arc is the Sun–Moon angle, the lit segment the tithi now.")],
  nak: [b("बीचको घेरा ताराबीच स्थिर २७ नक्षत्र; उज्यालो खण्डमा चन्द्र छ।", "The middle dial is the 27 nakshatras, fixed among the stars; the Moon is in the lit one.")],
  yoga: [b("बाहिरी घेरामा सूर्य र चन्द्रका निरयन देशान्तर जोडिएको बिन्दु; त्यो पर्ने खण्ड अहिलेको योग।", "On the outer dial, the point where the Sun's and Moon's sidereal longitudes add up; the segment it falls in is the yoga now.")],
  karana: [b("तिथिको हरेक खण्ड दुई भागमा — ६° का ६० करण; उज्यालो सानो खण्ड अहिलेको करण।", "Each tithi segment split in two — 60 karanas of 6°; the small lit segment is the karana now.")],
  vara: [b("घडी एक घण्टा प्रति सेकेन्डमा: पृथ्वी घुम्छ, र हरेक सूर्योदयमा नयाँ वार सुरु हुन्छ।", "The clock runs an hour a second: the Earth turns, and each sunrise begins a new vāra.")],
};

export const LUNAR_UI = {
  vara: b("वार", "Vāra"),
  dayLord: b("दिनको स्वामी", "Lord of the day"),
  varaNote: b("पञ्चाङ्गको वार सूर्योदयमा फेरिन्छ; यहाँ नेपाल समयको मितिको वार देखाइएको छ।", "The panchanga's vāra turns at sunrise; this shows the weekday of the Nepal-time date."),
  yogaSum: b("सूर्य + चन्द्र", "Sun + Moon"),
  panchangaNow: b("अहिलेको पञ्चाङ्ग (दृश्यको समयमा)", "The panchanga now (at the scene's time)"),
  yoga: b("योग", "Yoga"),
  karana: b("करण", "Karana"),
  pada: b("पाद", "Pada"),
  until: b("सम्म", "until"),
  sunMoonAngle: b("सूर्य–चन्द्र कोण", "Sun–Moon angle"),
  tithi: b("तिथि", "Tithi"),
  paksha: b("पक्ष", "Paksha"),
  shukla: b("शुक्ल", "Shukla"),
  krishna: b("कृष्ण", "Krishna"),
  amavasya: b("औंसी", "Amavasya"),
  nakshatra: b("नक्षत्र", "Nakshatra"),
  moon: b("चन्द्र", "Moon"),
  toSun: b("सूर्यतिर", "To the Sun"),
  started: b("सुरु", "Began"),
  ends: b("सकिन्छ", "Ends"),
  lasts: b("अवधि", "Lasts"),
  hours: b("घण्टा", "h"),
  days: b("दिन", "d"),
  thisMonth: b("यो चान्द्र महिनाका ३० तिथि", "The 30 tithis of this lunar month"),
  tapToJump: b("थिच्दा दृश्य त्यही तिथिमा पुग्छ।", "Tap one to move the scene to it."),
  prevMonth: b("अघिल्लो महिना", "Previous month"),
  nextMonth: b("अर्को महिना", "Next month"),
  newMoon: b("औंसी", "New moon"),
  fullMoon: b("पूर्णिमा", "Full moon"),
  keyTitle: b("आउँदा प्रमुख तिथि", "The next key tithis"),
  chaturthi: b("शुक्ल चतुर्थी", "Shukla Chaturthi"),
  ekadashiShukla: b("शुक्ल एकादशी", "Shukla Ekadashi"),
  purnima: b("पूर्णिमा", "Purnima"),
  ekadashiKrishna: b("कृष्ण एकादशी", "Krishna Ekadashi"),
  amavasyaKey: b("औंसी", "Amavasya"),
  driftTitle: b("१२ चान्द्र महिना र सौर वर्ष", "12 lunar months against the solar year"),
  twelveMonths: b("१२ चान्द्र महिना", "12 lunar months"),
  solarYear: b("सौर वर्ष", "Solar year"),
  shortBy: b("फरक", "Short by"),
  driftNote: b(
    "कुनै सुधार नगरे चाडपर्व हरेक वर्ष करिब ११ दिन अघि सर्दै ३३ वर्षमा सबै ऋतु घुम्छन्। अधिमासले यो फरक मेटाउँछ।",
    "With no correction the festivals would slide about 11 days earlier each year and pass through every season in about 33 years. The adhik month removes the gap.",
  ),
  yearsLater: b("वर्षपछि", "years on"),
  slide: b("चाड कति अघि सर्थ्यो", "How far a festival would slide"),
  returnTitle: b("ताराको फेरा र सूर्यको फेरा", "Back to the stars, back to the Sun"),
  sidereal: b("नाक्षत्र महिना (ताराको उही ठाउँ)", "Sidereal month (same stars)"),
  synodic: b("सावन/चान्द्र महिना (सूर्यसँग उही कोण)", "Synodic month (same angle to the Sun)"),
  showSidereal: b("एक नाक्षत्र महिना पछि", "One sidereal month later"),
  showSynodic: b("एक चान्द्र महिना पछि", "One synodic month later"),
  sunMoved: b("यस बीच सूर्य ताराबीच सरेको", "Meanwhile the Sun moved among the stars"),
  lengthsTitle: b("अर्का १३ चान्द्र महिनाको लम्बाइ", "The next 13 lunar months' lengths"),
  mean: b("औसत", "Mean"),
  shortest: b("सबैभन्दा छोटो", "Shortest"),
  longest: b("सबैभन्दा लामो", "Longest"),
  tithiLengths: b("यो महिनाका तिथिको अवधि", "How long this month's tithis last"),
  namesTitle: b("पूर्णिमाको नक्षत्र र महिनाको नाम", "The full-moon nakshatra and the month's name"),
  month: b("महिना", "Month"),
  byNakshatra: b("नक्षत्रले दिने नाम", "Name by nakshatra"),
  byRule: b("पात्रोको नाम", "Patro name"),
  adhik: b("अधिक", "Adhik"),
  namesNote: b(
    "नाम पूर्णिमाको नक्षत्रबाट आएको हो, तर आज पात्रोले महिनाको नाम सूर्यको राशिबाट दिन्छ: औंसीमा सूर्य मीनमा भए चैत्र, मेषमा भए वैशाख। पूर्णिमा महिनाको सुरु वा अन्त्यतिर पर्दा नक्षत्रको नाम एक कदम फरक पर्न सक्छ; सङ्क्रान्ति नपर्ने महिना अधिक हुन्छ।",
    "The names came from the full-moon nakshatra, but today the patro names a month by the Sun's rashi: Sun in Meena at the new moon → Chaitra, in Mesha → Vaishakha. When the full moon falls early or late the nakshatra name can be a step off; a month with no sankranti is adhik.",
  ),
  modelNote: b(
    "यी अंक हाम्रो आफ्नै दृक् श्रेणी (लाहिरी) बाट हुन्; आधिकारिक पात्रो सिद्धान्तीय गणनाबाट बन्छ, त्यसैले तिथिको समय केही मिनेट फरक पर्न सक्छ।",
    "These figures come from our own drik series (Lahiri); the official patro is computed by the siddhantic method, so tithi times can differ by some minutes.",
  ),
} as const;

/** Lunar month names, Vaishakha first (index = namedMonths' month). */
export const LUNAR_MONTH_NAMES: Bi[] = [
  b("वैशाख", "Vaishakha"),
  b("ज्येष्ठ", "Jyeshtha"),
  b("आषाढ", "Ashadha"),
  b("श्रावण", "Shravana"),
  b("भाद्रपद", "Bhadrapada"),
  b("आश्विन", "Ashvina"),
  b("कार्तिक", "Kartika"),
  b("मार्गशीर्ष", "Margashirsha"),
  b("पौष", "Pausha"),
  b("माघ", "Magha"),
  b("फाल्गुन", "Phalguna"),
  b("चैत्र", "Chaitra"),
];
