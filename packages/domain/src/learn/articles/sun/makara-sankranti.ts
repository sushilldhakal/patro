import type { ArticleData } from "../../article-schema";

export const makaraSankranti: ArticleData = {
  slug: "makara-sankranti",
  seeAlso: ["uttarayana-dakshinayana", "sankranti", "equinox-solstice"],
  sections: [
    {
      title: { ne: "माघे सङ्क्रान्ति", en: "Maghe Sankranti" },
      eyebrow: "Sun enters Makara",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "*मकर सङ्क्रान्ति* सूर्य मकर राशिमा प्रवेश गर्ने क्षण हो — निरयन देशान्तर `२७०°`। नेपालमा यो **माघे सङ्क्रान्ति** हो, र माघ १ गते पर्छ।",
            en: "*Makara Sankranti* is the moment the Sun enters Makara — sidereal longitude `270°`. In Nepal this is **Maghe Sankranti**, and it falls on Magh 1.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "ग्रेगोरियन पात्रोमा यो सामान्यतया पहिलो महिनाको `१४`–`१५` गते पर्छ, र वर्षभरिका सङ्क्रान्तिमध्ये सबैभन्दा व्यापक रूपमा मनाइने पर्व हो — तरुल, चाकु, तिलको लड्डु र घिउ–चाम्रे खाने चलनसहित।",
            en: "In the Gregorian calendar it usually falls on `14`–`15` January, and it is the most widely observed of the year's sankrantis — marked with yam, chaku, sesame sweets and ghee.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "सङ्क्रान्तिको खगोलीय क्षण र पर्व मनाइने दिन सम्बन्धित छन्, तर एउटै कुरा होइनन्: मकर सङ्क्रान्ति सूर्यास्तपछि परे पात्रोले माघ १ भोलिपल्ट राख्छ। चलन ठाउँ र समुदायअनुसार फरक हुन्छन् — यहाँ लेखिएका सबै ठाउँका लागि एकै हुन् भन्ने होइन।",
            en: "The astronomical instant and the day of the festival are related but not the same: if Makara Sankranti falls after sunset, the patro puts Magh 1 on the next day. Customs vary by place and community — those named here are not meant to stand for every region.",
          },
        },
      ],
    },
    {
      title: { ne: "यो शीत अयनान्त होइन", en: "It is not the winter solstice" },
      eyebrow: "A common confusion",
      blocks: [
        {
          kind: "lede",
          text: {
            ne: "*दक्षिण अयनान्त* (उत्तरी गोलार्धको शीत अयनान्त) सूर्यको क्रान्ति सबैभन्दा दक्षिण पुग्ने क्षण हो — सायन देशान्तर `२७०°`, पुष ६–७ तिर। *मकर सङ्क्रान्ति* सूर्य निरयन `२७०°` मा मकर राशिमा पस्ने क्षण हो। आजको युगमा यी दुईबीच करिब तीन हप्ताभन्दा बढी (लाहिरीमा करिब २४ दिन) को फरक छ, र त्यो फरक युग र अयनांशअनुसार बदलिन्छ।",
            en: "The *December solstice* (the northern winter solstice) is the instant the Sun's declination is at its southernmost — tropical longitude `270°`, around 21 December. *Makara Sankranti* is the instant the Sun enters sidereal Makara at `270°`. In this era they are more than three weeks apart (about 24 days in Lahiri), and the gap changes with the epoch and the ayanamsha.",
          },
        },
        {
          kind: "para",
          text: {
            ne: "सूर्यको क्रान्ति उत्तरतर्फ सर्न अयनान्तकै क्षणदेखि सुरु हुन्छ, मकर सङ्क्रान्तिबाट होइन। माघे सङ्क्रान्तिसम्म आइपुग्दा दिन केही मिनेट लामो भइसकेका हुन्छन्।",
            en: "The Sun's declination starts moving north at the solstice itself, not at Makara Sankranti. By Maghe Sankranti the days have already grown a few minutes longer.",
          },
        },
        {
          kind: "note",
          text: {
            ne: "माघे सङ्क्रान्तिलाई प्रायः सबैभन्दा छोटो दिन ठानिन्छ। होइन। अयनान्त सायन हो, सङ्क्रान्ति निरयन — [[equinox-solstice|विषुव र अयनान्त]] ले छुट्याउँछ। परम्पराले उत्तरायण यहीँबाट गन्ने कारण, र आजको उत्तर मोड पुषतिर परिसकेको कारण, [[uttarayana-in-calendar|उत्तरायण र दक्षिणायनको पात्रोमा प्रयोग]] मा छ।",
            en: "Maghe Sankranti is often taken for the shortest day. It is not. A solstice is tropical and a sankranti is sidereal — [[equinox-solstice|equinoxes and solstices]] separates them. Why tradition still starts Uttarāyaṇa here, while today's northward turn already falls in Poush, is in [[uttarayana-in-calendar|Uttarayana and Dakshinayana in the calendar]].",
          },
        },
      ],
    },
  ],
};
