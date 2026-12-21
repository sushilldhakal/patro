/**
 * Words for the interactive /learn/rashi page: the 3D zodiac wheel beside the
 * rashi article's own sections. Pure data in both languages; the article
 * prose stays in articles/sun/rashi.ts. Astronomy and tradition are kept
 * apart: every traditional grouping says it is tradition, not physics.
 */
import type { Bi } from "./article-schema";
import type { DrikAyanamsha, Element, Lord, Quality } from "./rashi-zodiac";

const b = (ne: string, en: string): Bi => ({ ne, en });

export type RashiStage = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface RashiLesson {
  stage: RashiStage;
  /** What is in the 3D view at this lesson. */
  look: Bi[];
}

export const RASHI_INTRO = b(
  "राशि आकाशको नक्सा कोर्ने एउटा तरिका हो। सूर्य वर्षभरि ताराहरूको पृष्ठभूमिमा जुन बाटो हिँड्छ, त्यो क्रान्तिवृत्तलाई ३६०° को वृत्त मानेर बाह्र बराबर भागमा बाँडिन्छ — प्रत्येक भाग एक राशि। तलको त्रिआयामिक राशिचक्र एउटै छ; पढ्दै जाँदा यसमा क्रमशः खण्ड, तारापुञ्ज, सायन–निरयन, वर्गीकरण र स्वामी ग्रह थपिँदै जान्छन्। कुनै राशिमा थिचेर त्यसको विवरण हेर्नुहोस्।",
  "A rashi is a way of mapping the sky. The path the Sun walks against the stars through the year, the ecliptic, is taken as a 360° circle and cut into twelve equal parts, one rashi each. The 3D zodiac below stays the same as you read; slices, constellations, the tropical and sidereal frames, the classifications and the ruling grahas are added to it in turn. Tap any rashi to see its details.",
);

/** One entry per article section, in order. */
export const RASHI_LESSONS: readonly RashiLesson[] = [
  {
    stage: 1,
    look: [
      b("बीचमा पृथ्वी, वरिपरि खगोलीय गोला, र सुनौलो क्रान्तिवृत्त — पहिले खाली ३६०° को वृत्त।", "The Earth at the centre, the celestial sphere around it and the golden ecliptic: first a bare 360° circle."),
      b("त्यसपछि ०° बाट सुरु भएर बाह्र बराबर ३०° खण्ड एकएक गरी कोरिन्छन्; हरेक १०° मा सानो चिनो र ३०° मा अंक।", "Then twelve equal 30° slices are drawn one by one from 0°, with a tick every 10° and a number every 30°."),
      b("कुनै खण्डमा थिच्नुहोस् वा तलबाट राशि छान्नुहोस् — त्यो खण्ड चम्कन्छ र विवरण देखिन्छ।", "Tap a slice, or pick a rashi below: its slice lights up and its details appear."),
    ],
  },
  {
    stage: 2,
    look: [
      b("क्रान्तिवृत्तको उत्तरी आधामा बराबर राशि खण्ड, दक्षिणी आधामा वास्तविक IAU तारापुञ्जका असमान सीमा।", "Equal sign slices on the northern half of the ecliptic band, the unequal IAU constellation boundaries on the southern half."),
      b("तारापुञ्जका तारा र रेखा पनि गोलामा छन् — सर्पधर (Ophiuchus) सहित, जसलाई सूर्यको बाटोले पनि छुन्छ।", "The constellations' stars and figure lines are on the sphere, Ophiuchus included, which the Sun's path also crosses."),
      b("सायन र निरयन बदल्दा राशिका खण्ड मात्र घुम्छन्; तारा, तारापुञ्ज र सूर्य जहाँको त्यहीँ रहन्छन्।", "Switching tropical and sidereal turns only the sign slices; the stars, the constellations and the Sun stay where they are."),
    ],
  },
  {
    stage: 3,
    look: [
      b("प्रयोग छान्नुहोस् — दृश्यले त्यही देखाउँछ: देशान्तरको चाप, सूर्यको राशि प्रवेश, वा ग्रहहरू राशिमा।", "Pick a use and the view shows it: the longitude arc, the Sun entering a rashi, or the grahas placed in the signs."),
      b("खगोलीय तथ्य (देशान्तर, संक्रान्ति) र परम्परागत ज्योतिष (कुण्डली, मुहूर्त) छुट्टाछुट्टै चिनो लगाइएका छन्।", "Astronomical facts (longitude, sankranti) and traditional jyotish (kundali, muhurta) are marked apart."),
    ],
  },
  {
    stage: 4,
    look: [
      b("सूर्य क्रान्तिवृत्तमा वर्षभरि हिँड्छ (एक सेकेन्डमा दस दिन)। हरेक ३०° सीमा पार गर्दा नयाँ राशि चम्कन्छ।", "The Sun walks the ecliptic through a year (ten days a second). Each time it crosses a 30° boundary the new rashi lights up."),
      b("निरयनमा सीमा पार गर्ने क्षण संक्रान्ति हो — त्यहाँ चिनो देखिन्छ, र त्यसैले नेपाली सौर महिना सुरु हुन्छ।", "In the sidereal frame the crossing is the sankranti: a marker shows it, and it starts the Nepali solar month."),
    ],
  },
  {
    stage: 5,
    look: [
      b("चर, स्थिर वा द्विस्वभाव छान्दा ती चार राशि चम्कन्छन्, बाँकी आठ मधुरो हुन्छन्।", "Pick chara, sthira or dvisvabhava: those four signs light up and the other eight dim."),
      b("तत्त्व छान्दा तीन–तीन राशि — त्रिकोण बनाएर ठ्याक्कै १२०° को फरकमा।", "Pick an element: three signs each, 120° apart, forming a triangle."),
    ],
  },
  {
    stage: 6,
    look: [
      b("हरेक राशिमा त्यसको स्वामी ग्रहको रङ र नाम।", "Each rashi carries its ruling graha's colour and name."),
      b("ग्रह छान्दा त्यसका राशि चम्कन्छन् — सूर्य र चन्द्रका एक–एक, अरू पाँचका दुई–दुई।", "Pick a graha and its signs light up: one each for the Sun and Moon, two each for the other five."),
    ],
  },
  {
    stage: 7,
    look: [
      b("तालिकाको पङ्क्ति छान्दा त्यो राशि त्रिआयामिक चक्रमा चम्कन्छ र दृश्य त्यसतर्फ घुम्छ।", "Pick a table row and that rashi lights up on the 3D wheel as the view turns to it."),
    ],
  },
];

/** A short note per rashi, shown when it is selected. */
export const RASHI_NOTES: readonly Bi[] = [
  b("राशिचक्रको सुरु, ०°। निरयनमा सूर्य यहाँ पस्दा मेष संक्रान्ति — नेपाली नयाँ वर्ष र बैशाखको सुरु।", "The start of the zodiac, 0°. When the sidereal Sun enters it, Mesha sankranti opens the Nepali new year and Baisakh."),
  b("३०°–६०°। सूर्यको निरयन प्रवेशले जेठ सुरु हुन्छ। कृत्तिका र रोहिणी नक्षत्र यसै खण्डमा पर्छन्।", "30°–60°. The Sun's sidereal entry starts Jestha. The nakshatras Krittika and Rohini fall in this slice."),
  b("६०°–९०°। सूर्य यहाँ हुँदा असार। सायन मिथुनको अन्त्य (९०°) उत्तर गोलार्धको ग्रीष्म अयनान्त हो।", "60°–90°. Asar while the Sun is here. The end of tropical Mithuna (90°) is the June solstice."),
  b("९०°–१२०°। निरयन कर्कट संक्रान्तिबाट साउन र दक्षिणायन (परम्परागत) सुरु।", "90°–120°. Sidereal Karkata sankranti starts Shrawan and, traditionally, dakshinayana."),
  b("१२०°–१५०°। स्वामी सूर्य — सूर्यको आफ्नै एकमात्र राशि। सूर्य यहाँ हुँदा भदौ।", "120°–150°. Ruled by the Sun, its only sign. Bhadra while the Sun is here."),
  b("१५०°–१८०°। सबैभन्दा फराकिलो तारापुञ्ज कन्या (~४४°) यसै वरिपरि छ, तर राशि भने ३०° मात्र।", "150°–180°. The widest constellation, Virgo (~44°), lies around here, but the rashi is only 30°."),
  b("१८०°–२१०°। राशिचक्रको ठीक आधा। सायन तुलाको सुरु (१८०°) शरद विषुव हो।", "180°–210°. Exactly halfway round. The start of tropical Tula (180°) is the September equinox."),
  b("२१०°–२४०°। वृश्चिक तारापुञ्जलाई सूर्यको बाटोले ~७° मात्र छुन्छ; बाँकी सर्पधरमा पर्छ। राशि भने पूरा ३०°।", "210°–240°. The Sun's path crosses only ~7° of Scorpius, the rest falls in Ophiuchus. The rashi is a full 30°."),
  b("२४०°–२७०°। आकाशगंगाको केन्द्र यसै दिशामा पर्छ। सूर्य यहाँ हुँदा पुस।", "240°–270°. The centre of the Milky Way lies this way. Poush while the Sun is here."),
  b("२७०°–३००°। निरयन मकर संक्रान्ति माघे संक्रान्ति हो; सायन मकरको सुरु (२७०°) डिसेम्बर अयनान्त।", "270°–300°. Sidereal Makara sankranti is Maghe Sankranti; the start of tropical Makara (270°) is the December solstice."),
  b("३००°–३३०°। स्वामी शनि (मकरसँगै)। सूर्य यहाँ हुँदा फागुन।", "300°–330°. Ruled by Saturn, like Makara. Falgun while the Sun is here."),
  b("३३०°–३६०°। अन्तिम राशि। आज वसन्त विषुव (सायन ०°) निरयन मीनमै पर्छ — अयनांशको कारण।", "330°–360°. The last rashi. Today the March equinox (tropical 0°) falls in sidereal Meena, because of the ayanamsha."),
];

export const QUALITY_NAMES: Record<Quality, Bi> = {
  chara: b("चर", "Chara (movable)"),
  sthira: b("स्थिर", "Sthira (fixed)"),
  dvisvabhava: b("द्विस्वभाव", "Dvisvabhava (dual)"),
};

export const QUALITY_NOTES: Record<Quality, Bi> = {
  chara: b(
    "परम्परामा चर (movable) राशिलाई गति, आरम्भ र परिवर्तनसँग जोडिन्छ। मेष, कर्कट, तुला, मकर — सायन चक्रमा यी चार विषुव र अयनान्तमा सुरु हुन्छन्, त्यसैले “ऋतुको आरम्भ”। यी ९०° का फरकमा छन्।",
    "Tradition ties the movable signs to motion, beginnings and change. Mesha, Karkata, Tula, Makara: on the tropical wheel these four begin at the equinoxes and solstices, hence 'the start of a season'. They sit 90° apart.",
  ),
  sthira: b(
    "स्थिर (fixed) राशि परम्परामा स्थायित्व र दृढतासँग जोडिन्छन्। वृषभ, सिंह, वृश्चिक, कुम्भ — हरेक चर राशिको ठीक पछाडि, “ऋतुको मध्य”।",
    "The fixed signs are traditionally tied to steadiness and endurance. Vrishabha, Simha, Vrishchika, Kumbha: each right after a movable sign, 'the middle of a season'.",
  ),
  dvisvabhava: b(
    "द्विस्वभाव (dual) राशिमा चर र स्थिर दुवैको गुण मानिन्छ। मिथुन, कन्या, धनु, मीन — ऋतु फेरिनुअघिका, “ऋतुको सन्धि”।",
    "The dual signs are held to share both natures. Mithuna, Kanya, Dhanu, Meena: the last before a season turns, 'the joint between seasons'.",
  ),
};

export const ELEMENT_NAMES: Record<Element, Bi> = {
  agni: b("अग्नि", "Fire"),
  prithvi: b("पृथ्वी", "Earth"),
  vayu: b("वायु", "Air"),
  jala: b("जल", "Water"),
};

export const ELEMENT_NOTE = b(
  "तत्त्व (अग्नि, पृथ्वी, वायु, जल) ज्योतिषको परम्परागत वर्गीकरण हो — राशिको क्रममा चार–चारको चक्र। यो आकाशका वस्तुको भौतिक बनावट होइन: मेष राशिमा आगो छैन, न त कर्कटमा पानी। एउटै तत्त्वका तीन राशि सधैँ १२०° फरकमा पर्छन्।",
  "The elements (fire, earth, air, water) are a traditional jyotish grouping, a cycle of four along the signs. They say nothing about what anything in the sky is made of: there is no fire in Mesha and no water in Karkata. The three signs of one element always sit 120° apart.",
);

export const LORD_NAMES: Record<Lord, Bi> = {
  sun: b("सूर्य", "Sun"),
  moon: b("चन्द्र", "Moon"),
  mars: b("मङ्गल", "Mars"),
  mercury: b("बुध", "Mercury"),
  jupiter: b("बृहस्पति", "Jupiter"),
  venus: b("शुक्र", "Venus"),
  saturn: b("शनि", "Saturn"),
};

export const LORD_NOTE = b(
  "परम्परागत योजना: सिंह सूर्यको र कर्कट चन्द्रको; त्यसपछि दुवैतिर उही क्रममा — बुध (मिथुन, कन्या), शुक्र (वृषभ, तुला), मङ्गल (मेष, वृश्चिक), बृहस्पति (धनु, मीन), शनि (मकर, कुम्भ)। ग्रहको सूर्यबाट दूरीको क्रमसँग मिल्ने यो सममिति ज्योतिषको नियम हो, भौतिक सम्बन्ध होइन। युरेनस, नेप्च्युन, प्लुटो यो शास्त्रीय तालिकामा पर्दैनन्।",
  "The traditional scheme: Simha to the Sun and Karkata to the Moon, then outward on both sides in the same order: Mercury (Mithuna, Kanya), Venus (Vrishabha, Tula), Mars (Mesha, Vrishchika), Jupiter (Dhanu, Meena), Saturn (Makara, Kumbha). The symmetry follows the grahas' order of distance; it is a rule of jyotish, not a physical link. Uranus, Neptune and Pluto have no place in this classical table.",
);

export type RashiUse = "coord" | "sankranti" | "panchanga" | "kundali" | "gochar" | "muhurta";

export const RASHI_USES: readonly { key: RashiUse; letter: string; title: Bi; kind: "astronomy" | "calendar" | "tradition"; body: Bi }[] = [
  {
    key: "coord",
    letter: "A",
    title: b("खगोलीय निर्देशाङ्क", "Astronomical coordinate"),
    kind: "astronomy",
    body: b(
      "क्रान्तिवृत्तीय देशान्तर (ecliptic longitude) क्रान्तिवृत्तमा नापिने कोण हो — ०° देखि ३६०° सम्म। राशि यसैको ठूलो एकाइ हो: “वृषभ १५°” को अर्थ ३०° + १५° = ४५° हो।",
      "Ecliptic longitude is an angle measured along the ecliptic, 0° to 360°. A rashi is its coarse unit: 'Vrishabha 15°' means 30° + 15° = 45°.",
    ),
  },
  {
    key: "sankranti",
    letter: "B",
    title: b("सूर्यको राशि प्रवेश", "The Sun entering a rashi"),
    kind: "astronomy",
    body: b(
      "सूर्यको निरयन देशान्तर ३०° को कुनै गुणनमा पुग्ने क्षण संक्रान्ति हो। यो गणना गर्न सकिने खगोलीय घटना हो — मिनेटसम्म।",
      "The instant the Sun's sidereal longitude reaches a multiple of 30° is a sankranti: an astronomical event that can be computed to the minute.",
    ),
  },
  {
    key: "panchanga",
    letter: "C",
    title: b("पञ्चाङ्ग", "Panchanga (calendar)"),
    kind: "calendar",
    body: b(
      "नेपाली सौर महिना संक्रान्तिबाट संक्रान्तिसम्म चल्छ: मेष संक्रान्तिदेखि बैशाख, वृषभदेखि जेठ… सूर्य कुनै राशिमा जति दिन रहन्छ, त्यो महिना त्यति दिनको हुन्छ (२९ देखि ३२ दिन)।",
      "A Nepali solar month runs from one sankranti to the next: Baisakh from Mesha, Jestha from Vrishabha… A month lasts as many days as the Sun spends in that rashi (29 to 32).",
    ),
  },
  {
    key: "kundali",
    letter: "D",
    title: b("जन्मकुण्डली", "Birth chart"),
    kind: "tradition",
    body: b(
      "जन्मको क्षणमा हरेक ग्रहको देशान्तर निकालेर त्यसलाई राशिमा राखिन्छ — यो भाग खगोलीय गणना हो। त्यसबाट गरिने फलादेश परम्परागत ज्योतिष हो; वैज्ञानिक रूपमा प्रमाणित प्रभाव होइन।",
      "Each graha's longitude at the moment of birth is computed and placed in a rashi; that part is astronomy. The readings drawn from it are traditional jyotish, not a scientifically established effect.",
    ),
  },
  {
    key: "gochar",
    letter: "E",
    title: b("गोचर", "Transits (gochar)"),
    kind: "tradition",
    body: b(
      "ग्रहहरू समयसँगै राशि बदल्छन्: चन्द्र ~२.५ दिनमा, सूर्य ~एक महिनामा, बृहस्पति ~एक वर्षमा, शनि ~२.५ वर्षमा। कहिले कुन ग्रह कुन राशिमा पुग्छ भन्ने खगोल हो; त्यसको अर्थ लगाउनु परम्परा।",
      "The grahas change rashi over time: the Moon in ~2.5 days, the Sun in ~a month, Jupiter in ~a year, Saturn in ~2.5 years. When a graha reaches a sign is astronomy; what it is taken to mean is tradition.",
    ),
  },
  {
    key: "muhurta",
    letter: "F",
    title: b("मुहूर्त", "Muhurta (electional timing)"),
    kind: "tradition",
    body: b(
      "शुभ समय छान्न परम्परामा लग्न, चन्द्रको राशि र नक्षत्र, र ग्रहको स्थिति हेरिन्छ। स्थितिहरू खगोलीय रूपमा गणना हुन्छन्; “शुभ–अशुभ” भन्ने निर्णय परम्पराको हो।",
      "To choose an auspicious time, tradition looks at the lagna, the Moon's rashi and nakshatra, and the grahas' places. The places are computed astronomically; calling a time auspicious is tradition's judgement.",
    ),
  },
];

export const USE_KIND: Record<"astronomy" | "calendar" | "tradition", Bi> = {
  astronomy: b("खगोलीय तथ्य", "Astronomy"),
  calendar: b("पात्रो गणना", "Calendar"),
  tradition: b("परम्परागत ज्योतिष", "Traditional jyotish"),
};

export const AYANAMSHA_NAMES: Record<DrikAyanamsha, Bi> = {
  lahiri: b("लाहिरी (चित्रपक्ष)", "Lahiri (Chitrapaksha)"),
  true_citra: b("सत्य चित्रा", "True Chitra"),
  raman: b("रमण", "Raman"),
  kp: b("केपी (कृष्णमूर्ति)", "KP (Krishnamurti)"),
  true_pushya: b("सत्य पुष्य", "True Pushya"),
};

export const REFERENCE_NOTES = {
  tropical: b(
    "सायन (tropical): मेष ०° वसन्त विषुवमा सुरु — सूर्य दक्षिणबाट उत्तर गोलार्धतिर खगोलीय विषुवत् रेखा काट्ने बिन्दु। ऋतुसँग बाँधिएको; ताराहरूको तुलनामा वर्षमा ~५०″ पश्चिम सर्छ।",
    "Tropical (sayana): 0° Mesha starts at the March equinox, where the Sun crosses the celestial equator heading north. Tied to the seasons; it slides ~50″ a year west against the stars.",
  ),
  sidereal: b(
    "निरयन (sidereal): उही बाह्र ३०° खण्ड, तर ०° ताराहरूमा बाँधिएको। कहाँ बाँध्ने भन्ने अयनांशको परिपाटीले तय गर्छ — लाहिरीमा चित्रा तारा ठीक १८०° मा। सायन = निरयन + अयनांश।",
    "Sidereal (nirayana): the same twelve 30° slices, but 0° is tied to the stars. Where exactly depends on the ayanamsha convention: Lahiri puts the star Chitra at 180°. Tropical = sidereal + ayanamsha.",
  ),
  precession: b(
    "पृथ्वीको अक्ष ~२५,८०० वर्षमा एक फन्को घुम्छ (अयन चलन), त्यसैले विषुव बिन्दु ताराहरूमा बिस्तारै पश्चिम सर्छ। आज दुई चक्रबीचको फरक (अयनांश) ~२४° छ र प्रत्येक ७२ वर्षमा ~१° बढ्छ।",
    "The Earth's axis wobbles round once in ~25,800 years (precession), so the equinox slides slowly west among the stars. Today the gap between the two wheels, the ayanamsha, is ~24° and grows ~1° every 72 years.",
  ),
};

export const RASHI_UI = {
  pickRashi: b("राशि छान्नुहोस्", "Pick a rashi"),
  sanskrit: b("संस्कृत नाम", "Sanskrit name"),
  range: b("अंश सीमा", "Longitude range"),
  symbol: b("प्रतीक", "Symbol"),
  lord: b("स्वामी ग्रह", "Ruling graha"),
  quality: b("स्वभाव", "Quality"),
  element: b("तत्त्व", "Element"),
  parity: b("राशि क्रम", "Odd / even"),
  odd: b("विषम (Odd)", "Odd"),
  even: b("सम (Even)", "Even"),
  order: b("क्रम", "No."),
  rashi: b("राशि", "Rashi"),
  clear: b("छनोट हटाउनुहोस्", "Clear"),
  plain: b("खाली वृत्त", "Bare circle"),
  divided: b("बाह्र राशि", "Twelve rashis"),
  redraw: b("फेरि कोर्नुहोस्", "Draw again"),
  layerCons: b("वास्तविक तारापुञ्ज", "Actual constellations"),
  layerSigns: b("बराबर राशि", "Equal signs"),
  layerBoth: b("दुवै", "Both"),
  tropical: b("सायन (Tropical)", "Tropical (sayana)"),
  sidereal: b("निरयन (Sidereal)", "Sidereal (nirayana)"),
  ayanamsha: b("अयनांश", "Ayanamsha"),
  convention: b("अयनांश परिपाटी", "Ayanamsha convention"),
  consWidth: b("तारापुञ्जको चौडाइ (क्रान्तिवृत्तमा)", "Constellation width along the ecliptic"),
  equalWidth: b("हरेक राशि ३०°", "Every rashi 30°"),
  sunLon: b("सूर्यको देशान्तर", "Sun's longitude"),
  sunIn: b("सूर्य", "Sun in"),
  nextIngress: b("अर्को राशि प्रवेश", "Next ingress"),
  inDays: b("दिनमा", "days"),
  sankranti: b("संक्रान्ति", "Sankranti"),
  ingressTable: b("यस वर्षका राशि प्रवेश", "This year's ingresses"),
  year: b("वर्ष", "Year"),
  date: b("मिति", "Date"),
  ingressNote: b(
    "सूर्य हरेक वर्ष ठ्याक्कै एउटै मितिमा राशि बदल्दैन: वर्ष ३६५.२४ दिनको हुने भएकाले प्रवेशको समय वर्षैपिच्छे ~६ घण्टा सर्छ र लिप वर्षमा फर्किन्छ, त्यसैले मिति एक–दुई दिन हल्लिन्छ। बाह्र राशि र बाह्र अङ्ग्रेजी महिना एक–एकमा मिल्दैनन्।",
    "The Sun does not change sign on the same date each year: the year is 365.24 days, so each ingress drifts ~6 hours a year and jumps back at a leap year, and the date wobbles by a day or two. The twelve signs do not line up one-to-one with the twelve Gregorian months.",
  ),
  month: b("सौर महिना", "Solar month"),
  play: b("सूर्य चलाउनुहोस्", "Run the Sun"),
  pause: b("रोक्नुहोस्", "Pause"),
  today: b("आज", "Today"),
  qualities: b("स्वभावअनुसार", "By quality"),
  elements: b("तत्त्वअनुसार वर्गीकरण", "By element"),
  elementsShort: b("तत्त्व", "Element"),
  noFilter: b("सबै", "All"),
  tradition: b("परम्परागत वर्गीकरण — भौतिक होइन", "Traditional grouping, not physical"),
  lords: b("ग्रह छान्नुहोस्", "Pick a graha"),
  ruledSigns: b("स्वामित्वका राशि", "Signs ruled"),
  search: b("नाम खोज्नुहोस् (नेपाली वा English)", "Search a name (Nepali or English)"),
  allElements: b("सबै तत्त्व", "All elements"),
  allQualities: b("सबै स्वभाव", "All qualities"),
  noMatch: b("कुनै राशि भेटिएन।", "No rashi matches."),
  inConstellation: b("तारापुञ्ज", "Constellation"),
  equinox: b("वसन्त विषुव (सायन ०°)", "March equinox (tropical 0°)"),
  sidZero: b("निरयन ०°", "Sidereal 0°"),
  coordArc: b("०° बाट सूर्यसम्मको चाप = सूर्यको देशान्तर", "The arc from 0° to the Sun = the Sun's longitude"),
  grahaPlaces: b("आजका ग्रह राशिमा", "Today's grahas in the signs"),
  speedHalfHour: b("आधा घण्टा / से.", "30 min / s"),
  speedDay: b("१ दिन / से.", "1 day / s"),
  speedFiveDays: b("५ दिन / से.", "5 days / s"),
  speedTenDays: b("१० दिन / से.", "10 days / s"),
  sayana: b("सायन", "Tropical"),
  nirayana: b("निरयन", "Sidereal"),
  degree: b("अंश", "Degree"),
  vsLastYear: b("अघिल्लो वर्षभन्दा", "vs a year before"),
  gocharFast: b("गोचर: एक सेकेन्डमा पाँच दिन", "Transits: five days a second"),
};
