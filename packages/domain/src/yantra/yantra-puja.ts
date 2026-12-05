/**
 * What the words and numbers on a yantra mean, and how it is worshipped (avarana puja).
 *
 * Sources: Drik Panchang's yantra puja pages (Lakshmi, Kamala, Shri Sukta and Vakratunda Ganesha,
 * read 2026-12-01). Drik prints those numbered lists in Roman letters (the Hindi pages show them only
 * as pictures), so the Devanagari here is our transliteration. For the yantras Drik shows only as a
 * picture, only what holds for every avarana yantra is given (the bhupura's dikpalas and weapons), and
 * the page says plainly which numbers Drik leaves unexplained.
 */
import { SARASWATI_ANGAS, SARASWATI_DIKPALAS, SARASWATI_PETALS } from "./drik-yantras";
import { BUNCE_YANTRAS } from "./bunce-yantras";

type Bi = { ne: string; en: string };

export type PujaItem = { n?: number; where?: Bi; mantra: string };
/** One avarana: its mantras (each ending in its tarpana) and the pushpanjali that closes it. */
export type PujaRound = { title: Bi; place: Bi; note?: Bi; items: PujaItem[]; pushpanjali?: string };
export type YantraPuja = {
  /** Why these words and numbers are written where they are. */
  meaning: Bi[];
  /** How to worship it, in order. */
  steps: Bi[];
  rounds: PujaRound[];
};

const b = (ne: string, en: string): Bi => ({ ne, en });

// ── Shared pieces ────────────────────────────────────────────────────────────

const DIRS: Bi[] = [
  b("पूर्व", "East"), b("आग्नेय", "South-east"), b("दक्षिण", "South"), b("नैर्ऋत्य", "South-west"), b("पश्चिम", "West"),
  b("वायव्य", "North-west"), b("उत्तर", "North"), b("ईशान", "North-east"), b("ईशान र पूर्वबीच", "Between NE and E"), b("नैर्ऋत्य र पश्चिमबीच", "Between SW and W"),
];
const SE = DIRS[1]!, SW = DIRS[3]!, NW = DIRS[5]!, NE = DIRS[7]!, W = DIRS[4]!;

/** The ten dikpalas, numbered from `first` (or unnumbered), with Kamala's bijas or without. */
function dikpalaRound(first: number | undefined, opts: { bija?: boolean; north?: string } = {}): PujaRound {
  const bija = ["लं", "रं", "मं", "क्षं", "वं", "यं", "कुं", "हं", "आं", "ह्रीं"];
  const names = ["इन्द्राय", "अग्नये", "यमाय", "निर्ऋतये", "वरुणाय", "वायवे", opts.north ?? "कुबेराय", "ईशानाय", "ब्रह्मणे", "अनन्ताय"];
  return {
    title: b("भूपुर: दश दिक्पाल", "Bhupura: the ten dikpalas"),
    place: b("भूपुरमा, आ-आफ्नो दिशामा", "In the bhupura, each in his direction"),
    items: names.map((name, i) => ({ n: first === undefined ? undefined : first + i, where: DIRS[i], mantra: `ॐ ${opts.bija ? `${bija[i]} ` : ""}${name} नमः` })),
  };
}
function weaponRound(first: number | undefined): PujaRound {
  const w = ["वज्राय", "शक्त्यै", "दण्डाय", "खड्गाय", "पाशाय", "अङ्कुशाय", "गदायै", "त्रिशूलाय", "पद्माय", "चक्राय"];
  return {
    title: b("दिक्पालका आयुध", "The dikpalas' weapons"),
    place: b("भूपुरमा, दिक्पालकै छेउमा", "In the bhupura, beside each dikpala"),
    items: w.map((name, i) => ({ n: first === undefined ? undefined : first + i, where: DIRS[i], mantra: `ॐ ${name} नमः` })),
  };
}
const LAKSHMI_PEETHA: PujaRound = {
  title: b("पीठ पूजा", "Peetha puja"),
  place: b("बिन्दु वरिपरि, पूर्वबाट; ऋद्धि बीचमा", "Round the bindu from the East; Riddhi in the middle"),
  note: b("सुरुमा: «ॐ मण्डूकादिपरतत्त्वान्तपीठदेवताभ्यो नमः»", "First: «ॐ मण्डूकादिपरतत्त्वान्तपीठदेवताभ्यो नमः»"),
  items: ["विभूत्यै", "उन्मन्यै", "कान्त्यै", "सृष्ट्यै", "कीर्त्यै", "सन्नत्यै", "पुष्ट्यै", "उत्कृष्ट्यै", "ऋद्ध्यै"].map((s) => ({ mantra: `ॐ ${s} नमः` })),
};
/** The Matrikas' names in the dative, as a «… नमः» mantra needs them. */
const MATRIKA_DATIVE: Record<string, string> = {
  "ब्राह्मी": "ब्राह्म्यै", "माहेश्वरी": "माहेश्वर्यै", "कौमारी": "कौमार्यै", "वैष्णवी": "वैष्णव्यै",
  "वाराही": "वाराह्यै", "इन्द्राणी": "इन्द्राण्यै", "चामुण्डा": "चामुण्डायै", "महालक्ष्मी": "महालक्ष्म्यै",
};
const TARPANA = "श्रीपादुकां पूजयामि तर्पयामि नमः";

const MEANING_FRAME: Bi[] = [
  b(
    "यन्त्र देवताको बसोबास हो। बीचको बिन्दु वा मन्त्र देवता आफैँ हुन्, त्यसैले मूल मन्त्र वा बीज बीचमा लेखिन्छ।",
    "A yantra is the deity's dwelling. The bindu or mantra at the centre is the deity herself, so the root mantra or bija is written there.",
  ),
  b(
    "बाहिरतिरका घेरा (आवरण) देवताका परिवार हुन्: षट्कोणमा मन्त्रका छ अङ्ग (हृदय, शिर, शिखा, कवच, नेत्र, अस्त्र), पत्रमा सेवक देवता, भूपुरमा दश दिशाका रक्षक दिक्पाल र तिनका आयुध।",
    "The rings round it (avaranas) are the deity's retinue: the six limbs of the mantra (heart, head, tuft, armour, eyes, weapon) in the shatkona, attendant deities in the petals, and in the bhupura the ten guardians of the directions with their weapons.",
  ),
  b(
    "अङ्कहरू पूजाको क्रम हुन्: कुन देवतालाई कति औँ पटक पुज्ने भनेर लेखिएका। पूजा गर्दा अङ्कको क्रममै तलको सूचीका मन्त्र भन्दै पुजिन्छ। यी अङ्क अभ्यासका लागि हुन्, यन्त्रमा नलेखे पनि हुन्छ।",
    "The numbers are the order of worship: which deity is worshipped at which turn. In the puja each one is worshipped in that order with the mantra listed below. The numbers are for study and may be left off the yantra.",
  ),
];

const avaranaSteps = (japa: Bi, asana?: string): Bi[] => [
  b("शुभ दिन रोज्नुहोस्। नुहाएर, सफा आसनमा पूर्वतर्फ फर्केर बस्नुहोस् र यन्त्रको माथिल्लो (पूर्व) भाग पूर्वतर्फ पारेर राख्नुहोस्।", "Choose an auspicious day. Bathe, sit on a clean seat facing east, and set the yantra with its top (East) toward the east."),
  japa,
  b(`मुख्य देवतालाई आह्वान गरेर आसन र फूल चढाउनुहोस्${asana ? ` («${asana}»)` : ""}।`, `Invoke the main deity and offer a seat and a flower${asana ? ` («${asana}»)` : ""}.`),
  b("पीठ पूजा: तलका पीठ शक्तिलाई क्रमैसँग पुज्नुहोस्।", "Peetha puja: worship the peetha shaktis below in order."),
  b("हरेक आवरणमा अङ्कको क्रममा तलका मन्त्र पूरै (तर्पणसहित) भन्दै अक्षता, फूल, धूप, दीप र गन्ध चढाउनुहोस् र तर्पण गर्नुहोस्।", "In each avarana, in the order of the numbers, say each mantra below in full (with its tarpana), offering akshata, flowers, incense, lamp and sandal paste, and do tarpana."),
  b("हरेक आवरण सकिएपछि त्यसको अन्त्यमा दिइएको पुष्पाञ्जलि मन्त्र भन्दै पुष्पाञ्जलि दिनुहोस्।", "After each avarana, offer a handful of flowers with the pushpanjali mantra given at its end."),
  b("सबै आवरण सकेर मूल मन्त्र जपेर पूजा समाप्त गर्नुहोस्।", "When every avarana is done, chant the root mantra and close the puja."),
];

// ── Yantras with Drik's numbered lists ───────────────────────────────────────

const KAMALA: YantraPuja = {
  meaning: [
    b("बीचको «श्रीं» कमला (लक्ष्मी) को एकाक्षरी बीज हो: कमला यही अक्षरमा बस्छिन्।", "The «श्रीं» in the centre is Kamala's (Lakshmi's) one-syllable bija: she dwells in that sound."),
    ...MEANING_FRAME,
  ],
  steps: avaranaSteps(b("पूजाअघि «श्रीं» बीजको बाह्र लाख जप (पुरश्चरण) गर्ने विधान छ; हरेक आहुतिसँग होम पनि गर्न सकिन्छ।", "Before the puja the rule is twelve lakh repetitions of «श्रीं» (purashcharana); a homa with each offering may be added."), "ॐ कमलासनाय नमः"),
  rounds: [
    LAKSHMI_PEETHA,
    {
      title: b("पहिलो आवरण: षट्कोण", "First avarana: the shatkona"),
      place: b("षट्कोणका कुनामा (अङ्क १–६)", "In the shatkona's points (numbers 1–6)"),
      note: b("«श्रीं» का छ रूपले मन्त्रका छ अङ्ग पुजिन्छन्।", "Six forms of «श्रीं» worship the mantra's six limbs."),
      items: [
        { n: 1, where: SE, mantra: "ॐ श्रां हृदयाय नमः" },
        { n: 2, where: SW, mantra: "ॐ श्रीं शिरसे स्वाहा" },
        { n: 3, where: NW, mantra: "ॐ श्रूं शिखायै वषट्" },
        { n: 4, where: NE, mantra: "ॐ श्रैं कवचाय हुम्" },
        { n: 5, where: b("अगाडि", "In front"), mantra: "ॐ श्रौं नेत्रत्रयाय वौषट्" },
        { n: 6, where: W, mantra: "ॐ श्रः अस्त्राय फट्" },
      ],
    },
    {
      title: b("दोस्रो आवरण: अष्टदलको भित्री भाग", "Second avarana: inside the eight petals"),
      place: b("पत्रको भित्री अङ्क ७–१४; अन्तिम दुई देवीका दायाँ-बायाँ", "The petals' inner numbers 7–14; the last two at the goddess's right and left"),
      note: b("विष्णुका चार व्यूह र चार सेवक, अनि लक्ष्मीका दुई निधि।", "Vishnu's four vyuhas and four attendants, then Lakshmi's two treasures."),
      items: [
        { n: 7, where: DIRS[0], mantra: "ॐ वासुदेवाय नमः" },
        { n: 8, where: DIRS[2], mantra: "ॐ सङ्कर्षणाय नमः" },
        { n: 9, where: DIRS[4], mantra: "ॐ प्रद्युम्नाय नमः" },
        { n: 10, where: DIRS[6], mantra: "ॐ अनिरुद्धाय नमः" },
        { n: 11, where: SE, mantra: "ॐ दमकाय नमः" },
        { n: 12, where: SW, mantra: "ॐ सलिलाय नमः" },
        { n: 13, where: NW, mantra: "ॐ गुग्गुलाय नमः" },
        { n: 14, where: NE, mantra: "ॐ कुरुण्टकाय नमः" },
        { where: b("देवीको दायाँ", "Goddess's right"), mantra: "ॐ शङ्खनिधये नमः । ॐ वसुधायै नमः" },
        { where: b("देवीको बायाँ", "Goddess's left"), mantra: "ॐ पद्मनिधये नमः । ॐ वसुमत्यै नमः" },
      ],
    },
    {
      title: b("तेस्रो आवरण: अष्टदलको टुप्पो", "Third avarana: the petal tips"),
      place: b("पत्रको बाहिरी अङ्क १५–२२, पूर्वबाट", "The petals' outer numbers 15–22, from the East"),
      items: ["बालाक्यै", "विमलायै", "कमलायै", "वनमालिकायै", "विभीषिकायै", "मालिकायै", "शाङ्कर्यै", "वसुमालिकायै"].map((s, i) => ({ n: 15 + i, mantra: `ॐ ${s} नमः` })),
    },
    dikpalaRound(23, { bija: true }),
    weaponRound(33),
  ],
};

const VAKRATUNDA: YantraPuja = {
  meaning: [
    b("बीचको «ॐ वक्रतुण्डाय हुम्» वक्रतुण्ड गणेशको षडक्षर मूल मन्त्र हो, र यसका छ अक्षर (वं क्रं तुं डं यं हुं) षट्कोणका छ अङ्ग बन्छन्।", "The «ॐ वक्रतुण्डाय हुम्» in the centre is Vakratunda Ganesha's six-syllable root mantra; its six syllables (वं क्रं तुं डं यं हुं) become the shatkona's six limbs."),
    ...MEANING_FRAME,
  ],
  steps: [
    b("गणेशको मूर्तिलाई स्नान गराई वस्त्र लगाएर यन्त्रको बीचमा राख्नुहोस्।", "Bathe and dress the Ganesha idol and place it at the centre of the yantra."),
    ...avaranaSteps(b("पूजाअघि मूल मन्त्रको छ लाख जप गर्ने विधान छ; होम पनि गर्न सकिन्छ।", "Before the puja the rule is six lakh repetitions of the root mantra; a homa may be added.")).slice(0, 2),
    b("हातमा फूल लिएर परिवार पूजाको अनुमति माग्नुहोस्: «ॐ सच्चिन्मयः परो देवः परामृतरसप्रियः। अनुज्ञां देहि गणप परिवारार्चनाय मे॥»", "With flowers in hand ask leave to worship the retinue: «ॐ सच्चिन्मयः परो देवः परामृतरसप्रियः। अनुज्ञां देहि गणप परिवारार्चनाय मे॥»"),
    ...avaranaSteps(b("", "")).slice(3),
  ],
  rounds: [
    {
      title: b("पीठ पूजा", "Peetha puja"),
      place: b("बिन्दु वरिपरि, पूर्वबाट; विघ्ननाशिनी बीचमा", "Round the bindu from the East; Vighnanashini in the middle"),
      items: ["तीव्रायै", "ज्वालिन्यै", "नन्दायै", "भोगदायै", "कामरूपिण्यै", "उग्रायै", "तेजोवत्यै", "सत्यायै", "विघ्ननाशिन्यै"].map((s, i) => ({ where: i < 8 ? DIRS[i] : b("बीचमा", "Centre"), mantra: `ॐ ${s} नमः` })),
    },
    {
      title: b("पहिलो आवरण: षट्कोण", "First avarana: the shatkona"),
      place: b("षट्कोणका कुनामा (अङ्क १–६)", "In the shatkona's points (numbers 1–6)"),
      items: [
        { n: 1, where: SE, mantra: "ॐ वं नमः हृदयाय नमः" },
        { n: 2, where: SW, mantra: "ॐ क्रं नमः शिरसे स्वाहा" },
        { n: 3, where: NW, mantra: "ॐ तुं नमः शिखायै वषट्" },
        { n: 4, where: NE, mantra: "ॐ डं नमः कवचाय हुम्" },
        { n: 5, where: b("बीच अगाडि", "Middle front"), mantra: "ॐ यं नमः नेत्रत्रयाय वौषट्" },
        { n: 6, where: b("चारै दिशा", "All directions"), mantra: "ॐ हुं नमः अस्त्राय फट्" },
      ],
    },
    {
      title: b("दोस्रो आवरण: अष्टदलको भित्री भाग", "Second avarana: inside the eight petals"),
      place: b("पत्रको भित्री अङ्क ७–१४", "The petals' inner numbers 7–14"),
      note: b("गणेशका आठ शक्ति।", "Ganesha's eight shaktis."),
      items: ["विद्यायै", "विधात्र्यै", "भोगदायै", "विघ्नघातिन्यै", "निधिप्रदायै", "पापघ्न्यै", "पुण्यायै", "शशिप्रभायै"].map((s, i) => ({ n: 7 + i, mantra: `ॐ ${s} नमः` })),
    },
    {
      title: b("तेस्रो आवरण: अष्टदलको टुप्पो", "Third avarana: the petal tips"),
      place: b("पत्रको बाहिरी अङ्क १५–२२", "The petals' outer numbers 15–22"),
      note: b("गणेशका आठ नाम।", "Ganesha's eight names."),
      items: ["वक्रतुण्डाय", "एकदंष्ट्राय", "महोदराय", "हस्तिमुखाय", "लम्बोदराय", "विकटाय", "विघ्नराजाय", "धूम्रवर्णाय"].map((s, i) => ({ n: 15 + i, mantra: `ॐ ${s} नमः` })),
    },
    dikpalaRound(23, { north: "सोमाय" }),
    weaponRound(33),
  ],
};

const SUKTA_8 = ["हिरण्यवर्णां हरिणीं सुवर्णरजतस्रजाम्", "चन्द्रां हिरण्मयीं लक्ष्मीं जातवेदो म आवह", "तां म आवह जातवेदो लक्ष्मीमनपगामिनीम्", "यस्यां हिरण्यं विन्देयं गामश्वं पुरुषानहम्", "अश्वपूर्वां रथमध्यां हस्तिनादप्रबोधिनीम्", "श्रियं देवीमुपह्वये श्रीर्मा देवी जुषताम्", "कांसोस्मितां हिरण्यप्राकारामार्द्रां ज्वलन्तीं तृप्तां तर्पयन्तीम्", "पद्मेस्थितां पद्मवर्णां तामिहोपह्वये श्रियम्"];
const SUKTA_12 = ["चन्द्रां प्रभासां यशसा ज्वलन्तीं श्रियं लोके देवजुष्टामुदाराम्", "तां पद्मनेमिं शरणं प्रपद्ये अलक्ष्मीर्मे नश्यतां त्वां वृणोमि", "आदित्यवर्णे तपसोऽधिजातो वनस्पतिस्तव वृक्षोऽथ बिल्वः", "तस्य फलानि तपसा नुदन्तु मायान्तरायाश्च बाह्या अलक्ष्मीः", "उपैतु मां देवसखः कीर्तिश्च मणिना सह", "प्रादुर्भूतोऽस्मि राष्ट्रेऽस्मिन् कीर्तिमृद्धिं ददातु मे", "क्षुत्पिपासामलां ज्येष्ठामलक्ष्मीं नाशयाम्यहम्", "अभूतिमसमृद्धिं च सर्वां निर्णुद मे गृहात्", "गन्धद्वारां दुराधर्षां नित्यपुष्टां करीषिणीम्", "ईश्वरीं सर्वभूतानां तामिहोपह्वये श्रियम्", "मनसः काममाकूतिं वाचः सत्यमशीमहि", "पशूनां रूपमन्नस्य मयि श्रीः श्रयतां यशः"];
const SUKTA_16 = ["श्रीं ह्रीं श्रीं कमले नमः", "कमलालये प्रसीद नमः", "प्रसीद श्रीं ह्रीं श्रीं नमः", "महालक्ष्म्यै नमः", "कर्दमेन प्रजाभूता मयि सम्भव कर्दम", "श्रियं वासय मे कुले मातरं पद्ममालिनीम्", "आपः सृजन्तु स्निग्धानि चिक्लीत वस मे गृहे", "नि च देवीं मातरं श्रियं वासय मे कुले", "आर्द्रां पुष्करिणीं यष्टिं सुवर्णां हेममालिनीम्", "चन्द्रां हिरण्मयीं लक्ष्मीं जातवेदो म आवह", "आर्द्रां पुष्करिणीं पुष्टिं पिङ्गलां पद्ममालिनीम्", "सूर्यां हिरण्मयीं लक्ष्मीं जातवेदो म आवह", "तां म आवह जातवेदो लक्ष्मीमनपगामिनीम्", "यस्यां हिरण्यं प्रभूतं गावो दास्योऽश्वान् विन्देयं पुरुषानहम्", "यः शुचिः प्रयतो भूत्वा जुहुयादाज्यमन्वहम्", "श्रियः पञ्चदशर्चं च श्रीकामः सततं जपेत्"];
const MATRIKA = "अं आं इं ईं उं ऊं ऋं ॠं ऌं ॡं एं ऐं ओं औं अं अः कं खं गं घं ङं चं छं जं झं ञं टं ठं डं ढं णं तं थं दं धं नं पं फं बं भं मं यं रं लं वं शं षं सं हं ळं क्षं";

const SHRI_SUKTA: YantraPuja = {
  meaning: [
    b("यो यन्त्रको बीज छैन: ऋग्वेदको श्रीसूक्त नै यसको मन्त्र हो। ८, १२ र १६ पत्रमा श्रीसूक्तका पदले लक्ष्मीलाई पुजिन्छ, वीथिकामा फलश्रुति र मातृका (सबै वर्ण)।", "This yantra has no bija: the Rig Vedic Shri Sukta is its mantra. Lakshmi is worshipped in the 8, 12 and 16 petals with lines of the Shri Sukta, in the vithikas with its closing verse and the matrika (every letter)."),
    ...MEANING_FRAME.slice(1),
  ],
  steps: avaranaSteps(b("पूजाअघि श्रीसूक्तको पाठ गर्नुहोस्।", "Recite the Shri Sukta before the puja."), "ॐ कमलासनाय नमः"),
  rounds: [
    LAKSHMI_PEETHA,
    {
      title: b("पहिलो आवरण: षट्कोण", "First avarana: the shatkona"),
      place: b("षट्कोणका छ कुना", "The shatkona's six points"),
      items: ["हिरण्यायै हृदयाय नमः", "चन्द्रायै शिरसे स्वाहा", "रजतस्रजायै शिखायै वषट्", "हिरण्यस्रजायै कवचाय हुम्", "हिरण्यायै नेत्रत्रयाय वौषट्", "हिरण्यवर्णायै अस्त्राय फट्"].map((m) => ({ mantra: `ॐ ${m}` })),
    },
    { title: b("दोस्रो आवरण: अष्टदल", "Second avarana: eight petals"), place: b("आठ पत्रमा", "In the eight petals"), note: b("हरेक पदपछि «श्रीमहालक्ष्मी श्रीपादुकां पूजयामि तर्पयामि नमः»", "After each line «श्रीमहालक्ष्मी श्रीपादुकां पूजयामि तर्पयामि नमः»"), items: SUKTA_8.map((mantra) => ({ mantra })) },
    { title: b("तेस्रो आवरण: द्वादशदल", "Third avarana: twelve petals"), place: b("बाह्र पत्रमा", "In the twelve petals"), items: SUKTA_12.map((mantra) => ({ mantra })) },
    { title: b("चौथो आवरण: षोडशदल", "Fourth avarana: sixteen petals"), place: b("सोह्र पत्रमा", "In the sixteen petals"), items: SUKTA_16.map((mantra) => ({ mantra })) },
    { title: b("पाँचौँ आवरण: पहिलो वीथिका", "Fifth avarana: first vithika"), place: b("भित्री पट्टीमा", "In the inner band"), items: [{ mantra: "यः शुचिः प्रयतो भूत्वा जुहुयादाज्यमन्वहम्। श्रियः पञ्चदशर्चं च श्रीकामः सततं जपेत्॥" }] },
    { title: b("छैटौँ आवरण: दोस्रो वीथिका", "Sixth avarana: second vithika"), place: b("बाहिरी पट्टीमा", "In the outer band"), items: [{ mantra: `${MATRIKA} मातृकारूपायै श्रीमहालक्ष्म्यै नमः` }] },
    {
      title: b("सातौँ आवरण", "Seventh avarana"),
      place: b("षोडशदल र भूपुरबीच", "Between the sixteen petals and the bhupura"),
      items: ["पद्मायै", "पद्मवर्णायै", "पद्मस्थायै", "आर्द्रायै", "तर्पयन्त्यै", "तृप्तायै", "ज्वलन्त्यै", "स्वर्णप्राकारायै"].map((s) => ({ mantra: `ॐ ${s} नमः` })),
    },
    { ...dikpalaRound(undefined), title: b("आठौँ आवरण: भूपुरमा दिक्पाल", "Eighth avarana: dikpalas in the bhupura") },
    { ...weaponRound(undefined), title: b("नवौँ आवरण: दिक्पालका आयुध", "Ninth avarana: the dikpalas' weapons") },
  ],
};

const MAHALAKSHMI: YantraPuja = {
  meaning: [
    b("यन्त्रमा लेखिएका शब्द नै पूजाका मन्त्र हुन्: षट्कोणमा मूल मन्त्रका पाँच अङ्ग, आठ पत्रको भित्र, बीच र टुप्पामा विष्णुका रूप, शक्ति र सेवक, भूपुरमा दिक्पाल र आयुध। अङ्क १–४९ पूजाको क्रम हुन्।", "The words written on the yantra are the puja's mantras: the root mantra's five limbs in the shatkona, Vishnu\'s forms, the shaktis and the attendants inside, in the middle and at the tips of the eight petals, the dikpalas and weapons in the bhupura. The numbers 1–49 are the order of worship."),
    ...MEANING_FRAME.slice(0, 2),
  ],
  steps: avaranaSteps(b("पूजाअघि मूल मन्त्रको एक लाख जप गर्ने विधान छ; होम पनि गर्न सकिन्छ।", "Before the puja the rule is one lakh repetitions of the root mantra; a homa may be added."), "ॐ कमलासनाय नमः"),
  rounds: [
    LAKSHMI_PEETHA,
    {
      title: b("पहिलो आवरण: षट्कोण", "First avarana: the shatkona"),
      place: b("षट्कोणका कुनामा", "In the shatkona's points"),
      items: [
        { where: SE, mantra: "ॐ श्रीं ह्रीं श्रीं कमले श्रीं ह्रीं श्रीं हृदयाय नमः" },
        { where: SW, mantra: "ॐ श्रीं ह्रीं श्रीं कमलालये श्रीं ह्रीं श्रीं शिरसे स्वाहा" },
        { where: NW, mantra: "ॐ श्रीं ह्रीं श्रीं प्रसीद श्रीं ह्रीं श्रीं शिखायै वषट्" },
        { where: NE, mantra: "ॐ श्रीं ह्रीं श्रीं प्रसीद श्रीं ह्रीं श्रीं कवचाय हुम्" },
        { where: b("देवीको पश्चिम (माथिको कुना)", "West of the Devi (the top point)"), mantra: "ॐ श्रीं ह्रीं श्रीं महालक्ष्म्यै नमः, श्रीं ह्रीं श्रीं अस्त्राय फट्" },
      ],
    },
    { title: b("दोस्रो आवरण: अष्टदलको भित्री भाग", "Second avarana: inside the eight petals"), place: b("पत्रको भित्री भागमा, पूर्वबाट दक्षिणावर्त (६–१३)", "Inside the petals, clockwise from the East (6–13)"), items: ["श्रीधराय", "हृषीकेशाय", "वैकुण्ठाय", "विश्वरूपाय", "वासुदेवाय", "सङ्कर्षणाय", "प्रद्युम्नाय", "अनिरुद्धाय"].map((s) => ({ mantra: `ॐ ${s} नमः` })) },
    { title: b("तेस्रो आवरण: अष्टदलको बीच", "Third avarana: the middle of the petals"), place: b("पत्रको बीचमा, पूर्वबाट दक्षिणावर्त (१४–२१)", "In the middle of the petals, clockwise from the East (14–21)"), items: ["भारत्यै", "पार्वत्यै", "चान्द्र्यै", "शच्यै", "दमकायै", "सलिलाय", "गुग्गुलवे", "कुरुण्टकाय"].map((s) => ({ mantra: `ॐ ${s} नमः` })) },
    { title: b("चौथो आवरण: अष्टदलको टुप्पो", "Fourth avarana: the petal tips"), place: b("पत्रका टुप्पामा, पूर्वबाट दक्षिणावर्त (२२–२९)", "At the petal tips, clockwise from the East (22–29)"), items: ["अनुरागाय", "संवादाय", "विजयाय", "वल्लभाय", "मदाय", "हर्षाय", "बलाय", "तेजसे"].map((s) => ({ mantra: `ॐ ${s} महालक्ष्मीवनाय नमः` })) },
    { ...dikpalaRound(undefined), title: b("पाँचौँ आवरण: भूपुरमा दिक्पाल", "Fifth avarana: dikpalas in the bhupura") },
    { ...weaponRound(undefined), title: b("छैटौँ आवरण: दिक्पालका आयुध", "Sixth avarana: the dikpalas' weapons") },
  ],
};

// ── Yantras with no published avarana list ─────────────────────────────────────

const simpleSteps = (mantra: string, japa: string, day: Bi): Bi[] => [
  b(`शुभ दिन (${day.ne}) नुहाएर, पूर्वतर्फ फर्केर बस्नुहोस् र यन्त्रको माथिल्लो भाग पूर्वतर्फ पारेर राख्नुहोस्।`, `On an auspicious day (${day.en}) bathe, sit facing east and set the yantra with its top toward the east.`),
  b("गङ्गाजल छर्केर यन्त्र शुद्ध गर्नुहोस्; चन्दन, अक्षता र फूल चढाउनुहोस्, धूप र दीप बाल्नुहोस्।", "Sprinkle Ganga water to purify the yantra; offer sandal paste, akshata and flowers, and light incense and a lamp."),
  b(`बीचको मन्त्र «${mantra}» ${japa} पटक जप्नुहोस्।`, `Chant the centre mantra «${mantra}» ${japa} times.`),
  b("भूपुरका दश दिक्पाललाई क्रमैसँग नमस्कार गरेर (तलको सूची) आरती गर्नुहोस्।", "Bow to the bhupura's ten dikpalas in order (list below) and do aarti."),
];

const pictureOnly = (mantra: string, _nums: string, day: Bi, dikFirst?: number, meaning: Bi[] = []): YantraPuja => ({
  meaning: [...meaning, ...MEANING_FRAME],
  steps: simpleSteps(mantra, "१०८", day),
  rounds: [dikpalaRound(dikFirst), weaponRound(dikFirst === undefined ? undefined : dikFirst + 10)],
});

const NUMBER_SQUARE_MEANING = (sum: string): Bi[] => [
  b(`यो अङ्क यन्त्र (मायावी वर्ग) हो: जुनसुकै हरफ, स्तम्भ वा विकर्ण जोडे पनि ${sum} आउँछ। यस्तो सन्तुलन नै यसको शक्ति मानिन्छ।`, `This is a number yantra (a magic square): any row, column or diagonal adds up to ${sum}. That balance is taken as its power.`),
];
const numberSquareSteps = (mantra: string, day: Bi): Bi[] => [
  b(`शुभ दिन (${day.ne}) नुहाएर यन्त्रलाई गङ्गाजल छर्केर शुद्ध गर्नुहोस्।`, `On an auspicious day (${day.en}) bathe and purify the yantra with a sprinkle of Ganga water.`),
  b("पूजास्थल, तिजोरी वा पसलको गल्लामा राख्नुहोस्; चन्दन, अक्षता, फूल, धूप र दीप चढाउनुहोस्।", "Place it in the shrine, the safe or the shop's cash box; offer sandal paste, akshata, flowers, incense and a lamp."),
  b(`«${mantra}» १०८ पटक जप्नुहोस्; त्यसपछि हरेक दिन धूप-दीप देखाउनुहोस्।`, `Chant «${mantra}» 108 times; after that, show incense and a lamp every day.`),
];

const DIWALI = b("दीपावली, धनतेरस वा शुक्रबार", "Diwali, Dhanteras or a Friday");

// ── Dasha Mahavidya ──────────────────────────────────────────────────────────

const BIJA_MEANING: Record<string, Bi> = {
  "क्रीं": b("«क्रीं» कालीको बीज", "«क्रीं» is Kali's bija"),
  "हूँ": b("«हूँ/हुं» रक्षा र क्रोधको (कूर्च) बीज", "«हूँ/हुं» is the kurcha bija of protection and wrath"),
  "ह्रीं": b("«ह्रीं» भुवनेश्वरी वा मायाको बीज", "«ह्रीं» is the bija of Bhuvaneshvari, of maya"),
  "स्त्रीं": b("«स्त्रीं» ताराको (वधू) बीज", "«स्त्रीं» is Tara's (vadhu) bija"),
  "ऐं": b("«ऐं» सरस्वतीको (वाक्) बीज", "«ऐं» is Saraswati's bija, the bija of speech"),
  "श्रीं": b("«श्रीं» लक्ष्मीको बीज", "«श्रीं» is Lakshmi's bija"),
  "क्लीं": b("«क्लीं» कामको (आकर्षणको) बीज", "«क्लीं» is the kama bija, of attraction"),
  "ह्लीं": b("«ह्लीं» बगलामुखीको स्तम्भन बीज", "«ह्लीं» is Bagalamukhi's bija of stilling"),
  "धूं": b("«धूं» धूमावतीको बीज", "«धूं» is Dhumavati's bija"),
  "फट्": b("«फट्» अस्त्र बीज, बाधा काट्ने", "«फट्» is the weapon bija that cuts obstacles"),
};
const MAHAVIDYA_PARTS: Bi = b(
  "बिन्दु देवी आफैँ हुन्। उल्टो त्रिकोण शक्ति (सृष्टिको योनि), षट्कोण शिव र शक्तिको मिलन, वृत्त देवीको क्षेत्रको सीमा, पत्र उनका आवरण शक्ति, र भूपुर दश दिक्पालले रक्षा गरिएको चार ढोकाको घेरा।",
  "The bindu is the goddess herself. A downward triangle is Shakti, the womb of creation; a shatkona is the union of Shiva and Shakti; the circle bounds her sphere; the petals are her attendant powers; and the bhupura is the four-gated enclosure guarded by the ten dikpalas.",
);
const DIKSHA: Bi = b(
  "दशमहाविद्याको साधना परम्परामा गुरुबाट दीक्षा लिएर मात्र गरिन्छ। दीक्षा नभए यन्त्रको दर्शन, धूप-दीप र मूल मन्त्रको श्रद्धापूर्वक जप गर्नुहोस्।",
  "By tradition a Dasha Mahavidya sadhana is done only after initiation (diksha) from a guru. Without diksha, keep to darshan of the yantra, incense and lamp, and devout japa of the root mantra.",
);

function mahavidyaPuja(mantra: string, day: Bi, partsNote: Bi, japa = "१०८"): YantraPuja {
  const bijas = Object.keys(BIJA_MEANING).filter((k) => mantra.includes(k) || (k === "हूँ" && mantra.includes("हुं")));
  return {
    meaning: [
      partsNote,
      MAHAVIDYA_PARTS,
      ...(bijas.length ? [b(`मूल मन्त्रका बीज: ${bijas.map((k) => BIJA_MEANING[k]!.ne).join("; ")}।`, `The bijas in the root mantra: ${bijas.map((k) => BIJA_MEANING[k]!.en).join("; ")}.`)] : []),
    ],
    steps: [DIKSHA, ...simpleSteps(mantra, japa, day)],
    rounds: [dikpalaRound(undefined), weaponRound(undefined)],
  };
}

const SHODASHI_PUJA = (): YantraPuja =>
  mahavidyaPuja("ॐ ऐं ह्रीं श्रीं त्रिपुरसुन्दर्यै नमः", b("षोडशी जयन्ती (माघ पूर्णिमा)", "Shodashi Jayanti (Magha Purnima)"), b("षोडशी (त्रिपुरसुन्दरी, ललिता) को यन्त्र श्रीचक्र हो: नौ त्रिकोणले बनेका ४३ त्रिकोण, आठ र सोह्र पत्र र भूपुर। बीचको बिन्दुमा देवी स्वयं।", "The yantra of Shodashi (Tripurasundari, Lalita) is the Shri Chakra: 43 triangles made by nine, eight and sixteen petals and the bhupura. The goddess herself is in the central bindu."));

const SARASWATI: YantraPuja = {
  meaning: [
    b("बीचको «वद वद वाग्वादिनी स्वाहा» सरस्वतीको दशाक्षर मन्त्र हो: «बोल, बोल, हे वाणीकी देवी»। वाणी र विद्याकी देवी उल्टो त्रिकोण (शक्ति) भित्र बस्छिन्।", "The «वद वद वाग्वादिनी स्वाहा» in the centre is Saraswati's ten-syllable mantra: «speak, speak, O goddess of speech». The goddess of speech and learning sits in the downward triangle, Shakti."),
    b("षट्कोणका कुनामा मन्त्रका छ अङ्ग (१–६), पत्रमा अष्टमातृका (७–१४): ब्राह्मी, माहेश्वरी, कौमारी, वैष्णवी, वाराही, इन्द्राणी, चामुण्डा र महालक्ष्मी — देवताका शक्ति जो देवीका परिवार हुन्। भूपुरमा बीजसहित दिक्पाल (१५–२४) र आयुध (२५–३४)।", "The shatkona's points hold the mantra's six limbs (1–6), the petals the eight Matrikas (7–14): Brahmi, Maheshvari, Kaumari, Vaishnavi, Varahi, Indrani, Chamunda and Mahalakshmi, the gods' shaktis who form the goddess's retinue. The bhupura holds the dikpalas (15–24) and their weapons (25–34), each with his bija."),
    MEANING_FRAME[2]!,
  ],
  steps: [
    ...avaranaSteps(b("वसन्त पञ्चमीमा वा शुभ दिन «ॐ ऐं सरस्वत्यै नमः» को जप गरेर पूजा सुरु गर्नुहोस्।", "On Vasant Panchami or another auspicious day, begin with japa of «ॐ ऐं सरस्वत्यै नमः».")).filter((_, i) => i !== 3),
  ],
  rounds: [
    {
      title: b("पहिलो आवरण: षट्कोण", "First avarana: the shatkona"),
      place: b("षट्कोणका कुनामा (अङ्क १–६)", "In the shatkona's points (numbers 1–6)"),
      items: [...SARASWATI_ANGAS].sort((x, y) => x.n - y.n).map((a) => ({ n: a.n, mantra: `ॐ ${a.lines.join(" ")}` })),
    },
    {
      title: b("दोस्रो आवरण: अष्टमातृका", "Second avarana: the eight Matrikas"),
      place: b("आठ पत्रमा (अङ्क ७–१४)", "In the eight petals (numbers 7–14)"),
      items: [...SARASWATI_PETALS].sort((x, y) => x.n - y.n).map((p) => ({ n: p.n, mantra: `ॐ ${MATRIKA_DATIVE[p.name] ?? p.name} नमः` })),
    },
    { ...dikpalaRound(15), items: SARASWATI_DIKPALAS.map(([d], i) => ({ n: 15 + i, where: DIRS[i], mantra: `ॐ ${d}` })) },
    { ...weaponRound(25), items: SARASWATI_DIKPALAS.map(([, w], i) => ({ n: 25 + i, where: DIRS[i], mantra: `ॐ ${w}` })) },
  ],
};

// ── Tarpana and pushpanjali ──────────────────────────────────────────────────

const ORDINALS = ["प्रथम", "द्वितीय", "तृतीय", "चतुर्थ", "पञ्चम", "षष्ठ", "सप्तम", "अष्टम", "नवम", "दशम"];
const ANGA_TARPANA: [string, string][] = [["हृदयाय", "हृदय"], ["शिरसे", "शिरः"], ["शिखायै", "शिखा"], ["कवचाय", "कवच"], ["नेत्रत्रयाय", "नेत्र"], ["अस्त्राय", "अस्त्र"]];
const pushpanjali = (k: number) =>
  `ॐ अभीष्टसिद्धिं मे देहि शरणागतवत्सल। भक्त्या समर्पये तुभ्यं ${ORDINALS[k]}ावरणार्चनम्॥ पूजिताः तर्पिताः सन्तु।`;

/**
 * Writes every avarana mantra out in full: each ends in its tarpana («… श्रीपादुकां पूजयामि तर्पयामि
 * नमः», with the limb's name for the six limbs and `deity` before it where the puja names her), and each
 * avarana closes with its numbered pushpanjali. The peetha puja has neither.
 */
function withTarpana(p: YantraPuja, deity = ""): YantraPuja {
  let k = 0;
  return {
    ...p,
    rounds: p.rounds.map((round) => {
      if (round.title.ne.startsWith("पीठ")) return round;
      const items = round.items.map((item) => {
        const anga = ANGA_TARPANA.find(([word]) => item.mantra.includes(word))?.[1];
        const end = /[।॥]$/.test(item.mantra) ? "" : "।";
        return { ...item, mantra: `${item.mantra}${end} ${anga ?? deity} ${TARPANA}॥`.replace(/  +/g, " ") };
      });
      // the "say this after each line" note is now written into every line
      const { note, ...rest } = round;
      const keepNote = note && !(deity && note.ne.includes(TARPANA));
      return { ...rest, ...(keepNote ? { note } : {}), items, pushpanjali: pushpanjali(k++) };
    }),
  };
}

/** Numbers each avarana's items from the given first numbers (the peetha puja stays unnumbered). */
function numbered(p: YantraPuja, firsts: number[]): YantraPuja {
  let k = 0;
  return { ...p, rounds: p.rounds.map((r) => (r.title.ne.startsWith("पीठ") ? r : ((first) => ({ ...r, items: r.items.map((it, i) => ({ ...it, n: first + i })) }))(firsts[k++]!))) };
}

export const YANTRA_PUJA: Record<string, YantraPuja> = {
  ...Object.fromEntries(BUNCE_YANTRAS.map((y) => [y.id, y.puja])),
  sarasvati: withTarpana(SARASWATI),
  "shri-lakshmi": {
    ...pictureOnly("ॐ नमः कमलवासिन्यै स्वाहा", "६–१३", DIWALI, undefined, [
      b("बीचको «नमः कमलवासिन्यै स्वाहा» कमलमा बस्ने लक्ष्मीलाई नमस्कार हो; कुनाका बीज (ॐ, चं, पं, हैं, ह्रीं) र चार कुनाको «श्री» लक्ष्मीकै नाम।", "The «नमः कमलवासिन्यै स्वाहा» in the centre bows to Lakshmi who dwells in the lotus; the bijas in the points (ॐ, चं, पं, हैं, ह्रीं) and the «श्री» in the four corners are hers."),
    ]),
  },
  kali: mahavidyaPuja("ॐ क्रीं क्रीं क्रीं हूँ हूँ ह्रीं ह्रीं दक्षिणे कालिके क्रीं क्रीं क्रीं हूँ हूँ ह्रीं ह्रीं स्वाहा", b("कार्तिक अमावस्या (काली पूजा) वा कुनै अमावस्या", "Kartika Amavasya (Kali Puja) or any Amavasya"), b("कालीको यन्त्रमा एकभित्र अर्को पाँच उल्टा त्रिकोणको बीचमा बिन्दु छ, वरिपरि तीन वृत्त र आठ पत्र।", "Kali's yantra has a bindu in five nested downward triangles, with three circles and eight petals round them.")),
  tara: mahavidyaPuja("ॐ ह्रीं स्त्रीं हुं फट्", b("तारा जयन्ती (चैत्र शुक्ल नवमी)", "Tara Jayanti (Chaitra Shukla Navami)"), b("ताराको यन्त्रमा वृत्तभित्र एउटै ठूलो उल्टो त्रिकोण छ: तारा तार्ने (पार लगाउने) शक्ति।", "Tara's yantra holds one large downward triangle in a circle: Tara is the power that carries across.")),
  bhuvaneshvari: mahavidyaPuja("ॐ ऐं ह्रीं श्रीं नमः", b("भुवनेश्वरी जयन्ती (भाद्र शुक्ल द्वादशी)", "Bhuvaneshvari Jayanti (Bhadrapada Shukla Dwadashi)"), b("भुवनेश्वरी सारा भुवनकी स्वामिनी हुन्: षट्कोणभित्रको त्रिकोण उनको शक्ति, दुई घेराका पत्र उनको विस्तार।", "Bhuvaneshvari is mistress of all the worlds: the triangle in the shatkona is her power, the two rings of petals her spread.")),
  tripurabhairavi: mahavidyaPuja("ॐ ह्रीं भैरवी क्लौं ह्रीं स्वाहा", b("भैरवी जयन्ती (मार्ग पूर्णिमा)", "Bhairavi Jayanti (Margashirsha Purnima)"), b("त्रिपुरभैरवीको यन्त्रमा बिन्दु वरिपरि नौ उल्टा त्रिकोण छन्।", "Tripurabhairavi's yantra has nine downward triangles round the bindu.")),
  chhinnamasta: mahavidyaPuja("श्रीं ह्रीं क्लीं ऐं वज्रवैरोचनीयै हूं हूं फट् स्वाहा", b("छिन्नमस्ता जयन्ती (वैशाख शुक्ल चतुर्दशी)", "Chhinnamasta Jayanti (Vaishakha Shukla Chaturdashi)"), b("छिन्नमस्ताको यन्त्रमा ठूलो त्रिकोणभित्र वृत्त र सानो त्रिकोण छ।", "Chhinnamasta's yantra has a circle and a small triangle inside a large triangle.")),
  dhumavati: mahavidyaPuja("ॐ धूं धूं धूमावती देव्यै स्वाहा", b("धूमावती जयन्ती (ज्येष्ठ शुक्ल अष्टमी)", "Dhumavati Jayanti (Jyeshtha Shukla Ashtami)"), b("धूमावतीको यन्त्रमा षट्कोणको षट्भुजभित्र उल्टो त्रिकोण छ।", "Dhumavati's yantra has a downward triangle in the shatkona's hexagon.")),
  bagalamukhi: mahavidyaPuja("ॐ ह्लीं बगलामुखी देव्यै ह्लीं ॐ नमः", b("बगलामुखी जयन्ती (वैशाख शुक्ल अष्टमी)", "Bagalamukhi Jayanti (Vaishakha Shukla Ashtami)"), b("बगलामुखीको यन्त्रमा बिन्दु, त्रिकोण, षट्कोण, आठ र सोह्र पत्र छन्; बगलामुखी शत्रु र वाणीलाई स्तम्भन गर्ने देवी।", "Bagalamukhi's yantra has a bindu, triangle, shatkona, eight and sixteen petals; she is the goddess who stills enemies and speech.")),
  matangi: mahavidyaPuja("ॐ ह्रीं ऐं भगवती मतङ्गेश्वरी श्रीं स्वाहा", b("मातङ्गी जयन्ती (वैशाख शुक्ल तृतीया)", "Matangi Jayanti (Vaishakha Shukla Tritiya)"), b("मातङ्गी वाणी र कलाकी देवी हुन्; यन्त्रमा त्रिकोण, षट्कोण, आठ र सोह्र पत्र छन्।", "Matangi is the goddess of speech and the arts; her yantra has a triangle, shatkona, eight and sixteen petals.")),
  shodashi: SHODASHI_PUJA(),
  "lalita-tripurasundari": SHODASHI_PUJA(),
  "shri-chakra": SHODASHI_PUJA(),

  kamala: withTarpana(KAMALA),
  vakratunda: withTarpana(VAKRATUNDA),
  "shri-sukta": withTarpana(SHRI_SUKTA, "श्रीमहालक्ष्मी"),
  mahalakshmi: withTarpana(numbered(MAHALAKSHMI, [1, 6, 14, 22, 30, 40])),
  kubera: pictureOnly("ॐ यक्षाय कुबेराय वैश्रवणाय धनधान्याधिपतये धनधान्यसमृद्धिं मे देहि दापय स्वाहा", "१–६ (छ «सौं»)", DIWALI, 7, [
    b("षट्कोणको बीचमा र वरिपरि कुबेरको मन्त्र नै लेखिएको छ: यक्षराज कुबेरलाई धन-धान्य दिन प्रार्थना। छ कुनाका «सौं» बीज हुन्।", "Kubera's own mantra fills the shatkona and runs round it: a prayer to Kubera, king of the yakshas, for wealth and grain. The six «सौं» in the points are bijas."),
  ]),
  shiva: pictureOnly("ॐ नमः शिवाय", "१–२६", b("सोमबार, प्रदोष वा शिवरात्रि", "a Monday, Pradosha or Shivaratri"), 27, [
    b("बीचको «ॐ नमः शिवाय» पञ्चाक्षर मन्त्र हो: न, म, शि, वा, य पाँच अक्षर पाँच तत्त्व मानिन्छन्।", "The «ॐ नमः शिवाय» in the centre is the five-syllable mantra: न, म, शि, वा, य are taken as the five elements."),
  ]),
  rama: pictureOnly("ॐ रां रामाय नमः", "१–६", b("रामनवमी", "Rama Navami"), undefined, [b("बीचको «रां» रामको बीज हो, «रामाय नमः» रामलाई नमस्कार।", "The «रां» in the centre is Rama's bija; «रामाय नमः» bows to Rama.")]),
  krishna: pictureOnly("क्लीं कृष्णाय गोविन्दाय गोपीजनवल्लभाय स्वाहा", "१–६", b("जन्माष्टमी", "Janmashtami"), undefined, [b("बीचको मन्त्र कृष्णको अठार अक्षरको मन्त्र हो; «क्लीं» आकर्षणको बीज।", "The centre holds Krishna's eighteen-syllable mantra; «क्लीं» is the bija of attraction.")]),
  vishnu: pictureOnly("ॐ नमो भगवते वासुदेवाय", "१–५", b("एकादशी वा बिहीबार", "an Ekadashi or a Thursday"), undefined, [b("बीचको «ॐ नमो भगवते वासुदेवाय» विष्णुको द्वादशाक्षर मन्त्र हो।", "The «ॐ नमो भगवते वासुदेवाय» in the centre is Vishnu's twelve-syllable mantra.")]),
  hanuman: pictureOnly("ॐ हं हनुमते रुद्रात्मकाय हुं फट्", "१–१०", b("मङ्गलबार वा शनिबार", "a Tuesday or a Saturday"), undefined, [b("बीचको मन्त्रमा «हं» हनुमानको बीज र «हुं फट्» रक्षाका बीज हुन्; «रुद्रात्मक» भनेको रुद्र (शिव) कै रूप।", "In the centre mantra «हं» is Hanuman's bija and «हुं फट्» are bijas of protection; «रुद्रात्मक» means he is a form of Rudra (Shiva).")]),
  durga: {
    ...pictureOnly("ॐ ऐं ह्रीं क्लीं चामुण्डायै विच्चे", "", b("नवरात्र वा अष्टमी", "Navaratri or an Ashtami"), undefined, [b("यो यन्त्रमा अक्षर छैन: बिन्दु देवी आफैँ, उल्टो त्रिकोण शक्ति, षट्कोण शिव-शक्तिको मिलन।", "This yantra carries no letters: the bindu is the goddess herself, the downward triangle is Shakti, the shatkona the union of Shiva and Shakti.")]),
  },
  chauntisa: { meaning: NUMBER_SQUARE_MEANING("३४"), steps: numberSquareSteps("ॐ श्रीं ह्रीं श्रीं महालक्ष्म्यै नमः", DIWALI), rounds: [] },
  "lakshmi-ganesha": {
    meaning: [
      ...NUMBER_SQUARE_MEANING("१५"),
      b("बायाँको यन्त्र लक्ष्मीको (त्रिकोण शक्ति, कमल समृद्धि), दायाँको गणेशको (षट्कोण, आठ पत्र); बीचको स्वस्तिक मङ्गलको चिह्न।", "The yantra on the left is Lakshmi's (the triangle is Shakti, the lotus abundance), the one on the right Ganesha's (shatkona, eight petals); the swastika between them is the sign of auspiciousness."),
      b("«शुभ» र «लाभ» गणेशका दुई छोरा मानिन्छन्: कल्याण र नाफा।", "«Shubha» and «Labha» are taken as Ganesha's two sons: wellbeing and gain."),
    ],
    steps: numberSquareSteps("ॐ गं गणपतये नमः। ॐ श्रीं महालक्ष्म्यै नमः", DIWALI),
    rounds: [],
  },
  "vyapara-vriddhi": {
    meaning: [
      ...NUMBER_SQUARE_MEANING("शुभमा १६२, लाभमा १५"),
      b("«शुभ» र «लाभ» गणेशका दुई छोरा मानिन्छन्: शुभ (कल्याण) को यन्त्र बायाँ, लाभ (नाफा) को दायाँ।", "«Shubha» and «Labha» are taken as Ganesha's two sons: the yantra of Shubha (wellbeing) on the left, of Labha (gain) on the right."),
    ],
    steps: numberSquareSteps("ॐ श्रीं ह्रीं क्लीं श्रीं लक्ष्मीरागच्छागच्छ मम मन्दिरे तिष्ठ तिष्ठ स्वाहा", DIWALI),
    rounds: [],
  },
};
