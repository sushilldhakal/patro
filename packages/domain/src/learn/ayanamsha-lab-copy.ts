/**
 * Words for /learn/sidereal-vs-tropical: the lesson cards and readouts beside
 * the four chapters' own text. Pure data in both languages. Astronomy,
 * calendar convention and astrological interpretation are kept apart, and
 * every illustrative number says it is illustrative.
 */
import type { Bi } from "./article-schema";
import type { AyanSystem } from "./ayanamsha-lab";

const b = (ne: string, en: string): Bi => ({ ne, en });

export type AyanStage = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const AYAN_INTRO = b(
  "आकाश एउटै छ। सायन र निरयनले ग्रहलाई सार्दैनन् — एउटै ग्रहको देशान्तर दुई फरक शून्य बिन्दुबाट नाप्छन्। अयनांश ती दुई शून्यबीचको कोण हो। तलको त्रिआयामिक दृश्य पूरै पृष्ठभरि एउटै रहन्छ; पढ्दै जाँदा यसमा दुई मापक, अयनांशको चाप, ग्रह र पृथ्वीको अक्ष-चलन थपिन्छन्।",
  "There is one sky. Tropical and sidereal do not move a planet — they measure the same planet's longitude from two different zero points. The ayanamsha is the angle between those zeros. The 3D view below stays with you through the page; the two scales, the ayanamsha arc, the planets and the Earth's precessing axis are added as you read.",
);

/** What is in the 3D view at each lesson (one per article section, in order). */
export const AYAN_LOOK: Record<AyanStage, Bi[]> = {
  1: [
    b("बीचमा पृथ्वी, वरिपरि क्रान्तिवृत्त। बाहिरी नीलो मापक सायन (शून्य = वसन्त विषुव), भित्री सुनौलो मापक निरयन (शून्य = ताराको बिन्दु)।", "The Earth at the centre, the ecliptic around it. The outer blue scale is tropical (zero = the March equinox), the inner gold scale sidereal (zero = a point among the stars)."),
    b("ग्रह एउटै ठाउँमा छन्। ग्रह छान्नुहोस् — दुवै मापकमा उसको देशान्तर चापले देखिन्छ।", "The planets sit in one place. Pick one: its longitude on both scales is drawn as an arc."),
  ],
  2: [
    b("सूर्य केन्द्रमा, पृथ्वी आफ्नो कक्षामा। पृथ्वीको अक्ष क्रान्तिवृत्तको ध्रुव वरिपरि शङ्कु बनाउँदै घुम्छ।", "The Sun at the centre, the Earth on its orbit. Its axis swings round the ecliptic pole in a cone."),
    b("नीलो किरण विषुव बिन्दु, सुनौलो किरण ताराको स्थिर बिन्दु; बीचको गुलाबी चाप अयनांश।", "The blue ray is the equinox, the gold ray the fixed stellar point; the pink arc between is the ayanamsha."),
  ],
  3: [
    b("फेरि आकाशको दृश्य: दुवै मापक सँगै। ग्रहको स्थान दुवैमा एउटै छ।", "Back to the sky: both scales together. A planet's place is the same on both."),
  ],
  4: [
    b("दुई शून्य बिन्दु र तिनीबीचको गुलाबी चाप — अयनांश, अंश–कला–विकलामा।", "The two zero points and the pink arc between them — the ayanamsha, in degrees, minutes and seconds."),
  ],
  5: [
    b("माथिबाट हेरिएको सौर दृश्य: तारामा अडिएको निरयन मापक र विषुवसँगै सर्ने सायन मापक।", "The solar scene from above: the sidereal scale held by the stars and the tropical scale riding with the equinox."),
    b("वर्ष सार्दा विषुव ताराको सापेक्ष पश्चिमतिर (घडीको सुईको दिशामा) सर्छ; अयनांश बढ्छ।", "Move the year: the equinox slides west against the stars (clockwise from above) and the ayanamsha grows."),
  ],
  6: [
    b("पृथ्वीको नजिकबाट: ढल्किएको अक्ष, यसले बनाउने शङ्कु, र ध्रुवतारा, अभिजित् र थुबान।", "Close to the Earth: the tilted axis, the cone it sweeps, and Polaris, Vega and Thuban."),
    b("वास्तविक गतिमा केही देखिँदैन; शैक्षिक गतिमा हजारौँ वर्ष सेकेन्डमा।", "At the real rate nothing visibly moves; at the teaching rate thousands of years pass in seconds."),
  ],
  7: [
    b("आकाशको दृश्य: प्रणाली बदल्दा सुनौलो निरयन मापक मात्र अलिकति घुम्छ; ग्रह र सायन मापक जहाँको त्यहीँ।", "The sky: switching system turns only the gold sidereal scale a little; the planets and the tropical scale stay put."),
  ],
  8: [
    b("सौर दृश्य: विषुव र ताराको बिन्दुबीचको चाप। वर्ष छानेर हेर्नुहोस्, कहिले दुई शून्य एकै ठाउँमा थिए।", "The solar scene: the arc between the equinox and the stellar point. Pick a year to see when the two zeros were together."),
  ],
  9: [
    b("आकाशको दृश्य: छानिएको ग्रह, दुवै मापकमा उसको देशान्तर। ग्रह एउटै ठाउँमा; राशिको नाम मात्र फरक।", "The sky: the chosen planet and its longitude on both scales. One place; only the rashi's name differs."),
  ],
  10: [
    b("सबै ग्रह निरयन मापकमा। तालिकाका मान र दृश्यका स्थान एउटै गणनाबाट।", "Every planet on the sidereal scale. The table's numbers and the scene's places come from one calculation."),
  ],
};

export const AYAN_UI = {
  sayana: b("सायन", "Tropical"),
  nirayana: b("निरयन", "Sidereal"),
  both: b("दुवै", "Both"),
  scales: b("मापक", "Scales"),
  planet: b("ग्रह", "Planet"),
  date: b("मिति", "Date"),
  time: b("समय", "Time"),
  now: b("अहिले", "Now"),
  system: b("अयनांश प्रणाली", "Ayanamsha system"),
  ayanamsha: b("अयनांश", "Ayanamsha"),
  tropLon: b("सायन देशान्तर", "Tropical longitude"),
  sidLon: b("निरयन देशान्तर", "Sidereal longitude"),
  rashi: b("राशि", "Rashi"),
  nakshatra: b("नक्षत्र", "Nakshatra"),
  pada: b("पाद", "Pada"),
  sameBody: b("ग्रह आकाशमा एउटै ठाउँमा छ — केवल शून्य बिन्दु फरक।", "The planet is in one place in the sky — only the zero point differs."),
  geocentric: b("सबै मान भूकेन्द्रीय (पृथ्वीको केन्द्रबाट), त्यस मितिको क्रान्तिवृत्तमा।", "All values are geocentric (from the Earth's centre), on the ecliptic of date."),
  year: b("वर्ष", "Year"),
  ce: b("ई.सं.", "CE"),
  bce: b("ई.पू.", "BCE"),
  rate: b("बढ्ने दर", "Growth rate"),
  perYear: b("विकला/वर्ष", "″/yr"),
  zeroYear: b("दुई शून्य एकै ठाउँमा", "Zeros together"),
  approxYear: b("यो वर्ष मोडेलको परिशुद्ध दायराबाहिर — मान अनुमानित।", "This year is outside the model's precise range — the value is approximate."),
  precise: b("परिशुद्ध दायरा: ई.सं. १०००–३०००", "Precise range: 1000–3000 CE"),
  realRate: b("वास्तविक गति", "Real rate"),
  teachRate: b("शैक्षिक गति", "Teaching rate"),
  playEpoch: b("▶ चलाउनुहोस्", "▶ Play"),
  pauseEpoch: b("❚❚ रोक्नुहोस्", "❚❚ Pause"),
  yearsPerSec: b("वर्ष प्रति सेकेन्ड", "years per second"),
  realNote: b("वास्तविक दरमा विषुव एक सेकेन्डमा करिब ०.०००००१६ विकला सर्छ — आँखाले देख्न असम्भव।", "At the real rate the equinox moves about 0.0000016″ per second — impossible to see."),
  speedNote: b("एनिमेसनको गति र वास्तविक दर अलग छन्; तलका अंक सधैँ वास्तविक गणनाका हुन्।", "The animation speed and the real rate are separate; the numbers below are always the real calculation."),
  cycle: b("एक पूरा फेरो", "One full turn"),
  years: b("वर्ष", "years"),
  table: {
    system: b("प्रणाली", "System"),
    convention: b("सन्दर्भ", "Reference"),
    value: b("अयनांश", "Ayanamsha"),
    vsLahiri: b("लाहिरीभन्दा", "vs Lahiri"),
    method: b("गणना", "Calculation"),
    notes: b("टिप्पणी", "Notes"),
  },
  meanDays: b("औसत सूर्यले लाग्ने दिन", "Days for the mean Sun"),
  realGap: b("यस वर्षको वास्तविक फरक", "This year's real gap"),
  angle: b("कोण", "Angle"),
  days: b("दिन", "days"),
  dayWarning: b(
    "दिनको अंक उदाहरण मात्र हो: कोणलाई सूर्यको औसत दैनिक गति (०.९८५६°) ले भाग गरिएको। सूर्यको गति वर्षभरि फरक हुने हुनाले वास्तविक फरक ऋतुअनुसार २३ देखि २६ दिनसम्म पर्छ — तलको तालिकाले यस वर्ष र प्रणालीको वास्तविक फरक देखाउँछ।",
    "The day figure is illustrative only: the angle divided by the Sun's mean daily motion (0.9856°). The Sun's speed changes through the year, so the real gap runs 23 to 26 days by season — the table below gives the real gap for this year and system.",
  ),
  pairs: b("सायन प्रवेश → निरयन प्रवेश", "Tropical entry → sidereal entry"),
  disagreeYes: b("यो क्षणमा प्रणालीहरूले फरक राशि दिन्छन्।", "At this instant the systems give different rashis."),
  disagreeNo: b("यो क्षणमा तीनै प्रणालीले एउटै राशि दिन्छन् — ग्रह राशि-सन्धिबाट टाढा छ।", "At this instant all three systems give the same rashi — the planet is away from a boundary."),
  findDisagree: b("अर्को फरक पर्ने क्षण खोज्नुहोस्", "Find the next instant they differ"),
  noneFound: b("आउँदो अवधिमा फरक भेटिएन — अर्को ग्रह छान्नुहोस्।", "No difference in the coming period — try another planet."),
  toBoundary: b("नजिकको राशि-सन्धिसम्म", "To the nearest rashi boundary"),
  ringHint: b("कुनै राशि, नक्षत्र वा पादमा थिच्नुहोस्।", "Tap a rashi, nakshatra or pada."),
  padas: b("१०८ पाद देखाउनुहोस्", "Show the 108 padas"),
  range: b("दायरा", "Range"),
  overlaps: b("भित्र पर्ने", "Overlapping"),
  oneDegTitle: b("१° को नाप (उदाहरण मात्र)", "The size of 1° (illustration only)"),
  oneDegNote: b("यो बटनले चित्रको बिन्दु मात्र सार्छ; वास्तविक ग्रहको स्थान बदलिँदैन।", "This button moves the dot in the drawing only; no real planet moves."),
  nudge: b("+१° सार्नुहोस्", "Move +1°"),
  resetDot: b("फेरि सुरु", "Reset"),
  degOfRashi: b("राशिको", "of a rashi"),
  fullMoon: b("अर्को पूर्णिमा", "Next full Moon"),
  moonAt: b("पूर्णिमाको चन्द्र", "Full Moon at"),
  sunAt: b("सूर्य", "Sun at"),
  monthName: b("नजिकको मासको नाम", "Nearest month name"),
  offNaming: b("नाम दिने नक्षत्रबाट", "From the naming nakshatra"),
  inside: b("भित्रै", "inside it"),
  nextOne: b("त्यसपछिको पूर्णिमा", "The full Moon after"),
  fullMoonNote: b(
    "पूर्णिमा नक्षत्रको ठ्याक्कै सीमामा वा नाम दिने ताराकै छेउमा पर्दैन। मासको नाम परम्परागत नियम हो: पूर्णिमा जुन नक्षत्रमा वा नजिक पर्छ, त्यही नक्षत्रबाट। अधिक मास र सौर–चान्द्र मिलानले नाम कहिलेकाहीँ अर्को नक्षत्रतिर सर्छ।",
    "A full Moon does not fall exactly on a nakshatra boundary or right beside the naming star. The month name is a traditional rule: from the nakshatra the full Moon falls in or near. Adhik months and the solar–lunar fit sometimes shift it to the next nakshatra.",
  ),
  place: b("स्थान", "Place"),
  lat: b("अक्षांश", "Latitude"),
  lon: b("देशान्तर (पूर्व)", "Longitude (east)"),
  tz: b("समय क्षेत्र (मिनेट)", "Time zone (min)"),
  sunrise: b("सूर्योदय", "Sunrise"),
  sunSign: b("सूर्यको राशि", "Sun's rashi"),
  lagnaSign: b("सूर्योदयको लग्न", "Sunrise lagna"),
  lead: b("लग्न − सूर्य", "Lagna − Sun"),
  same: b("एउटै राशि", "Same rashi"),
  differ: b("फरक राशि", "Different rashi"),
  noSunrise: b("यो दिन यस स्थानमा सूर्योदय हुँदैन।", "The Sun does not rise here on this day."),
  lagnaNote: b(
    "सूर्योदय भनेको सूर्यको माथिल्लो किनारा क्षितिजमा देखिने क्षण हो (वायुमण्डलीय वक्रीभवनसहित)। त्यति बेला सूर्यको केन्द्र अझै क्षितिजमुनि हुन्छ, र क्रान्तिवृत्तका बिन्दु देशान्तरकै क्रममा उदाउँछन् — त्यसैले उदाउँदो बिन्दु (लग्न) सूर्यभन्दा करिब १° पछाडि हुन्छ (उत्तरी अक्षांशमा बढी)। धेरैजसो दिन राशि एउटै पर्छ; सङ्क्रान्तिपछिको एक–दुई दिन लग्न अझै पुरानै राशिमा हुन्छ।",
    "Sunrise is when the Sun's upper edge appears on the horizon (with atmospheric refraction). At that moment its centre is still below the horizon, and ecliptic points rise in order of longitude — so the rising point (the lagna) is about 1° behind the Sun (more at northern latitudes). Most days the rashi is the same; for a day or two after a sankranti the lagna is still in the old sign.",
  ),
  scanYear: b("वर्षभरिका दिनमा फरक", "Days in the year that differ"),
  earth: b("पृथ्वी", "Earth"),
  realDaily: b("यस मितिमा सूर्यको वास्तविक दैनिक गति", "The Sun's real daily motion on this date"),
  mean: b("औसत", "mean"),
  speedHour: b("१ घण्टा/से", "1 h/s"),
  speedDay: b("१ दिन/से", "1 day/s"),
  speedTenDays: b("१० दिन/से", "10 days/s"),
  layerTrop: b("सायन मापक", "Tropical scale"),
  layerSid: b("निरयन मापक", "Sidereal scale"),
  layerSigns: b("राशि विभाजनका नाम", "Sign names"),
  layerArc: b("अयनांश चाप", "Ayanamsha arc"),
  layerStars: b("सन्दर्भ तारा", "Reference stars"),
  ringTitle: b("राशि, नक्षत्र र पाद", "Rashi, nakshatra and pada"),
  boundaryTitle: b("तीन प्रणाली, एउटै ग्रह", "Three systems, one planet"),
  fullMoonTitle: b("पूर्णिमा र मासको नाम", "The full Moon and the month's name"),
  lagnaTitle: b("सूर्योदयमा सूर्यको राशि र लग्न", "The Sun's rashi and the lagna at sunrise"),
  onThisPage: b("यस पृष्ठमा", "On this page"),
  animation: b("एनिमेसन", "Animation"),
  realTime: b("१ से = १ से", "1 s = 1 s"),
  equinoxPoint: b("विषुव", "equinox"),
  stellarPoint: b("ताराको बिन्दु", "stellar point"),
  cardinalPairs: [
    b("वसन्त विषुव → मेष", "March equinox → Mesha"),
    b("ग्रीष्म अयनान्त → कर्कट", "June solstice → Karka"),
    b("शरद विषुव → तुला", "September equinox → Tula"),
    b("शिशिर अयनान्त → मकर", "December solstice → Makara"),
  ],
};

export const AYAN_STAGE_TITLES: Record<AyanStage, Bi> = {
  1: b("राशिचक्र कहाँबाट नाप्ने?", "Where to measure from?"),
  2: b("फरक किन बढ्दै जान्छ", "Why the gap grows"),
  3: b("कुन सही हो?", "Which is correct?"),
  4: b("एउटै आकाश, दुई शून्य", "One sky, two zeros"),
  5: b("अयनांश चक्र", "The ayanamsha wheel"),
  6: b("अयन चलन", "Precession"),
  7: b("तीन प्रमुख प्रणाली", "Three main systems"),
  8: b("२४ दिनको फरक", "The 24-day gap"),
  9: b("एउटै ग्रह, दुई राशि", "One planet, two rashis"),
  10: b("निरयनमा ग्रह", "Grahas in sidereal"),
};

/** Three kinds of statement, kept apart (lesson 3). */
export const KINDS: { title: Bi; body: Bi }[] = [
  {
    title: b("१. खगोलीय परिभाषा र नाप्न सकिने कुरा", "1. Astronomical definitions and measurements"),
    body: b(
      "सायन देशान्तर विषुव बिन्दुबाट, निरयन देशान्तर ताराको सन्दर्भ बिन्दुबाट नापिन्छ। दुवै एउटै ग्रहको एउटै दिशाका दुई अंक हुन्। अयन चलन (करिब ५०.३ विकला प्रति वर्ष) नापिएको भौतिक तथ्य हो।",
      "Tropical longitude is measured from the equinox, sidereal from a stellar reference point. Both are two numbers for one direction to one planet. Precession (about 50.3″ a year) is a measured physical fact.",
    ),
  },
  {
    title: b("२. पात्रो र ज्योतिषका परम्परागत नियम", "2. Calendar and Jyotisha conventions"),
    body: b(
      "वि.सं.का महिना, सङ्क्रान्ति र नक्षत्र निरयनमा गनिन्छन्; ग्रेगोरियन पात्रो र ऋतु सायनमा। कुन अयनांश लिने भन्ने परम्परा र संस्थाको निर्णय हो — भौतिक नियम होइन।",
      "BS months, sankrantis and nakshatras are counted sidereally; the Gregorian calendar and the seasons tropically. Which ayanamsha to use is a choice of tradition and institution — not a physical law.",
    ),
  },
  {
    title: b("३. फलित ज्योतिषको व्याख्या", "3. Astrological interpretation"),
    body: b(
      "राशि वा लग्नले व्यक्तिमा पार्ने प्रभावबारे भनिने कुरा परम्परागत व्याख्या हुन्; विज्ञानले भौतिक प्रभावका रूपमा प्रमाणित गरेको छैन। सायन वा निरयन कुनै पनि मापकले ग्रहको वास्तविक स्थान बदल्दैन।",
      "Claims about how a rashi or lagna affects a person are traditional interpretation; science has not established them as physical effects. Neither scale changes where a planet actually is.",
    ),
  },
];

export const SYSTEM_INFO: Record<AyanSystem, { name: Bi; reference: Bi; notes: Bi }> = {
  lahiri: {
    name: b("लाहिरी", "Lahiri"),
    reference: b("चित्रपक्ष: चित्रा (Spica) लाई निरयन १८०° नजिक राख्ने, एन. सी. लाहिरीको समितिले तय गरेको शून्य। भारतको राष्ट्रिय पञ्चाङ्ग र धेरै पञ्चाङ्ग।", "Chitrapaksha: the zero fixed by N. C. Lahiri's committee, putting Chitra (Spica) near sidereal 180°. India's national almanac and many others."),
    notes: b("यो एपको निरयन गणनाको पूर्वनिर्धारित। एउटै नामका कार्यान्वयनमा पनि मान केही विकला फरक पर्न सक्छ।", "The default for this app's sidereal reckoning. Implementations of the same name can still differ by a few arcseconds."),
  },
  raman: {
    name: b("रमन", "Raman"),
    reference: b("बी. वी. रमनले प्रचलित गरेको छुट्टै शून्य बिन्दु।", "A distinct zero point popularised by B. V. Raman."),
    notes: b("लाहिरीभन्दा करिब १°२७′ कम — सधैँ उही अंक होइन, गणनाबाट।", "About 1°27′ less than Lahiri — read from the calculation, not a fixed figure."),
  },
  kp: {
    name: b("कृष्णमूर्ति (KP)", "Krishnamurti (KP)"),
    reference: b("के. एस. कृष्णमूर्ति पद्धतिको आफ्नै अयनांश।", "The K. S. Krishnamurti Paddhati's own ayanamsha."),
    notes: b("लाहिरीभन्दा करिब ६′ कम। KP अयनांश र KP को उपस्वामी (सब-लर्ड) विभाजन फरक कुरा हुन्।", "About 6′ less than Lahiri. The KP ayanamsha and KP's sub-lord division are different things."),
  },
};

export const METHOD = b(
  "हरेक प्रणालीको शून्य बिन्दु आफ्नो आधार-युगमा ताराको बीचमा स्थिर मानिन्छ र IAU 2006 अयन-चलन मोडेलले कुनै पनि मितिमा ल्याइन्छ।",
  "Each system's zero is held fixed among the stars at its base epoch and carried to any date by the IAU 2006 precession model.",
);

export const PRECESSION_CAUSE = {
  torque: b(
    "पृथ्वी भूमध्यरेखामा अलिकति फुलेको छ। सूर्य र चन्द्रमाको गुरुत्वले त्यो उभारलाई क्रान्तिवृत्तको समतलतिर तान्छ; घुमिरहेको पृथ्वीले त्यो बलमा ढल्किनुको सट्टा आफ्नो अक्षलाई बिस्तारै घुमाउँछ — लट्टुझैँ। एक फेरो करिब २५,८०० वर्ष (मोडेलअनुसार अलि फरक)।",
    "The Earth bulges slightly at the equator. The Sun's and Moon's gravity pull that bulge toward the ecliptic plane; the spinning Earth answers not by tipping over but by slowly swinging its axis round — like a top. One turn takes about 25,800 years (a little different by model).",
  ),
  nutation: b(
    "यसमाथि चन्द्रमाको कक्षाको पातले १८.६ वर्षमा एउटा सानो हल्लाइ (न्युटेसन) थप्छ — देशान्तरमा बढीमा करिब १७ विकला। त्यो आवधिक हो र दीर्घकालीन अयनांशको वृद्धिको कारण होइन; यहाँका अंक मध्यम विषुवमा छन्।",
    "On top of this the Moon's orbital nodes add a small wobble (nutation) every 18.6 years — up to about 17″ in longitude. It is periodic and not the cause of the long-term growth; the numbers here are on the mean equinox.",
  ),
};

export const SOURCES_TITLE = b("गणना विधि", "How it is calculated");
export const SOURCES: Bi[] = [
  b("ग्रहको सायन देशान्तर: यस एपका सिकाइ पृष्ठहरूको एउटै आकाश मोडेल (ग्रहका लागि केप्लर कक्षा, चन्द्रमाका लागि मानक चान्द्र श्रेणी), भूकेन्द्रीय, त्यस मितिको क्रान्तिवृत्तमा। परिशुद्धता करिब ०.२° — कुण्डली गणनाको भन्दा कम, सिकाइलाई पर्याप्त।", "Tropical longitudes: the one sky model of this app's learn pages (Keplerian orbits for the planets, a standard lunar series for the Moon), geocentric, on the ecliptic of date. Good to about 0.2° — less than the kundali engine, enough to learn from."),
  b("अयनांश: लाहिरी, रमन र KP को शून्य बिन्दु IAU 2006 अयन-चलनले कुनै पनि मितिमा; १९००–२१०० मा मानक खगोलीय गणनासँग एक विकलाभित्र मिल्छ (परीक्षण गरिएको)। ई.सं. १००० भन्दा अघि र ३००० पछि मान अनुमानित।", "Ayanamsha: the Lahiri, Raman and KP zero points carried by IAU 2006 precession; within an arcsecond of standard astronomical computation 1900–2100 (tested). Before 1000 CE and after 3000 CE the value is approximate."),
  b("निरयन देशान्तर = सायन देशान्तर − अयनांश (०°–३६०° मा)। एउटै क्षण, एउटै मोडेल; अयनांश एकपटक मात्र घटाइन्छ।", "Sidereal longitude = tropical longitude − ayanamsha (in 0°–360°). One instant, one model; the ayanamsha is subtracted once."),
  b("सूर्योदय: सूर्यको माथिल्लो किनारा −०.८३३° (वक्रीभवनसहित)। लग्न: त्यस क्षणको स्थानीय नाक्षत्र काल र क्रान्तिवृत्तको झुकावबाट क्रान्तिवृत्त र पूर्वी क्षितिजको काटबिन्दु।", "Sunrise: the Sun's upper limb at −0.833° (with refraction). Lagna: the meeting point of the ecliptic and the eastern horizon from that moment's local sidereal time and obliquity."),
  b("अयन चलनको दर (करिब ५०.३ विकला/वर्ष) र एक फेरो (करिब २५,८०० वर्ष) IAU 2006 मोडेलका मध्यम मान हुन्; दर समयसँगै अलिकति बदलिन्छ।", "The precession rate (about 50.3″/yr) and one turn (about 25,800 years) are mean values of the IAU 2006 model; the rate itself changes slowly."),
  b("मासको नाम र पूर्णिमाको नक्षत्रको सम्बन्ध परम्परागत नियम हो, खगोलीय परिभाषा होइन।", "The link between month names and the full Moon's nakshatra is a traditional rule, not an astronomical definition."),
];

export const LOCATIONS: { name: Bi; lat: number; lon: number; tz: number }[] = [
  { name: b("काठमाडौँ", "Kathmandu"), lat: 27.7172, lon: 85.324, tz: 345 },
  { name: b("विराटनगर", "Biratnagar"), lat: 26.4525, lon: 87.2718, tz: 345 },
  { name: b("जुम्ला", "Jumla"), lat: 29.2747, lon: 82.1838, tz: 345 },
  { name: b("दिल्ली", "Delhi"), lat: 28.6139, lon: 77.209, tz: 330 },
  { name: b("सिड्नी", "Sydney"), lat: -33.8688, lon: 151.2093, tz: 600 },
  { name: b("लन्डन", "London"), lat: 51.5074, lon: -0.1278, tz: 0 },
  { name: b("ओस्लो", "Oslo"), lat: 59.9139, lon: 10.7522, tz: 60 },
];

/** Lunar month names, Chaitra first (matching MONTH_NAKSHATRAS). */
export const LUNAR_MONTHS: Bi[] = [
  b("चैत्र", "Chaitra"),
  b("वैशाख", "Vaishakha"),
  b("ज्येष्ठ", "Jyeshtha"),
  b("आषाढ", "Ashadha"),
  b("श्रावण", "Shravana"),
  b("भाद्रपद", "Bhadrapada"),
  b("आश्विन", "Ashvin"),
  b("कार्तिक", "Kartika"),
  b("मार्गशीर्ष", "Margashirsha"),
  b("पौष", "Pausha"),
  b("माघ", "Magha"),
  b("फाल्गुन", "Phalguna"),
];
