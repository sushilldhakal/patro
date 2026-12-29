/**
 * Words for the interactive /learn/why-seasons page: seven lessons that start
 * with the Sun-centred orbit and end on the Earth-centred celestial sphere.
 * Pure data in both languages; the long-form prose stays in the page's data
 * articles (axial-tilt, why-seasons, equinox-solstice, declination,
 * uttarayana-dakshinayana).
 */
import type { Bi } from "./article-schema";
import type { SphereCheck } from "./celestial-sphere-copy";
import type { Season, SeasonEvent } from "./seasons";

const b = (ne: string, en: string): Bi => ({ ne, en });

export type SeasonStage = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface SeasonSection {
  /** Anchor id. */
  slug: string;
  /** The merged-page part it belongs to (its full article). */
  part: "axial-tilt" | "why-seasons" | "equinox-solstice" | "declination" | "uttarayana-dakshinayana";
  stage: SeasonStage;
  title: Bi;
  lead: Bi[];
  look: Bi[];
  note: Bi;
  check: SphereCheck;
}

export const SEASON_INTRO = b(
  "पृथ्वी एक वर्षमा सूर्यको एक फन्को लगाउँछ, र त्यस बेला उसको अक्ष सधैँ एउटै दिशातिर २३.४४° ढल्केको रहन्छ। यही झुकावले ऋतु बनाउँछ, दिन लामो–छोटो पार्छ, र आकाशमा सूर्यलाई वर्षभरि उत्तर–दक्षिण डुलाउँछ। तलका सात पाठ एउटै नमुनामा क्रमशः थपिँदै जान्छन्: पहिले सूर्यकेन्द्रित कक्षा, ऋतु, विषुव–अयनान्त र दिनको लम्बाइ; त्यसपछि पृथ्वीबाट हेर्दा सूर्यको वार्षिक मार्ग, सायन देशान्तर र राशिचक्र।",
  "The Earth circles the Sun once a year, and through it all its axis leans 23.44° in one fixed direction. That lean makes the seasons, stretches and shrinks the days, and walks the Sun north and south across our sky. Seven lessons build on one model: first the Sun-centred orbit, the seasons, the equinoxes and solstices and the length of the day; then the Sun's yearly path seen from the Earth, solar longitude and the zodiac.",
);

export const SEASON_PARTS: { part: SeasonSection["part"]; title: Bi }[] = [
  { part: "axial-tilt", title: b("पृथ्वीको अक्ष झुकाव — २३.४४°", "Earth's axial tilt — 23.44°") },
  { part: "why-seasons", title: b("ऋतु किन परिवर्तन हुन्छन्?", "Why do the seasons change?") },
  { part: "equinox-solstice", title: b("विषुव र अयनान्त", "Equinoxes and solstices") },
  { part: "declination", title: b("सूर्यको उत्तर–दक्षिण गति (क्रान्ति)", "The Sun's north–south motion (declination)") },
  { part: "uttarayana-dakshinayana", title: b("उत्तरायण र दक्षिणायनको खगोलीय अर्थ", "Uttarayana and Dakshinayana in the sky") },
];

export const SEASON_SECTIONS: SeasonSection[] = [
  {
    slug: "axial-tilt",
    part: "axial-tilt",
    stage: 1,
    title: b("सूर्यको वरिपरि पृथ्वीको वार्षिक यात्रा", "Earth's yearly journey around the Sun"),
    lead: [
      b(
        "बीचमा सूर्य छ। पृथ्वी उसको वरिपरि करिब १४ करोड ९६ लाख किलोमिटर टाढाबाट घुम्छ, र एक फन्को (विषुवदेखि विषुवसम्म) ३६५.२४२२ दिनमा पूरा गर्छ। सँगै पृथ्वी आफ्नो अक्षमा दिनको एक पटक घुम्छ।",
        "The Sun sits at the centre. The Earth circles it about 149.6 million km away and completes one lap, equinox to equinox, in 365.2422 days, spinning on its axis once a day as it goes.",
      ),
      b(
        "पृथ्वीको अक्ष कक्षाको समतल (क्रान्तिवृत्त समतल) को लम्बभन्दा २३.४४° ढल्केको छ, र वर्षभरि अन्तरिक्षमा एउटै दिशातिर — ध्रुवतारातिर — सोझिइरहन्छ। समय चलाउनुहोस्: अक्ष घुम्दैन, आफैँसँग समानान्तर रहन्छ। चार ठाउँमा राखिएका पृथ्वीका छायाँ र तिनका अक्ष हेर्नुहोस्।",
        "The axis leans 23.44° from the perpendicular to the orbit's plane (the ecliptic plane) and keeps pointing the same way in space, toward the pole star, all year. Run the clock: the axis never swings round; it stays parallel to itself. Compare the four ghost Earths and their axes.",
      ),
    ],
    look: [
      b("सूर्य, पृथ्वी र उसको वास्तविक (थोरै अण्डाकार) कक्षा", "The Sun, the Earth and its real, slightly elliptical orbit"),
      b("पृथ्वीको अक्ष: हरेक ठाउँमा एउटै दिशा", "The Earth's axis: the same direction at every point of the orbit"),
      b("वसन्त विषुव, उत्तर अयनान्त, शरद् विषुव र दक्षिण अयनान्तका ठाउँ (वसन्त र शरद् नाम उत्तरी गोलार्धका ऋतुअनुसार)", "Where the Earth is at the March equinox, June solstice, September equinox and December solstice"),
    ],
    note: b(
      "आकार र दूरी नापअनुसार छैनन्: साँच्चै पृथ्वी यति सानो हुन्छ कि कक्षाको चित्रमा देखिँदैन, सूर्य पनि १०९ गुणा ठूलो हुन्छ। कक्षाको अण्डाकारपन (०.०१६७) भने साँचो हो — त्यति थोरै कि झन्डै गोलो देखिन्छ।",
      "Sizes and distances are not to scale: a true-scale Earth would be invisible on this orbit, and the Sun is 109 times the Earth's width. The orbit's shape is real: its eccentricity of 0.0167 is so small it looks almost round.",
    ),
    check: {
      q: b("पृथ्वी कक्षामा घुम्दा उसको अक्षले के गर्छ?", "What does the Earth's axis do as the Earth goes round its orbit?"),
      options: [
        b("सधैँ सूर्यतिर फर्किन्छ", "It keeps turning to face the Sun"),
        b("अन्तरिक्षमा एउटै दिशातिर, आफैँसँग समानान्तर रहन्छ", "It keeps pointing the same way in space, parallel to itself"),
        b("हरेक ऋतुमा उल्टिन्छ", "It flips over each season"),
      ],
      answer: 1,
      why: b(
        "अक्ष ताराहरूको तुलनामा स्थिर रहन्छ। त्यसैले असारमा उत्तरी गोलार्ध सूर्यतिर ढल्केको हुन्छ र पुसमा — कक्षाको अर्को छेउमा — टाढातिर।",
        "The axis holds still against the stars. That is why the northern half leans toward the Sun in June and, from the far side of the orbit, away from it in December.",
      ),
    },
  },
  {
    slug: "why-seasons",
    part: "why-seasons",
    stage: 2,
    title: b("ऋतु किन हुन्छन्?", "Why do seasons happen?"),
    lead: [
      b(
        "असारमा उत्तरी गोलार्ध सूर्यतिर ढल्केको हुन्छ। त्यहाँ सूर्यका किरण ठाडो पर्छन् — एउटै प्रकाश सानो क्षेत्रमा केन्द्रित हुन्छ — र दिन पनि लामो हुन्छ। दक्षिणी गोलार्धमा किरण छड्के पर्छन्, उही प्रकाश ठूलो क्षेत्रमा फैलिन्छ, र दिन छोटो हुन्छ। त्यसैले उत्तरमा गर्मी, दक्षिणमा जाडो। छ महिनापछि उल्टो।",
        "In June the northern half leans toward the Sun. Its sunlight comes down steeply, so the same beam lands on a smaller patch of ground, and its days are long. The southern half gets slanting light, spread thin over a larger area, and short days. So it is summer in the north and winter in the south, and six months later the other way round.",
      ),
      b(
        "दूरीले ऋतु बनाउँदैन। पृथ्वी पुस १९ तिर सूर्यको सबैभन्दा नजिक (करिब १४ करोड ७१ लाख किमी) र असार २० तिर सबैभन्दा टाढा (करिब १५ करोड २१ लाख किमी) हुन्छ — उत्तरी गोलार्धको जाडो नजिक हुँदा, गर्मी टाढा हुँदा। तल प्रयोग गरेर हेर्नुहोस्: झुकाव हटाउँदा ऋतु झन्डै हराउँछन्।",
        "Distance does not make the seasons. The Earth is nearest the Sun in early January (about 147.1 million km) and farthest in early July (about 152.1 million km): northern winter comes at the near point, northern summer at the far one. Try the experiment below: take the tilt away and the seasons all but vanish.",
      ),
    ],
    look: [
      b("सूर्यबाट आउने समानान्तर किरण, र तिनले छुने अक्षांश", "Parallel rays from the Sun, and the latitudes they strike"),
      b("दिन र रात छुट्याउने रेखा (टर्मिनेटर)", "The line between day and night (the terminator)"),
      b("छानिएको गोलार्ध हाइलाइट गरिएको; दायाँको चार्टमा अक्षांशअनुसार दिनभरको सूर्यशक्ति", "Your chosen hemisphere highlighted; the chart shows a day's sunlight at each latitude"),
    ],
    note: b(
      "चार्टले वायुमण्डलको माथि पुग्ने दैनिक औसत सूर्यशक्ति (W/m²) देखाउँछ — किरणको कोण र दिनको लम्बाइ दुवै मिलाएर। उत्तर अयनान्तमा उत्तरी ध्रुवले भूमध्यरेखाभन्दा बढी पाउँछ, किनकि त्यहाँ २४ घण्टा घाम लाग्छ।",
      "The chart shows the day's mean sunlight at the top of the atmosphere (W/m²), combining the angle of the rays and the length of the day. At the June solstice the North Pole gets more than the equator, because the Sun shines there for 24 hours.",
    ),
    check: {
      q: b("उत्तरी गोलार्धमा गर्मी हुँदा पृथ्वी सूर्यबाट कहाँ हुन्छ?", "Where is the Earth during northern summer?"),
      options: [
        b("सबैभन्दा नजिक", "At its nearest to the Sun"),
        b("सबैभन्दा टाढा नजिकै", "Near its farthest from the Sun"),
        b("ठीक औसत दूरीमा", "At exactly its average distance"),
      ],
      answer: 1,
      why: b(
        "पृथ्वी असार २० तिर सबैभन्दा टाढा हुन्छ, तैपनि उत्तरमा गर्मी हुन्छ। ऋतु झुकावले बनाउँछ, दूरीले होइन।",
        "The Earth is farthest from the Sun in early July, yet the north has summer. The tilt makes the seasons, not the distance.",
      ),
    },
  },
  {
    slug: "equinox-solstice",
    part: "equinox-solstice",
    stage: 3,
    title: b("चार ऋतु: विषुव र अयनान्त", "The four seasons: equinoxes and solstices"),
    lead: [
      b(
        "कक्षामा चार विशेष ठाउँ छन्। दुई अयनान्तमा अक्ष सूर्यतिर वा सूर्यबाट सबैभन्दा बढी ढल्केको हुन्छ; दुई विषुवमा अक्ष सूर्यतिर ढल्केको हुँदैन, छेउतिर हुन्छ, र सूर्यले दुवै गोलार्धलाई बराबर उज्यालो दिन्छ।",
        "Four points of the orbit are special. At the two solstices the axis leans most toward or most away from the Sun; at the two equinoxes it leans sideways, toward neither, and the Sun lights both halves equally.",
      ),
      b(
        "तलको कुनै घटना छान्नुहोस्: पृथ्वी कक्षामा त्यहाँसम्म सर्छ, र त्यो वर्षको ठीक समय (नेपाली समयमा) देखिन्छ।",
        "Pick an event below: the Earth travels round its orbit to it, and the exact moment for this year is shown in your time.",
      ),
    ],
    look: [
      b("चार घटनाका ठाउँ, र हरेकमा समानान्तर अक्ष", "The four event points, with the parallel axis at each"),
      b("घटना छान्दा पृथ्वी कक्षामा सर्छ", "The Earth travelling to the event you pick"),
      b("दुवै गोलार्धको ऋतु", "The season in each hemisphere"),
    ],
    note: b(
      "यी मितिहरू हरेक वर्ष एक–दुई दिन सर्छन्, किनकि वर्ष ३६५.२४२२ दिनको हुन्छ र पात्रो ३६५ वा ३६६ दिनको। ऋतुको खगोलीय सुरु यिनै क्षणमा हुन्छ; मौसमविद्हरूको ऋतु भने महिनाका सुरुबाट गनिन्छ।",
      "These dates drift by a day or so from year to year, because the year is 365.2422 days and the calendar 365 or 366. Astronomical seasons start at these instants; weather services count their seasons from the start of a month instead.",
    ),
    check: {
      q: b("उत्तर अयनान्तमा सूर्यको क्रान्ति कति हुन्छ?", "What is the Sun's declination at the June solstice?"),
      options: [b("०°", "0°"), b("करिब +२३.४४°", "About +23.44°"), b("करिब −२३.४४°", "About −23.44°")],
      answer: 1,
      why: b(
        "उत्तर अयनान्तमा सूर्य कर्क रेखा (२३.४४° उत्तर) माथि ठाडो हुन्छ — आफ्नो सबैभन्दा उत्तरी क्रान्तिमा।",
        "At the June solstice the Sun stands overhead on the Tropic of Cancer (23.44° N), its northernmost declination.",
      ),
    },
  },
  {
    slug: "day-length",
    part: "equinox-solstice",
    stage: 4,
    title: b("दिन र रातको लम्बाइ", "The length of day and night"),
    lead: [
      b(
        "पृथ्वी घुम्दा तपाईँ अक्षांशको एउटा वृत्तमा घुम्नुहुन्छ। त्यो वृत्तको जति भाग उज्यालो पाटोमा पर्छ, त्यति लामो दिन। झुकावका कारण उज्यालो र अँध्यारो छुट्याउने रेखाले यो वृत्तलाई प्रायः असमान भागमा काट्छ: गर्मीमा उज्यालो भाग ठूलो, जाडोमा सानो।",
        "As the Earth turns, you ride round one circle of latitude. However much of that circle lies on the lit side is how long your day is. Because of the tilt, the day–night line usually cuts the circle unequally: the lit part is larger in summer and smaller in winter.",
      ),
      b(
        "ध्रुववृत्तभन्दा पर गर्मीमा पूरै वृत्त उज्यालोमा पर्छ — मध्यरातको घाम; जाडोमा पूरै अँध्यारोमा — ध्रुवीय रात। ठाउँ र मिति बदलेर हेर्नुहोस्।",
        "Beyond the polar circles the whole circle lies in daylight in summer, the midnight Sun, and wholly in darkness in winter, the polar night. Change the place and the date.",
      ),
    ],
    look: [
      b("तपाईँको ठाउँ, र पृथ्वीसँग घुम्दा तपाईँले काट्ने अक्षांश वृत्त (उज्यालो भाग सुनौलो, रातको भाग नीलो)", "Your place, and the circle of latitude you ride round (the daylight part gold, the night part blue)"),
      b("दिन–रात छुट्याउने रेखा", "The day–night line"),
      b("सूर्योदय, दिउँसो, सूर्यास्त र मध्यरात हुँदै तपाईँ घुम्दै", "You turning through sunrise, noon, sunset and midnight"),
    ],
    note: b(
      "विषुवमा दिन र रात झन्डै बराबर हुन्छन्, तर ठीक १२ घण्टा होइनन्। सूर्योदय भनेको सूर्यको माथिल्लो किनारा देखिनु हो, बीच भाग होइन, र वायुमण्डलले प्रकाशलाई मोडेर (अपवर्तन) सूर्यलाई करिब आधा डिग्री माथि देखाउँछ। त्यसैले विषुवमा पनि दिन १२ घण्टाभन्दा केही मिनेट लामो हुन्छ — भूमध्यरेखामा करिब ७ मिनेट, उच्च अक्षांशमा अझ बढी।",
      "At an equinox day and night are nearly equal, but not exactly 12 hours. Sunrise is when the Sun's top edge appears, not its centre, and the air bends the light (refraction), lifting the Sun by about half a degree. So even at an equinox the day runs a few minutes over 12 hours: about 7 at the equator, more at higher latitudes.",
    ),
    check: {
      q: b("उत्तर अयनान्तमा आर्कटिक वृत्तमा दिन कति लामो हुन्छ?", "How long is the day on the Arctic Circle at the June solstice?"),
      options: [b("करिब १२ घण्टा", "About 12 hours"), b("२४ घण्टा — घाम अस्ताउँदैन", "24 hours: the Sun does not set"), b("० घण्टा", "0 hours")],
      answer: 1,
      why: b(
        "अयनान्तमा आर्कटिक वृत्तको पूरै अक्षांश वृत्त उज्यालो पाटोमा पर्छ, त्यसैले मध्यरातमा पनि घाम क्षितिजमाथि रहन्छ।",
        "At the solstice the Arctic Circle's whole circle of latitude lies on the lit side, so even at midnight the Sun stays above the horizon.",
      ),
    },
  },
  {
    slug: "declination",
    part: "declination",
    stage: 5,
    title: b("पृथ्वीबाट: सूर्यको वार्षिक मार्ग", "From the Earth: the Sun's yearly path"),
    lead: [
      b(
        "अब पृथ्वीलाई केन्द्रमा राखौँ। पृथ्वी सूर्यको वरिपरि घुम्दा, पृथ्वीबाट हेर्दा सूर्य ताराहरूको पृष्ठभूमिमा दिनको करिब १° पूर्वतिर सर्छ, र एक वर्षमा क्रान्तिवृत्तको पूरा फन्को लगाउँछ। यो सूर्यको आफ्नै गति होइन — पृथ्वीको परिक्रमाको प्रतिबिम्ब हो।",
        "Now put the Earth at the centre. As the Earth goes round the Sun, the Sun seems from here to creep eastward against the stars by about 1° a day, and to go once round the ecliptic in a year. It is not the Sun's own motion: it is the Earth's orbit, seen from the Earth.",
      ),
      b(
        "क्रान्तिवृत्त खगोलीय विषुववृत्तसँग २३.४४° मा ढल्केको छ — पृथ्वीको झुकाव नै। त्यसैले यस मार्गमा हिँड्दा सूर्य वर्षको आधा विषुववृत्तको उत्तर र आधा दक्षिण जान्छ: उसको क्रान्ति +२३.४४° र −२३.४४° बीच डुल्छ।",
        "The ecliptic is tilted 23.44° to the celestial equator, the Earth's tilt again. So as the Sun walks its path it spends half the year north of the equator and half south: its declination swings between +23.44° and −23.44°.",
      ),
    ],
    look: [
      b("केन्द्रमा पृथ्वी, खगोलीय विषुववृत्त र क्रान्तिवृत्त", "The Earth at the centre, the celestial equator and the ecliptic"),
      b("वर्षभरि क्रान्तिवृत्तमा सर्दै सूर्य, र बाह्र राशि", "The Sun moving round the ecliptic through the year, and the twelve signs"),
      b("दुई विषुव बिन्दु र दुई अयनान्त बिन्दु", "The two equinox points and the two solstice points"),
    ],
    note: b(
      "दृश्य बदल्नुहोस्: सूर्यकेन्द्रित र पृथ्वीकेन्द्रित एउटै घडीमा चल्छन्। पृथ्वी कक्षामा जहाँ छ, त्यसको ठीक उल्टो दिशामा आकाशमा सूर्य देखिन्छ।",
      "Switch the view: the Sun-centred and Earth-centred pictures run on one clock. Wherever the Earth is on its orbit, the Sun appears in exactly the opposite direction in our sky.",
    ),
    check: {
      q: b("सूर्य ताराहरूको पृष्ठभूमिमा वर्षभरि किन सरेझैँ देखिन्छ?", "Why does the Sun seem to move against the stars through the year?"),
      options: [
        b("सूर्य आफैँ ताराहरूबीच यात्रा गर्छ", "The Sun itself travels among the stars"),
        b("पृथ्वी सूर्यको वरिपरि घुम्छ, त्यसैले हाम्रो दृष्टिरेखा बदलिन्छ", "The Earth goes round the Sun, so our line of sight to it changes"),
        b("पृथ्वी आफ्नो अक्षमा घुम्छ", "The Earth spins on its axis"),
      ],
      answer: 1,
      why: b(
        "दैनिक घुमाइले सबै कुरा सँगै पश्चिमतिर लैजान्छ। ताराहरूको तुलनामा सूर्य पूर्वतिर सर्नु भने पृथ्वीको वार्षिक परिक्रमाले हो।",
        "The daily spin carries everything west together. The Sun's slide eastward against the stars comes from the Earth's yearly orbit.",
      ),
    },
  },
  {
    slug: "uttarayana-dakshinayana",
    part: "uttarayana-dakshinayana",
    stage: 6,
    title: b("सायन देशान्तर र सायन वर्ष", "Solar longitude and the tropical year"),
    lead: [
      b(
        "क्रान्तिवृत्तमा सूर्यको ठाउँलाई ०° देखि ३६०° सम्मको देशान्तरले नापिन्छ। ०° वसन्त विषुव, ९०° उत्तर अयनान्त, १८०° शरद् विषुव, २७०° दक्षिण अयनान्त। यो सायन (ट्रपिकल) देशान्तर हो: यसको शून्य ऋतुले तोक्छ, ताराले होइन।",
        "The Sun's place on the ecliptic is measured as a longitude from 0° to 360°: 0° is the March equinox, 90° the June solstice, 180° the September equinox and 270° the December solstice. This is the tropical longitude: its zero is fixed by the seasons, not by the stars.",
      ),
      b(
        "एक वसन्त विषुवदेखि अर्कोसम्मको समय सायन वर्ष हो — करिब ३६५.२४२२ दिन। ऋतुहरू यसै वर्षमा दोहोरिन्छन्। तर विषुव बिन्दु ताराहरूको तुलनामा ७१.६ वर्षमा १° पश्चिम सर्छ (अयन चलन), त्यसैले ताराबाट नापिने निरयन (साइडेरियल) राशिचक्र र सायन राशिचक्रबीचको फरक — अयनांश — बढ्दै जान्छ। लाहिरी अयनांश अहिले करिब २४.२° छ।",
        "The time from one March equinox to the next is the tropical year, about 365.2422 days, and the seasons repeat on it. But the equinox point slides west against the stars by 1° every 71.6 years (the precession of the equinoxes), so the gap between the star-fixed sidereal zodiac and the tropical zodiac, the ayanamsha, keeps growing. The Lahiri ayanamsha is now about 24.2°.",
      ),
      b(
        "खगोलीय रूपमा उत्तरायण दक्षिण अयनान्त (सायन २७०°) बाट सुरु हुन्छ, जब सूर्य उत्तरतिर फर्किन्छ। पात्रोमा भने उत्तरायण मकर सङ्क्रान्ति (निरयन २७०°) बाट गनिन्छ, जुन अहिले अयनांशका कारण करिब २४ दिनपछि, माघ १ मा पर्छ।",
        "Astronomically, Uttarayana starts at the December solstice (tropical 270°), when the Sun turns north. The patro counts it from Makara Sankranti (sidereal 270°), which the ayanamsha now puts about 24 days later, around 14 or 15 January.",
      ),
    ],
    look: [
      b("दायाँको ३६०° घेरामा सूर्यको सायन देशान्तर", "The Sun's tropical longitude on the 360° dial"),
      b("सायन र निरयन राशिका सिमाना, अयनांशले छुट्याइएका", "Tropical and sidereal sign boundaries, set apart by the ayanamsha"),
      b("उत्तरायण (२७०° → ९०°) र दक्षिणायन (९०° → २७०°)", "Uttarayana (270° → 90°) and Dakshinayana (90° → 270°)"),
    ],
    note: b(
      "सायन राशिचक्रले ऋतु पछ्याउँछ: सायन मेष सधैँ वसन्त विषुवबाट सुरु हुन्छ। निरयन राशिचक्रले तारा पछ्याउँछ: निरयन मेष चित्रा ताराको ठीक उल्टो बिन्दुबाट (लाहिरी) सुरु हुन्छ। दुवै सही छन्; तिनको शून्यबिन्दु फरक हो।",
      "The tropical zodiac follows the seasons: tropical Aries always begins at the March equinox. The sidereal zodiac follows the stars: sidereal Aries begins opposite the star Spica (Lahiri). Both are consistent; their zero points differ.",
    ),
    check: {
      q: b("सायन वर्ष के हो?", "What is the tropical year?"),
      options: [
        b("सूर्य एउटै तारामा फर्किन लाग्ने समय", "The time for the Sun to return to the same star"),
        b("एक वसन्त विषुवदेखि अर्को वसन्त विषुवसम्मको समय", "The time from one March equinox to the next"),
        b("ठीक ३६५ दिन", "Exactly 365 days"),
      ],
      answer: 1,
      why: b(
        "सायन वर्ष (३६५.२४२२ दिन) ऋतुको वर्ष हो। सूर्य एउटै तारामा फर्किने नाक्षत्र वर्ष (३६५.२५६४ दिन) करिब २० मिनेट लामो हुन्छ — अयन चलनका कारण।",
        "The tropical year (365.2422 days) is the year of the seasons. The sidereal year, the Sun's return to the same star (365.2564 days), is about 20 minutes longer because of precession.",
      ),
    },
  },
  {
    slug: "sun-zodiac",
    part: "uttarayana-dakshinayana",
    stage: 7,
    title: b("राशिचक्रमा सूर्यको यात्रा", "The Sun's journey through the zodiac"),
    lead: [
      b(
        "स्लाइडरले सूर्यलाई कुनै पनि सायन देशान्तरमा राख्नुहोस्। सूर्य त्यहाँ पुग्ने मिति, सायन राशि, लाहिरी निरयन राशि र सूर्यको पछाडिको वास्तविक तारामण्डल देखिन्छ।",
        "Set the Sun at any tropical longitude with the slider. You see the date it gets there, its tropical sign, its Lahiri sidereal sign and the real constellation behind it.",
      ),
      b(
        "चार कुरा छुट्याउनुहोस्। क्रान्तिवृत्तीय देशान्तर: विषुवबाट नापिएको कोण मात्र। सायन राशि: त्यही देशान्तरलाई ३०° का बाह्र भागमा बाँड्दा। निरयन राशि: ताराहरूमा बाँधिएका बाह्र ३०° भाग, अयनांशले सारिएका। तारामण्डल: IAU का असमान सिमाना भएका १३ क्षेत्र — कन्या ४४° चौडा, वृश्चिक ७° मात्र।",
        "Keep four things apart. Ecliptic longitude: just the angle from the equinox. A tropical sign: that longitude cut into twelve 30° parts. A sidereal sign: twelve 30° parts tied to the stars, shifted by the ayanamsha. A constellation: one of 13 IAU regions with unequal borders, Virgo 44° wide and Scorpius only 7°.",
      ),
    ],
    look: [
      b("छानिएको देशान्तरमा सूर्य", "The Sun at the longitude you choose"),
      b("बाह्र बराबर राशि वा १३ असमान तारामण्डल", "The twelve equal signs, or the 13 unequal constellations"),
      b("सायन र निरयन सिमाना छेउछेउमा", "Tropical and sidereal boundaries side by side"),
    ],
    note: b(
      "सूर्य कुनै राशिमा पस्नु (सङ्क्रान्ति) निरयन ३०° का भागबाट गनिन्छ। त्यसैले मेष सङ्क्रान्ति (वैशाख १) वसन्त विषुवको करिब २४ दिनपछि पर्छ।",
      "The patro's sankrantis, the Sun entering a sign, count from the sidereal 30° parts. That is why Mesha Sankranti (1 Baisakh) falls around 13 or 14 April, about 24 days after the March equinox.",
    ),
    check: {
      q: b("बाह्र बराबर राशि र आकाशका तारामण्डल एउटै हुन्?", "Are the twelve equal signs the same as the constellations in the sky?"),
      options: [
        b("हो, ठ्याक्कै मिल्छन्", "Yes, they match exactly"),
        b("होइन: राशि बराबर ३०° का हुन्, तारामण्डल असमान", "No: signs are equal 30° parts, constellations are unequal"),
        b("तारामण्डल पनि ३०° का हुन्छन्", "Constellations are 30° too"),
      ],
      answer: 1,
      why: b(
        "राशि गणनाका लागि बनाइएका बराबर भाग हुन्। तारामण्डलका IAU सिमाना असमान छन्, र क्रान्तिवृत्तले सर्पधारी (Ophiuchus) लाई पनि काट्छ।",
        "Signs are equal divisions made for reckoning. The IAU constellation borders are unequal, and the ecliptic also crosses Ophiuchus.",
      ),
    },
  },
];

/** Short "why" panels kept beside the lessons. */
export const SEASON_WHY: { title: Bi; body: Bi }[] = [
  {
    title: b("दूरी होइन", "Not the distance"),
    body: b(
      "पृथ्वी–सूर्य दूरी वर्षभरि ३.४% मात्र घटबढ हुन्छ, र सबैभन्दा नजिक पुसमा हुन्छ। यदि दूरीले ऋतु बनाउँथ्यो भने दुवै गोलार्धमा एकैपटक गर्मी हुन्थ्यो।",
      "The Earth–Sun distance changes by only 3.4% through the year, and is least in January. If distance made the seasons, both hemispheres would have summer at the same time.",
    ),
  },
  {
    title: b("छड्के किरण, फैलिएको शक्ति", "Slanting rays spread thin"),
    body: b(
      "ठाडो किरणले एक वर्ग मिटरमा पुर्‍याउने प्रकाश छड्के पर्दा धेरै वर्ग मिटरमा फैलिन्छ। ६०° अक्षांशमा जाडोमा दिउँसोको सूर्य ६.६° मात्र उचाइमा हुन्छ।",
      "Light that fills one square metre when it falls straight down is spread over several when it slants. At 60° latitude the winter noon Sun stands only 6.6° high.",
    ),
  },
  {
    title: b("लामो दिन, बढी घाम", "Longer days, more sunshine"),
    body: b(
      "गर्मीमा सूर्य धेरै घण्टा क्षितिजमाथि रहन्छ। काठमाडौँमा असारको सुरुतिर (उत्तर अयनान्त) दिन करिब १३ घण्टा ५४ मिनेट र पुसको सुरुतिर (दक्षिण अयनान्त) १० घण्टा २४ मिनेट हुन्छ।",
      "In summer the Sun stays up for more hours. In Kathmandu a June day lasts about 13 h 54 min and a December day about 10 h 24 min.",
    ),
  },
  {
    title: b("अक्ष समानान्तर रहन्छ", "The axis stays parallel"),
    body: b(
      "घुमिरहेको लट्टुझैँ पृथ्वीको अक्षले अन्तरिक्षमा आफ्नो दिशा राख्छ। कक्षाको एक छेउमा उत्तरी ध्रुव सूर्यतिर, अर्को छेउमा सूर्यबाट टाढा पर्छ।",
      "Like a spinning top, the Earth keeps its axis pointing the same way in space. On one side of the orbit the North Pole leans toward the Sun, on the other side away from it.",
    ),
  },
  {
    title: b("सायन र निरयन", "Tropical and sidereal"),
    body: b(
      "सायन राशिचक्र विषुव बिन्दुबाट नापिन्छ र ऋतुसँग बाँधिएको छ। निरयन राशिचक्र ताराबाट नापिन्छ। अयन चलनका कारण विषुव बिन्दु वर्षमा करिब ५०.३″ पश्चिम सर्छ।",
      "The tropical zodiac is measured from the equinox point and tied to the seasons. The sidereal zodiac is measured from the stars. Precession moves the equinox point west by about 50.3″ a year.",
    ),
  },
];

/** The four events, with what each one means. */
export const SEASON_EVENTS: { key: SeasonEvent; title: Bi; points: Bi[] }[] = [
  {
    key: "march",
    title: b("वसन्त विषुव (सायन ०°)", "March equinox (longitude 0°)"),
    points: [
      b("सूर्य खगोलीय विषुववृत्त उत्तरतिर काट्छ; क्रान्ति ०°", "The Sun crosses the celestial equator heading north; declination 0°"),
      b("धेरैजसो ठाउँमा दिन र रात झन्डै बराबर", "Day and night nearly equal almost everywhere"),
      b("उत्तरी गोलार्धमा खगोलीय वसन्तको सुरु", "Astronomical spring begins in the northern hemisphere"),
      b("दक्षिणी गोलार्धमा खगोलीय शरदको सुरु", "Astronomical autumn begins in the southern hemisphere"),
    ],
  },
  {
    key: "june",
    title: b("उत्तर अयनान्त (सायन ९०°)", "June solstice (longitude 90°)"),
    points: [
      b("उत्तरी गोलार्ध सूर्यतिर सबैभन्दा बढी ढल्केको", "The northern hemisphere leans most toward the Sun"),
      b("सूर्य सबैभन्दा उत्तर: क्रान्ति करिब +२३.४४°", "The Sun at its northernmost: declination about +23.44°"),
      b("उत्तरी गोलार्धमा सबैभन्दा लामो दिन", "The longest day in the northern hemisphere"),
      b("दक्षिणी गोलार्धमा जाडो अयनान्त, सबैभन्दा छोटो दिन", "Winter solstice and the shortest day in the southern hemisphere"),
    ],
  },
  {
    key: "september",
    title: b("शरद् विषुव (सायन १८०°)", "September equinox (longitude 180°)"),
    points: [
      b("सूर्य खगोलीय विषुववृत्त दक्षिणतिर काट्छ; क्रान्ति ०°", "The Sun crosses the celestial equator heading south; declination 0°"),
      b("धेरैजसो ठाउँमा दिन र रात झन्डै बराबर", "Day and night nearly equal almost everywhere"),
      b("उत्तरी गोलार्धमा खगोलीय शरदको सुरु", "Astronomical autumn begins in the northern hemisphere"),
      b("दक्षिणी गोलार्धमा खगोलीय वसन्तको सुरु", "Astronomical spring begins in the southern hemisphere"),
    ],
  },
  {
    key: "december",
    title: b("दक्षिण अयनान्त (सायन २७०°)", "December solstice (longitude 270°)"),
    points: [
      b("उत्तरी गोलार्ध सूर्यबाट सबैभन्दा टाढा ढल्केको", "The northern hemisphere leans most away from the Sun"),
      b("सूर्य सबैभन्दा दक्षिण: क्रान्ति करिब −२३.४४°", "The Sun at its southernmost: declination about −23.44°"),
      b("उत्तरी गोलार्धमा सबैभन्दा छोटो दिन", "The shortest day in the northern hemisphere"),
      b("दक्षिणी गोलार्धमा गर्मी अयनान्त, सबैभन्दा लामो दिन", "Summer solstice and the longest day in the southern hemisphere"),
    ],
  },
];

export const SEASON_NAMES: Record<Season, Bi> = {
  spring: b("वसन्त", "Spring"),
  summer: b("गर्मी (ग्रीष्म)", "Summer"),
  autumn: b("शरद", "Autumn"),
  winter: b("जाडो (हेमन्त/शिशिर)", "Winter"),
};

/** Places for the day-length lesson. */
export const SEASON_PLACES: { key: string; lat: number; lon: number; tzMin: number; label: Bi }[] = [
  { key: "equator", lat: 0, lon: 78.5, tzMin: 300, label: b("भूमध्यरेखा", "Equator") },
  { key: "kathmandu", lat: 27.7172, lon: 85.324, tzMin: 345, label: b("काठमाडौँ", "Kathmandu") },
  { key: "melbourne", lat: -37.8136, lon: 144.9631, tzMin: 600, label: b("मेलबर्न", "Melbourne") },
  { key: "london", lat: 51.5074, lon: -0.1278, tzMin: 0, label: b("लन्डन", "London") },
  { key: "arctic", lat: 66.5634, lon: 25.0, tzMin: 120, label: b("आर्कटिक वृत्त", "Arctic Circle") },
  { key: "antarctic", lat: -66.5634, lon: 110.5, tzMin: 480, label: b("अन्टार्कटिक वृत्त", "Antarctic Circle") },
];

export const SEASON_UI = {
  partLabel: b("भाग", "Part"),
  helio: b("सूर्यकेन्द्रित", "Sun-centred"),
  geo: b("पृथ्वीकेन्द्रित", "Earth-centred"),
  sun: b("सूर्य", "Sun"),
  earth: b("पृथ्वी", "Earth"),
  orbit: b("पृथ्वीको कक्षा", "Earth's orbit"),
  eclipticPlane: b("क्रान्तिवृत्त समतल", "Ecliptic plane"),
  axisParallel: b("अक्ष (सधैँ एउटै दिशा)", "Axis (always the same direction)"),
  northPole: b("उत्तरी ध्रुव", "North Pole"),
  terminator: b("दिन–रात रेखा", "Day–night line"),
  sunlight: b("सूर्यको प्रकाश", "Sunlight"),
  seasons: b("ऋतु चिन्ह", "Season markers"),
  tiltLayer: b("अक्ष र झुकाव", "Axis and tilt"),
  perihelion: b("सबैभन्दा नजिक (पेरिहेलियन)", "Nearest (perihelion)"),
  aphelion: b("सबैभन्दा टाढा (एफेलियन)", "Farthest (aphelion)"),
  notToScale: b("आकार र दूरी नापअनुसार छैनन्; कक्षाको आकार साँचो हो", "Sizes and distances not to scale; the orbit's shape is real"),
  date: b("मिति", "Date"),
  year: b("वर्ष", "Year"),
  solarLon: b("सूर्यको सायन देशान्तर", "Sun's tropical longitude"),
  decl: b("सूर्यको क्रान्ति", "Sun's declination"),
  distance: b("पृथ्वी–सूर्य दूरी", "Earth–Sun distance"),
  millionKm: b("करोड किमी", "million km"),
  hourShort: b(" घ", "h"),
  minuteShort: b(" मि", "m"),
  au: b("AU", "AU"),
  hemisphere: b("गोलार्ध", "Hemisphere"),
  northH: b("उत्तरी", "Northern"),
  southH: b("दक्षिणी", "Southern"),
  seasonIn: b("ऋतु", "Season"),
  towardSun: b("सूर्यतिर ढल्केको", "Leaning toward the Sun"),
  neither: b("कुनै पनि होइन (विषुव)", "Neither (equinox)"),
  tiltOn: b("झुकाव २३.४४°", "Tilt 23.44°"),
  tiltOff: b("झुकाव ०° (प्रयोग)", "Tilt 0° (experiment)"),
  experiment: b("प्रयोग: झुकाव हटाउनुहोस्", "Experiment: take the tilt away"),
  experimentSteps: [
    b("सही झुकावसहित पृथ्वी हेर्नुहोस्", "Look at the Earth with its true tilt"),
    b("वर्ष रोकिन्छ", "The year pauses"),
    b("झुकाव ०° मा झर्छ", "The tilt drops to 0°"),
    b("वर्ष चलाउनुहोस्: चार्ट र दिनको लम्बाइ बदलिँदैनन्", "Run the year: the chart and the day lengths stop changing"),
    b("२३.४४° फर्काउनुहोस्", "Put the 23.44° back"),
  ],
  removeTilt: b("झुकाव हटाउनुहोस्", "Remove the tilt"),
  restoreTilt: b("२३.४४° फर्काउनुहोस्", "Restore 23.44°"),
  noTiltResult: b(
    "झुकाव नहुँदा सूर्य सधैँ भूमध्यरेखामाथि ठाडो हुन्छ, हरेक ठाउँमा वर्षभरि दिन १२ घण्टाको हुन्छ, र ऋतु हराउँछन्। दूरीको ३.४% घटबढले मात्र अलिकति फरक पार्छ — दुवै गोलार्धमा एकैपटक।",
    "With no tilt the Sun stands over the equator all year, every place has 12-hour days, and the seasons vanish. Only the 3.4% change in distance is left, and it acts on both hemispheres at once.",
  ),
  insolation: b("अक्षांशअनुसार दिनभरको सूर्यशक्ति", "A day's sunlight by latitude"),
  insolationUnit: b("W/m², वायुमण्डलमाथि", "W/m², top of the atmosphere"),
  latShort: b("अक्षांश", "Latitude"),
  noonAltShort: b("दिउँसोको सूर्य उचाइ", "Noon Sun height"),
  dayShort: b("दिन", "Day"),
  goTo: b("जानुहोस्", "Go"),
  thisYear: b("यो वर्ष", "This year"),
  place: b("ठाउँ", "Place"),
  latitude: b("अक्षांश", "Latitude"),
  sunrise: b("सूर्योदय", "Sunrise"),
  sunset: b("सूर्यास्त", "Sunset"),
  solarNoon: b("दिउँसो (सूर्य मध्याह्न)", "Solar noon"),
  dayLength: b("दिनको लम्बाइ", "Daylight"),
  nightLength: b("रातको लम्बाइ", "Night"),
  noonAlt: b("दिउँसोको सूर्य उचाइ", "Noon Sun altitude"),
  midnightSun: b("मध्यरातको घाम: सूर्य अस्ताउँदैन", "Midnight Sun: the Sun does not set"),
  polarNight: b("ध्रुवीय रात: सूर्य उदाउँदैन", "Polar night: the Sun does not rise"),
  localTime: b("स्थानीय समय", "Local time"),
  sunAlt: b("सूर्यको उचाइ", "Sun's altitude"),
  isDay: b("दिन", "Day"),
  isNight: b("रात", "Night"),
  isTwilight: b("सन्ध्या/प्रातः", "Twilight"),
  yearCurve: b("वर्षभरि दिनको लम्बाइ (हरेक महिनाको १५ गते)", "Day length through the year (15th of each month)"),
  refractionNote: b("अपवर्तन र सूर्यको बिम्ब गनिएको (−०.८३३°)", "Refraction and the Sun's disc included (−0.833°)"),
  tropicalYear: b("सायन वर्ष (यो वसन्त विषुव → अर्को)", "Tropical year (this March equinox → next)"),
  meanTropicalYear: b("औसत सायन वर्ष", "Mean tropical year"),
  days: b("दिन", "days"),
  siderealYear: b("नाक्षत्र वर्ष", "Sidereal year"),
  ayanamsha: b("लाहिरी अयनांश", "Lahiri ayanamsha"),
  precession: b("अयन चलन: ७१.६ वर्षमा १°, २५,७७२ वर्षमा पूरा फन्को", "Precession: 1° in 71.6 years, a full turn in 25,772 years"),
  uttarayana: b("उत्तरायण", "Uttarayana"),
  dakshinayana: b("दक्षिणायन", "Dakshinayana"),
  solsticeTurn: b("खगोलीय (सायन २७०° / ९०°)", "Astronomical (tropical 270° / 90°)"),
  sankrantiTurn: b("पात्रो (निरयन २७०° / ९०°: मकर / कर्कट सङ्क्रान्ति)", "Patro (sidereal 270° / 90°: Makara / Karkata Sankranti)"),
  longitudeSlider: b("सूर्यको सायन देशान्तर छान्नुहोस्", "Choose the Sun's tropical longitude"),
  reachesOn: b("सूर्य यहाँ पुग्ने मिति", "The Sun gets here on"),
  tropicalSign: b("सायन राशि", "Tropical sign"),
  siderealLon: b("निरयन देशान्तर (लाहिरी)", "Sidereal longitude (Lahiri)"),
  siderealSign: b("निरयन राशि (लाहिरी)", "Sidereal sign (Lahiri)"),
  constellation: b("पछाडिको तारामण्डल (IAU)", "Constellation behind it (IAU)"),
  signs: b("बाह्र राशि", "Twelve signs"),
  constellations: b("१३ तारामण्डल", "13 constellations"),
  speedHalf: b("३० मिनेट/से", "30 min/s"),
  speedHour: b("१ घण्टा/से", "1 hour/s"),
  speedDay: b("१ दिन/से", "1 day/s"),
  speedFiveDays: b("५ दिन/से", "5 days/s"),
  speedTenDays: b("१० दिन/से", "10 days/s"),
  speedMonth: b("३० दिन/से", "30 days/s"),
  hudLon: b("देशान्तर", "Longitude"),
  hudDecl: b("क्रान्ति", "Declination"),
  dayArc: b("दिनको भाग", "Daylight part"),
  nightArc: b("रातको भाग", "Night part"),
};
