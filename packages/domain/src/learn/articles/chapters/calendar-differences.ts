import type { ArticleData } from "../../article-schema";

/** Chapter text — written once, read by the website and the app. */
export const calendarDifferences: ArticleData = {
  slug: "calendar-differences",
  sections: [
    {
      title: {
        ne: "तीन पात्रो, तीन आधार",
        en: "Three calendars, three bases",
      },
      eyebrow: "Three systems",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "**ग्रेगोरियन (ई.सं.)** शुद्ध सौर पात्रो हो — महिनाको दिन निश्चित। **नेपाली (वि.सं.)** निरयन सौर पात्रो हो — हरेक महिना एउटा सङ्क्रान्तिदेखि अर्कोसम्म चल्छ; चाडपर्व र व्रत भने सँगै चल्ने चान्द्र तिथिले तय हुन्छन्। **वैदिक** मा दुई धारा छन्: नागरिक शक सम्वत् (सौर) र पञ्चाङ्ग आधारित विक्रम/शालिवाहन (चान्द्र–सौर)।",
            en: "The **Gregorian (AD)** is a purely solar calendar — fixed days per month. The **Nepali (BS)** is a sidereal solar calendar — each month runs from one sankranti to the next; festivals and fasts follow the lunar tithis that run beside it. The **Vedic** tradition has two streams: the civil Shaka Samvat (solar) and the almanac-based Vikram/Shalivahana (luni-solar).",
          },
        },
      ],
    },
    {
      title: {
        ne: "मुख्य भिन्नता",
        en: "Key differences",
      },
      eyebrow: "Key differences",
      blocks: [
        {
          kind: "keys",
          items: [
            {
              h: {
                ne: "वर्ष गणना",
                en: "Year count",
              },
              p: {
                ne: "वि.सं. ≈ ई.सं. + ५६/५७; शक सम्वत् ≈ ई.सं. − ७८।",
                en: "BS ≈ AD + 56/57; Shaka Samvat ≈ AD − 78.",
              },
            },
            {
              h: {
                ne: "वर्षारम्भ",
                en: "Year start",
              },
              p: {
                ne: "ग्रेगोरियन: पहिलो महिनाको १ गते; वि.सं.: बैशाख (मेष सङ्क्रान्ति); वैदिक चान्द्र: चैत्र शुक्ल प्रतिपदा।",
                en: "Gregorian: Jan 1; BS: Baisakh (Mesha Sankranti); Vedic lunar: Chaitra Shukla Pratipada.",
              },
            },
            {
              h: {
                ne: "महिनाको दिन",
                en: "Days per month",
              },
              p: {
                ne: "ग्रेगोरियन: २८–३१ निश्चित; वि.सं.: २९–३२ सूर्य–गति अनुसार।",
                en: "Gregorian: fixed 28–31; BS: 29–32 by the Sun's motion.",
              },
            },
            {
              h: {
                ne: "अधिक मास",
                en: "Adhik Maas",
              },
              p: {
                ne: "ग्रेगोरियन र वि.सं.का महिनामा छैन; चाडपर्व चल्ने चान्द्र पात्रोमा करिब ३ वर्षमा थपिन्छ।",
                en: "None in the Gregorian or in the BS months; added about every 3 years in the lunar calendar the festivals follow.",
              },
            },
          ],
        },
        {
          kind: "note",
          text: {
            ne: "यही कारण मितिको रूपान्तरण साधारण जोडघटाउले मिल्दैन — पञ्चाङ्ग गणना नै सही उत्तर हो।",
            en: "This is why date conversion cannot be done by simple addition/subtraction — almanac calculation is the correct answer.",
          },
        },
      ],
    },
  ],
};
