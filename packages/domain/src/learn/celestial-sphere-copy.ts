/**
 * Words for the interactive /learn/celestial-sphere page: one lesson card,
 * a checkpoint and scene labels per section. Pure data in both languages,
 * shared so the app can draw the same page later. The long-form prose of each
 * chapter stays in its data article; this is the guided layer over the 3D model.
 */
import type { Bi } from "./article-schema";

const b = (ne: string, en: string): Bi => ({ ne, en });

/** Which scene stage a section opens; layers of earlier stages stay. */
export type SphereStage = 1 | 2 | 3 | 4 | 5 | 6;

export interface SphereCheck {
  q: Bi;
  options: Bi[];
  answer: number;
  why: Bi;
}

export interface SphereSection {
  /** The merged-page part slug: also the anchor. */
  slug: string;
  stage: SphereStage;
  lead: Bi[];
  /** What to look for in the scene right now. */
  look: Bi[];
  note: Bi;
  check: SphereCheck;
}

export const SPHERE_INTRO = b(
  "पृथ्वीलाई केन्द्रमा राखेर सबै तारा र ग्रह एउटै ठूलो गोलाको भित्री सतहमा टाँसिएका छन् भनी कल्पना गर्नुहोस्। यही एउटा गोलामा तल छवटा पाठ क्रमशः थपिँदै जान्छन्: विषुवत् रेखा, क्रान्तिवृत्त, विषुवांश, दुई निर्देशाङ्क प्रणाली, अनि नाक्षत्र काल र लग्न। तल स्क्रोल गर्दा मोडेल बदलिन्छ; तान्नुहोस्, घुमाउनुहोस्, जुम गर्नुहोस्।",
  "Put the Earth at the centre and imagine every star and planet pinned to the inside of one huge sphere. Six lessons build on that one sphere: the equator, the ecliptic, right ascension, the two coordinate systems, and finally sidereal time and the lagna. Scroll and the model changes with you; drag to turn it, pinch or scroll to zoom.",
);

export const SPHERE_SECTIONS: SphereSection[] = [
  {
    slug: "celestial-sphere",
    stage: 1,
    lead: [
      b(
        "खगोलीय गोला मनमानी अर्धव्यास भएको एउटा काल्पनिक गोला हो, जसको केन्द्रमा पृथ्वी छ। आकाशका वस्तु कुन दिशामा देखिन्छन् र कसरी सर्छन् भनी बताउन यसको प्रयोग हुन्छ। तारा टाढा–नजिक जति भए पनि हामी तिनको दिशा मात्र देख्छौँ, त्यसैले सबैलाई एउटै सतहमा प्रक्षेपण गर्न मिल्छ।",
        "The celestial sphere is an imaginary sphere of arbitrary radius centred on the Earth, used to describe where objects in the sky appear and how they move. However near or far a star is, we only see its direction, so every object can be projected onto one surface.",
      ),
      b(
        "यो गणितीय मोडेल हो, भौतिक वस्तु होइन — आकाशमा कुनै पारदर्शी खोल छैन। पृथ्वी पश्चिमबाट पूर्वतिर घुम्दा पूरा गोला उल्टो दिशामा, पूर्वबाट पश्चिमतिर, घुमेको देखिन्छ।",
        "It is a mathematical model, not a physical structure: there is no glass shell in the sky. Because the Earth turns west to east, the whole sphere appears to turn the other way, east to west, once a day.",
      ),
    ],
    look: [
      b("केन्द्रमा पृथ्वी र तपाईँ उभिएको ठाउँ (काठमाडौँ)", "The Earth at the centre, with you standing in Kathmandu"),
      b("क्षितिज: तपाईँको पैतालामुनिको समतल, गोलासम्म फैलाइएको", "The horizon: the flat ground under your feet, extended out to the sphere"),
      b("खमध्य (ठीक टाउकोमाथि) र अधोबिन्दु (ठीक पैतालामुनि)", "The zenith straight overhead and the nadir straight below"),
      b("उत्तर र दक्षिण खगोलीय ध्रुव — दैनिक घुमाइका दुई स्थिर बिन्दु", "The north and south celestial poles, the two still points of the daily turning"),
    ],
    note: b(
      "गोलाको अर्धव्यास जति ठूलो भए पनि केही फरक पर्दैन; त्यसैले क्षितिज र अन्य वृत्त पृथ्वीको केन्द्रबाट खिचिन्छन्।",
      "The radius does not matter, so the horizon and every other circle can be drawn through the Earth's centre.",
    ),
    check: {
      q: b("खगोलीय गोला वास्तवमा के हो?", "What is the celestial sphere really?"),
      options: [b("ताराहरू अड्किएको ठोस खोल", "A solid shell the stars are fixed to"), b("दिशा बताउन प्रयोग हुने काल्पनिक गोला", "An imaginary sphere used to describe directions"), b("पृथ्वीको वायुमण्डल", "The Earth's atmosphere")],
      answer: 1,
      why: b("यसको अर्धव्यास मनमानी हुन्छ; यसले दूरी होइन, दिशा मात्र बताउँछ।", "Its radius is arbitrary: it records directions, not distances."),
    },
  },
  {
    slug: "celestial-equator",
    stage: 2,
    lead: [
      b(
        "पृथ्वीको भूमध्य रेखाको समतललाई बाहिरतिर फैलाउँदै गोलासम्म पुर्‍याउँदा बन्ने वृत्त आकाशीय विषुवत् रेखा हो। पृथ्वीको अक्षलाई दुवैतिर लम्ब्याउँदा गोलालाई छुने बिन्दु उत्तर र दक्षिण खगोलीय ध्रुव हुन्।",
        "Extend the plane of the Earth's equator outward until it meets the sphere: that circle is the celestial equator. Extend the Earth's axis both ways and it meets the sphere at the north and south celestial poles.",
      ),
      b(
        "आकाशीय विषुवत् रेखाले गोलालाई उत्तरी र दक्षिणी खगोलीय गोलार्धमा बाँड्छ। यो ठीक पृथ्वीको विषुवत् रेखामाथि हुन्छ, त्यसैले भूमध्य रेखामा उभिनेका लागि यो खमध्यबाट गुज्रन्छ।",
        "The celestial equator splits the sphere into northern and southern celestial hemispheres. It sits right above the Earth's equator, so for someone standing on the equator it passes through the zenith.",
      ),
    ],
    look: [
      b("पृथ्वीको भूमध्य रेखाबाट फैलिँदै गएको समतल", "The Earth's equatorial plane growing outward to the sphere"),
      b("पृथ्वीको अक्ष, दुवै खगोलीय ध्रुवसम्म", "The Earth's axis, reaching both celestial poles"),
      b("दृश्यमा भएका टगलले हरेक तह लुकाउन वा देखाउन सकिन्छ", "Use the switches to hide or show each layer"),
    ],
    note: b(
      "ध्रुवतारा उत्तर खगोलीय ध्रुवको नजिक छ, त्यसैले रातभर ऊ झन्डै स्थिर देखिन्छ।",
      "Polaris sits close to the north celestial pole, which is why it barely moves all night.",
    ),
    check: {
      q: b("आकाशीय विषुवत् रेखा कुन समतलको प्रक्षेपण हो?", "The celestial equator is the projection of which plane?"),
      options: [b("पृथ्वीको परिक्रमा समतल", "The Earth's orbital plane"), b("पृथ्वीको भूमध्य रेखाको समतल", "The Earth's equatorial plane"), b("स्थानीय क्षितिज", "The local horizon")],
      answer: 1,
      why: b("परिक्रमा समतलको प्रक्षेपण क्रान्तिवृत्त हो — अर्को पाठ।", "The orbital plane projects to the ecliptic, the next lesson."),
    },
  },
  {
    slug: "ecliptic",
    stage: 3,
    lead: [
      b(
        "पृथ्वी सूर्यको वरिपरि घुम्दा सूर्य ताराहरूको पृष्ठभूमिमा वर्षभरि एक फन्को लगाएझैँ देखिन्छ। त्यो वार्षिक बाटो क्रान्तिवृत्त हो: पृथ्वीको परिक्रमा समतललाई खगोलीय गोलामा प्रक्षेपण गर्दा बन्ने वृत्त।",
        "As the Earth goes round the Sun, the Sun appears to make one lap a year against the background stars. That yearly path is the ecliptic: the Earth's orbital plane projected onto the celestial sphere.",
      ),
      b(
        "पृथ्वीको अक्ष परिक्रमा समतलको लम्बबाट करिब २३.४४° ढल्केको छ। त्यसैले भूमध्य समतल र परिक्रमा समतलबीच, र आकाशीय विषुवत् र क्रान्तिवृत्तबीच, त्यही २३.४४° को कोण बन्छ। दुई वृत्त दुई ठाउँमा काटिन्छन्: वसन्त विषुव (मेषादि बिन्दु) र शरद् विषुव। तिनको बीचमा दुई अयनान्त बिन्दु पर्छन्।",
        "The Earth's axis leans about 23.44° from the perpendicular to its orbit. So the equatorial and orbital planes, and with them the celestial equator and the ecliptic, meet at that same 23.44°. The two circles cross at two points, the vernal equinox (the First Point of Aries) and the autumnal equinox; halfway between them lie the two solstice points.",
      ),
    ],
    look: [
      b("सुनौलो वृत्त: क्रान्तिवृत्त; निलो वृत्त: आकाशीय विषुवत्", "Gold circle: the ecliptic; blue circle: the celestial equator"),
      b("दुई समतलबीचको २३.४४° कोण", "The 23.44° angle between the two planes"),
      b("सूर्य क्रान्तिवृत्तमा वर्षभरि अघि बढ्दै", "The Sun moving along the ecliptic through the year"),
      b("♈\uFE0E वसन्त विषुव, ♎\uFE0E शरद् विषुव, र दुई अयनान्त", "♈\uFE0E vernal equinox, ♎\uFE0E autumnal equinox, and the two solstices"),
    ],
    note: b(
      "क्रान्तिवृत्त पृथ्वीको कक्षा होइन; कक्षा अन्तरिक्षमा भौतिक बाटो हो, क्रान्तिवृत्त त्यसको समतलले आकाशमा बनाउने दिशाको वृत्त मात्र हो।",
      "The ecliptic is not the orbit itself. The orbit is a physical path through space; the ecliptic is only the circle of directions its plane traces on the sky.",
    ),
    check: {
      q: b("क्रान्तिवृत्त आकाशीय विषुवत्सँग किन ढल्केको छ?", "Why is the ecliptic tilted to the celestial equator?"),
      options: [b("सूर्य ढल्केर घुम्ने भएकाले", "Because the Sun's spin is tilted"), b("पृथ्वीको अक्ष परिक्रमा समतलसँग २३.४४° ढल्केकाले", "Because the Earth's axis leans 23.44° from its orbital plane"), b("चन्द्रमाको गुरुत्वले", "Because of the Moon's gravity")],
      answer: 1,
      why: b("दुवै वृत्त पृथ्वीकै दुई समतलका प्रक्षेपण हुन्; तिनको कोण अक्ष–झुकाव नै हो।", "Both circles project planes of the Earth; the angle between them is the axial tilt."),
    },
  },
  {
    slug: "right-ascension",
    stage: 4,
    lead: [
      b(
        "पृथ्वीमा ठाउँ अक्षांश र देशान्तरले चिनिन्छ: अक्षांश भूमध्य रेखाबाट उत्तर–दक्षिण, देशान्तर ग्रीनविचको प्रधान याम्योत्तरबाट पूर्व–पश्चिम। आकाशमा यस्तै दुई सङ्ख्या छन्: क्रान्ति (आकाशीय विषुवत्बाट उत्तर–दक्षिण, −९०° देखि +९०°) र विषुवांश।",
        "On Earth a place is fixed by latitude, north or south of the equator, and longitude, east or west of the Greenwich prime meridian. The sky has the same pair: declination, north or south of the celestial equator from −90° to +90°, and right ascension.",
      ),
      b(
        "विषुवांश मेषादि बिन्दु (वसन्त विषुव) बाट आकाशीय विषुवत्मा पूर्वतिर नापिन्छ, ० घण्टादेखि २४ घण्टासम्म। २४ घण्टा = ३६०°, त्यसैले १ घण्टा = १५°। फरक यो हो: देशान्तर पृथ्वीसँगै घुम्छ, विषुवांश ताराहरूसँग स्थिर रहन्छ।",
        "Right ascension is measured eastward along the celestial equator from the First Point of Aries, from 0h to 24h. Since 24h = 360°, one hour is 15°. The difference: longitude turns with the Earth, right ascension stays fixed to the stars.",
      ),
    ],
    look: [
      b("गुलाबी चिह्न तानेर गोलामा जहाँ पनि सार्नुहोस्, वा कुनै चम्किलो तारा छान्नुहोस्", "Drag the pink marker anywhere on the sphere, or pick a bright star"),
      b("♈\uFE0E बाट पूर्वतिर विषुवत्मा नापिएको हरियो विषुवांश चाप", "The green right-ascension arc, measured east from ♈\uFE0E along the equator"),
      b("विषुवत्बाट चिह्नसम्म क्रान्तिको चाप", "The declination arc from the equator up to the marker"),
      b("पृथ्वीको अक्षांश–देशान्तर जाल र ग्रीनविच प्रधान याम्योत्तर", "The Earth's latitude–longitude grid and the Greenwich prime meridian"),
    ],
    note: b(
      "विषुवांश घण्टामा किन? आकाश एक घण्टामा करिब १५° घुम्छ, त्यसैले विषुवांशले कुन तारा कति बेला याम्योत्तरमा आउँछ भन्ने सिधै बताउँछ।",
      "Why hours? The sky turns about 15° an hour, so right ascension tells you directly when a star crosses the meridian.",
    ),
    check: {
      q: b("विषुवांश ४ घण्टा भनेको कति डिग्री हो?", "A right ascension of 4h is how many degrees?"),
      options: [b("४°", "4°"), b("४०°", "40°"), b("६०°", "60°")],
      answer: 2,
      why: b("१ घण्टा = १५°, त्यसैले ४ × १५° = ६०°।", "1h = 15°, so 4 × 15° = 60°."),
    },
  },
  {
    slug: "coordinate-systems",
    stage: 5,
    lead: [
      b(
        "विषुवतीय प्रणालीको आधार पृथ्वीको भूमध्य समतल हो: आकाशीय विषुवत्, खगोलीय ध्रुव, विषुवांश र क्रान्ति। क्रान्तिवृत्तीय प्रणालीको आधार पृथ्वीको परिक्रमा समतल हो: क्रान्तिवृत्त, क्रान्तिवृत्तका ध्रुव, भोगांश (० देखि ३६०°) र शर (−९०° देखि +९०°)।",
        "The equatorial system is built on the Earth's equatorial plane: celestial equator, celestial poles, right ascension and declination. The ecliptic system is built on the Earth's orbital plane: ecliptic, ecliptic poles, ecliptic longitude (0–360°) and ecliptic latitude (−90° to +90°).",
      ),
      b(
        "दुवैको सुरुबिन्दु एउटै: मेषादि बिन्दु। भोगांश क्रान्तिवृत्तमा पूर्वतिर नापिन्छ, शर क्रान्तिवृत्तबाट उत्तर–दक्षिण। एउटा प्रणालीबाट अर्कोमा जाँदा वस्तु सर्दैन; जाल मात्र २३.४४° ले घुम्छ। पञ्चाङ्गमा ग्रहको राशि भोगांशबाट आउँछ।",
        "Both start from the same point, the First Point of Aries. Ecliptic longitude runs east along the ecliptic, latitude north or south of it. Switching systems does not move the object; only the grid turns by 23.44°. A graha's rashi in the patro comes from its ecliptic longitude.",
      ),
    ],
    look: [
      b("बटन थिचेर जाल विषुवतीयबाट क्रान्तिवृत्तीयमा घुमेको हेर्नुहोस्", "Press the switch and watch the grid turn from equatorial to ecliptic"),
      b("चिह्न एकै ठाउँमा रहन्छ; सङ्ख्या मात्र बदलिन्छन्", "The marker stays put; only its numbers change"),
      b("तुलना तालिकामा एउटै वस्तु दुवै प्रणालीमा", "The comparison table shows the same object in both systems"),
    ],
    note: b(
      "सूर्यको शर सधैँ झन्डै ० हुन्छ, किनभने क्रान्तिवृत्त नै सूर्यको बाटो हो। चन्द्र र ग्रह केही डिग्रीसम्म उत्तर–दक्षिण जान्छन्।",
      "The Sun's ecliptic latitude is always about 0, because the ecliptic is the Sun's own path. The Moon and planets wander a few degrees north and south of it.",
    ),
    check: {
      q: b("जाल विषुवतीयबाट क्रान्तिवृत्तीयमा फेर्दा तारा के हुन्छ?", "When you switch the grid from equatorial to ecliptic, what happens to the star?"),
      options: [b("२३.४४° सर्छ", "It moves 23.44°"), b("उही ठाउँमा रहन्छ; निर्देशाङ्क मात्र बदलिन्छन्", "It stays put; only its coordinates change"), b("क्रान्तिवृत्तमा झर्छ", "It drops onto the ecliptic")],
      answer: 1,
      why: b("निर्देशाङ्क प्रणाली नाप्ने जाल हो; वस्तुको दिशा उही रहन्छ।", "A coordinate system is a measuring grid; the object's direction does not change."),
    },
  },
  {
    slug: "sidereal-time",
    stage: 6,
    lead: [
      b(
        "स्थानीय नाक्षत्र काल भनेको अहिले तपाईँको याम्योत्तर (उत्तर–खमध्य–दक्षिण रेखा) मा रहेको विषुवांश हो। पृथ्वी घुम्दै जाँदा याम्योत्तर ताराहरूको बीचबाट सर्छ, र क्रान्तिवृत्तको फरक–फरक भाग पूर्वी क्षितिजमा उदाउँछ।",
        "Local sidereal time is the right ascension now standing on your meridian, the line from north through the zenith to south. As the Earth turns, your meridian sweeps across the stars and a different stretch of the ecliptic comes up over the eastern horizon.",
      ),
      b(
        "लग्न क्रान्तिवृत्त र पूर्वी क्षितिज काटिने बिन्दु हो। यहाँ हरेक क्षण त्यो काट–बिन्दु ज्यामितिबाटै निकालिएको छ, सूर्यको स्थानबाट होइन। स्थान, मिति र समय बदलेर लग्न कसरी सर्छ हेर्नुहोस्।",
        "The lagna is where the ecliptic meets the eastern horizon. Here that intersection is solved geometrically at every moment, not guessed from the Sun's place. Change the place, date and time and watch the lagna move.",
      ),
    ],
    look: [
      b("हरियो याम्योत्तर र सुन्तला क्षितिज", "The green meridian and the orange horizon"),
      b("पूर्वी क्षितिजमा चम्किने लग्न चिह्न", "The glowing lagna marker on the eastern horizon"),
      b("दृश्यलाई ‘पृथ्वीसँगै’ मा राख्दा आकाश उल्टो दिशामा घुमेको देखिन्छ", "Set the view to ‘with the Earth’ and the sky turns the other way"),
    ],
    note: b(
      "यहाँको लग्न खगोलीय मध्यम नाक्षत्र काल र लाहिरी अयनांशबाट निकालिएको हो; पञ्चाङ्गको लग्नसँग केही कलाको फरक हुन सक्छ (न्युटेशन, सिद्धान्त)।",
      "This lagna uses mean sidereal time and the Lahiri ayanamsha; it can differ from a patro's by a few arcminutes (nutation, siddhanta).",
    ),
    check: {
      q: b("लग्न केले निर्धारण गर्छ?", "What fixes the lagna?"),
      options: [b("सूर्य कुन राशिमा छ", "Which sign the Sun is in"), b("क्रान्तिवृत्त र पूर्वी क्षितिजको काट–बिन्दु", "Where the ecliptic meets the eastern horizon"), b("घडीको समय मात्र", "Clock time alone")],
      answer: 1,
      why: b("त्यसैले लग्न स्थान (अक्षांश, देशान्तर) र ठीक समयमा भर पर्छ।", "That is why the lagna depends on place (latitude, longitude) and the exact time."),
    },
  },
];

/** The eight "why" notes under the lagna section. */
export const SPHERE_WHY: { title: Bi; body: Bi }[] = [
  {
    title: b("नाक्षत्र दिन र सौर दिन", "Sidereal day and solar day"),
    body: b(
      "नाक्षत्र दिन भनेको पृथ्वीले ताराहरूको तुलनामा एक फन्को घुम्ने समय हो; सौर दिन भनेको सूर्य फेरि याम्योत्तरमा आउने समय। घडीको २४ घण्टा मध्यम सौर दिन हो।",
      "A sidereal day is one turn of the Earth against the stars; a solar day is the time for the Sun to return to the meridian. The clock's 24 hours is the mean solar day.",
    ),
  },
  {
    title: b("नाक्षत्र दिन २३ घ ५६ मि ४ से किन?", "Why the sidereal day is 23h 56m 4s"),
    body: b(
      "एक दिनमा पृथ्वी आफ्नो कक्षामा करिब १° अघि बढ्छ, त्यसैले सूर्यलाई फेरि याम्योत्तरमा ल्याउन ३६०° भन्दा करिब १° बढी घुम्नुपर्छ। त्यो १° = करिब ४ मिनेट। ३६५.२४ सौर दिनमा ३६६.२४ नाक्षत्र दिन पर्छन्।",
      "Each day the Earth moves about 1° along its orbit, so it must turn about 1° more than 360° to bring the Sun back to the meridian. That 1° takes about 4 minutes. A year of 365.24 solar days holds 366.24 sidereal days.",
    ),
  },
  {
    title: b("स्थानीय नाक्षत्र काल = याम्योत्तरको विषुवांश", "Local sidereal time = the RA on the meridian"),
    body: b(
      "विषुवांश मेषादि बिन्दुबाट नापिन्छ; मेषादि बिन्दु याम्योत्तर पार गरेपछि बितेको नाक्षत्र समय नै स्थानीय नाक्षत्र काल हो। त्यसैले अहिले याम्योत्तरमा भएको ताराको विषुवांश स्थानीय नाक्षत्र कालसँग बराबर हुन्छ।",
      "Right ascension is counted from the First Point of Aries, and local sidereal time is the sidereal time since that point crossed your meridian. So the right ascension now on your meridian equals the local sidereal time.",
    ),
  },
  {
    title: b("लग्न किन पूर्वी क्षितिजमा?", "Why the lagna lives on the eastern horizon"),
    body: b(
      "लग्न भनेको ‘उदाउँदै गरेको’ राशि–बिन्दु हो। ग्रह र राशि क्रान्तिवृत्तमा हुन्छन्, उदय पूर्वी क्षितिजमा हुन्छ; दुवैको काट–बिन्दु नै लग्न।",
      "The lagna is the rising degree of the zodiac. The signs lie along the ecliptic and rising happens at the eastern horizon, so the lagna is where the two meet.",
    ),
  },
  {
    title: b("लग्न औसत दुई घण्टामा किन फेरिन्छ?", "Why a lagna lasts about two hours on average"),
    body: b(
      "१२ राशि एक नाक्षत्र दिनमा उदाउँछन्, त्यसैले औसत करिब २ घण्टा। तर क्रान्तिवृत्त विषुवत्सँग ढल्केकाले कुनै राशि क्षितिजसँग धेरै तेर्सो कोणमा उदाउँछ (छिटो) र कुनै ठाडो कोणमा (ढिलो)। काठमाडौँमा वसन्त विषुवका दुवैतिरका सायन राशि (मीन, मेष) करिब १ घ २७ मि मा उदाउँछन्, सायन सिंह र वृश्चिक करिब २ घ २० मि मा।",
      "Twelve signs rise in one sidereal day, so about two hours each on average. But the ecliptic is tilted, so some signs come up lying low along the horizon (fast) and others stand steep (slow). At Kathmandu the tropical signs either side of the vernal equinox (Pisces, Aries) rise in about 1h 27m, tropical Leo and Scorpio in about 2h 20m.",
    ),
  },
  {
    title: b("सायन र निरयन राशिचक्र", "Tropical and sidereal zodiac"),
    body: b(
      "सायन राशिचक्र गतिशील वसन्त विषुवबाट सुरु हुन्छ; निरयन राशिचक्र ताराहरूसँग बाँधिएको हुन्छ। अयन–चलनका कारण दुवैबीचको फरक, अयनांश, अहिले करिब २४° छ र बढ्दै छ। नेपाली पञ्चाङ्गको लग्न निरयन हो।",
      "The tropical zodiac starts at the moving vernal equinox; the sidereal zodiac is tied to the stars. Precession opens a gap between them, the ayanamsha, now about 24° and growing. The lagna in a Nepali patro is sidereal.",
    ),
  },
  {
    title: b("स्थानले लग्न किन बदल्छ?", "Why the place changes the lagna"),
    body: b(
      "अक्षांशले क्षितिजको झुकाव बदल्छ, त्यसैले क्रान्तिवृत्तले क्षितिज काट्ने ठाउँ पनि बदलिन्छ। ध्रुवीय वृत्तभित्र केही राशि कहिल्यै उदाउँदैनन् र केही उल्टो क्रममा उदाउँछन्; ठीक ध्रुवमा पूर्व दिशा नै हुँदैन।",
      "Latitude sets how the horizon is tilted, and so where the ecliptic crosses it. Inside the polar circles some signs never rise and others rise in reverse order; at the pole itself there is no east at all.",
    ),
  },
  {
    title: b("देशान्तर र स्थानीय समय किन चाहिन्छ?", "Why longitude and local time matter"),
    body: b(
      "स्थानीय नाक्षत्र काल = ग्रीनविच नाक्षत्र काल + देशान्तर। १° देशान्तर = ४ मिनेट नाक्षत्र समय, र ४ मिनेटमा लग्न करिब १° सर्छ। घडीको समय UTC मा बदल्न समय–क्षेत्र चाहिन्छ; ४ मिनेटको गल्तीले लग्न एक डिग्री, सीमामा भए राशि नै फेरिन सक्छ।",
      "Local sidereal time = Greenwich sidereal time + longitude. One degree of longitude is 4 minutes of sidereal time, and in 4 minutes the lagna moves about a degree. The time zone turns clock time into UT; a 4-minute error moves the lagna a degree, and near a cusp changes the sign.",
    ),
  },
];

/** Scene and panel labels. */
export const SPHERE_UI = {
  zenith: b("खमध्य", "Zenith"),
  nadir: b("अधोबिन्दु", "Nadir"),
  ncp: b("उत्तर खगोलीय ध्रुव", "North celestial pole"),
  scp: b("दक्षिण खगोलीय ध्रुव", "South celestial pole"),
  nep: b("क्रान्तिवृत्त उत्तर ध्रुव", "North ecliptic pole"),
  sep: b("क्रान्तिवृत्त दक्षिण ध्रुव", "South ecliptic pole"),
  horizon: b("क्षितिज", "Horizon"),
  north: b("उ", "N"),
  east: b("पू", "E"),
  south: b("द", "S"),
  west: b("प", "W"),
  celestialEquator: b("आकाशीय विषुवत्", "Celestial equator"),
  earthEquator: b("भूमध्य रेखा", "Earth's equator"),
  axis: b("पृथ्वीको अक्ष", "Earth's axis"),
  poles: b("खगोलीय ध्रुव", "Celestial poles"),
  ecliptic: b("क्रान्तिवृत्त", "Ecliptic"),
  planes: b("समतलहरू", "Planes"),
  grid: b("निर्देशाङ्क जाल", "Coordinate grid"),
  earthGrid: b("पृथ्वीको जाल", "Earth grid"),
  labels: b("नामहरू", "Labels"),
  starNames: b("तारा र राशि नाम", "Star and sign names"),
  meridian: b("याम्योत्तर", "Meridian"),
  vernal: b("♈\uFE0E वसन्त विषुव", "♈\uFE0E Vernal equinox"),
  autumnal: b("♎\uFE0E शरद् विषुव", "♎\uFE0E Autumnal equinox"),
  summer: b("उत्तर अयनान्त", "June solstice"),
  winter: b("दक्षिण अयनान्त", "December solstice"),
  tilt: b("२३.४४°", "23.44°"),
  sun: b("सूर्य", "Sun"),
  lagna: b("लग्न", "Lagna"),
  observer: b("तपाईँ", "You"),
  primeMeridian: b("ग्रीनविच", "Greenwich"),
  marker: b("चिह्न", "Marker"),
  play: b("चलाउनुहोस्", "Play"),
  pause: b("रोक्नुहोस्", "Pause"),
  reset: b("सुरुमा", "Reset"),
  speed: b("गति", "Speed"),
  zoomIn: b("नजिक", "Zoom in"),
  zoomOut: b("टाढा", "Zoom out"),
  layers: b("तहहरू", "Layers"),
  viewStars: b("ताराहरूसँग स्थिर", "Fixed to the stars"),
  viewGround: b("पृथ्वीसँगै", "With the Earth"),
  equatorial: b("विषुवतीय", "Equatorial"),
  eclipticSys: b("क्रान्तिवृत्तीय", "Ecliptic"),
  ra: b("विषुवांश", "Right ascension"),
  dec: b("क्रान्ति", "Declination"),
  eclLon: b("भोगांश", "Ecliptic longitude"),
  eclLat: b("शर", "Ecliptic latitude"),
  alt: b("उन्नतांश", "Altitude"),
  az: b("दिगंश", "Azimuth"),
  horizontalNote: b("उन्नतांश र दिगंश स्थान र समयमा भर पर्छन्; माथिका चार होइनन्।", "Altitude and azimuth depend on place and time; the four above do not."),
  latitude: b("अक्षांश", "Latitude"),
  longitude: b("देशान्तर", "Longitude"),
  date: b("मिति", "Date"),
  time: b("स्थानीय समय", "Local time"),
  timezone: b("समय–क्षेत्र", "Time zone"),
  now: b("अहिले", "Now"),
  gst: b("ग्रीनविच नाक्षत्र काल", "Greenwich sidereal time"),
  lst: b("स्थानीय नाक्षत्र काल", "Local sidereal time"),
  meridianRa: b("याम्योत्तरमा विषुवांश", "RA on the meridian"),
  ascTropical: b("लग्न (सायन भोगांश)", "Ascendant (tropical longitude)"),
  ascSidereal: b("लग्न (निरयन, लाहिरी)", "Lagna (sidereal, Lahiri)"),
  risingSign: b("उदाउँदै गरेको राशि", "Rising sign"),
  ayanamsha: b("अयनांश", "Ayanamsha"),
  obliquity: b("क्रान्तिवृत्तको झुकाव ε", "Obliquity ε"),
  noAsc: b("ध्रुवमा पूर्व दिशा हुँदैन, त्यसैले लग्न परिभाषित छैन।", "At the pole there is no east, so the lagna is undefined."),
  risingTimes: b("यस अक्षांशमा हरेक निरयन राशि उदाउन लाग्ने समय", "How long each sidereal sign takes to rise at this latitude"),
  never: b("उदाउँदैन", "never rises"),
  zodiacMode: b("राशिचक्र", "Zodiac"),
  tropical: b("सायन", "Tropical"),
  sidereal: b("निरयन", "Sidereal"),
  pickStar: b("तारा छान्नुहोस्", "Pick a star"),
  dragHint: b("गुलाबी चिह्न तान्नुहोस्", "Drag the pink marker"),
  checkpoint: b("जाँच", "Checkpoint"),
  correct: b("ठीक!", "Correct!"),
  tryAgain: b("फेरि सोच्नुहोस्", "Not quite"),
  inScene: b("दृश्यमा हेर्नुहोस्", "In the scene"),
  next: b("अर्को पाठ", "Next lesson"),
  prev: b("अघिल्लो पाठ", "Previous lesson"),
  progress: b("प्रगति", "Progress"),
  readMore: b("विस्तृत लेख", "Full article"),
  whyTitle: b("किन यस्तो हुन्छ?", "Why it works this way"),
  comparison: b("एउटै वस्तु, दुई प्रणाली", "One object, two systems"),
  hourIs15: b("१ घण्टा = १५°", "1h = 15°"),
  speedReal: b("वास्तविक", "Real time"),
  speedMinute: b("१ मि/से", "1 min/s"),
  speedTen: b("१० मि/से", "10 min/s"),
  speedHour: b("१ घ/से", "1 h/s"),
  speedFour: b("४ घ/से", "4 h/s"),
  speedWeek: b("५ दिन/से", "5 days/s"),
  constellations: b("तारामण्डल", "Constellations"),
  zodiacBelt: b("राशि पट्टी", "Zodiac belt"),
  trails: b("ग्रहको मार्ग", "Planet trails"),
  seasons: b("ऋतु चिन्ह", "Season markers"),
  sunlight: b("सूर्यको प्रकाश", "Sunlight"),
  terminator: b("दिन–रात रेखा", "Day–night line"),
  equinox: b("विषुव मार्कर", "Equinox marker"),
  stellar: b("ताराको सन्दर्भ", "Stellar reference"),
  orbits: b("कक्षा समतल", "Orbital planes"),
  fullscreen: b("पूर्ण स्क्रिन", "Full screen"),
  exitFullscreen: b("पूर्ण स्क्रिनबाट निस्कनुहोस्", "Exit full screen"),
  fullscreenNotice: b("पूर्ण स्क्रिनमा खुलेको छ — बन्द गर्न Esc थिच्नुहोस्", "Open in full screen — press Esc to close"),
  sphereNote: b("गोला काल्पनिक हो — दिशा मात्र।", "The sphere is imaginary: directions only."),
};

/** Bright stars a reader can select (J2000 RA/Dec, deg; precession since is under 0.4°). */
export const SPHERE_STARS: { key: string; name: Bi; ra: number; dec: number }[] = [
  { key: "polaris", name: b("ध्रुवतारा", "Polaris"), ra: 37.95, dec: 89.264 },
  { key: "sirius", name: b("लुब्धक (सिरियस)", "Sirius"), ra: 101.287, dec: -16.716 },
  { key: "vega", name: b("अभिजित् (भेगा)", "Vega (Abhijit)"), ra: 279.234, dec: 38.784 },
  { key: "spica", name: b("चित्रा", "Spica (Chitra)"), ra: 201.298, dec: -11.161 },
  { key: "regulus", name: b("मघा", "Regulus (Magha)"), ra: 152.093, dec: 11.967 },
  { key: "aldebaran", name: b("रोहिणी", "Aldebaran (Rohini)"), ra: 68.98, dec: 16.509 },
  { key: "antares", name: b("ज्येष्ठा", "Antares (Jyeshtha)"), ra: 247.352, dec: -26.432 },
  { key: "betelgeuse", name: b("आर्द्रा", "Betelgeuse (Ardra)"), ra: 88.793, dec: 7.407 },
  { key: "canopus", name: b("अगस्त्य", "Canopus (Agastya)"), ra: 95.988, dec: -52.696 },
];
