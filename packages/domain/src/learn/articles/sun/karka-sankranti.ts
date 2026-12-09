import type { ArticleData } from "../../article-schema";

export const karkaSankranti: ArticleData = {
  slug: "karka-sankranti",
  seeAlso: ["uttarayana-dakshinayana", "makara-sankranti", "sankranti", "equinox-solstice"],
  sections: [
    {
      title: { ne: "कर्क सङ्क्रान्ति", en: "Karka Sankranti" },
      eyebrow: "Sun enters Karka",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "*कर्क सङ्क्रान्ति* सूर्य कर्क राशिमा प्रवेश गर्ने क्षण हो — निरयन देशान्तर `९०°`। यसले **साउन १ गते** सुरु गर्छ, र ग्रेगोरियनमा सातौँ महिनाको `१६`–`१७` गतेतिर पर्छ।",
            en: "*Karka Sankranti* is the moment the Sun enters Karka — sidereal longitude `90°`. It opens **Shrawan 1**, falling around `16`–`17` July.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "यो मकर सङ्क्रान्तिको ठीक विपरीत बिन्दु हो — राशिचक्रमा `१८०°` पर। परम्परामा यसलाई ~दक्षिणायन~ को आरम्भ मानिन्छ।",
            en: "It is the point diametrically opposite Makara Sankranti — `180°` away on the zodiac. Tradition treats it as the start of ~Dakshinayana~.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "साउन १ र वास्तविक ग्रीष्म अयनान्त (~असार ६–७) बीच आज झन्डै `२४` दिन छ — सूर्यको क्रान्तिको वक्र [[equinox-solstice|विषुव र अयनान्त]] मा छ।",
            en: "Shrawan 1 and the true summer solstice (~Asar 6–7) now sit some `24` days apart — the curve of the Sun's declination is in [[equinox-solstice|equinoxes and solstices]].",
          },
        },
        {
          kind: "note",
          text: {
            ne: "उत्तर अयनान्त (ग्रीष्म अयनान्त) भनेको सूर्यको *सायन* देशान्तर `९०°` हुने, अर्थात् सूर्यको क्रान्ति सबैभन्दा उत्तर पुग्ने क्षण हो। कर्क सङ्क्रान्ति *निरयन* `९०°` हो। अयनांशका कारण यी दुई एउटै घटना होइनन् — आज लगभग २५ दिनको फरक छ, र यो फरक हरेक वर्ष गणना गरिन्छ।",
            en: "The June solstice is the instant the Sun's *tropical* longitude is `90°` — its declination at the northernmost. Karka Sankranti is *sidereal* `90°`. Because of the ayanamsha these are not the same event — about 25 days apart today, and the gap is computed for each year.",
          },
        },
      ],
    },
    {
      title: { ne: "वर्षा र साउनको सम्बन्ध", en: "Monsoon and the month of Shrawan" },
      eyebrow: "Season, not coincidence",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "कर्क सङ्क्रान्ति नेपालमा मनसुनको बीचमा पर्छ। साउन वर्षाको महिना हो, र यससँग जोडिएका धेरै परम्परा प्रत्यक्ष रूपमा ऋतुसँग सम्बन्धित छन्।",
            en: "Karka Sankranti falls in the thick of the Nepali monsoon. Shrawan is the month of rain, and much of what surrounds it relates directly to the season.",
          },
        },
        {
          kind: "list",
          items: [
            {
              ne: "**रोपाइँ** — असार–साउन धान रोप्ने समय; असार १५ को दही–चिउरा यही चक्रसँग जोडिएको।",
              en: "**Rice planting** — Asar and Shrawan are the transplanting season; the dahi-chiura of Asar 15 belongs to this cycle.",
            },
            {
              ne: "**लुतो फाल्ने र श्रावण सोमबार** — वर्षायाममा रोग फैलिने समयसँग जोडिएका परम्परा।",
              en: "**Luto Phalne and the Mondays of Shrawan** — customs tied to a season when illness spreads.",
            },
            {
              ne: "**चतुर्मास** — वर्षाको चार महिना; परम्परागत रूपमा विवाह र शुभ कार्य रोकिने अवधि।",
              en: "**Chaturmas** — the four months of rain, traditionally a pause on weddings and auspicious undertakings.",
            },
          ],
        },
        {
          kind: "para",
          text: {
            ne: "तर ध्यान दिनुहोस् — यो मेल **अहिलेको लागि** हो। महिना निरयन प्रणालीमा चल्ने हुनाले शताब्दीयौँमा साउन र वर्षाको सम्बन्ध बिस्तारै टुट्दै जान्छ ([[ritu-drift|ऋतु र निरयन महिनाको सम्बन्ध]])।",
            en: "But note that this alignment holds **for now**. Because the months run on the sidereal frame, the link between Shrawan and the rains will slowly loosen over the centuries ([[ritu-drift|seasons and the sidereal months]]).",
          },
        },
        {
          kind: "note",
          text: {
            ne: "सङ्क्रान्तिले पानी पार्दैन। मनसुन कहिले सुरु हुन्छ, कति पर्छ र कहिले फर्कन्छ भन्ने कुरा मौसमले तय गर्छ, र वर्षैपिच्छे र ठाउँअनुसार फरक पर्छ — पूर्वी नेपालमा सामान्यतया जेठको अन्त्यतिर, पश्चिममा केही पछि। सौर महिना खगोलीय गणना हो; ऋतु मौसमी अवस्था।",
            en: "A sankranti does not bring rain. When the monsoon arrives, how much falls and when it withdraws are set by the weather, and vary by year and place — in eastern Nepal usually around mid-June, later in the west. A solar month is an astronomical count; a season is a weather pattern.",
          },
        },
      ],
    },
    {
      title: { ne: "कर्क र मकर — दुई मोड", en: "Karka and Makara — the two turns" },
      eyebrow: "The half-year pair",
      blocks: [
        {
          kind: "note",
          text: {
            ne: "कर्क र मकर परम्परागत दुई अयनका आरम्भ हुन्। खगोलीय मोड किन अब यी सङ्क्रान्तिसँग मिल्दैन भन्ने [[uttarayana-in-calendar|उत्तरायण र दक्षिणायनको पात्रोमा प्रयोग]] मा छ।",
            en: "Karka and Makara are the traditional starts of the two half-years. Why the astronomical turns no longer match these sankrantis is in [[uttarayana-in-calendar|Uttarayana and Dakshinayana in the calendar]].",
          },
        },
        {
          kind: "para",
          text: {
            ne: "चार घटना छुट्याउनुहोस्: *उत्तर अयनान्त* — सायन `९०°`; *दक्षिण अयनान्त* — सायन `२७०°`; *कर्क सङ्क्रान्ति* — निरयन `९०°`; *मकर सङ्क्रान्ति* — निरयन `२७०°`। अयनान्त सूर्यको क्रान्ति (उत्तर–दक्षिण स्थान) को चरम बिन्दुले परिभाषित हुन्छन्; कर्क र मकर सङ्क्रान्ति राशिचक्रका सन्दर्भ बिन्दु हुन्। आजको युगमा तिनको शून्य बिन्दु फरक भएकाले यी एउटै घटना होइनन्।",
            en: "Keep four events apart: the *June solstice* — tropical `90°`; the *December solstice* — tropical `270°`; *Karka Sankranti* — sidereal `90°`; *Makara Sankranti* — sidereal `270°`. The solstices are defined by the extremes of the Sun's declination (its north–south place); the Karka and Makara ingresses are zodiac reference points. In this era their zero points differ, so they are not the same events.",
          },
        },
      ],
    },
  ],
};
