import type { ArticleData } from "../../article-schema";

/** Chapter text — written once, read by the website and the app. */
export const sankranti: ArticleData = {
  slug: "sankranti",
  sections: [
    {
      title: {
        ne: "राशि परिवर्तनको क्षण",
        en: "The moment the sign changes",
      },
      eyebrow: "Sun enters a sign",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "~सङ्क्रान्ति~ भनेको सूर्यको *निरयन देशान्तर* ३०° को राशि-सीमा पार गरेर अर्को राशिमा प्रवेश गर्ने **क्षण** हो। वर्षमा **१२ सङ्क्रान्ति** हुन्छन्, र प्रत्येकले एउटा नयाँ *सौर महिना* खोल्छ।",
            en: "A ~sankranti~ is the **instant** the Sun's *sidereal longitude* crosses a 30° sign boundary into the next rashi. There are **12 sankrantis** a year, and each opens a new *solar month*.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "पृथ्वी सूर्यको परिक्रमा गर्दा पृथ्वीबाट हेर्दा सूर्य ताराहरूको पृष्ठभूमिमा वर्षभरि पूर्वतर्फ सरेझैँ देखिन्छ। त्यो बाटो *क्रान्तिवृत्त* हो, र त्यसमा सूर्यको स्थान देशान्तरले नापिन्छ। निरयन राशिचक्रले यो ३६०° लाई ठ्याक्कै ३०° का बाह्र बराबर भागमा बाँड्छ — सीमाहरू `०°, ३०°, ६०°, ९०°, १२०°, १५०°, १८०°, २१०°, २४०°, २७०°, ३००°, ३३०°` मा छन्।",
            en: "As the Earth orbits, the Sun seems to creep east against the stars through the year. That path is the *ecliptic*, and the Sun's place on it is its longitude. The sidereal zodiac cuts the 360° into twelve equal 30° parts — boundaries at `0°, 30°, 60°, 90°, 120°, 150°, 180°, 210°, 240°, 270°, 300°, 330°`.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "निरयन देशान्तर = सायन देशान्तर − *अयनांश*। निरयन शून्य कहाँ पर्छ भन्ने अयनांशको प्रणाली (लाहिरी, रमन, KP, वा आधिकारिक नेपाली पात्रोले प्रयोग गर्ने *सूर्य सिद्धान्त*) ले तय गर्छ, त्यसैले एउटै सङ्क्रान्तिको क्षण प्रणालीअनुसार केही घण्टा फरक पर्छ।",
            en: "Sidereal longitude = tropical longitude − the *ayanamsha*. Where sidereal zero lies is set by the ayanamsha system (Lahiri, Raman, KP, or the *Surya Siddhanta* the official Nepali patro uses), so the same sankranti's instant moves by a few hours from one system to another.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "सङ्क्रान्ति एउटा गणना गरिएको खगोलीय **क्षण** हो — कुनै सूर्योदय होइन, पूरै दिन पनि होइन। त्यसलाई पात्रोको कुन गतेमा राख्ने भन्ने कुरा स्थान, समय-क्षेत्र र पात्रोको नियमले छुट्टै तय गर्छ। एक सङ्क्रान्तिदेखि अर्कोसम्मको अवधि नै *सौर महिना* हो।",
            en: "A sankranti is a computed astronomical **instant** — not a sunrise, and not a whole day. Which date of the calendar receives it is decided separately, by place, time zone and the calendar's rule. The span from one sankranti to the next is the *solar month*.",
          },
        },
        {
          kind: "note",
          text: {
            ne: "राशि र तारामण्डल एउटै होइनन्: राशि ठ्याक्कै ३०° को गणितीय खण्ड हो, तर आकाशका तारामण्डल असमान चौडाइका छन्।",
            en: "A rashi is not a constellation: a rashi is an exact 30° mathematical segment, while the sky's constellations have unequal widths.",
          },
        },
      ],
    },
    {
      title: {
        ne: "प्रमुख सङ्क्रान्ति",
        en: "Notable ones",
      },
      eyebrow: "Notable ones",
      blocks: [
        {
          kind: "keys",
          items: [
            {
              h: {
                ne: "मेष सङ्क्रान्ति",
                en: "Mesha Sankranti",
              },
              p: {
                ne: "सूर्य निरयन `०°` मा मेष राशिमा प्रवेश गर्छ — वैशाखको सुरुवात, नेपाली नयाँ वर्ष।",
                en: "The Sun enters sidereal Mesha at `0°` — the start of Baisakh, the Nepali New Year.",
              },
            },
            {
              h: {
                ne: "मकर सङ्क्रान्ति",
                en: "Makar Sankranti",
              },
              p: {
                ne: "सूर्य निरयन `२७०°` मा मकर राशिमा प्रवेश गर्छ — माघे सङ्क्रान्ति। परम्परामा उत्तरायणको आरम्भ मानिन्छ, तर सूर्यको वास्तविक उत्तरतर्फी मोड (शीत अयनान्त) पुषमै हुन्छ।",
                en: "The Sun enters sidereal Makara at `270°` — Maghe Sankranti. Tradition counts Uttarayana from here, but the Sun's real northward turn (the winter solstice) comes earlier, in Poush.",
              },
            },
            {
              h: {
                ne: "महिनाको आधार",
                en: "Basis of months",
              },
              p: {
                ne: "एक सङ्क्रान्तिदेखि अर्कोसम्म = एक सौर महिना। सूर्यको कोणीय गति वर्षभरि एकनास नहुने भएकाले सौर महिना ठ्याक्कै ३० दिनका हुँदैनन् — करिब २९.५ देखि ३१.५ दिनसम्मका हुन्छन्। महिनाको नाम र पहिलो गते कुन दिनमा पर्छ भन्ने पात्रोको परम्परा र नियमले तय गर्छ।",
                en: "From one sankranti to the next = one solar month. The Sun's angular speed is not uniform through the year, so solar months are not exactly 30 days — they run from about 29.5 to 31.5 days. The month's name and which day becomes its first are set by the calendar's tradition and rules.",
              },
            },
          ],
        },
        {
          kind: "note",
          text: {
            ne: "अधिक मास पनि सङ्क्रान्तिमै निर्भर छ — जुन चान्द्र मासमा सङ्क्रान्ति पर्दैन, त्यो अधिक हुन्छ।",
            en: "Adhik Maas also depends on sankranti — the lunar month in which no sankranti falls becomes the adhik (extra) month.",
          },
        },
      ],
    },
  ],
};
