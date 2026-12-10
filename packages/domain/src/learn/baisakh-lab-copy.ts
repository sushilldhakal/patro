/**
 * Words for /learn/year-begins-baisakh: the lesson cards and readouts beside
 * the five chapters' own text. Pure data in both languages. Every figure the
 * cards show is computed (./baisakh-lab, ./sankranti-lab); words that are
 * estimates say so. Dates in Nepali are BS dates (see calDate),
 * never English month names.
 */
import type { Bi } from "./article-schema";

const b = (ne: string, en: string): Bi => ({ ne, en });

export type BaisakhStage = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export const BAISAKH_INTRO = b(
  "विक्रम सम्वत्को वर्ष सूर्य निरयन मेषमा पस्दा सुरु हुन्छ — ताराको सापेक्ष। ऋतु भने पृथ्वीको अक्षले, विषुव र अयनान्तले चल्छन्। तलको त्रिआयामिक दृश्यमा सुनौलो वृत्त निरयन (तारा), नीलो वृत्त सायन (विषुव) हो; वर्ष बदल्दा दुई वृत्तबीचको कोण र नयाँ वर्षको मिति सँगै सर्छन्। हरेक अंक गणना गरिएको हो।",
  "The Bikram Sambat year starts when the Sun enters sidereal Mesha — against the stars. The seasons follow the Earth's axis, the equinoxes and solstices. In the 3D view below the gold ring is sidereal (the stars) and the blue ring tropical (the equinox); change the year and the angle between the rings and the new year's date move together. Every figure is computed.",
);

export const BAISAKH_STAGE_TITLES: Record<BaisakhStage, Bi> = {
  1: b("वर्षको सुरु", "Where the year starts"),
  2: b("मेष पहिलो किन", "Why Mesha is first"),
  3: b("२८५ ई.सं. — दुई शून्य एकै ठाउँ", "285 CE — the two zeros together"),
  4: b("विषुवपछि किन", "Why after the equinox"),
  5: b("२९–३२ दिनका महिना", "29–32-day months"),
  6: b("ऋतु सायन, महिना निरयन", "Seasons tropical, months sidereal"),
  7: b("दुई बाटो", "The two ways"),
  8: b("यो पात्रो", "This patro"),
  9: b("परम्परागत र वास्तविक अयन", "Traditional and real ayana"),
  10: b("दुवै किन", "Why keep both"),
  11: b("चाडपर्व र ऋतु", "Festivals and seasons"),
  12: b("भविष्यको वैशाख", "Baisakh in the future"),
};

/** What is in the 3D view at each lesson (one per article section, in order). */
export const BAISAKH_LOOK: Record<BaisakhStage, Bi[]> = {
  1: [b("सुनौलो वृत्तमा निरयन ०° — मेषको सुरु, वैशाखको ढोका — उज्यालो।", "Sidereal 0° on the gold ring — the start of Mesha, Baisakh's door — is lit.")],
  2: [b("नीलो ०° वसन्त विषुव, सुनौलो ०° निरयन मेष; गुलाबी चाप बीचको अयनांश।", "Blue 0° the March equinox, gold 0° sidereal Mesha; the pink arc between is the ayanamsha.")],
  3: [b("वर्ष २८५ मा दुई वृत्तका ० एकै ठाउँ पर्छन् — वर्ष सार्दै हेर्नुहोस्।", "In the year 285 the two rings' zeros meet — move the year and watch.")],
  4: [b("वर्ष बढ्दा गुलाबी चाप लामो हुन्छ; नयाँ वर्ष विषुवबाट टाढिन्छ।", "As the year grows the pink arc lengthens; the new year moves away from the equinox.")],
  5: [b("पृथ्वीको कक्षामा उपसौर (नजिक) र अपसौर (टाढा) चिन्ह; छानिएको महिना उज्यालो।", "Perihelion (near) and aphelion (far) are marked on the Earth's orbit; the chosen month is lit.")],
  6: [b("नीलो वृत्तका चार बिन्दु विषुव र अयनान्त; ती सुनौलो वृत्तमा कुन महिनामा पर्छन् हेर्नुहोस्।", "The four points on the blue ring are the equinoxes and solstices; see which months of the gold ring they fall in.")],
  7: [b("दुई वृत्त: एउटा ताराको, एउटा ऋतुको। दुवै सँगै अडिँदैनन्।", "Two rings: one of the stars, one of the seasons. They cannot both hold still.")],
  8: [b("आजको सूर्य: महिना सुनौलो वृत्तबाट, ऋतु नीलो वृत्तबाट।", "Today's Sun: the month from the gold ring, the season from the blue.")],
  9: [b("नीलो ९०° र २७०° अयनान्त, सुनौलो ९०° र २७०° कर्क र मकर; बीचमा अयनांश।", "Blue 90° and 270° the solstices, gold 90° and 270° Karka and Makara; the ayanamsha between.")],
  10: [b("उही दृश्य: ऋतुका लागि नीलो, महिनाका लागि सुनौलो।", "Same view: blue for the seasons, gold for the months.")],
  11: [b("नीलो २७०° (वास्तविक उत्तरायण) र सुनौलो २७०° (माघे सङ्क्रान्ति)।", "Blue 270° (the real turn north) and gold 270° (Maghe Sankranti).")],
  12: [b("भविष्यको वर्ष छान्नुहोस् — गुलाबी चाप र नयाँ वर्षको मिति सँगै बढ्छन्।", "Pick a future year — the pink arc and the new year's date grow together.")],
};

export const BAISAKH_UI = {
  newYears: b("नयाँ वर्ष — मेष सङ्क्रान्ति र वैशाख १", "New years — Mesha sankranti and Baisakh 1"),
  newYearsNote: b("मेष सङ्क्रान्तिको क्षण नेपालको घडीमा कुन दिन पर्छ भन्ने अनुसार वैशाख १ ई.सं.को चौथो महिनाको १३, १४ वा १५ गते पर्छ।", "Baisakh 1 falls on 13, 14 or 15 April depending on which Nepal day holds the Mesha sankranti."),
  bsYear: b("वि.सं.", "BS"),
  adDate: b("ई.सं. मिति", "AD date"),
  epochTitle: b("कुनै पनि वर्षमा विषुव र मेष", "The equinox and Mesha in any year"),
  equinox: b("वसन्त विषुव", "March equinox"),
  mesha: b("मेष सङ्क्रान्ति", "Mesha Sankranti"),
  gap: b("मेष − विषुव", "Mesha − equinox"),
  sameDay: b("एकै दिन", "Same day"),
  before: b("विषुवअघि", "before the equinox"),
  after: b("विषुवपछि", "after the equinox"),
  decl: b("मेषमा सूर्यको क्रान्ति", "Sun's declination at Mesha"),
  dayLen: b("मेषको दिन, काठमाडौँ", "Day length at Mesha, Kathmandu"),
  drift: b("सर्ने दर", "Drift rate"),
  perCentury: b("दिन/शताब्दी", "days/century"),
  approxYear: b("यो वर्ष अयनांश मोडेलको परिशुद्ध दायरा (ई.सं. १०००–३०००) बाहिर — अनुमान।", "This year is outside the ayanamsha model's precise range (1000–3000 CE) — an estimate."),
  hours: b("घण्टा", "h"),
  ad: b("ई.सं.", "CE"),
  monthNo: b("महिना", "month"),
  dayNo: b("गते", "day"),
  apsidesTitle: b("उपसौर र अपसौर, यस वर्ष", "Perihelion and aphelion this year"),
  perihelion: b("उपसौर (नजिक)", "Perihelion (near)"),
  aphelion: b("अपसौर (टाढा)", "Aphelion (far)"),
  distance: b("दूरी", "Distance"),
  mkm: b("करोड कि.मि.", "million km"),
  sunAt: b("सूर्य", "Sun at"),
  speed: b("सूर्यको गति", "Sun's speed"),
  afterSolstice: b("दक्षिण अयनान्तपछि उपसौर", "Perihelion after the December solstice"),
  seasonsTitle: b("विषुव र अयनान्त कुन महिनामा", "Which month holds each equinox and solstice"),
  event: b("घटना", "Event"),
  solarMonth: b("सौर महिना", "Solar month"),
  bsDate: b("वि.सं. मिति", "BS date"),
  outside: b("तालिका बाहिर", "outside the table"),
  intoMonth: b("महिनाभित्र", "into the month"),
  anchorTitle: b("वैशाख १ लाई कसमा अडाउने?", "Anchor Baisakh 1 to what?"),
  anchorStars: b("तारामा (अहिलेको प्रचलन)", "The stars (current practice)"),
  anchorSeasons: b("ऋतुमा (सायन सुधार)", "The seasons (tropical correction)"),
  baisakh1: b("वैशाख १", "Baisakh 1"),
  sunAtStart: b("वैशाख १ मा सूर्य", "Sun on Baisakh 1"),
  vsEquinox: b("विषुवबाट", "From the equinox"),
  anchorNote: b("एउटा रोज्दा अर्को सर्छ: ताराको वैशाख ऋतुबाट टाढिन्छ, ऋतुको वैशाखमा सूर्य निरयन मेषबाट पछि सर्छ।", "Choosing one lets the other drift: the stars' Baisakh leaves the season, and in the seasons' Baisakh the Sun slips back out of sidereal Mesha."),
  todayTitle: b("आज: महिना ताराबाट, ऋतु विषुवबाट", "Today: month from the stars, season from the equinox"),
  monthNow: b("वि.सं. महिना (निरयन)", "BS month (sidereal)"),
  rituSayana: b("ऋतु — सूर्यको सायन स्थानबाट", "Ritu — from the Sun's tropical place"),
  rituText: b("ऋतु — ग्रन्थको महिना-नामबाट", "Ritu — by the texts' month names"),
  rituDiffer: b("दुई ऋतु फरक: महिनाको नाम ऋतुभन्दा करिब तीन हप्ता पछि छ।", "The two ritus differ: the month names run about three weeks behind the season."),
  rituSame: b("आज दुवै एउटै ऋतु देखाउँछन्।", "Today both give the same ritu."),
  futureTitle: b("वैशाख १ कहाँ पुग्छ?", "Where does Baisakh 1 go?"),
  futureNote: b("मेष सङ्क्रान्तिको मिति र विषुवबाटको दिन गणना गरिएका हुन्। ई.सं. १००० भन्दा अघि र ३००० पछि अयनांश अनुमान मात्र, र ३००० पछि तालिका देखाइँदैन।", "The Mesha sankranti date and the days from the equinox are computed. Before 1000 and after 3000 CE the ayanamsha is an estimate, and no row is shown past 3000."),
};
