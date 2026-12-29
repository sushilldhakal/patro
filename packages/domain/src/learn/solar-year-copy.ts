/**
 * Words for the interactive /learn/sayana-nirayana-year page ("The Solar
 * Year and How It Is Measured"): ten lessons over one Sun-centred 3D model,
 * in the page's three parts (solar-year, sayana-nirayana-year,
 * tropical-year-gap). Pure data in both languages; the long-form prose, with
 * the article headings, stays in those data articles. Every figure quoted
 * here is computed by ./solar-year (and tested there).
 *
 * Historical claims about the Surya Siddhanta follow Burgess's translation
 * (1860) of the extant text and keep three things apart: what the text says,
 * how later astronomers read or changed it, and what modern astronomy
 * establishes. Where scholars disagree the copy says so.
 */
import type { Bi } from "./article-schema";
import type { SphereCheck } from "./celestial-sphere-copy";
import type { DrikAyanamsha } from "./solar-year";

const b = (ne: string, en: string): Bi => ({ ne, en });

export type YearStage = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface YearSection {
  /** Anchor id; the first lesson of each part uses the part's slug (its redirect target). */
  slug: string;
  part: "solar-year" | "sayana-nirayana-year" | "tropical-year-gap";
  stage: YearStage;
  title: Bi;
  lead: Bi[];
  look: Bi[];
  note: Bi;
  check: SphereCheck;
}

export const YEAR_INTRO = b(
  "पृथ्वी सूर्यको एक फेरो लगाउँदा एक वर्ष हुन्छ — तर “एक फेरो” कहाँबाट कहाँसम्म? ऋतुको बिन्दु (विषुव) बाट नापे सायन वर्ष, टाढाका ताराबाट नापे निरयन वर्ष। दुईबीच वर्षमा करिब २० मिनेटको फरक छ, र त्यो फरक पृथ्वीको अक्ष लट्टूझैँ बिस्तारै घुम्ने (अयन–चलन) ले ल्याउँछ। तलका दस पाठ एउटै सूर्यकेन्द्रित मोडेलमा क्रमशः थपिँदै जान्छन्: सूर्य, पृथ्वी र तारा; वर्षको फेरो; विषुव र ताराको सन्दर्भ; दुवै वर्ष सँगसँगै; अयन–चलन; शताब्दीऔँमा जम्मा हुने फरक; र अन्त्यमा विक्रम सम्वत्।",
  "One lap of the Sun makes a year — but a lap from where to where? Measured from the season point (the equinox) it is the tropical year; measured from the distant stars, the sidereal year. They differ by about 20 minutes a year, and the slow top-like turning of the Earth's axis (precession) is why. Ten lessons build on one Sun-centred model: the Sun, the Earth and the stars; the yearly lap; the equinox and the stellar reference; both years side by side; precession; the gap adding up over centuries; and finally Bikram Sambat.",
);

export const YEAR_PARTS: { part: YearSection["part"]; title: Bi }[] = [
  { part: "solar-year", title: b("सौर वर्ष भनेको के हो?", "What is the solar year?") },
  { part: "sayana-nirayana-year", title: b("सायन र निरयन वर्ष", "The tropical and sidereal year") },
  { part: "tropical-year-gap", title: b("२० मिनेटको फरकले पात्रोमा के गर्छ?", "What the 20-minute gap does to a calendar") },
];

export const YEAR_SECTIONS: YearSection[] = [
  {
    slug: "solar-year",
    part: "solar-year",
    stage: 1,
    title: b("वर्ष = राशिचक्रको एक फेरो", "A year is one lap of the zodiac"),
    lead: [
      b(
        "बीचमा सूर्य, वरिपरि पृथ्वीको कक्षा, र धेरै टाढा ताराहरू। पृथ्वी एक फेरो (३६०°) घुमेर फेरि उही ठाउँमा आइपुग्दा एक वर्ष हुन्छ। तर अन्तरिक्षमा “उही ठाउँ” चिनाउने कुनै खुट्टिलो छैन — त्यसैले कुनै सन्दर्भ बिन्दु छान्नैपर्छ।",
        "The Sun in the middle, the Earth's orbit round it, and the stars far away. When the Earth has gone once round (360°) and is back where it started, a year has passed. But space has no post marking “where it started” — a reference point has to be chosen.",
      ),
      b(
        "दुई सन्दर्भ प्रचलित छन्। एक, वसन्त विषुव — दिन र रात बराबर हुने ऋतुको बिन्दु; त्यहीँ फर्कन लाग्ने समय सायन (ऋतु) वर्ष। दुई, टाढाका तारा; उनैको तुलनामा उही दिशामा फर्कन लाग्ने समय निरयन (नाक्षत्र) वर्ष। प्ले थिच्नुहोस्: एक वर्ष केही सेकेन्डमै बित्छ, र कुनामा ३६०° को घडीले फेरो देखाउँछ।",
        "Two references are in use. One is the vernal equinox, the season point where day and night are equal; the time to return there is the tropical (seasonal) year. The other is the distant stars; the time to face the same way among them again is the sidereal year. Press play: a year passes in seconds, and the 360° dial in the corner tracks the lap.",
      ),
    ],
    look: [
      b("सूर्य, पृथ्वी र पृथ्वीको कक्षा (आकार नापमा छैन, कक्षाको आकृति नापमा छ)", "The Sun, the Earth and its orbit (sizes not to scale; the orbit's shape is)"),
      b("क्रान्तिवृत्त: पृथ्वीको कक्षाको तह, जसमा सूर्य वर्षभरि हिँडेझैँ देखिन्छ", "The ecliptic: the plane of the Earth's orbit, along which the Sun seems to travel through the year"),
      b("नीलो तीर: वसन्त विषुवको दिशा ♈︎ (सायन ०°)", "The blue arrow: the direction of the vernal equinox ♈︎ (tropical 0°)"),
      b("सुनौलो तीर: ताराहरूमा स्थिर निरयन ०° (मेषको आरम्भ, लाहिरी)", "The gold arrow: sidereal 0°, fixed among the stars (the start of Mesha, Lahiri)"),
    ],
    note: b(
      "दुवै तीरबीचको कोण नै अयनांश हो — आज करिब २४.२°। यही कोणले बैशाख १ लाई वसन्त विषुवभन्दा करिब २४ दिन पछि पारेको छ।",
      "The angle between the two arrows is the ayanamsha — about 24.2° today. That angle is why Baisakh 1 falls about 24 days after the vernal equinox.",
    ),
    check: {
      q: b("वर्ष नाप्न सन्दर्भ बिन्दु किन चाहिन्छ?", "Why does measuring a year need a reference point?"),
      options: [b("पृथ्वीको कक्षा हरेक वर्ष फेरिन्छ", "The Earth's orbit changes every year"), b("“एक फेरो पूरा भयो” भन्न कहाँबाट गनेको हो थाहा हुनुपर्छ", "To say a lap is complete you must know where you started counting"), b("सूर्य सधैँ सर्छ", "The Sun is always moving")],
      answer: 1,
      why: b("फेरो भनेको कुनै बिन्दुबाट सुरु भएर त्यहीँ फर्कनु हो; बिन्दु नछानी फेरो नापिँदैन।", "A lap starts at some point and ends back there; without choosing the point there is no lap to measure."),
    },
  },
  {
    slug: "apparent-sun",
    part: "solar-year",
    stage: 2,
    title: b("सूर्यको देखिने गति", "The Sun's apparent motion"),
    lead: [
      b(
        "पृथ्वीबाट हेर्दा सूर्य ताराहरूको पृष्ठभूमिमा दिनको करिब १° (≈ ०.९८६°) पूर्वतिर सरेझैँ देखिन्छ। वास्तवमा सर्ने पृथ्वी हो: पृथ्वीबाट सूर्यतिर तानिएको रेखा कक्षासँगै घुम्छ, र त्यो रेखा जुन राशिमा पुग्छ, सूर्य त्यहीँ देखिन्छ। पृथ्वी मकरतिर हुँदा सूर्य कर्कटमा देखिन्छ — सधैँ ठीक उल्टो पट्टि।",
        "Seen from Earth, the Sun slides east against the stars by about 1° (≈ 0.986°) a day. It is the Earth that moves: the line from the Earth through the Sun swings round with the orbit, and wherever it meets the zodiac, there the Sun appears. With the Earth towards Makara, the Sun appears in Karka — always on the opposite side.",
      ),
      b(
        "राशि तीन किसिमले बुझिन्छ, र तीनलाई एउटै नठान्नुहोस्। सायन राशि: वसन्त विषुवबाट सुरु हुने बराबर ३०° का बाह्र भाग। निरयन राशि: ताराहरूमा बाँधिएका बराबर ३०° का बाह्र भाग (कहाँबाट सुरु गर्ने भन्ने अयनांशले तोक्छ)। खगोलीय तारामण्डल: अन्तर्राष्ट्रिय खगोल संघ (IAU) ले कोरेका असमान सिमाना — कन्या ४४° चौडा, वृश्चिक ७° मात्र, र तेह्रौँ भुजङ्गधारी (Ophiuchus) पनि।",
        "The zodiac means three different things; do not treat them as one. Tropical signs: twelve equal 30° parts starting at the vernal equinox. Sidereal signs: twelve equal 30° parts tied to the stars (where they start is fixed by an ayanamsha). Constellations: the unequal boundaries drawn by the IAU — Virgo 44° wide, Scorpius only 7°, and a thirteenth, Ophiuchus.",
      ),
    ],
    look: [
      b("पृथ्वीबाट सूर्य हुँदै राशिचक्रसम्म पुग्ने दृष्टि–रेखा: सूर्य देखिने ठाउँ", "The sight-line from the Earth through the Sun to the zodiac: where the Sun appears"),
      b("नीलो घेरा: सायन राशि; सुनौलो घेरा: निरयन राशि; खैरो: IAU तारामण्डल", "Blue ring: tropical signs; gold ring: sidereal signs; grey: the IAU constellations"),
      b("“दर्शकको दृश्य” बटनले उही क्षण काठमाडौँबाट देखिने आकाशमा देखाउँछ", "The “Observer view” button shows the same instant on the sky as seen from Kathmandu"),
    ],
    note: b(
      "सूर्य सिद्धान्त र अरू सिद्धान्त ग्रन्थहरूमा राशि बराबर ३०° का गणितीय भाग हुन्, ताराका आकृति होइनन्। त्यसैले “सूर्य मेष राशिमा” र “सूर्य मेष तारामण्डल (Aries) मा” एउटै कुरा होइन।",
      "In the Surya Siddhanta and the other siddhantas a rashi is a mathematical 30° part, not a star figure. So “the Sun is in Mesha” and “the Sun is in the constellation Aries” are not the same statement.",
    ),
    check: {
      q: b("पृथ्वी कक्षामा मकर राशितिर हुँदा सूर्य कुन राशिमा देखिन्छ?", "With the Earth towards Makara in its orbit, in which sign does the Sun appear?"),
      options: [b("मकर", "Makara"), b("कर्कट", "Karka"), b("मेष", "Mesha")],
      answer: 1,
      why: b("सूर्य सधैँ पृथ्वीको ठीक उल्टो दिशामा देखिन्छ: मकरको १८०° पारि कर्कट।", "The Sun always appears opposite the Earth: Karka is 180° from Makara."),
    },
  },
  {
    slug: "which-year",
    part: "solar-year",
    stage: 3,
    title: b("कुन वर्ष — नाक्षत्र कि सायन?", "Which year — sidereal or tropical?"),
    lead: [
      b(
        "एउटै परिक्रमा तीन किसिमले नापिन्छ। (क) ऋतुको समय: सूर्य उही विषुवमा फर्कन लाग्ने समय — ऋतु दोहोरिने चक्र। (ख) ताराको समय: पृथ्वी टाढाका ताराको तुलनामा उही दिशामा फर्कन लाग्ने समय। (ग) पात्रोको समय: मानिसले रोजेको नियम — कुन बिन्दुबाट वर्ष सुरु गर्ने, महिना कति दिनका, दिन कहिले फेरिने।",
        "The one orbit is measured three ways. (A) Season time: the Sun's return to the same equinox — the cycle of the seasons. (B) Star time: the Earth facing the same way among the distant stars again. (C) Calendar time: rules people choose — where the year starts, how long the months are, when the day changes.",
      ),
      b(
        "तल तीनवटै देखाउनुहोस्। (क) र (ख) प्रकृतिका दुई चक्र हुन् र तिनको लम्बाइ करिब २० मिनेटले फरक छ। (ग) प्रकृति होइन, नियम हो: ग्रेगोरियन पात्रोले (क) पछ्याउँछ, विक्रम सम्वत्ले (ख) को परम्परागत रूप — सूर्य सिद्धान्तअनुसार सूर्य मेष राशिमा पस्ने क्षण।",
        "Show all three below. (A) and (B) are two cycles of nature whose lengths differ by about 20 minutes. (C) is not nature but rule: the Gregorian calendar follows (A), Bikram Sambat a traditional form of (B) — the moment the Sun enters Mesha by the Surya Siddhanta.",
      ),
    ],
    look: [
      b("“अर्को वसन्त विषुव”: पृथ्वी नीलो तीरमा फर्किन्छ", "“Next vernal equinox”: the Earth comes back to the blue arrow"),
      b("“ताराको फेरो”: पृथ्वी सुनौलो ताराको सन्दर्भमा फर्किन्छ", "“Star lap”: the Earth comes back to the gold stellar reference"),
      b("“अर्को बैशाख १”: सूर्य सिद्धान्तको मेष सङ्क्रान्ति", "“Next Baisakh 1”: the Surya Siddhanta's Mesha sankranti"),
    ],
    note: b(
      "कुन वर्ष “राम्रो” भन्ने प्रश्न होइन — कुन कामका लागि कुन चक्र चाहिन्छ भन्ने हो। ऋतु, खेतीपाती र मौसमका लागि (क); सङ्क्रान्ति र राशि गणनाका लागि (ख); दैनिक जीवनका लागि (ग)।",
      "The question is not which year is “better” but which cycle a task needs: seasons, farming and weather want (A); sankranti and rashi reckoning want (B); daily life wants (C).",
    ),
    check: {
      q: b("ग्रेगोरियन पात्रोको वर्षले मुख्य रूपमा कुन चक्र पछ्याउँछ?", "Which cycle does the Gregorian year mainly follow?"),
      options: [b("ताराको फेरो", "The star lap"), b("ऋतु (विषुव) को फेरो", "The season (equinox) lap"), b("चन्द्रमाको फेरो", "The Moon's lap")],
      answer: 1,
      why: b("ग्रेगोरियन लीप–नियम वसन्त विषुवलाई झन्डै उही मितिमा राख्न बनाइएको हो — त्यो सायन वर्ष हो।", "The Gregorian leap rule was built to keep the vernal equinox on about the same date — that is the tropical year."),
    },
  },
  {
    slug: "sayana-nirayana-year",
    part: "sayana-nirayana-year",
    stage: 4,
    title: b("सायन र निरयन वर्ष", "The tropical and sidereal year"),
    lead: [
      b(
        "अब दुवै घडी सँगसँगै चलाउनुहोस्। नीलो (सायन) घेरा वसन्त विषुवमा बाँधिएको छ; सुनौलो (निरयन) घेरा ताराहरूमा। पृथ्वी एउटै हो, कक्षा एउटै हो — फरक छ त केवल “कहाँ पुगेपछि वर्ष पूरा” भन्ने रेखामा।",
        "Now run both clocks side by side. The blue (tropical) ring is tied to the vernal equinox; the gold (sidereal) ring to the stars. The Earth is one, the orbit is one — only the finishing line of the year differs.",
      ),
      b(
        "सायन वर्ष: ३६५ दिन ५ घण्टा ४८ मिनेट ४५ सेकेन्ड। निरयन वर्ष: ३६५ दिन ६ घण्टा ९ मिनेट १० सेकेन्ड। फरक: २० मिनेट २४.६ सेकेन्ड। विषुवको रेखा हरेक वर्ष ५०.३″ पश्चिमतिर (पृथ्वी आउने दिशातिर) सर्छ, त्यसैले पृथ्वी त्यहाँ ताराको रेखाभन्दा अलि अघि नै पुग्छ। ५०″ आँखाले देखिँदैन — त्यसैले दृश्यमा त्यो सराइ चाहे जति गुणा बढाएर हेर्न सकिन्छ; अङ्क सधैँ वास्तविक रहन्छन्।",
        "Tropical year: 365 days 5 hours 48 minutes 45 seconds. Sidereal year: 365 days 6 hours 9 minutes 10 seconds. Gap: 20 minutes 24.6 seconds. The equinox line slips 50.3″ west each year — towards the oncoming Earth — so the Earth reaches it a little before the star line. 50″ is invisible, so the picture can magnify that slip as much as you like; the numbers always stay real.",
      ),
    ],
    look: [
      b("नीलो घेरा र मार्कर: सायन ०° (वसन्त विषुव), जो बिस्तारै सर्छ", "Blue ring and marker: tropical 0° (the vernal equinox), slowly moving"),
      b("सुनौलो घेरा र मार्कर: निरयन ०°, ताराहरूमा स्थिर", "Gold ring and marker: sidereal 0°, fixed among the stars"),
      b("कुनाको दोहोरो घडी: दुवै फेरो कति पूरा भयो, र कतिपटक", "The double dial in the corner: how far each lap has gone, and how many times"),
    ],
    note: b(
      "यी आधुनिक औसत मान हुन् (युग J2000)। सायन वर्ष बिस्तारै छोटिँदैछ (प्रति शताब्दी ~०.५ सेकेन्ड), र एक–एक वर्षको वास्तविक लम्बाइ चन्द्रमा र ग्रहको तानले केही मिनेट फरक पर्छ। त्यसैले यी “सधैँका स्थिराङ्क” होइनन्।",
      "These are modern mean values (epoch J2000). The tropical year is slowly shortening (~0.5 s a century), and any single year runs a few minutes long or short with the pull of the Moon and planets. So these are not timeless constants.",
    ),
    check: {
      q: b("सायन वर्ष निरयनभन्दा किन छोटो हुन्छ?", "Why is the tropical year shorter than the sidereal?"),
      options: [b("पृथ्वी जाडोमा छिटो हिँड्छ", "The Earth moves faster in winter"), b("विषुव बिन्दु पृथ्वी आउने दिशातिर बिस्तारै सर्छ", "The equinox point slowly moves towards the oncoming Earth"), b("तारा पूर्वतिर सर्छन्", "The stars drift east")],
      answer: 1,
      why: b("विषुव पश्चिमतिर (पृथ्वीतर्फ) सर्दा पृथ्वीले पूरा ३६०° घुम्नु पर्दैन; ५०.३″ कम घुमे पुग्छ — त्यो करिब २० मिनेटको बाटो हो।", "With the equinox sliding west towards the Earth, the Earth need not cover a full 360° — 50.3″ less will do, about 20 minutes of travel."),
    },
  },
  {
    slug: "why-twenty-minutes",
    part: "sayana-nirayana-year",
    stage: 5,
    title: b("२० मिनेटको फरक किन हुन्छ?", "Why is there a 20-minute gap?"),
    lead: [
      b(
        "पृथ्वीको अक्ष क्रान्तिवृत्तको लम्बसँग २३.४४° ढल्केको छ, र घुमिरहेको लट्टूझैँ त्यो अक्ष आफैँ बिस्तारै घुम्छ — करिब २५,८०० वर्षमा एक फेरो। यसलाई अयन–चलन (axial precession) भनिन्छ। कारण: पृथ्वी भूमध्यरेखामा अलि मोटो छ, र त्यो उभारलाई सूर्य र चन्द्रमाले क्रान्तिवृत्ततिर तान्छन्।",
        "The Earth's axis leans 23.44° from the perpendicular of the ecliptic, and like a spinning top the axis itself slowly turns — about once in 25,800 years. This is axial precession. Its cause: the Earth bulges at the equator, and the Sun and Moon pull that bulge towards the ecliptic.",
      ),
      b(
        "अक्ष घुम्दा खगोलीय भूमध्यरेखा पनि सँगै ढल्किँदै घुम्छ। विषुव भनेको भूमध्यरेखा र क्रान्तिवृत्त काटिने बिन्दु हो, त्यसैले विषुव पनि ताराहरूको तुलनामा क्रान्तिवृत्तमा पश्चिमतिर सर्छ — वर्षमा ५०.३″। समय बढाएर (एक सेकेन्डमा सयौँ वर्ष) हेर्नुहोस्: नीलो विषुव–रेखा सुनौलो तारा–रेखाबाट टाढिँदै जान्छ, र ध्रुवतारा पनि फेरिन्छ — ई.पू. ३००० तिर ठुबान (Thuban), आज ध्रुवतारा (Polaris), करिब १२,००० वर्षपछि अभिजित् (Vega) नजिक।",
        "As the axis turns, the celestial equator tilts round with it. The equinox is where the equator crosses the ecliptic, so it too slides west along the ecliptic against the stars — 50.3″ a year. Speed time up (hundreds of years a second): the blue equinox line pulls away from the gold star line, and the pole star changes too — Thuban about 3000 BCE, Polaris today, near Vega (Abhijit) some 12,000 years on.",
      ),
    ],
    look: [
      b("पृथ्वीको अक्ष र त्यसले कोर्ने अयन–शङ्कु (२३.४४° को घेरा)", "The Earth's axis and the cone it sweeps (a 23.44° circle)"),
      b("नीलो घेरा: खगोलीय भूमध्यरेखा; सुनौलो: क्रान्तिवृत्त; काटिने रेखा: विषुव", "Blue ring: the celestial equator; gold: the ecliptic; where they cross: the equinox"),
      b("खगोलीय ध्रुवले ताराहरूमा कोर्ने बाटो: ठुबान, ध्रुवतारा, अभिजित्", "The path the celestial pole draws among the stars: Thuban, Polaris, Vega"),
    ],
    note: b(
      "मुख्य दृश्यमा अयन–चलन वास्तविक गतिमा देखाइएको छैन — वास्तविक गतिमा एक डिग्री सर्न ७१.६ वर्ष लाग्छ। समय कति गुणा छिटो छ भन्ने कुरा दृश्यमाथि लेखिएको छ। ±३,००० वर्षभन्दा परको चित्र औसत दरको अनुमान हो।",
      "Precession is not shown at its real speed in the main view — at that speed one degree takes 71.6 years. The time compression is written over the view. Beyond ±3,000 years the picture is a mean-rate estimate.",
    ),
    check: {
      q: b("विषुव ताराहरूको तुलनामा किन सर्छ?", "Why does the equinox move against the stars?"),
      options: [b("ताराहरू सूर्यतिर खस्छन्", "The stars fall towards the Sun"), b("पृथ्वीको अक्ष लट्टूझैँ घुम्दा भूमध्यरेखाको तह पनि घुम्छ", "The Earth's axis turns like a top, so the equator's plane turns with it"), b("पृथ्वीको कक्षा हरेक वर्ष २० मिनेट ढिलो हुन्छ", "The Earth's orbit slows down by 20 minutes a year")],
      answer: 1,
      why: b("विषुव भूमध्यरेखा र क्रान्तिवृत्तको काटबिन्दु हो; भूमध्यरेखा घुमेपछि काटबिन्दु पनि सर्छ। पृथ्वीको परिक्रमा ढिलो भएको होइन।", "The equinox is where the equator meets the ecliptic; turn the equator and the crossing moves. The orbit has not slowed."),
    },
  },
  {
    slug: "modern-sayana-nirayana",
    part: "sayana-nirayana-year",
    stage: 6,
    title: b("आधुनिक निरयन र सायन", "Modern sidereal and tropical"),
    lead: [
      b(
        "आधुनिक खगोलशास्त्रले सूर्यको स्थान विषुवबाट नाप्छ: त्यो सायन (tropical) भोगांश हो। निरयन भोगांश निकाल्न अयनांश घटाइन्छ: निरयन = सायन − अयनांश, र नतिजा ०–३६०° मा राखिन्छ। अयनांश भनेको विषुव र ताराहरूमा तोकिएको निरयन ०° बीचको कोण हो।",
        "Modern astronomy measures the Sun's place from the equinox: that is its tropical longitude. Taking off the ayanamsha gives the sidereal longitude: sidereal = tropical − ayanamsha, folded into 0–360°. The ayanamsha is the angle between the equinox and the sidereal 0° chosen among the stars.",
      ),
      b(
        "तर निरयन ०° ताराहरूमा कहाँ राख्ने? यो प्रकृतिले होइन, परिभाषाले तोक्छ — त्यसैले अयनांश धेरै किसिमका छन्। तल एउटा छान्नुहोस्: सूर्य आकाशमा जहाँ थियो त्यहीँ रहन्छ, सायन भोगांश पनि उही; फेरिने केवल सुनौलो घेरा र निरयन अङ्क हो।",
        "But where among the stars does sidereal 0° go? Definition, not nature, decides — so there are many ayanamshas. Pick one below: the Sun stays exactly where it is in the sky and its tropical longitude does not change; only the gold ring and the sidereal number move.",
      ),
    ],
    look: [
      b("नीलो चाप: विषुवबाट सूर्यसम्म — सायन भोगांश", "Blue arc: from the equinox to the Sun — the tropical longitude"),
      b("सुनौलो चाप: निरयन ०° बाट सूर्यसम्म — निरयन भोगांश", "Gold arc: from sidereal 0° to the Sun — the sidereal longitude"),
      b("बीचको कोण: छानिएको अयनांश", "The angle between: the chosen ayanamsha"),
    ],
    note: b(
      "भारतको पात्रो सुधार समिति (१९५५, अध्यक्ष मेघनाद साहा, अयनांश एन. सी. लाहिरीको) ले चित्रा (Spica) लाई करिब निरयन १८०° मा राख्ने लाहिरी अयनांश अपनायो; आजका धेरैजसो पात्रो र यो एपको “द्रिक” गणना त्यही प्रयोग गर्छन्।",
      "India's Calendar Reform Committee (1955, chaired by Meghnad Saha, with N. C. Lahiri's ayanamsha) adopted the Lahiri ayanamsha, which puts Spica (Chitra) near sidereal 180°; most modern almanacs and this app's “drik” reckoning use it.",
    ),
    check: {
      q: b("अयनांश बदल्दा के फेरिन्छ?", "What changes when you change the ayanamsha?"),
      options: [b("सूर्यको वास्तविक स्थान", "The Sun's real position"), b("सायन भोगांश", "The tropical longitude"), b("निरयन भोगांश मात्र", "Only the sidereal longitude")],
      answer: 2,
      why: b("अयनांश नाप्ने सुरुको बिन्दुको परिभाषा हो; सूर्य जहाँ छ त्यहीँ रहन्छ।", "The ayanamsha defines where counting starts; the Sun stays where it is."),
    },
  },
  {
    slug: "surya-siddhanta-sayana",
    part: "sayana-nirayana-year",
    stage: 7,
    title: b("सूर्य सिद्धान्त र सायन", "The Surya Siddhanta and the tropical frame"),
    lead: [
      b(
        "सूर्य सिद्धान्तले आधुनिक “सायन वर्ष” प्रयोग गर्छ भनी नठान्नुहोस्। पाठमा ग्रहका भगण (फेरा) नक्षत्रचक्रको आरम्भ (अश्विनी) बाट गनिन्छन्: एक महायुगमा सूर्यका ४३,२०,००० भगण र १,५७,७९,१७,८२८ सावन दिन। भाग गर्दा वर्ष = ३६५.२५८७५६ दिन (३६५ दिन ६ घण्टा १२ मिनेट ३६.६ सेकेन्ड)। यो नाक्षत्र प्रकृतिको वर्ष हो — आधुनिक नाक्षत्र वर्षभन्दा ३ मिनेट २७ सेकेन्ड लामो, सायनभन्दा २३ मिनेट ५१ सेकेन्ड लामो।",
        "Do not assume the Surya Siddhanta uses the modern tropical year. The text counts the planets' revolutions from the start of the asterism circle (Ashvini): in a mahayuga the Sun makes 4,320,000 revolutions in 1,577,917,828 civil days. Divided out, the year is 365.258756 days (365 d 6 h 12 m 36.6 s). It is a sidereal kind of year — 3 m 27 s longer than the modern sidereal year, 23 m 51 s longer than the tropical.",
      ),
      b(
        "पाठको तेस्रो अध्याय (त्रिप्रश्नाधिकार, श्लोक ९–१२, बर्जेसको अनुवाद) मा नक्षत्रचक्र एक युगमा ६०० पटक २७° सम्म दोलन गर्ने (ayana-chalana) वर्णन छ। त्यसबाट निस्केको अयनांश क्रान्ति, छाया, चरखण्ड र लग्नजस्ता क्षितिज–सम्बन्धी गणनामा मात्र जोडिन्छ — ग्रहको निरयन स्थानमा होइन। त्यो जोडेको स्थानलाई परम्परामा “सायन” भनिन्छ।",
        "The text's third chapter (Triprashnadhikara, verses 9–12 in Burgess's translation) describes the asterism circle swinging 27° back and forth 600 times in a yuga (ayana-chalana). The ayanamsha it yields is added only in horizon work — declination, shadows, ascensional difference, the lagna — never to the planets' sidereal places. A place with it added is what the tradition calls “sayana”.",
      ),
    ],
    look: [
      b("तीन सुनौला/नीला रेखा: सायन सूर्य, सूर्य सिद्धान्तको सूर्य, र लाहिरी निरयन सूर्य", "Three lines: the tropical Sun, the Surya Siddhanta Sun, and the Lahiri sidereal Sun"),
      b("पाठको अयन–चलन र वास्तविक अयनांश वर्ष–वर्षमा कसरी छुट्टिन्छन्", "How the text's ayana-chalana and the real ayanamsha part company over the centuries"),
    ],
    note: b(
      "पाठको दोलन–अयनांश करिब ४९९ ई.सं. मा शून्य, २२९९ ई.सं. तिर २७° को चुचुरोमा पुगेर फेरि घट्छ। आधुनिक खगोलशास्त्रअनुसार अयन–चलन दोलन होइन, पूरै घेरा घुम्ने (करिब २५,८०० वर्ष) गति हो — त्यसैले भविष्यमा पाठ र आकाश झन् छुट्टिँदै जान्छन्।",
      "The text's swinging ayanamsha is zero about 499 CE, peaks at 27° about 2299 CE and then shrinks. In modern astronomy precession is not a swing but a full circuit (about 25,800 years) — so the text and the sky will part further in the future.",
    ),
    check: {
      q: b("सूर्य सिद्धान्तमा ग्रहको स्थान कुन आधारमा गनिन्छ?", "From what does the Surya Siddhanta count a planet's place?"),
      options: [b("वसन्त विषुवबाट (सायन)", "From the vernal equinox (tropical)"), b("नक्षत्रचक्रको आरम्भबाट (निरयन)", "From the start of the asterism circle (sidereal)"), b("सूर्योदयको बिन्दुबाट", "From the sunrise point")],
      answer: 1,
      why: b("पाठका भगण नक्षत्रचक्रबाट गनिन्छन्; अयनांश क्षितिजका गणनामा मात्र जोडिन्छ।", "The text's revolutions run from the asterism circle; the ayanamsha is added only in horizon work."),
    },
  },
  {
    slug: "bikram-sambat-basis",
    part: "sayana-nirayana-year",
    stage: 8,
    title: b("विक्रम सम्वत् कुन आधारमा चल्छ?", "What does Bikram Sambat run on?"),
    lead: [
      b(
        "विक्रम सम्वत्लाई “शुद्ध निरयन” वा “शुद्ध सायन” भन्नु दुवै अधुरो हो। यसका तीन तह छन्। वर्ष र महिना: सूर्य निरयन राशिमा पस्ने क्षण (सङ्क्रान्ति) ले तोक्छ — मेष सङ्क्रान्तिमा नयाँ वर्ष, हरेक सङ्क्रान्तिमा नयाँ महिना। आधिकारिक नेपाली पात्रोको सूर्य सूर्य सिद्धान्तको गणनासँग मिल्छ (यस एपले छापिएको पात्रोसँग दाँजेर हेरेको)। दिन: नेपालको प्रामाणिक समयको पारम्परिक नागरिक दिन; सङ्क्रान्ति परेको दिन महिनाको १ गते।",
        "Calling Bikram Sambat “purely sidereal” or “purely tropical” both fall short. It has three layers. Year and month: set by the moment the Sun enters a sidereal sign (sankranti) — a new year at Mesha sankranti, a new month at every sankranti. The official Nepali patro's Sun agrees with the Surya Siddhanta's arithmetic (this app has checked it against the printed patro). Day: the civil day on Nepal Standard Time; the day of the sankranti is the 1st of the month.",
      ),
      b(
        "तिथि र चाडपर्व: चन्द्रमा र सूर्यबीचको कोणले (हरेक १२° मा एक तिथि) तोक्छ, र कुन चान्द्र महिना भन्ने कुरा त्यसभित्र पर्ने सङ्क्रान्तिले। त्यसैले उही बैशाख १ मा तिथि वर्षैपिच्छे फरक पर्छ। तल मेष सङ्क्रान्ति रोज्नुहोस्: सङ्क्रान्तिको क्षण, नागरिक मिति र त्यस बेलाको तिथि छुट्टाछुट्टै देखिन्छन्।",
        "Tithis and festivals: set by the angle between the Moon and the Sun (one tithi per 12°), and which lunar month it is by the sankranti that falls inside it. So the tithi on Baisakh 1 differs from year to year. Pick a Mesha sankranti below: the sankranti instant, the civil date and the tithi at that moment show separately.",
      ),
    ],
    look: [
      b("उज्यालो सुनौलो खण्ड: निरयन मेष (०°–३०°)", "The bright gold segment: sidereal Mesha (0°–30°)"),
      b("सूर्यको दृष्टि–रेखा मेषको सिमानामा पुग्ने क्षण: मेष सङ्क्रान्ति, बैशाख १", "The moment the Sun's sight-line reaches Mesha's edge: Mesha sankranti, Baisakh 1"),
      b("नीलो तीर: वसन्त विषुव — त्यसको करिब २४ दिनपछि नयाँ वर्ष", "The blue arrow: the vernal equinox — the new year comes about 24 days later"),
    ],
    note: b(
      "महिना २९ देखि ३२ दिनसम्मका हुन्छन्, किनकि पृथ्वी उपसौर (सूर्यको नजिक) मा छिटो र अपसौरमा ढिलो हिँड्छ। साउन र माघको सुरुमा सङ्क्रान्ति सूर्योदयअघि वा सूर्यास्तपछि परे एक दिन अघि–पछि सर्ने नियम आधिकारिक तालिकाहरूबाट देखिन्छ; यसको लिखित स्रोत हामीले फेला पारेका छैनौँ।",
      "Months run 29 to 32 days because the Earth moves faster near perihelion and slower near aphelion. At the start of Shrawan and Magh the official tables show a one-day shift when the sankranti falls before sunrise or after sunset; we have not found a written source for that rule.",
    ),
    check: {
      q: b("बैशाख १ के ले तोक्छ?", "What fixes Baisakh 1?"),
      options: [b("वसन्त विषुव", "The vernal equinox"), b("सूर्य निरयन मेषमा पस्ने क्षण (मेष सङ्क्रान्ति)", "The Sun entering sidereal Mesha (Mesha sankranti)"), b("चैत्र शुक्ल प्रतिपदा", "Chaitra Shukla Pratipada")],
      answer: 1,
      why: b("सौर वर्ष मेष सङ्क्रान्तिबाट सुरु हुन्छ; चैत्र शुक्ल प्रतिपदा चान्द्र नयाँ वर्ष हो, र विषुव सायन बिन्दु।", "The solar year starts at Mesha sankranti; Chaitra Shukla Pratipada is the lunar new year, and the equinox is the tropical point."),
    },
  },
  {
    slug: "tropical-year-gap",
    part: "tropical-year-gap",
    stage: 9,
    title: b("२० मिनेटको फरक — जम्मा हुँदै जाने", "Twenty minutes — adding up"),
    lead: [
      b(
        "एक वर्षमा २० मिनेट २४.६ सेकेन्ड सानो लाग्छ, तर यो हरेक वर्ष थपिन्छ। तल अवधि छान्नुहोस्: कुल समय, दिनमा बराबर, र विषुव ताराहरूको तुलनामा कति डिग्री सर्यो — अङ्क र दृश्य दुवैमा।",
        "Twenty minutes 24.6 seconds a year sounds small, but it is added every year. Pick a span below: the total time, the same in days, and how many degrees the equinox has slid against the stars — in numbers and in the picture.",
      ),
      b(
        "करिब ७०.५ वर्षमा एक दिन, र करिब ७१.६ वर्षमा एक डिग्री जम्मा हुन्छ (सूर्य दिनमा एक डिग्रीभन्दा अलि कम हिँड्ने भएकाले दुई अङ्क अलि फरक छन्)। २,००० वर्षमा करिब २८° — झन्डै एक राशि। यो पृथ्वी ढिलो भएको होइन: दुई फरक सन्दर्भका चक्र बिस्तारै छुट्टिएका मात्र हुन्।",
        "About one day builds up in 70.5 years, and one degree in about 71.6 years (the two differ a little because the Sun moves slightly less than a degree a day). In 2,000 years, about 28° — nearly a whole sign. The Earth has not slowed down: two cycles with different references have simply drifted apart.",
      ),
    ],
    look: [
      b("नीलो सायन घेरा सुनौलो निरयन घेराबाट जम्मा भएको कोणले घुमेको", "The blue tropical ring turned against the gold sidereal ring by the angle built up"),
      b("बढ्दै जाने अङ्क: समय, दिन र डिग्री", "Counters climbing: time, days and degrees"),
    ],
    note: b(
      "वि.सं. को वर्ष सूर्य सिद्धान्तको हो (३६५.२५८७५६ दिन), त्यसैले बैशाख १ ऋतुको तुलनामा वर्षमा करिब २३ मिनेट ५१ सेकेन्डले — करिब ६० वर्षमा एक दिन — पछि सर्छ। आधुनिक निरयन वर्षको दर (७०.५ वर्षमा एक दिन) भन्दा यो अलि छिटो हो।",
      "The BS year is the Surya Siddhanta's (365.258756 days), so Baisakh 1 slips later against the seasons by about 23 m 51 s a year — about one day in 60 years. That is a little faster than the modern sidereal rate (one day in 70.5 years).",
    ),
    check: {
      q: b("एक डिग्री फरक जम्मा हुन करिब कति वर्ष लाग्छ?", "About how many years does one degree of drift take?"),
      options: [b("२० वर्ष", "20 years"), b("७१.६ वर्ष", "71.6 years"), b("३६५ वर्ष", "365 years")],
      answer: 1,
      why: b("३६००″ ÷ ५०.३″ प्रति वर्ष ≈ ७१.६ वर्ष।", "3600″ ÷ 50.3″ a year ≈ 71.6 years."),
    },
  },
  {
    slug: "which-is-correct",
    part: "tropical-year-gap",
    stage: 10,
    title: b("कुन “सही” वर्ष हो", "Which year is “right”"),
    lead: [
      b(
        "दुवै सही हुन् — दुवैले फरक चक्र नाप्छन्। सायन वर्ष ऋतुसँग बाँधिएको छ: विषुव, अयनान्त, दिनको लम्बाइ र मौसम यसैमा दोहोरिन्छन्। निरयन वर्ष ताराहरूसँग बाँधिएको छ: नक्षत्र र राशिको गणना, सङ्क्रान्ति र परम्परागत पात्रो यसैमा चल्छन्।",
        "Both are right — they measure different cycles. The tropical year is tied to the seasons: equinoxes, solstices, day length and weather repeat on it. The sidereal year is tied to the stars: nakshatra and rashi reckoning, sankranti and the traditional calendar run on it.",
      ),
      b(
        "कमजोरी पनि दुवैका छन्। सायन सन्दर्भ ताराहरूको तुलनामा सर्छ, त्यसैले सायन राशि बिस्तारै ताराबाट छुट्टिन्छ। निरयनलाई ताराहरूमा शून्य कहाँ राख्ने भन्ने परिभाषा (अयनांश) चाहिन्छ, र ऋतुहरू बिस्तारै यसको मितिबाट सर्छन् — माघे सङ्क्रान्ति अहिले वास्तविक उत्तरायण (दक्षिण अयनान्त) भन्दा करिब २४ दिन पछि पर्छ।",
        "Both have weaknesses too. The tropical reference moves against the stars, so tropical signs slowly part from the stars. The sidereal frame needs a definition of where zero sits among the stars (the ayanamsha), and the seasons slowly slide off its dates — Maghe Sankranti now falls about 24 days after the true turn north (the December solstice).",
      ),
    ],
    look: [b("दुवै घेरा सँगै: नीलो ऋतुको, सुनौलो ताराको", "Both rings together: blue for the seasons, gold for the stars")],
    note: b(
      "“पृथ्वीको परिक्रमा” एउटै हो; सायन र निरयन त्यसलाई दुई फरक रेखाबाट गन्ने तरिका मात्र हुन्।",
      "The Earth's orbit is one; tropical and sidereal are just two finishing lines to count it by.",
    ),
    check: {
      q: b("ऋतु मिलाउने पात्रोलाई कुन वर्ष चाहिन्छ?", "Which year does a calendar that keeps the seasons need?"),
      options: [b("सायन", "Tropical"), b("निरयन", "Sidereal"), b("चान्द्र", "Lunar")],
      answer: 0,
      why: b("ऋतु विषुव र अयनान्तसँग दोहोरिन्छन् — त्यो सायन वर्ष हो।", "The seasons repeat with the equinoxes and solstices — the tropical year."),
    },
  },
];

/** Short "why" panels the lessons keep beside them. */
export const YEAR_WHY: { title: Bi; body: Bi }[] = [
  {
    title: b("५०.३″ बाट २० मिनेट", "From 50.3″ to 20 minutes"),
    body: b(
      "सूर्य दिनमा करिब ०.९८६° हिँड्छ, अर्थात् ५०.३″ पार गर्न करिब २० मिनेट लाग्छ: ३६५.२५६ × ५०.३ ÷ १२,९६,००० = ०.०१४१७ दिन = २० मि २४.६ से।",
      "The Sun covers about 0.986° a day, so 50.3″ takes about 20 minutes: 365.256 × 50.3 ÷ 1,296,000 = 0.01417 d = 20 m 24.6 s.",
    ),
  },
  {
    title: b("पृथ्वी ढिलो भएको होइन", "The Earth has not slowed"),
    body: b(
      "जम्मा हुने फरक दुई सन्दर्भ–चक्रबीचको हो। पृथ्वीको परिक्रमा उही छ; सरेको त नाप्ने रेखा (विषुव) हो।",
      "The drift is between two reference cycles. The orbit is unchanged; it is the finishing line (the equinox) that moved.",
    ),
  },
  {
    title: b("अयनांश कोण हो, दिन होइन", "The ayanamsha is an angle, not days"),
    body: b(
      "आज करिब २४.२°। सूर्य दिनमा एक डिग्रीभन्दा अलि कम हिँड्ने भएकाले यो करिब २४–२५ दिनको फरक बन्छ।",
      "About 24.2° today. Because the Sun moves a little under a degree a day, that becomes a gap of about 24–25 days.",
    ),
  },
  {
    title: b("सौर र चान्द्र दुवै", "Solar and lunar both"),
    body: b(
      "वि.सं. का महिना र गते सौर (सङ्क्रान्ति) हुन्; चाडपर्व चान्द्र तिथिमा। त्यसैले दशैँ हरेक वर्ष फरक गतेमा पर्छ।",
      "BS months and dates are solar (sankranti); festivals are on lunar tithis. That is why Dashain falls on a different date every year.",
    ),
  },
];

/** The comparison table of lesson 4: rows of [what, tropical, sidereal]. */
export const YEAR_COMPARE: [Bi, Bi, Bi][] = [
  [b("सन्दर्भ बिन्दु", "Reference point"), b("वसन्त विषुव (ऋतुको बिन्दु)", "The vernal equinox (season point)"), b("ताराहरूमा तोकिएको निरयन ०°", "Sidereal 0° fixed among the stars")],
  [b("के फर्किन्छ", "What returns"), b("सूर्य उही सायन भोगांशमा", "The Sun to the same tropical longitude"), b("पृथ्वी ताराको तुलनामा उही दिशामा", "The Earth to the same direction among the stars")],
  [b("लम्बाइ (J2000)", "Length (J2000)"), b("३६५ दि ५ घ ४८ मि ४५ से", "365 d 5 h 48 m 45 s"), b("३६५ दि ६ घ ९ मि १० से", "365 d 6 h 9 m 10 s")],
  [b("केका लागि उपयोगी", "Useful for"), b("ऋतु, विषुव–अयनान्त, मौसम, ग्रेगोरियन पात्रो", "Seasons, equinoxes and solstices, weather, the Gregorian calendar"), b("राशि–नक्षत्र, सङ्क्रान्ति, परम्परागत पात्रो", "Rashis and nakshatras, sankranti, traditional calendars")],
  [b("सीमा", "Limitation"), b("सन्दर्भ ताराहरूको तुलनामा सर्छ", "Its reference moves against the stars"), b("अयनांशको परिभाषा चाहिन्छ; ऋतुबाट बिस्तारै छुट्छ", "Needs an ayanamsha definition; slowly leaves the seasons")],
];

/** Pros and cons (lesson 10), as the article's ✓/✗ pairs. */
export const YEAR_PROS: { title: Bi; body: Bi; good: boolean; tone: "sayana" | "nirayana" }[] = [
  { tone: "sayana", good: true, title: b("सायनको राम्रो पक्ष", "Strength of tropical"), body: b("ऋतुसँग सिधा जोडिएको; विषुव र अयनान्त सधैँ उही मितितिर।", "Tied straight to the seasons; equinoxes and solstices stay on the same dates.") },
  { tone: "nirayana", good: true, title: b("निरयनको राम्रो पक्ष", "Strength of sidereal"), body: b("ताराहरूसँग स्थिर; नक्षत्र र राशि सधैँ उही ताराहरूमा।", "Fixed to the stars; nakshatras and rashis stay on the same stars.") },
  { tone: "sayana", good: false, title: b("सायनको कमजोर पक्ष", "Weakness of tropical"), body: b("विषुव ताराबाट सर्छ, त्यसैले सायन राशि ७१.६ वर्षमा १° ले ताराबाट छुट्छ।", "The equinox moves off the stars, so tropical signs part from them 1° every 71.6 years.") },
  { tone: "nirayana", good: false, title: b("निरयनको कमजोर पक्ष", "Weakness of sidereal"), body: b("शून्य बिन्दु परिभाषामा निर्भर (धेरै अयनांश); ऋतुबाट बिस्तारै छुट्छ।", "Its zero depends on a definition (many ayanamshas); slowly leaves the seasons.") },
];

/** Lesson 7: what the text says, how later astronomers read it, what modern astronomy holds. */
export const SS_EVIDENCE: { title: Bi; points: Bi[] }[] = [
  {
    title: b("१. पाठ आफैँ के भन्छ", "1. What the text says"),
    points: [
      b("सूर्यका भगण नक्षत्रचक्रबाट: महायुगमा ४३,२०,००० भगण, १,५७,७९,१७,८२८ सावन दिन → ३६५.२५८७५६ दिनको वर्ष (अध्याय १)।", "The Sun's revolutions from the asterism circle: 4,320,000 in 1,577,917,828 civil days a mahayuga → a year of 365.258756 days (chapter 1)."),
      b("नक्षत्रचक्रको दोलन: युगमा ६०० पटक, २७° सम्म (अध्याय ३, श्लोक ९–१२)।", "The asterism circle's swing: 600 times a yuga, up to 27° (chapter 3, verses 9–12)."),
      b("त्यो अयनांश क्रान्ति, छाया, चरखण्ड, लग्न आदि क्षितिजका गणनामा जोड्ने।", "That ayanamsha is added in horizon work: declination, shadows, ascensional difference, the lagna."),
    ],
  },
  {
    title: b("२. पछिका खगोलविद्ले कसरी पढे वा बदले", "2. How later astronomers read or changed it"),
    points: [
      b("अयन–चलनलाई धेरै टीकाकारले दोलन (आउने–जाने) मानेका छन्; केही आधुनिक लेखकले पूरा घेरा घुम्ने अर्थ लगाएका छन्।", "Many commentators read the ayana-chalana as a swing back and forth; some modern writers read it as a full circuit."),
      b("मुञ्जाल, भास्कर द्वितीय लगायत पछिका ज्योतिषीहरूले अयन–गतिका आफ्नै मान उल्लेख गरे।", "Later astronomers, Munjala and Bhaskara II among them, gave their own values for the motion of the ayana."),
      b("उपलब्ध पाठ धेरै शताब्दीमा परिमार्जित भएको मानिन्छ; अयन–चलनका श्लोक मूल पाठकै हुन् वा पछि थपिए भन्नेमा विद्वान्हरूमा मतभेद छ। हामी यसलाई निश्चित भन्दैनौँ।", "The extant text is held to have been revised over centuries; scholars disagree whether the ayana-chalana verses are original or later additions. We do not call it settled."),
    ],
  },
  {
    title: b("३. आधुनिक खगोलशास्त्र के भन्छ", "3. What modern astronomy holds"),
    points: [
      b("अयन–चलन दोलन होइन; विषुव क्रान्तिवृत्तमा निरन्तर पश्चिमतिर घुम्छ, करिब २५,८०० वर्षमा एक फेरो (हाल ५०.३″ प्रति वर्ष)।", "Precession is not a swing; the equinox circles west along the ecliptic without stopping, once in about 25,800 years (50.3″ a year now)."),
      b("कारण: सूर्य र चन्द्रमाले पृथ्वीको भूमध्य उभारमा लगाउने बल (साथै ग्रहहरूले क्रान्तिवृत्तलाई सार्ने सानो अंश)।", "The cause: the Sun's and Moon's torque on the equatorial bulge (plus a small part from the planets moving the ecliptic)."),
      b("आधुनिक नाक्षत्र वर्ष ३६५.२५६३६३ दिन — सूर्य सिद्धान्तको वर्ष त्योभन्दा ३ मि २७ से लामो, त्यसैले पाठको शून्य ताराहरूको तुलनामा करिब ४२४ वर्षमा १° ले सर्छ।", "The modern sidereal year is 365.256363 days — the Surya Siddhanta's is 3 m 27 s longer, so the text's zero drifts against the stars about 1° in 424 years."),
    ],
  },
];

/** Lesson 8: the layers of Bikram Sambat. */
export const BS_LAYERS: { title: Bi; body: Bi }[] = [
  { title: b("वर्ष", "Year"), body: b("मेष सङ्क्रान्तिदेखि अर्को मेष सङ्क्रान्तिसम्म — सौर, निरयन।", "From one Mesha sankranti to the next — solar, sidereal.") },
  { title: b("महिना", "Month"), body: b("हरेक सङ्क्रान्तिमा नयाँ महिना: बैशाख = मेष, जेठ = वृष … चैत = मीन। २९–३२ दिन।", "A new month at every sankranti: Baisakh = Mesha, Jestha = Vrishabha … Chaitra = Meena. 29–32 days.") },
  { title: b("गते", "Date"), body: b("नेपाल प्रामाणिक समयको नागरिक दिन; सङ्क्रान्ति परेको दिन १ गते।", "The civil day on Nepal Standard Time; the day of the sankranti is the 1st.") },
  { title: b("तिथि", "Tithi"), body: b("चन्द्र–सूर्य कोणको हरेक १२°; चाडपर्व, व्रत र श्राद्ध यसैमा।", "Every 12° of Moon–Sun angle; festivals, fasts and shraddha follow it.") },
];

/** The ayanamsha conventions offered in lesson 6, with how each is defined. */
export const AYANAMSHA_INFO: Record<DrikAyanamsha, { name: Bi; def: Bi }> = {
  lahiri: { name: b("लाहिरी (चित्रपक्ष)", "Lahiri (Chitrapaksha)"), def: b("भारतको पात्रो सुधार समिति (१९५५) ले अपनाएको; १९५६ को वसन्त विषुवमा २३°१५′ मानेर ताराहरूमा स्थिर बिन्दु।", "Adopted by India's Calendar Reform Committee (1955); a point fixed among the stars, 23°15′ at the 1956 vernal equinox.") },
  true_citra: { name: b("सत्य चित्रा", "True Chitra"), def: b("चित्रा (Spica) तारालाई सधैँ ठीक निरयन १८०° मा राख्ने — ताराको आफ्नै गति पनि समेटेर।", "Keeps the star Spica (Chitra) at exactly sidereal 180° — following the star's own motion too.") },
  raman: { name: b("रमण", "Raman"), def: b("बी. भी. रमणको परिभाषा; लाहिरीभन्दा करिब १.४° कम।", "B. V. Raman's definition; about 1.4° less than Lahiri.") },
  kp: { name: b("कृष्णमूर्ति (KP)", "Krishnamurti (KP)"), def: b("के. एस. कृष्णमूर्ति पद्धतिको; लाहिरीभन्दा करिब ६′ कम।", "From K. S. Krishnamurti's system; about 6′ less than Lahiri.") },
  true_pushya: { name: b("सत्य पुष्य", "True Pushya"), def: b("पुष्यको तारा δ Cancri लाई निरयन १०६° मा राख्ने।", "Keeps Pushya's star δ Cancri at sidereal 106°.") },
};

export const YEAR_UI = {
  dateNepal: b("मिति (नेपाल)", "Date (Nepal)"),
  lahiriSun: b("लाहिरी निरयन सूर्य", "Lahiri sidereal Sun"),
  tropMinusSs: b("सायन − सू.सि. सूर्य (वास्तविक)", "Tropical − SS Sun (actual)"),
  civilDayNote: b("* सङ्क्रान्ति परेको नागरिक दिन र महिनाको १ गते फरक: साउन/माघको सूर्योदय–सूर्यास्त नियम।", "* The sankranti's civil day differs from day 1 of the month: the Shrawan/Magh sunrise–sunset rule."),
  partLabel: b("भाग", "Part"),
  helio: b("३D समग्र दृश्य", "3D overview"),
  geo: b("दर्शकको दृश्य", "Observer view"),
  // Speeds.
  speedDay: b("१ दिन/से", "1 day/s"),
  speedFiveDays: b("५ दिन/से", "5 days/s"),
  speedTenDays: b("१० दिन/से", "10 days/s"),
  speedMonth: b("३० दिन/से", "30 days/s"),
  reverse: b("उल्टो समय", "Reverse time"),
  forward: b("अगाडि", "Forward"),
  // Layers.
  equinox: b("विषुव मार्कर", "Equinox marker"),
  stellar: b("ताराको सन्दर्भ", "Stellar reference"),
  precessionAxis: b("अयन–अक्ष", "Precession axis"),
  rings: b("सायन/निरयन घेरा", "Tropical/sidereal rings"),
  // HUD.
  dialTitle: b("एक फेरो = ३६०°", "One lap = 360°"),
  elapsed: b("बितेको", "Elapsed"),
  days: b("दिन", "days"),
  laps: b("फेरो", "laps"),
  sayanaLap: b("सायन (विषुवबाट)", "Tropical (from the equinox)"),
  nirayanaLap: b("निरयन (ताराबाट)", "Sidereal (from the stars)"),
  // Lesson 1–3.
  simYear: b("सिमुलेसन वर्ष", "Simulation year"),
  today: b("आज", "Today"),
  playYear: b("एक वर्ष चलाउनुहोस्", "Play one year"),
  restartLap: b("यहीँबाट फेरो सुरु", "Start the lap here"),
  earthLon: b("पृथ्वीको सायन भोगांश", "Earth's tropical longitude"),
  sunTrop: b("सूर्यको सायन भोगांश", "Sun's tropical longitude"),
  sunSid: b("सूर्यको निरयन भोगांश", "Sun's sidereal longitude"),
  sunSign: b("सूर्य (निरयन राशि)", "Sun (sidereal sign)"),
  sunSignTrop: b("सूर्य (सायन राशि)", "Sun (tropical sign)"),
  sunCons: b("सूर्य (IAU तारामण्डल)", "Sun (IAU constellation)"),
  ayanamsha: b("अयनांश", "Ayanamsha"),
  zodiacSigns: b("राशि: सायन", "Signs: tropical"),
  zodiacSid: b("राशि: निरयन", "Signs: sidereal"),
  zodiacCons: b("IAU तारामण्डल", "IAU constellations"),
  sightline: b("दृष्टि–रेखा", "Sight-line"),
  seasonYear: b("(क) ऋतुको समय", "(A) Season time"),
  starYear: b("(ख) ताराको समय", "(B) Star time"),
  calendarYear: b("(ग) पात्रोको समय", "(C) Calendar time"),
  seasonGo: b("अर्को वसन्त विषुव", "Next vernal equinox"),
  starGo: b("ताराको फेरो पूरा", "Complete the star lap"),
  calendarGo: b("अर्को बैशाख १", "Next Baisakh 1"),
  seasonMeta: b("सूर्य उही विषुवमा — ऋतु दोहोरिन्छन्", "The Sun back at the equinox — the seasons repeat"),
  starMeta: b("पृथ्वी ताराहरूमा उही दिशामा", "The Earth facing the same way among the stars"),
  calendarMeta: b("मेष सङ्क्रान्ति (सूर्य सिद्धान्त) — नियमले तोकेको", "Mesha sankranti (Surya Siddhanta) — set by rule"),
  arrived: b("पुगेको क्षण", "Arrives"),
  // Lesson 4.
  tropicalYear: b("सायन वर्ष", "Tropical year"),
  siderealYear: b("निरयन वर्ष", "Sidereal year"),
  suryaYear: b("सूर्य सिद्धान्तको वर्ष", "Surya Siddhanta year"),
  difference: b("फरक", "Difference"),
  meanJ2000: b("औसत, युग J2000", "Mean, epoch J2000"),
  atEpoch: b("चुनिएको वर्षमा", "At the chosen year"),
  finishTropical: b("सायन फेरो पूरा गर्नुहोस्", "Finish the tropical lap"),
  finishSidereal: b("निरयन फेरो पूरा गर्नुहोस्", "Finish the sidereal lap"),
  measured: b("यो वर्ष नापेको", "Measured this year"),
  measuredNote: b("एक–एक वर्ष चन्द्रमा र ग्रहको तान र नुटेसनले केही मिनेट फरक पर्छ; माथिका औसत मान हुन्।", "Each year runs a few minutes off with the Moon's and planets' pull and nutation; the values above are means."),
  exaggerate: b("दृश्यमा विषुवको सराइ", "Equinox slip in the picture"),
  exaggerateReal: b("वास्तविक (×१)", "Real (×1)"),
  exaggerateNote: b("दृश्यमा मात्र बढाइएको; अङ्क वास्तविक हुन्।", "Magnified in the picture only; the numbers are real."),
  shownGap: b("दृश्यमा देखिएको फरक", "Gap as drawn"),
  compareHead: b("तुलना", "Comparison"),
  // Lesson 5.
  epoch: b("युग (वर्ष)", "Epoch (year)"),
  epochSpeed: b("समय संकुचन", "Time compression"),
  yearsPerSec: b("वर्ष/से", "years/s"),
  playPrecession: b("अयन–चलन चलाउनुहोस्", "Run precession"),
  pausePrecession: b("रोक्नुहोस्", "Pause"),
  backToToday: b("आजमा फर्कनुहोस्", "Back to today"),
  equinoxShift: b("विषुवको सराइ (J2000 देखि)", "Equinox shift (since J2000)"),
  poleNear: b("ध्रुवको नजिकको तारा", "Star nearest the pole"),
  rate: b("दर", "Rate"),
  period: b("एक पूरा फेरो", "One full cycle"),
  years: b("वर्ष", "years"),
  bce: b("ई.पू.", "BCE"),
  ce: b("ई.सं.", "CE"),
  compression: b("समय: १ सेकेन्ड = {n} वर्ष", "Time: 1 second = {n} years"),
  gapClock: b("वार्षिक फरक", "Annual gap"),
  thuban: b("ठुबान", "Thuban"),
  polaris: b("ध्रुवतारा", "Polaris"),
  vega: b("अभिजित् (Vega)", "Vega (Abhijit)"),
  // Lesson 6.
  pickAyanamsha: b("अयनांश छान्नुहोस्", "Pick an ayanamsha"),
  formula: b("निरयन = सायन − अयनांश (०–३६०° मा)", "Sidereal = tropical − ayanamsha (in 0–360°)"),
  physicalSame: b("सूर्यको वास्तविक स्थान फेरिँदैन", "The Sun's real position does not change"),
  // Lesson 7.
  ssSun: b("सूर्य सिद्धान्तको सूर्य (निरयन)", "Surya Siddhanta Sun (sidereal)"),
  ssAyana: b("पाठको अयन–चलन", "The text's ayana-chalana"),
  realAyana: b("तारा–विषुव कोण (लाहिरी)", "Star–equinox angle (Lahiri)"),
  ssMinusLahiri: b("सू.सि. सूर्य − लाहिरी निरयन सूर्य", "SS Sun − Lahiri sidereal Sun"),
  ssEpochNote: b("माथिको युग स्लाइडरले शताब्दी बदल्नुहोस्।", "Change the century with the epoch slider."),
  // Lesson 8.
  meshaPrev: b("अघिल्लो मेष सङ्क्रान्ति", "Previous Mesha sankranti"),
  meshaNext: b("अर्को मेष सङ्क्रान्ति", "Next Mesha sankranti"),
  ingress: b("सङ्क्रान्तिको क्षण (नेपाल समय)", "Sankranti instant (Nepal time)"),
  civil: b("नागरिक मिति", "Civil date"),
  tithiThen: b("त्यस बेलाको तिथि (सू.सि.)", "Tithi at that moment (SS)"),
  lahiriIngress: b("लाहिरी (द्रिक) सङ्क्रान्ति", "Lahiri (drik) sankranti"),
  equinoxBs: b("वसन्त विषुव (सायन ०°)", "Vernal equinox (tropical 0°)"),
  daysAfter: b("दिन पछि", "days later"),
  monthTable: b("यो वर्षका सङ्क्रान्ति र महिना", "This year's sankrantis and months"),
  sign: b("राशि", "Sign"),
  month: b("महिना", "Month"),
  sankrantiAt: b("सङ्क्रान्ति", "Sankranti"),
  monthStart: b("१ गते", "Day 1"),
  monthDays: b("दिन", "Days"),
  shukla: b("शुक्ल", "Shukla"),
  krishna: b("कृष्ण", "Krishna"),
  amavasya: b("औँसी", "Amavasya"),
  // Lesson 9.
  pickSpan: b("अवधि छान्नुहोस्", "Pick a span"),
  totalTime: b("कुल फरक", "Total gap"),
  inDays: b("दिनमा", "In days"),
  angle: b("कोणीय सराइ", "Angular shift"),
  perDay: b("१ दिन जम्मा हुन", "Years for one day"),
  perDegree: b("१° जम्मा हुन", "Years for one degree"),
  bsDrift: b("वि.सं. (सू.सि.) ऋतुबाट", "BS (SS) against the seasons"),
  oneYear: b("१ वर्ष", "1 year"),
  hoursShort: b("घ", "h"),
  minutesShort: b("मि", "m"),
  secondsShort: b("से", "s"),
  daysShort: b("दि", "d"),
  notSlowed: b("यो पृथ्वी ढिलो भएको होइन — दुई सन्दर्भ–चक्र छुट्टिएका मात्र हुन्।", "This is not the Earth slowing down — only two reference cycles drifting apart."),
  // Lesson 10.
  sayana: b("सायन", "Tropical"),
  nirayana: b("निरयन", "Sidereal"),
  sayanaBest: b("ऋतु र विषुवमा आधारित समय", "Season- and equinox-based time"),
  nirayanaBest: b("तोकिएको नाक्षत्र ढाँचामा आधारित गणना", "Reckoning against a defined sidereal frame"),
  // Labels in the scene.
  sun: b("सूर्य", "Sun"),
  earth: b("पृथ्वी", "Earth"),
  vernalArrow: b("♈︎ वसन्त विषुव", "♈︎ Vernal equinox"),
  stellarArrow: b("निरयन ०° (ताराहरूमा)", "Sidereal 0° (among the stars)"),
  equator: b("खगोलीय भूमध्यरेखा", "Celestial equator"),
  ecliptic: b("क्रान्तिवृत्त", "Ecliptic"),
  axis: b("पृथ्वीको अक्ष", "Earth's axis"),
  cone: b("अयन–शङ्कु", "Precession cone"),
  apparentSun: b("सूर्य यहाँ देखिन्छ", "The Sun appears here"),
  meshaGlow: b("निरयन मेष", "Sidereal Mesha"),
  ssLine: b("सू.सि. ०°", "SS 0°"),
  tropRing: b("सायन राशि", "Tropical signs"),
  sidRing: b("निरयन राशि", "Sidereal signs"),
  notToScale: b("आकार नापमा छैनन्; दूरी र कक्षाको आकृति नापमा छन्।", "Sizes are not to scale; distances and the orbit's shape are."),
};
