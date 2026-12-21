/**
 * Words for /learn/sankranti: the lesson cards, readouts and notes beside the
 * four chapters' own text. Pure data in both languages. Astronomy (an instant
 * computed from the ephemeris), calendar convention (which day receives it)
 * and seasons (weather) are kept apart; every approximate figure says so.
 *
 * Provenance stays here, not in shown text (owner rule: no third-party names):
 * solar longitude — Meeus, Astronomical Algorithms, 2nd ed., ch. 25 (apparent,
 * with nutation and aberration); equinox/solstice instants checked against
 * USNO "Earth's Seasons"; ayanamshas — IAU 2006 precession of each convention's
 * zero, matched to the Swiss Ephemeris; Lahiri ingress times checked against
 * Drik Panchang; the BS day rule fitted to the official patro (see
 * apps/rust/crates/calendar/src/bikram_sambat.rs `opening_day`); monsoon
 * context — Nepal's Department of Hydrology and Meteorology onset reports.
 */
import type { Bi } from "./article-schema";
import type { SankSystem } from "./sankranti-lab";

const b = (ne: string, en: string): Bi => ({ ne, en });

export type SankStage = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const SANK_INTRO = b(
  "सङ्क्रान्ति कुनै सामान्य मिति होइन; सूर्यले निरयन राशिचक्रको अर्को ३०° खण्डमा प्रवेश गर्ने खगोलीय क्षण हो। सौर महिना दुई सङ्क्रान्तिबीचको अवधि हो। तलको त्रिआयामिक दृश्यमा सूर्य बीचमा छ, पृथ्वी आफ्नो कक्षामा घुम्छ, र पृथ्वीबाट सूर्यतर्फको रेखाले राशिचक्रमा सूर्य कहाँ देखिन्छ भनेर देखाउँछ — पृष्ठभरि एउटै मिति, एउटै गणना।",
  "A sankranti is not an ordinary date; it is the astronomical instant the Sun enters the next 30° segment of the sidereal zodiac. A solar month is the span between two sankrantis. In the 3D view below the Sun sits at the centre, the Earth moves on its orbit, and the line from the Earth through the Sun shows where on the zodiac the Sun appears — one date and one calculation for the whole page.",
);

/** The twelve sankrantis by name, Mesha first. */
export const SANKRANTI_NAMES: Bi[] = [
  b("मेष सङ्क्रान्ति", "Mesha Sankranti"),
  b("वृषभ सङ्क्रान्ति", "Vrishabha Sankranti"),
  b("मिथुन सङ्क्रान्ति", "Mithuna Sankranti"),
  b("कर्क सङ्क्रान्ति", "Karka Sankranti"),
  b("सिंह सङ्क्रान्ति", "Simha Sankranti"),
  b("कन्या सङ्क्रान्ति", "Kanya Sankranti"),
  b("तुला सङ्क्रान्ति", "Tula Sankranti"),
  b("वृश्चिक सङ्क्रान्ति", "Vrishchika Sankranti"),
  b("धनु सङ्क्रान्ति", "Dhanu Sankranti"),
  b("मकर सङ्क्रान्ति", "Makara Sankranti"),
  b("कुम्भ सङ्क्रान्ति", "Kumbha Sankranti"),
  b("मीन सङ्क्रान्ति", "Mina Sankranti"),
];

/** The solar months by their rashi, Mesha first (the BS month each one opens is the month table's own name). */
export const SOLAR_MONTHS: Bi[] = [
  b("मेष", "Mesha"),
  b("वृषभ", "Vrishabha"),
  b("मिथुन", "Mithuna"),
  b("कर्कट", "Karkata"),
  b("सिंह", "Simha"),
  b("कन्या", "Kanya"),
  b("तुला", "Tula"),
  b("वृश्चिक", "Vrishchika"),
  b("धनु", "Dhanu"),
  b("मकर", "Makara"),
  b("कुम्भ", "Kumbha"),
  b("मीन", "Mina"),
];

export const SYSTEM_NAMES: Record<SankSystem, Bi> = {
  lahiri: b("लाहिरी", "Lahiri"),
  raman: b("रमन", "Raman"),
  kp: b("कृष्णमूर्ति (KP)", "Krishnamurti (KP)"),
  surya: b("सूर्य सिद्धान्त (आधिकारिक पात्रो)", "Surya Siddhanta (official patro)"),
};

export const SYSTEM_NOTES: Record<SankSystem, Bi> = {
  lahiri: b("आधुनिक दृक् गणना, चित्रपक्ष शून्य।", "Modern drik reckoning, Chitrapaksha zero."),
  raman: b("लाहिरीभन्दा करिब १.४५° कम अयनांश — सङ्क्रान्ति करिब डेढ दिन अघि।", "About 1.45° less ayanamsha than Lahiri — sankrantis about a day and a half earlier."),
  kp: b("लाहिरीभन्दा करिब ६′ कम — सङ्क्रान्ति करिब दुई घण्टा अघि।", "About 6′ less than Lahiri — sankrantis about two hours earlier."),
  surya: b("नेपाली पात्रोका महिना यसैबाट बन्छन्। यसको सूर्य ग्रन्थकै गणितबाट निरयन; यहाँ देखाइएको 'अयनांश' सायन र यसको सूर्यबीचको प्रभावकारी फरक हो।", "The Nepali patro's months come from this. Its Sun is sidereal by the text's own arithmetic; the 'ayanamsha' shown is the effective gap between tropical and its Sun."),
};

export const SANK_STAGE_TITLES: Record<SankStage, Bi> = {
  1: b("राशि परिवर्तनको क्षण", "The moment of ingress"),
  2: b("बाह्र सङ्क्रान्ति", "The twelve sankrantis"),
  3: b("वर्षको शून्य बिन्दु", "The year's zero point"),
  4: b("क्षण र दिन", "Instant and day"),
  5: b("विषुव र मेष", "Equinox and Mesha"),
  6: b("अयनान्त र कर्क", "Solstice and Karka"),
  7: b("सौर महिना र ऋतु", "Solar months and seasons"),
  8: b("कर्क र मकर", "Karka and Makara"),
  9: b("माघे सङ्क्रान्ति", "Maghe Sankranti"),
  10: b("अयनान्त ≠ मकर", "Solstice ≠ Makara"),
};

/** What is in the 3D view at each lesson (one per article section, in order). */
export const SANK_LOOK: Record<SankStage, Bi[]> = {
  1: [
    b("सुनौलो रेखा पृथ्वीबाट सूर्य हुँदै राशिचक्रसम्म जान्छ — त्यहाँ सूर्य देखिन्छ।", "The gold line runs from the Earth through the Sun to the zodiac — where the Sun appears."),
    b("सुनौलो वृत्तका १२ बिन्दु सङ्क्रान्तिका सीमा हुन्; चम्किलो चाप यो महिनामा सूर्यले पार गरेको भाग।", "The 12 dots on the gold ring are the sankranti boundaries; the bright arc is how far the Sun has come this month."),
  ],
  2: [b("छानिएको सङ्क्रान्तिको सीमा र त्यसले खोल्ने महिनाको ३०° खण्ड उज्यालो हुन्छ।", "The chosen sankranti's boundary and the 30° month it opens light up.")],
  3: [b("निरयन ०° — मेषको सुरु — सुनौलो वृत्तमा चिन्ह लगाइएको।", "Sidereal 0° — the start of Mesha — marked on the gold ring.")],
  4: [b("दृश्य उही; तलको समयरेखाले क्षणलाई काठमाडौँको दिनमा राख्छ।", "Same view; the timeline below places the instant in Kathmandu's day.")],
  5: [
    b("नीलो वृत्त सायन (विषुवबाट), सुनौलो निरयन। गुलाबी चाप दुई शून्यबीचको अयनांश।", "Blue ring tropical (from the equinox), gold sidereal. The pink arc is the ayanamsha between the zeros."),
  ],
  6: [b("नीलो ९०° (उत्तर अयनान्त) र सुनौलो ९०° (कर्क सङ्क्रान्ति) दुई फरक दिशा।", "Blue 90° (June solstice) and gold 90° (Karka Sankranti) are two different directions.")],
  7: [b("वृत्तमा सौर महिनाहरू; तलको पट्टीमा ऋतुको सन्दर्भ।", "The solar months around the ring; the strip below gives seasonal context.")],
  8: [b("दुवै वृत्तमा ९०° र २७०° — दुई अयनान्त र दुई सङ्क्रान्ति, बीचमा अयनांश।", "90° and 270° on both rings — two solstices and two sankrantis, the ayanamsha between.")],
  9: [b("निरयन २७०° — मकरको सुरु — उज्यालो।", "Sidereal 270° — the start of Makara — lit.")],
  10: [b("नीलो २७०° दक्षिण अयनान्त, सुनौलो २७०° मकर सङ्क्रान्ति, गुलाबी चाप अयनांश।", "Blue 270° December solstice, gold 270° Makara Sankranti, pink arc the ayanamsha.")],
};

export const SANK_UI = {
  speedHour: b("१ घण्टा/से", "1 h/s"),
  rashiNames: b("राशिका नाम", "Rashi names"),
  degreeLabels: b("अंशका लेबल", "Degree labels"),
  equinoxSolstice: b("विषुव र अयनान्त", "Equinoxes and solstices"),
  siderealRing: b("निरयन वृत्त", "Sidereal ring"),
  tropicalRing: b("सायन वृत्त", "Tropical ring"),
  ayanaArc: b("अयनांश चाप", "Ayanamsha arc"),
  onPage: b("यस पृष्ठमा", "On this page"),
  sunAppears: b("सूर्य यहाँ देखिन्छ", "The Sun appears here"),
  bsEra: b("वि.सं.", "BS"),
  adEra: b("सन्", "AD"),
  date: b("मिति", "Date"),
  time: b("समय (नेपाल)", "Time (Nepal)"),
  now: b("आज", "Now"),
  year: b("वर्ष", "Year"),
  system: b("अयनांश प्रणाली", "Ayanamsha system"),
  sayana: b("सायन", "Tropical"),
  nirayana: b("निरयन", "Sidereal"),
  both: b("दुवै", "Both"),
  ayanamsha: b("अयनांश", "Ayanamsha"),
  sunTrop: b("सूर्य · सायन", "Sun · tropical"),
  sunSid: b("सूर्य · निरयन", "Sun · sidereal"),
  rashi: b("राशि", "Rashi"),
  month: b("सौर महिना", "Solar month"),
  nextBoundary: b("अर्को सीमा", "Next boundary"),
  arcLeft: b("बाँकी कोण", "Arc left"),
  timeLeft: b("अर्को सङ्क्रान्तिसम्म", "To the next sankranti"),
  elapsed: b("महिनामा बितेको", "Elapsed in the month"),
  remaining: b("बाँकी", "Remaining"),
  nextAt: b("अर्को सङ्क्रान्ति", "Next sankranti"),
  rootNote: b("बाँकी समय सूर्यको गणना गरिएको देशान्तरमा संख्यात्मक मूल-खोज (bisection) बाट — १° प्रति दिन मानेर होइन। सूर्यको अहिलेको गति:", "Time left comes from a numerical root search (bisection) on the computed solar longitude — not 1° per day. The Sun's speed now:"),
  degPerDay: b("°/दिन", "°/day"),
  ingressLon: b("प्रवेशमा देशान्तर", "Longitude at ingress"),
  instantUtc: b("क्षण (UTC)", "Instant (UTC)"),
  instantNpt: b("क्षण (काठमाडौँ)", "Instant (Kathmandu)"),
  bsDay: b("पात्रोको दिन (यस गणनाबाट)", "Calendar day (from this computation)"),
  bsOfficial: b("आधिकारिक तालिकाको १ गते", "Official table's 1 gate"),
  opensMonth: b("खुल्ने महिना", "Month it opens"),
  monthLength: b("महिनाको लम्बाइ", "Month length"),
  days: b("दिन", "d"),
  hours: b("घण्टा", "h"),
  minutes: b("मिनेट", "m"),
  timelineTitle: b("वर्षभरिको सौर समयरेखा", "The solar year on one line"),
  timelineNote: b("घटनामा थिच्दा मिति त्यहाँ सर्छ र सम्बन्धित खण्डमा पुगिन्छ।", "Tap an event to move the date there and jump to its section."),
  rulerTitle: b("कोणीय मापक", "Angular ruler"),
  monthsTitle: b("बाह्र सौर महिना", "The twelve solar months"),
  monthsNote: b("हरेक लम्बाइ दुई लगातार सङ्क्रान्तिको क्षणबीचको फरक हो। सूर्य उपसौर (पुस–माघ) नजिक छिटो र अपसौर (असार–साउन) नजिक ढिलो सर्छ, त्यसैले जाडोका महिना छोटा र गर्मीका लामा।", "Each length is the gap between two consecutive ingress instants. The Sun moves faster near perihelion (early January) and slower near aphelion (early July), so winter months are short and summer months long."),
  total: b("जम्मा", "Total"),
  ruleCivil: b("नियम: क्षण पर्ने नेपालको नागरिक दिन।", "Rule: the Nepal civil day holding the instant."),
  ruleKarka: b("नियम: कर्क सङ्क्रान्ति सूर्योदयअघि — साउन अघिल्लो दिन।", "Rule: Karka before sunrise — Shrawan opens the day before."),
  ruleMakara: b("नियम: मकर सङ्क्रान्ति सूर्यास्तपछि — माघ भोलिपल्ट।", "Rule: Makara after sunset — Magh opens the next day."),
  ruleNote: b("वेदिक पात्रोको वि.सं. तालिकाको नियम, सूर्य सिद्धान्तको क्षणमा लागु। अर्को प्रणाली छान्दा त्यही नियम त्यसको क्षणमा लगाइएको उदाहरण मात्र हो; आधिकारिक दिन तालिकाकै हो।", "The rule of Vedic Patro's BS table, applied to the Surya Siddhanta instant. With another system the same rule is applied to its instant as an illustration only; the official day is the table's."),
  matches: b("तालिकासँग मिल्छ", "Matches the table"),
  differs: b("तालिकाभन्दा फरक — सूर्योदय/सूर्यास्त वा प्रणालीको फरक", "Differs from the table — sunrise/sunset model or system"),
  noTable: b("यो वर्ष तालिकामा छैन — आधिकारिक मिति देखाइँदैन।", "This year is outside the table — no official date is shown."),
  midnight: b("मध्यरात", "Midnight"),
  sunrise: b("सूर्योदय", "Sunrise"),
  sunset: b("सूर्यास्त", "Sunset"),
  instant: b("सङ्क्रान्ति", "Sankranti"),
  nextMidnight: b("अर्को मध्यरात", "Next midnight"),
  beforeSunrise: b("सूर्योदयअघि", "Before sunrise"),
  daytime: b("दिनमा", "In daylight"),
  afterSunset: b("सूर्यास्तपछि", "After sunset"),
  noRise: b("यो दिन सूर्योदय/सूर्यास्त गणना हुन सकेन।", "Sunrise/sunset could not be computed for this day."),
  equinox: b("वसन्त विषुव", "March equinox"),
  juneSolstice: b("उत्तर अयनान्त", "June solstice"),
  septEquinox: b("शरद् विषुव", "September equinox"),
  decSolstice: b("दक्षिण अयनान्त", "December solstice"),
  gap: b("दुई क्षणबीचको वास्तविक अन्तर", "Real interval between the instants"),
  meanEstimate: b("१°/दिन मानेर अनुमान", "Estimate at 1°/day"),
  estimateNote: b("अनुमान मात्र: कोणलाई सूर्यको औसत गति (०.९८५६°/दिन) ले भाग गरेको। वास्तविक अन्तर माथिको हो।", "Estimate only: the angle divided by the Sun's mean speed (0.9856°/day). The real interval is the one above."),
  tropicalLon: b("सायन देशान्तर", "Tropical longitude"),
  siderealLon: b("निरयन देशान्तर", "Sidereal longitude"),
  event: b("घटना", "Event"),
  definition: b("परिभाषा", "Definition"),
  when: b("यस वर्ष", "This year"),
  defJune: b("सायन ९०° = क्रान्ति सबैभन्दा उत्तर", "Tropical 90° = declination furthest north"),
  defDec: b("सायन २७०° = क्रान्ति सबैभन्दा दक्षिण", "Tropical 270° = declination furthest south"),
  defKarka: b("निरयन ९०° = कर्क राशिमा प्रवेश", "Sidereal 90° = entry into Karka"),
  defMakara: b("निरयन २७०° = मकर राशिमा प्रवेश", "Sidereal 270° = entry into Makara"),
  pickSankranti: b("सङ्क्रान्ति छान्नुहोस्", "Pick a sankranti"),
  jump: b("दृश्यमा त्यहाँ जानुहोस्", "Go there in the view"),
  play: b("वर्षको यात्रा चलाउनुहोस्", "Play the year"),
  pause: b("रोक्नुहोस्", "Pause"),
  speedNote: b("एनिमेसनमा समय छिटो चल्छ; माथि देखाइएको मिति नै गणनाको मिति हो।", "Time runs faster in the animation; the date shown is the date computed."),
  approx: b("करिब", "about"),
  seasonsTitle: b("सौर महिना र नेपालको ऋतु — सन्दर्भका लागि मात्र", "Solar months and Nepal's seasons — context only"),
  seasonsNote: b("ऋतुका नाम सामान्य सन्दर्भ हुन्, मौसम पूर्वानुमान होइनन्। मनसुनको सुरु र अन्त्य वर्षैपिच्छे र ठाउँअनुसार फरक पर्छ; सङ्क्रान्तिले वर्षा ल्याउँदैन।", "The season labels are general context, not a weather forecast. Monsoon onset and withdrawal vary by year and place; a sankranti does not bring rain."),
  ritu: b("परम्परागत ऋतु", "Traditional ritu"),
  weather: b("नेपालको मौसम (सामान्यतया)", "Nepal's weather (typically)"),
  bsMonth: b("वि.सं. महिना", "BS month"),
  unsupported: b("यो प्रणाली यस मितिका लागि उपलब्ध छैन।", "This system is not available for this date."),
  calcError: b("गणना हुन सकेन। अर्को मिति छान्नुहोस्।", "The calculation failed. Try another date."),
  noWebgl: b("यो ब्राउजरमा त्रिआयामिक दृश्य चल्न सकेन। तलका गणना र तालिका भने पूरै काम गर्छन्।", "The 3D view could not start in this browser. The calculations and tables below still work in full."),
  sourcesTitle: b("स्रोत तथा गणना विधि", "Sources and method"),
  related: b("सम्बन्धित", "Related"),
  approxYear: b("यस वर्षका लागि मोडेल अनुमानित (ई.सं. १०००–३००० बाहिर)।", "The model is approximate for this year (outside 1000–3000 CE)."),
};

/** Season context per solar month, Mesha first: traditional ritu, and the weather Nepal typically has then. */
export const SEASON_CONTEXT: { ritu: Bi; weather: Bi; wet: 0 | 1 | 2 }[] = [
  { ritu: b("वसन्त", "Vasanta"), weather: b("मनसुनअघि — तातो, सुक्खा", "Pre-monsoon — warm, dry"), wet: 0 },
  { ritu: b("ग्रीष्म", "Grishma"), weather: b("मनसुनअघि; अन्त्यतिर पूर्वबाट मनसुन सुरु हुन सक्छ", "Pre-monsoon; the monsoon may begin in the east near the end"), wet: 1 },
  { ritu: b("ग्रीष्म", "Grishma"), weather: b("मनसुन फैलिँदै", "Monsoon spreading"), wet: 2 },
  { ritu: b("वर्षा", "Varsha"), weather: b("मनसुनको चरम", "Height of the monsoon"), wet: 2 },
  { ritu: b("वर्षा", "Varsha"), weather: b("मनसुन", "Monsoon"), wet: 2 },
  { ritu: b("शरद्", "Sharad"), weather: b("मनसुन फर्कंदै", "Monsoon withdrawing"), wet: 1 },
  { ritu: b("शरद्", "Sharad"), weather: b("मनसुनपछि — सफा आकाश", "Post-monsoon — clear skies"), wet: 0 },
  { ritu: b("हेमन्त", "Hemanta"), weather: b("चिसो सुरु", "Turning cold"), wet: 0 },
  { ritu: b("हेमन्त", "Hemanta"), weather: b("जाडो", "Winter"), wet: 0 },
  { ritu: b("शिशिर", "Shishira"), weather: b("जाडो", "Winter"), wet: 0 },
  { ritu: b("शिशिर", "Shishira"), weather: b("जाडो घट्दै", "Winter easing"), wet: 0 },
  { ritu: b("वसन्त", "Vasanta"), weather: b("मनसुनअघि — न्यानो", "Pre-monsoon — warming"), wet: 0 },
];

export const SANK_SOURCES: Bi[] = [
  b(
    "सूर्यको देशान्तर: यस एपका सिकाइ पृष्ठहरूको एउटै सौर मोडेल — भूकेन्द्रीय, आभासी (apparent) देशान्तर, त्यस मितिको क्रान्तिवृत्तमा; मुख्य न्युटेसन र प्रकाश-विपथन (aberration) सहित। परिशुद्धता करिब ०.०१°, अर्थात् सङ्क्रान्तिको क्षणमा करिब ±१५ मिनेट। विषुव र अयनान्तका क्षण मानक खगोलीय तालिकासँग र लाहिरी सङ्क्रान्ति प्रचलित दृक् पञ्चाङ्गसँग २० मिनेटभित्र मिल्छन् (परीक्षण गरिएको)।",
    "Solar longitude: the one solar model of this app's learn pages — geocentric, apparent longitude on the ecliptic of date, with the main nutation term and aberration. Good to about 0.01°, about ±15 minutes in an ingress time. Equinox and solstice instants agree with standard astronomical tables, and Lahiri sankrantis with published drik almanacs, within 20 minutes (tested).",
  ),
  b(
    "विषुव र अयनान्त: सायन देशान्तर ०°, ९०°, १८०°, २७०° हुने क्षण। अयनान्तमा सूर्यको क्रान्ति (उत्तर–दक्षिण कोण) चरममा पुग्छ।",
    "Equinoxes and solstices: the instants the tropical longitude is 0°, 90°, 180°, 270°. At a solstice the Sun's declination (its north–south angle) reaches its extreme.",
  ),
  b(
    "अयनांश: लाहिरी, रमन र KP को शून्य बिन्दु IAU 2006 अयन-चलनले कुनै पनि मितिमा; मानक खगोलीय गणनासँग १९००–२१०० मा एक विकलाभित्र। निरयन = सायन − अयनांश, एकपटक मात्र घटाइन्छ। सूर्य सिद्धान्तको सूर्य ग्रन्थको आफ्नै अंकगणितबाट।",
    "Ayanamsha: the Lahiri, Raman and KP zero points carried by IAU 2006 precession; within an arcsecond of standard computation 1900–2100. Sidereal = tropical − ayanamsha, subtracted once. The Surya Siddhanta's Sun comes from the text's own arithmetic.",
  ),
  b(
    "सङ्क्रान्तिको क्षण: लक्ष्य n × ३०° राखेर सूर्यको निरयन देशान्तरमा दिन-दिनको चरणले सीमा पार भएको बाकस (bracket) भेटिन्छ, अनि ४० पटक आधा-आधा गर्ने (bisection) विधिले एक सेकेन्डभन्दा धेरै सानो त्रुटिसम्म। ३६०°→०° को घुमाइ फरकलाई ०–३६०° मा राखेर मिलाइन्छ। क्षण UTC मा; काठमाडौँको समय पछि मात्र।",
    "Ingress instant: with target n × 30°, day steps on the Sun's sidereal longitude find a bracket that holds the crossing, then 40 bisections refine it far below a second. The 360°→0° wrap is handled by keeping the gap in 0–360°. The instant is in UTC; Kathmandu time is formatted afterwards.",
  ),
  b(
    "वि.सं. महिना: वेदिक पात्रोको तालिका सूर्य सिद्धान्तको सङ्क्रान्ति-क्षणको नेपाल नागरिक दिनबाट बन्छ; कर्क सूर्योदयअघि भए एक दिन अघि, मकर सूर्यास्तपछि भए एक दिन पछि। यो नियम प्रकाशित आधिकारिक पात्रोसँग मिलाएर निकालिएको हो (वि.सं. २०००–२०८३ का १००८ मध्ये १००० महिना मिल्छन्), लिखित नियमबाट होइन; बाँकी ८ महिना अझै प्रमाणित गर्न बाँकी। नेपालको घडी: १९८६ देखि +५:४५, १९२०–१९८५ +५:३०, त्यसअघि काठमाडौँको स्थानीय समय।",
    "BS months: Vedic Patro's table takes the Nepal civil day of the Surya Siddhanta sankranti; a Karka before sunrise opens a day earlier, a Makara after sunset a day later. The rule was fitted to the published official patro (1000 of 1008 months of BS 2000–2083 agree), not taken from a written rule; the other 8 months are still to be verified. Nepal's clock: +5:45 since 1986, +5:30 for 1920–1985, Kathmandu local time before that.",
  ),
  b(
    "पर्व: कुन दिन कसरी मनाइन्छ भन्ने परम्परा र समुदायअनुसार फरक पर्छ; यहाँ देखाइएको दिन पात्रोको महिना-सुरुको नियम हो, सबै चलनको नियम होइन।",
    "Festivals: how and on which day an observance is kept varies by tradition and community; the day shown here is the patro's month-start rule, not a rule for every custom.",
  ),
  b(
    "मनसुन: नेपालको मौसम विभागका प्रतिवेदनअनुसार मनसुन सामान्यतया जेठको अन्त्यतिर पूर्वबाट भित्रिन्छ र असोजतिर फर्कन्छ, तर हरेक वर्ष फरक। यहाँका ऋतु-लेबल सन्दर्भ मात्र हुन्; प्रत्यक्ष मौसम तथ्याङ्क प्रयोग गरिएको छैन।",
    "Monsoon: Nepal's meteorological department reports the monsoon typically entering from the east in mid-June and withdrawing around October, but it differs every year. The season labels here are context only; no live weather data is used.",
  ),
];
