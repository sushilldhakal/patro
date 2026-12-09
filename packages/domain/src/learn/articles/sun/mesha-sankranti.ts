import type { ArticleData } from "../../article-schema";

export const meshaSankranti: ArticleData = {
  slug: "mesha-sankranti",
  seeAlso: ["year-begins-baisakh", "sankranti", "sauramana", "ritu-drift"],
  sections: [
    {
      title: { ne: "वर्षको शून्य बिन्दु", en: "The zero point of the year" },
      eyebrow: "0° of Mesha",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "*मेष सङ्क्रान्ति* त्यो क्षण हो जब सूर्यको निरयन देशान्तर ठ्याक्कै `०°` हुन्छ — अर्थात् सूर्य मेष राशिको आरम्भमा पुग्छ। यो नेपाली नववर्ष, **बैशाख १ गते** हो।",
            en: "*Mesha Sankranti* is the instant the Sun's sidereal longitude reaches exactly `0°` — the start of Mesha. It is the Nepali new year, **Baisakh 1**.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "बाह्र सङ्क्रान्तिमध्ये यसको विशेष स्थान छ, किनभने अरू सबै सङ्क्रान्तिले महिना मात्र सुरु गर्छन् — यसले **वर्ष** नै सुरु गर्छ।",
            en: "Of the twelve sankrantis this one is special: the others open only a month, while this one opens the **year**.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "आधिकारिक नेपाली पात्रोले यो क्षण *सूर्य सिद्धान्त* को गणितबाट निकाल्छ; आधुनिक दृक् पञ्चाङ्गले लाहिरी जस्ता अयनांश प्रयोग गर्छन्। दुवैमा परिभाषा उही (निरयन `०°`), तर शून्य बिन्दु र सूर्यको गणना फरक हुँदा क्षण केही घण्टा फरक पर्छ।",
            en: "The official Nepali patro computes this instant by the *Surya Siddhanta*'s arithmetic; modern drik almanacs use an ayanamsha such as Lahiri. The definition is the same (sidereal `0°`), but the zero point and the solar reckoning differ, so the instant moves by a few hours.",
          },
        },
        {
          kind: "formula",
          cards: [
            {
              big: "0°",
              label: { ne: "निरयन देशान्तर", en: "Sidereal longitude" },
              desc: { ne: "राशिचक्रको आरम्भ बिन्दु — गणनाको शून्य।", en: "The zodiac's origin — the zero of the reckoning." },
            },
            {
              big: "1",
              unit: { ne: "गते", en: "gate" },
              label: { ne: "बैशाख", en: "Baisakh" },
              desc: { ne: "सङ्क्रान्ति पर्ने दिन नै महिनाको पहिलो गते।", en: "The day carrying the sankranti is the month's first gate." },
            },
            {
              big: "13–15",
              unit: { ne: "ई.सं. चौथो महिना", en: "April" },
              label: { ne: "ग्रेगोरियन दायरा", en: "Gregorian window" },
              desc: { ne: "अयनांशका कारण वसन्त विषुवमा नभई करिब २४ दिनपछि पर्छ।", en: "Mid-April rather than late March, because of the ayanamsha." },
            },
          ],
        },
      ],
    },
    {
      title: { ne: "क्षण र दिन — फरक कुरा", en: "The instant and the day are not the same" },
      eyebrow: "The gate rule",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "सङ्क्रान्ति एक **क्षण** हो — कुनै निश्चित घडी–मिनेटमा सूर्य सीमा नाघ्छ। तर पात्रोमा गते चाहिन्छ, क्षण होइन। त्यो क्षणलाई कुन दिनमा राख्ने भन्ने नियम चाहिन्छ।",
            en: "A sankranti is an **instant** — the Sun crosses the boundary at a definite hour and minute. But a calendar needs a day, not an instant, so a rule is required to assign it.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "वेदिक पात्रोको वि.सं. तालिका *सूर्य सिद्धान्त* को सङ्क्रान्ति-क्षणमा टेक्छ, र त्यो क्षण नेपालको घडीअनुसार जुन **नागरिक दिन** (मध्यरातदेखि मध्यरात) मा पर्छ, त्यही दिन महिनाको १ गते हुन्छ। दुई अपवाद छन्: कर्क सङ्क्रान्ति काठमाडौँको सूर्योदयअघि परे साउन अघिल्लो दिन सुरु हुन्छ, र मकर सङ्क्रान्ति सूर्यास्तपछि परे माघ भोलिपल्ट सुरु हुन्छ। यो नियम आधिकारिक प्रकाशित पात्रोसँग मिलाएर निकालिएको हो (वि.सं. २०००–२०८३ का १००८ महिनामध्ये १००० मिल्छन्), कुनै लिखित स्रोतबाट होइन। यही कारण नयाँ वर्ष कुनै वर्ष ई.सं.को चौथो महिनाको `१३`, कुनै वर्ष `१४` गते पर्छ।",
            en: "Vedic Patro's BS table rests on the *Surya Siddhanta*'s sankranti instant: the **civil day** (midnight to midnight, Nepal time) that holds it becomes the month's gate 1. There are two exceptions: a Karka sankranti before Kathmandu's sunrise opens Shrawan the day before, and a Makara sankranti after sunset opens Magh the day after. The rule was fitted to the official published patro (1000 of the 1008 months of BS 2000–2083 agree), not taken from a written source. This is why the new year lands on `13` April in one year and `14` in another.",
          },
        },
        {
          kind: "note",
          text: {
            ne: "यही कारण नेपाल र भारतका पात्रोमा एउटै सङ्क्रान्ति कहिलेकाहीँ फरक दिनमा देखिन्छ — क्षण उही, तर दिनमा राख्ने नियम फरक।",
            en: "It is also why Nepali and Indian calendars sometimes place the same sankranti on different days — the instant is shared, the assignment rule is not.",
          },
        },
      ],
    },
    {
      title: { ne: "नववर्ष विषुवको २४ दिनपछि किन", en: "Why the new year sits in April" },
      eyebrow: "The ayanamsha again",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "*वसन्त विषुव* सूर्यको सायन देशान्तर `०°` हुने क्षण हो; *मेष सङ्क्रान्ति* उसको निरयन देशान्तर `०°` हुने क्षण। दुई शून्य बिन्दुबीचको कोण नै ~अयनांश~ हो — आज लाहिरीमा करिब `२४°`।",
            en: "The *March equinox* is the instant the Sun's tropical longitude is `0°`; *Mesha Sankranti* is the instant its sidereal longitude is `0°`. The angle between the two zero points is the ~ayanamsha~ — about `24°` today in Lahiri.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "सूर्य औसतमा दिनको करिब १° सर्ने भएकाले `२४°` लाई सजिलै \"करिब २४ दिन\" भनिन्छ। तर यो अनुमान मात्र हो: २४° कोण हो, दिन होइन; र सूर्यको गति वर्षभरि एकनास छैन। वास्तविक अन्तर प्रत्येक वर्ष र प्रत्येक अयनांश प्रणालीका लागि दुवै क्षण गणना गरेर निकाल्नुपर्छ — आजकल लाहिरीमा करिब `२४.५` दिन।",
            en: "Since the Sun moves about 1° a day on average, `24°` is loosely called \"about 24 days\". It is only an estimate: 24° is an angle, not days, and the Sun's speed is not uniform. The real interval has to be found by computing both instants for each year and each ayanamsha — these days about `24.5` days in Lahiri.",
          },
        },
        {
          kind: "note",
          text: {
            ne: "वर्ष किन वैशाखमै सुरु हुन्छ भन्ने इतिहास [[year-begins-baisakh|वर्ष बैशाखमा किन सुरु हुन्छ]] मा छ।",
            en: "The history of why the year begins in Baisakh is in [[year-begins-baisakh|why the year begins in Baisakh]].",
          },
        },
      ],
    },
  ],
};
