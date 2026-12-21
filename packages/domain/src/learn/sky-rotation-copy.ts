/**
 * Words for the interactive /learn/sky-rotation page: seven lessons over the
 * shared 3D celestial sphere, in two parts (the sky's daily turn; the planets'
 * path and the zodiac belt). Pure data in both languages. The long-form prose
 * stays in the page's data articles (sky-rotation, zodiac-belt).
 */
import type { Bi } from "./article-schema";
import type { SphereCheck } from "./celestial-sphere-copy";
import type { SkyBody } from "./sky-rotation";

const b = (ne: string, en: string): Bi => ({ ne, en });

export type RotStage = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface RotSection {
  /** Anchor id. */
  slug: string;
  /** The merged-page part it belongs to (its full article). */
  part: "sky-rotation" | "zodiac-belt";
  /** Articles of the page read in full under this lesson (the day and the sidereal day). */
  more?: readonly string[];
  stage: RotStage;
  title: Bi;
  lead: Bi[];
  look: Bi[];
  note: Bi;
  check: SphereCheck;
}

export const ROT_INTRO = b(
  "रातभरि आकाश हेर्नुहोस्: तारा पूर्वमा उदाउँछन्, आकाश पार गर्छन् र पश्चिममा अस्ताउँछन्, मानौँ पूरै आकाश एउटै गोलामा टाँसिएर घुमिरहेको छ। तर घुम्ने आकाश होइन, पृथ्वी हो। तलका सात पाठ एउटै खगोलीय गोलामा क्रमशः थपिँदै जान्छन्: पहिले दैनिक घुमाइ, प्रतिघण्टा १५°, नाक्षत्र दिन र ध्रुवपरिक्रमी तारा; त्यसपछि क्रान्तिवृत्त, राशि पट्टी, अनि सूर्य, चन्द्र र ग्रहहरू ताराहरूको पृष्ठभूमिमा कसरी सर्छन्।",
  "Watch the sky through a night: stars rise in the east, cross the sky and set in the west, as if the whole sky were fixed to one turning sphere. It is the Earth that turns, not the sky. Seven lessons build on one celestial sphere: first the daily turn, 15° an hour, the sidereal day and the circumpolar stars; then the ecliptic, the zodiac belt, and how the Sun, Moon and planets move against the stars.",
);

export const ROT_PARTS: { part: RotSection["part"]; title: Bi }[] = [
  { part: "sky-rotation", title: b("आकाश घुमेको किन देखिन्छ?", "Why does the sky appear to turn?") },
  { part: "zodiac-belt", title: b("ग्रहको मार्ग र राशि पट्टी", "The planets' path and the zodiac belt") },
];

export const ROT_SECTIONS: RotSection[] = [
  {
    slug: "sky-rotation",
    part: "sky-rotation",
    stage: 1,
    more: ["what-is-a-day"],
    title: b("पृथ्वी घुम्छ, आकाश घुमेझैँ देखिन्छ", "The Earth turns; the sky seems to"),
    lead: [
      b(
        "पृथ्वी आफ्नो अक्षमा पश्चिमबाट पूर्वतिर घुम्छ। पृथ्वीमा उभिएका हामी पनि सँगै घुम्छौँ, तर त्यो गति महसुस गर्दैनौँ। त्यसैले टाढाका तारा, सूर्य र चन्द्रमा उल्टो दिशामा — पूर्वबाट पश्चिमतिर — सरेझैँ देखिन्छन्।",
        "The Earth spins on its axis from west to east. We spin with it and feel nothing, so the distant stars, the Sun and the Moon all appear to slide the other way, from east to west.",
      ),
      b(
        "दृश्यमा दुई तरिकाले हेर्नुहोस्। “ताराबाट” दृश्यमा तारा स्थिर छन् र पृथ्वी पूर्वतिर घुम्छ। “पृथ्वीबाट” दृश्यमा तपाईँको क्षितिज स्थिर छ र पूरै गोला पश्चिमतिर घुम्छ। दुवै एउटै गति हुन्, फरक ठाउँबाट हेरिएका।",
        "Try both views. In the stars view the stars hold still and the Earth turns eastward. In the Earth view your horizon holds still and the whole sphere turns westward. They are one motion, seen from two places.",
      ),
    ],
    look: [
      b("पृथ्वीको अक्ष, र त्यसलाई लम्ब्याउँदा भेटिने उत्तर र दक्षिण खगोलीय ध्रुव", "The Earth's axis, and the north and south celestial poles where it meets the sky"),
      b("सप्तर्षि, त्रिशङ्कु र राशिका तारामण्डल — सबै एकैसाथ घुम्छन्, आफ्नो आकार नबिगारी", "The Seven Sages, Trishanku and the zodiac figures, all turning together without changing shape"),
      b("तपाईँ (काठमाडौँ), तपाईँको क्षितिज र खमध्य", "You in Kathmandu, your horizon and your zenith"),
    ],
    note: b(
      "ध्रुवहरू मात्र स्थिर देखिन्छन्, किनकि पृथ्वीको अक्ष तिनैतिर सोझिएको छ। ध्रुवतारा उत्तर खगोलीय ध्रुवभन्दा एक डिग्रीभन्दा कम टाढा छ, त्यसैले रातभरि झन्डै उही ठाउँमा रहन्छ।",
      "Only the poles stay still, because the Earth's axis points at them. Polaris sits less than a degree from the north celestial pole, so it barely moves all night.",
    ),
    check: {
      q: b("तारा पूर्वबाट पश्चिमतिर सरेझैँ किन देखिन्छन्?", "Why do the stars seem to move from east to west?"),
      options: [b("तारामण्डल पृथ्वीको परिक्रमा गर्छन्", "The constellations orbit the Earth"), b("पृथ्वी पश्चिमबाट पूर्वतिर घुम्छ", "The Earth spins from west to east"), b("सूर्यले ताराहरूलाई तान्छ", "The Sun pulls the stars along")],
      answer: 1,
      why: b("हामी पृथ्वीसँगै पूर्वतिर घुम्छौँ; त्यसैले स्थिर तारा उल्टो, पश्चिमतिर सरेझैँ देखिन्छन्।", "We are carried east with the Earth, so the fixed stars appear to slip west."),
    },
  },
  {
    slug: "fifteen-degrees",
    part: "sky-rotation",
    stage: 2,
    title: b("प्रतिघण्टा १५°", "15° every hour"),
    lead: [
      b(
        "एक पूरा घुमाइ ३६०° हो र एक दिन २४ घण्टा। ३६०° ÷ २४ घण्टा = प्रतिघण्टा १५°। यही कारण आकाश प्रत्येक घण्टा झन्डै १५° पश्चिमतिर घुमेको देखिन्छ, र विषुवांश घण्टामा नापिन्छ: १ घण्टा = १५°।",
        "A full turn is 360°, and a day is 24 hours. 360° ÷ 24 h = 15° per hour. So the sky appears to turn about 15° west every hour, and right ascension is counted in hours: 1h = 15°.",
      ),
      b(
        "एउटा तारा छान्नुहोस् र समयरेखा तान्नुहोस्। सुरुको ठाउँ चिह्नित रहन्छ, अनि तारा आफ्नो दैनिक वृत्तमा जति सर्छ त्यो चाप र कोण देखिन्छ। ध्यान दिनुहोस्: सही दर १५° होइन, प्रतिघण्टा झन्डै १५.०४१° हो — अर्को पाठमा किन भन्ने छ।",
        "Pick a star and drag the timeline. Its starting place stays marked, and the arc it has moved along its daily circle is drawn with the angle. Look closely: the exact rate is not 15° but about 15.041° per hour. The next lesson shows why.",
      ),
    ],
    look: [
      b("छानिएको तारा, सुरुको ठाउँ (खोक्रो घेरा) र दुवैबीचको चाप", "The chosen star, its starting place (hollow ring) and the arc between them"),
      b("तारा आफ्नो दैनिक वृत्तमा, ध्रुवको वरिपरि सर्छ", "The star moving along its daily circle, round the pole"),
      b("ठूलो अङ्क: बितेको समय र घुमेको कोण", "The big readout: time elapsed and angle turned"),
    ],
    note: b(
      "ध्रुवनजिकका ताराहरूको वृत्त सानो हुन्छ, विषुवत्नजिकका ताराहरूको ठूलो; तर सबैको कोणीय दर उही हुन्छ — प्रतिघण्टा १५°। पूरा आकाश एउटै कठोर गोलाजस्तै घुम्छ।",
      "Stars near the pole trace small circles and stars near the equator large ones, but every one turns at the same angular rate, 15° an hour. The whole sky turns like one rigid sphere.",
    ),
    check: {
      q: b("३ घण्टामा आकाश झन्डै कति घुम्छ?", "Roughly how far does the sky turn in 3 hours?"),
      options: [b("३°", "3°"), b("४५°", "45°"), b("९०°", "90°")],
      answer: 1,
      why: b("३ × १५° = ४५° (ठ्याक्कै भन्दा ४५.१२°)।", "3 × 15° = 45° (45.12° to be exact)."),
    },
  },
  {
    slug: "sidereal-day",
    part: "sky-rotation",
    stage: 3,
    more: ["earth-rotation-day"],
    title: b("नाक्षत्र दिन र सौर दिन", "Sidereal day and solar day"),
    lead: [
      b(
        "टाढाका ताराको हिसाबले पृथ्वीलाई एक पूरा घुमाइ गर्न २३ घण्टा ५६ मिनेट ४ सेकेन्ड लाग्छ — यो नाक्षत्र दिन हो। तर यही बीचमा पृथ्वी आफ्नो कक्षामा झन्डै १° अघि सरिसकेको हुन्छ, त्यसैले सूर्यलाई फेरि उही दिशामा ल्याउन झन्डै ४ मिनेट थप घुम्नुपर्छ। त्यही २४ घण्टे सौर दिन हो।",
        "Measured against the distant stars, the Earth completes one turn in 23 h 56 min 4 s: the sidereal day. Meanwhile it has moved about 1° along its orbit, so it must turn about 4 minutes more to bring the Sun back to the same direction. That is the 24-hour solar day.",
      ),
      b(
        "त्यसैले ताराहरू हरेक दिन झन्डै ३ मिनेट ५६ सेकेन्ड अगाडि उदाउँछन् र याम्योत्तर पार गर्छन्। एक महिनामा यो झन्डै २ घण्टा हुन्छ, र एक वर्षमा पूरा एक दिन — यसैले ऋतुअनुसार साँझको आकाश बदलिन्छ।",
        "So every star rises and crosses the meridian about 3 min 56 s earlier each day. Over a month that adds up to about 2 hours, and over a year to one whole day, which is why the evening sky changes with the seasons.",
      ),
    ],
    look: [
      b("याम्योत्तर (हरियो): उत्तर–खमध्य–दक्षिण जोड्ने रेखा", "The meridian (green), running north–zenith–south"),
      b("सूर्य र छानिएको तारा: दिनदिनै तारा सूर्यभन्दा अलिअलि अघि याम्योत्तरमा पुग्छ", "The Sun and the chosen star: each day the star reaches the meridian a little ahead of the Sun"),
      b("तालिका: हरेक दिन ताराले याम्योत्तर पार गर्ने घडी", "The table: the clock time of the star's meridian crossing, day by day"),
    ],
    note: b(
      "प्रतिघण्टा १५° भनेको सौर दिनको हिसाब हो (३६०°/२४ घण्टा)। ताराहरूको सही दर ३६०.९८६°/२४ घण्टा = प्रतिघण्टा १५.०४१° हो, किनकि एक सौर दिनमा आकाश ३६०°भन्दा झन्डै १° बढी घुम्छ।",
      "15° per hour is the solar-day figure (360° / 24 h). The stars' exact rate is 360.986° / 24 h = 15.041° per hour, because in one solar day the sky turns about 1° more than a full circle.",
    ),
    check: {
      q: b("कुनै तारा आज राति ९ बजे याम्योत्तरमा छ भने भोलि कति बजे हुन्छ?", "A star is on the meridian at 9 pm tonight. When will it be there tomorrow?"),
      options: [b("ठ्याक्कै ९ बजे", "At exactly 9 pm"), b("झन्डै ८:५६ बजे", "At about 8:56 pm"), b("झन्डै ९:०४ बजे", "At about 9:04 pm")],
      answer: 1,
      why: b("नाक्षत्र दिन सौर दिनभन्दा ३ मिनेट ५६ सेकेन्ड छोटो छ, त्यसैले तारा हरेक दिन त्यति अघि आउँछ।", "A sidereal day is 3 min 56 s shorter than a solar day, so the star comes back that much earlier."),
    },
  },
  {
    slug: "circumpolar",
    part: "sky-rotation",
    stage: 4,
    title: b("ध्रुवपरिक्रमी तारा", "Circumpolar stars"),
    lead: [
      b(
        "हरेक तारा खगोलीय ध्रुवको वरिपरि एउटा वृत्तमा घुम्छ। त्यो वृत्तको कति भाग क्षितिजमाथि पर्छ भन्ने कुरा तपाईँको अक्षांशमा भर पर्छ, किनकि उत्तर खगोलीय ध्रुव क्षितिजबाट ठ्याक्कै तपाईँको अक्षांशजति माथि हुन्छ।",
        "Every star circles the celestial pole. How much of that circle lies above your horizon depends on your latitude, because the north celestial pole stands exactly as high above the horizon as your latitude.",
      ),
      b(
        "ध्रुवनजिकका तारा कहिल्यै अस्ताउँदैनन् (ध्रुवपरिक्रमी), विषुवत्नजिकका उदाउँछन् र अस्ताउँछन्, र अर्को ध्रुवनजिकका कहिल्यै उदाउँदैनन्। अक्षांश सार्नुहोस्: विषुवत् रेखामा सबै तारा उदाउँछन्–अस्ताउँछन्; ध्रुवमा कुनै पनि उदाउँदैन वा अस्ताउँदैन।",
        "Stars near the pole never set (circumpolar), stars near the equator rise and set, and stars near the other pole never rise. Move the latitude: on the equator every star rises and sets; at a pole none does.",
      ),
    ],
    look: [
      b("हरियो वृत्त: कहिल्यै नअस्ताउने तारा", "Green circles: stars that never set"),
      b("सुनौलो वृत्त: उदाउने र अस्ताउने तारा", "Gold circles: stars that rise and set"),
      b("रातो वृत्त: कहिल्यै नउदाउने तारा", "Red circles: stars that never rise"),
    ],
    note: b(
      "अक्षांश φ मा क्रान्ति (90° − φ) भन्दा बढी भएका तारा ध्रुवपरिक्रमी हुन्छन्। काठमाडौँ (२७.७° उ.) मा त्यो सीमा ६२.३° हो; त्यसैले सप्तर्षि पनि रातको केही भाग क्षितिजमुनि पुग्छ, ध्रुवतारा र त्यसनजिकका तारा मात्र कहिल्यै अस्ताउँदैनन्।",
      "At latitude φ, stars with declination above 90° − φ are circumpolar. In Kathmandu (27.7° N) the limit is 62.3°, so even the Seven Sages dip below the horizon for part of the night; only Polaris and the stars nearest it never set.",
    ),
    check: {
      q: b("उत्तर ध्रुवमा उभिँदा कुन तारा उदाउँछन् र अस्ताउँछन्?", "Standing at the North Pole, which stars rise and set?"),
      options: [b("सबै", "All of them"), b("कुनै पनि होइन", "None"), b("विषुवत्नजिकका मात्र", "Only those near the equator")],
      answer: 1,
      why: b("त्यहाँ आकाशीय विषुवत् नै क्षितिज हो; हरेक तारा क्षितिजसँग समानान्तर वृत्तमा घुम्छ।", "There the celestial equator is the horizon, so every star circles parallel to it."),
    },
  },
  {
    slug: "zodiac-belt",
    part: "zodiac-belt",
    stage: 5,
    title: b("क्रान्तिवृत्त र राशि पट्टी", "The ecliptic and the zodiac belt"),
    lead: [
      b(
        "पृथ्वी सूर्यको परिक्रमा गर्दा सूर्य ताराहरूको पृष्ठभूमिमा वर्षमा एक फन्को लगाएझैँ देखिन्छ — दिनमा झन्डै १° पूर्वतिर। त्यो वार्षिक मार्ग क्रान्तिवृत्त हो, जो आकाशीय विषुवत्सँग २३.४४° ढल्केको छ।",
        "As the Earth orbits the Sun, the Sun appears to make one lap of the stars each year, about 1° east per day. That yearly path is the ecliptic, tilted 23.44° to the celestial equator.",
      ),
      b(
        "क्रान्तिवृत्तको दुवैतिर झन्डै ८°को पट्टीलाई राशि पट्टी भनिन्छ। यो आकाशको एउटा क्षेत्र मात्र हो, कुनै भौतिक पट्टी होइन। सूर्य, चन्द्र र ग्रहहरू प्रायः यसैभित्र देखिन्छन्।",
        "A band about 8° either side of the ecliptic is called the zodiac belt. It is a region of the sky, not a physical band. The Sun, Moon and planets are almost always found inside it.",
      ),
      b(
        "दुई कुरा नमिसाउनुहोस्। बाह्र राशि क्रान्तिवृत्तका ठ्याक्कै ३०°का बराबर भाग हुन्। आकाशका वास्तविक तारामण्डल भने असमान छन् र क्रान्तिवृत्तले १३ वटा छुन्छ: कन्या (Virgo) ४३°भन्दा फराकिलो छ भने वृश्चिक (Scorpius) ७°भन्दा साँघुरो, र वृश्चिक र धनुबीच सर्पधर (Ophiuchus) पर्छ।",
        "Keep two things apart. The twelve signs are exact, equal 30° divisions of the ecliptic. The real constellations are unequal, and the ecliptic crosses thirteen of them: Virgo spans over 43°, Scorpius under 7°, and Ophiuchus sits between Scorpius and Sagittarius.",
      ),
    ],
    look: [
      b("आकाशीय विषुवत् (नीलो) र क्रान्तिवृत्त (सुनौलो), २३.४४° को कोणमा", "The celestial equator (blue) and the ecliptic (gold), 23.44° apart"),
      b("क्रान्तिवृत्त वरिपरि चम्किलो राशि पट्टी", "The glowing zodiac belt around the ecliptic"),
      b("बाह्र बराबर राशि, वा असमान तारामण्डल — बटनले फेर्नुहोस्", "Twelve equal signs, or the unequal constellations: switch with the buttons"),
    ],
    note: b(
      "सायन (उष्णकटिबन्धीय) राशिचक्र वसन्त विषुवबाट गनिन्छ। निरयन (नाक्षत्र) राशिचक्र ताराहरूमा बाँधिएको हुन्छ र सायनभन्दा अयनांशजति पछाडि हुन्छ; अयनांशका फरक–फरक मान्यता छन् — यहाँ लाहिरी प्रयोग गरिएको छ।",
      "The tropical zodiac is counted from the vernal equinox. The sidereal zodiac is tied to the stars and lags the tropical one by the ayanamsha; different ayanamsha conventions exist, and this page uses Lahiri.",
    ),
    check: {
      q: b("सबै राशि तारामण्डल ठ्याक्कै ३०° का हुन्छन्?", "Does every zodiac constellation span exactly 30°?"),
      options: [b("हो", "Yes"), b("होइन — ३०° का त राशि (भाग) हुन्, तारामण्डल असमान छन्", "No: the signs are 30° divisions; the constellations are unequal")],
      answer: 1,
      why: b("राशि गणितीय भाग हुन्; तारामण्डलका सिमाना ताराहरूका आकृतिले तय गर्छन्।", "Signs are a mathematical division; constellation boundaries follow the star figures."),
    },
  },
  {
    slug: "planets",
    part: "zodiac-belt",
    stage: 6,
    title: b("सूर्य, चन्द्र र ग्रहहरू", "The Sun, Moon and planets"),
    lead: [
      b(
        "ग्रहहरू सूर्यको परिक्रमा पृथ्वीको कक्षा समतलसँग नजिकका समतलमा गर्छन् (बुध ७°, शुक्र ३.४°, अरू २.५°भन्दा कम)। त्यसैले पृथ्वीबाट हेर्दा तिनीहरू क्रान्तिवृत्तनजिकै, राशि पट्टीभित्र देखिन्छन् — तर ठ्याक्कै क्रान्तिवृत्तमा होइन।",
        "The planets orbit the Sun in planes close to the Earth's own (Mercury 7°, Venus 3.4°, the rest under 2.5°). So from the Earth they appear near the ecliptic, inside the zodiac belt, but not exactly on it.",
      ),
      b(
        "चन्द्रमाको कक्षा क्रान्तिवृत्तसँग ५.१४५° ढल्केको छ, त्यसैले चन्द्रमा महिनामा एक पटक क्रान्तिवृत्तभन्दा ५°सम्म उत्तर र एक पटक ५°सम्म दक्षिण पुग्छ। ती दुई काट–बिन्दु राहु र केतु हुन्।",
        "The Moon's orbit is tilted 5.145° to the ecliptic, so each month the Moon swings up to 5° north of it and 5° south. The two crossing points are Rahu and Ketu.",
      ),
      b(
        "यहाँका स्थिति छानिएको मितिका लागि गणना गरिएका हुन् (ग्रहका कक्षीय तत्त्व र चन्द्रमाको मीयस सिद्धान्त; Swiss Ephemerisसँग ०.२°भित्र मिल्छन्)। मिति बदल्नुहोस् वा ग्रहको मार्ग खोल्नुहोस्।",
        "These positions are computed for the chosen date (planetary orbital elements and Meeus's lunar theory, within 0.2° of the Swiss Ephemeris). Change the date, or switch on a planet's trail.",
      ),
    ],
    look: [
      b("सात पिण्ड, प्रत्येकको आफ्नै रङ र चिह्न", "Seven bodies, each with its own colour and mark"),
      b("ग्रहको मार्ग: अघिल्ला र पछिल्ला दिनहरूको स्थिति; रातो भाग वक्री गति हो", "A trail: where the body was and will be; red parts are retrograde"),
      b("कक्षा समतल: ग्रहको कक्षा समतल आकाशमा काट्ने वृत्त", "Orbital plane: the great circle where the body's orbital plane meets the sky"),
    ],
    note: b(
      "मङ्गल विपरीत स्थितिमा पृथ्वीनजिक हुँदा क्रान्तिवृत्तबाट ७°सम्म टाढा देखिन सक्छ, र शुक्र तल्लो युतिनजिक ९°सम्म। परम्परागत राशि पट्टी (दुवैतिर ८°) ले तिनलाई झन्डै सधैँ समेट्छ, तर सधैँ होइन।",
      "Near opposition Mars can stand up to about 7° off the ecliptic, and Venus up to about 9° near inferior conjunction. The traditional belt of 8° either side holds them nearly always, but not always.",
    ),
    check: {
      q: b("ग्रहहरू क्रान्तिवृत्तनजिकै किन देखिन्छन्?", "Why do the planets appear near the ecliptic?"),
      options: [b("तिनीहरू क्रान्तिवृत्तमा टाँसिएका छन्", "They are fixed to the ecliptic"), b("तिनका कक्षा समतल पृथ्वीको कक्षा समतलनजिकै छन्", "Their orbital planes lie close to the Earth's"), b("सूर्यले तिनलाई तान्छ", "The Sun drags them along")],
      answer: 1,
      why: b("सबै ग्रह झन्डै एउटै समतलमा घुम्छन्, त्यसैले हामी तिनलाई त्यही समतलको किनारबाट हेर्छौँ।", "All the planets orbit in nearly one plane, and we see that plane edge-on."),
    },
  },
  {
    slug: "two-motions",
    part: "zodiac-belt",
    stage: 7,
    title: b("आकाशका दुई गति", "The sky's two motions"),
    lead: [
      b(
        "पहिलो, दैनिक घुमाइ: तारा, सूर्य, चन्द्र र ग्रह सबै एकैसाथ पश्चिमतिर सर्छन्, प्रतिघण्टा झन्डै १५°। कारण पृथ्वीको आफ्नै अक्षमा घुमाइ। यो घण्टामा देखिन्छ।",
        "First, the daily turn: stars, Sun, Moon and planets all move west together, about 15° an hour. It comes from the Earth's spin and shows up within hours.",
      ),
      b(
        "दोस्रो, ताराहरूको पृष्ठभूमिमा गति: ग्रह, सूर्य र चन्द्र तारामण्डलहरूको सापेक्ष बिस्तारै पूर्वतिर सर्छन् — चन्द्र दिनमा १३°, सूर्य १°, शनि दिनमा २ कला मात्र। कारण तिनको आफ्नै परिक्रमा र पृथ्वीको परिक्रमा। यो दिन, महिना र वर्षमा देखिन्छ।",
        "Second, motion against the stars: the planets, Sun and Moon creep slowly east relative to the constellations, the Moon 13° a day, the Sun 1°, Saturn about 2 arcminutes. It comes from their own orbits and the Earth's, and shows up over days, months and years.",
      ),
      b(
        "कहिलेकाहीँ ग्रह केही हप्ता उल्टो, पश्चिमतिर सरेझैँ देखिन्छ — यो वक्री गति हो। ग्रह वास्तवमा पछाडि जाँदैन; भित्री कक्षाको पृथ्वीले बाहिरी ग्रहलाई उछिन्दा (वा भित्री ग्रहले पृथ्वीलाई उछिन्दा) हेर्ने दिशा उल्टिएझैँ देखिन्छ।",
        "Now and then a planet seems to turn back west for a few weeks: retrograde motion. The planet never really reverses; the Earth, on its faster inner orbit, overtakes an outer planet (or an inner planet overtakes the Earth), and the line of sight swings backwards.",
      ),
    ],
    look: [
      b("“दैनिक” मोड: घण्टामा समय बग्छ, सबै एकैसाथ घुम्छन्", "“Daily” mode: hours fly, everything wheels round together"),
      b("“ताराहरूको सापेक्ष” मोड: आकाश स्थिर राखेर दिनमा समय बग्छ; ग्रह ताराहरूमाथि सर्छन्", "“Against the stars” mode: the sky is held still while days fly, and the planets crawl over the stars"),
      b("वक्री प्रदर्शन: छानिएको ग्रहको सबैभन्दा नजिकको वक्री फन्दा", "Retrograde demo: the chosen planet's nearest retrograde loop"),
    ],
    note: b(
      "दैनिक घुमाइले कुनै ग्रहलाई कुनै तारामण्डलबाट निकाल्दैन — तारा र ग्रह सँगै घुम्छन्। ग्रह राशि परिवर्तन गर्नु भनेको दोस्रो, बिस्तारै हुने गति हो।",
      "The daily turn never moves a planet out of its constellation: stars and planets wheel round together. A planet changing sign is the second, slow motion.",
    ),
    check: {
      q: b("मङ्गल मेषबाट वृषमा सर्नु कुन गति हो?", "Mars moving from Aries into Taurus is which motion?"),
      options: [b("दैनिक घुमाइ", "The daily turn"), b("ताराहरूको सापेक्ष गति", "Motion against the stars")],
      answer: 1,
      why: b("दैनिक घुमाइले सबैलाई सँगै सार्छ; ताराहरूको सापेक्ष स्थिति त मङ्गलको आफ्नै परिक्रमाले मात्र बदलिन्छ।", "The daily turn moves everything together; only Mars's own orbit changes its place among the stars."),
    },
  },
];

/** The five short explanations the page keeps on hand. */
export const ROT_WHY: { title: Bi; body: Bi }[] = [
  {
    title: b("आकाश किन घुम्छ?", "Why does the sky turn?"),
    body: b("पृथ्वी पूर्वतिर घुम्छ, त्यसैले आकाशका वस्तुहरू पश्चिमतिर सरेझैँ देखिन्छन्।", "The Earth rotates eastward, making celestial objects appear to move westward across the sky."),
  },
  {
    title: b("प्रतिघण्टा १५° किन?", "Why 15 degrees per hour?"),
    body: b("एक पूरा घुमाइ झन्डै २४ घण्टामा ३६०° हो; त्यसैले आकाश प्रतिघण्टा झन्डै १५° घुमेको देखिन्छ।", "A complete apparent rotation is about 360° in 24 hours, so the sky appears to turn about 15° per hour."),
  },
  {
    title: b("तारा किन अघि उदाउँछन्?", "Why do stars rise earlier?"),
    body: b("टाढाका ताराहरूको सापेक्ष एक घुमाइ गर्न पृथ्वीलाई २४ घण्टा होइन, २३ घण्टा ५६ मिनेट ४ सेकेन्ड लाग्छ।", "Relative to distant stars, the Earth needs 23 h 56 min 4 s for one rotation, not the 24 hours it takes relative to the Sun."),
  },
  {
    title: b("ग्रह साँघुरो मार्गमा किन हिँड्छन्?", "Why do planets follow a narrow path?"),
    body: b("ग्रहहरूका कक्षा समतल पृथ्वीको कक्षा समतलनजिकै छन्, त्यसैले तिनका मार्ग क्रान्तिवृत्तनजिकै रहन्छन्।", "The planets orbit in planes close to the Earth's orbital plane, so their apparent paths stay near the ecliptic."),
  },
  {
    title: b("चन्द्रमा क्रान्तिवृत्तभन्दा माथि–तल किन जान्छ?", "Why does the Moon go above and below the ecliptic?"),
    body: b("चन्द्रमाको कक्षा समतल क्रान्तिवृत्तसँग झन्डै ५.१° ढल्केको छ।", "Its orbital plane is inclined about 5.1° to the ecliptic."),
  },
];

export const BODY_NAMES: Record<SkyBody, Bi> = {
  sun: b("सूर्य", "Sun"),
  moon: b("चन्द्र", "Moon"),
  mercury: b("बुध", "Mercury"),
  venus: b("शुक्र", "Venus"),
  mars: b("मङ्गल", "Mars"),
  jupiter: b("बृहस्पति", "Jupiter"),
  saturn: b("शनि", "Saturn"),
};

/** The thirteen constellations the ecliptic crosses (IAU names, with the Nepali rashi name where there is one). */
export const CONSTELLATION_NAMES: Record<string, Bi> = {
  Aries: b("मेष तारामण्डल", "Aries"),
  Taurus: b("वृष तारामण्डल", "Taurus"),
  Gemini: b("मिथुन तारामण्डल", "Gemini"),
  Cancer: b("कर्कट तारामण्डल", "Cancer"),
  Leo: b("सिंह तारामण्डल", "Leo"),
  Virgo: b("कन्या तारामण्डल", "Virgo"),
  Libra: b("तुला तारामण्डल", "Libra"),
  Scorpius: b("वृश्चिक तारामण्डल", "Scorpius"),
  Ophiuchus: b("सर्पधर", "Ophiuchus"),
  Sagittarius: b("धनु तारामण्डल", "Sagittarius"),
  Capricornus: b("मकर तारामण्डल", "Capricornus"),
  Aquarius: b("कुम्भ तारामण्डल", "Aquarius"),
  Pisces: b("मीन तारामण्डल", "Pisces"),
};

export const ROT_UI = {
  perHour: b("प्रतिघण्टा", "per hour"),
  bigRate: b("१५° प्रतिघण्टा", "15° PER HOUR"),
  formula: b("३६०° ÷ २४ घण्टा = १५°/घण्टा", "360° ÷ 24 h = 15°/h"),
  elapsed: b("बितेको समय", "Elapsed"),
  turned: b("आकाश घुम्यो", "Sky turned"),
  starRate: b("ताराहरूको सही दर", "Exact stellar rate"),
  timeline: b("समयरेखा (घण्टा)", "Timeline (hours)"),
  pickStar: b("तारा छान्नुहोस्", "Pick a star"),
  startMark: b("सुरुको ठाउँ", "Start"),
  restart: b("यहाँबाट फेरि सुरु", "Restart from here"),
  solarDay: b("सौर दिन", "Solar day"),
  siderealDay: b("नाक्षत्र दिन", "Sidereal day"),
  solarDayValue: b("२४ घण्टा ०० मिनेट ०० से.", "24h 00m 00s"),
  siderealDayValue: b("२३ घण्टा ५६ मिनेट ०४ से.", "23h 56m 04s"),
  stepSolar: b("+१ सौर दिन", "+1 solar day"),
  stepSidereal: b("+१ नाक्षत्र दिन", "+1 sidereal day"),
  stepHint: b("सौर दिनले सूर्यलाई फेरि उही ठाउँमा ल्याउँछ; नाक्षत्र दिनले तारालाई।", "A solar day brings the Sun back to the same place; a sidereal day brings the star back."),
  transitTable: b("याम्योत्तर पार गर्ने समय", "Meridian crossing"),
  day: b("दिन", "Day"),
  earlier: b("अघि", "earlier"),
  circumpolar: b("कहिल्यै नअस्ताउने", "Never sets"),
  risesSets: b("उदाउने–अस्ताउने", "Rises and sets"),
  neverRises: b("कहिल्यै नउदाउने", "Never rises"),
  limit: b("ध्रुवपरिक्रमी सीमा: क्रान्ति", "Circumpolar limit: declination"),
  poleAlt: b("ध्रुवको उचाइ", "Pole altitude"),
  hoursUp: b("क्षितिजमाथि", "Above horizon"),
  hoursUnit: b("घण्टा", "h"),
  presetsLat: b("ठाउँ", "Places"),
  equator: b("विषुवत् रेखा", "Equator"),
  kathmandu: b("काठमाडौँ", "Kathmandu"),
  tromso: b("ट्रोम्सो", "Tromsø"),
  northPole: b("उत्तर ध्रुव", "North Pole"),
  sydney: b("सिड्नी", "Sydney"),
  signs: b("१२ बराबर राशि (३०°)", "12 equal signs (30°)"),
  constellations: b("वास्तविक तारामण्डल (असमान)", "Real constellations (unequal)"),
  width: b("चौडाइ", "Width"),
  bodies: b("पिण्डहरू", "Bodies"),
  selected: b("छानिएको", "Selected"),
  eclLon: b("सायन भोगांश", "Tropical longitude"),
  sidLon: b("निरयन भोगांश", "Sidereal longitude"),
  eclLat: b("शर (क्रान्तिवृत्तबाट)", "Latitude (from ecliptic)"),
  speed: b("दैनिक गति", "Daily motion"),
  retro: b("वक्री", "retrograde"),
  direct: b("मार्गी", "direct"),
  degPerDay: b("°/दिन", "°/day"),
  inSign: b("राशि", "Sign"),
  inConstellation: b("तारामण्डल", "Constellation"),
  showAll: b("सबै", "All"),
  dailyMode: b("दैनिक घुमाइ", "Daily turn"),
  starsMode: b("ताराहरूको सापेक्ष", "Against the stars"),
  dailyMeta: b("कारण: पृथ्वीको घुमाइ · झन्डै १५°/घण्टा · सबै सँगै पश्चिमतिर", "Cause: Earth's spin · about 15°/h · everything moves west together"),
  starsMeta: b("कारण: परिक्रमा (ग्रह र पृथ्वी) · दिन, महिना, वर्षमा · ताराहरूमाथि पूर्वतिर", "Cause: orbits (the planet's and the Earth's) · over days, months, years · east over the stars"),
  retroDemo: b("वक्री गति देखाउनुहोस्", "Show retrograde motion"),
  retroOf: b("वक्री फन्दा", "Retrograde loop"),
  retroNone: b("सूर्य र चन्द्र कहिल्यै वक्री हुँदैनन्", "The Sun and Moon are never retrograde"),
  date: b("मिति", "Date"),
  today: b("आज", "Today"),
  latitude: b("अक्षांश", "Latitude"),
  view: b("दृश्य", "View"),
  speedMinute: b("१ मि/से", "1 min/s"),
  speedQuarter: b("१५ मि/से", "15 min/s"),
  speedHalf: b("३० मि/से", "30 min/s"),
  speedHour: b("१ घ/से", "1 h/s"),
  speedFour: b("४ घ/से", "4 h/s"),
  speedDay: b("१ दिन/से", "1 day/s"),
  speedTwoDays: b("२ दिन/से", "2 days/s"),
  speedFiveDays: b("५ दिन/से", "5 days/s"),
  classTable: b("यी तारा तपाईँको अक्षांशमा", "These stars at your latitude"),
  maxAlt: b("सबैभन्दा माथि", "Highest"),
  hud: b("आकाशको घुमाइ", "The sky's turn"),
  partLabel: b("भाग", "Part"),
};
