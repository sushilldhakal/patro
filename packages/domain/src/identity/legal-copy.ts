/**
 * Canonical URLs: https://www.vedicpatro.com/privacy and /terms
 */
export const LEGAL_UPDATED = "6 December 2026";
export const LEGAL_UPDATED_NE = "६ डिसेम्बर २०२६";
export const LEGAL_CONTACT_EMAIL = "vedicnepalpatro@gmail.com";
export const LEGAL_SITE = "https://www.vedicpatro.com";

export type LegalSection = { heading: { ne: string; en: string }; body: { ne: string; en: string }[] };

export const PRIVACY_INTRO = {
  ne: "यो नीति वैदिक पात्रो वेबसाइट र मोबाइल एप (iOS र Android) मा लागू हुन्छ। हामी तपाईंको डेटा बेच्दैनौं, तपाईंलाई विज्ञापन देखाउन प्रयोग गर्दैनौं, र अन्य एप वा वेबसाइटमा तपाईंलाई पछ्याउँदैनौं। स्थान, क्यामेरा र गति सेन्सर ऐच्छिक हुन् — अस्वीकार गरे पनि पात्रो चल्छ।",
  en: "This policy applies to the Vedic Patro website and the iOS and Android apps. We do not sell your data, use it to show you advertising, or track you across other apps and websites. Location, camera and motion are optional — the calendar still works if you refuse them.",
};

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    heading: { ne: "खाता र प्रोफाइल", en: "Account and profiles" },
    body: [
      {
        ne: "खाता ऐच्छिक हो। सङ्कलन: इमेल, नाम (राखे मात्र), पासवर्डको ह्यास (पासवर्ड आफैं होइन), र Google, Apple वा Facebook बाट साइन-इन गर्दा प्रमाणित इमेल।",
        en: "An account is optional. We collect: email, your name if you give it, a hash of your password (never the password itself), and the verified email from Google, Apple or Facebook when you sign in that way.",
      },
      {
        ne: "कुण्डली प्रोफाइल (ऐच्छिक): नाम, जन्म मिति/समय/स्थान, नोट। यी तपाईंको खातामा मात्र हुन्छन्। वंशावलीमा राखिएको विवरण भने तल «वंशावली» मा भनिएअनुसार परिवारले देख्छ।",
        en: "Kundali profiles (optional): name, birth date, time and place, and notes. These stay on your account only. What you put in a family tree is different: your family sees it, as described under “Banshabali” below.",
      },
      {
        ne: "साइन-इन हुँदा: तपाईंका कार्यक्रम, काम र भेटघाट (फोनको क्यालेन्डरबाट ल्याएकोसमेत) र सम्झना पठाउन फोनको सूचना टोकन, समय क्षेत्र र भाषा खातामा राखिन्छ। साइन-इन नगरे कार्यक्रम फोनमै रहन्छन्।",
        en: "While you are signed in: your events, tasks and appointments (including those you import from the phone's calendar), and the phone's notification token, time zone and language used to send reminders. Signed out, events stay on the phone.",
      },
    ],
  },
  {
    heading: { ne: "स्थान (When In Use मात्र)", en: "Location (while using the app only)" },
    body: [
      {
        ne: "हामी पृष्ठभूमि स्थान माग्दैनौं। दुई कामका लागि मात्र, तपाईंले अनुमति दिएपछि:",
        en: "We never request background location. With your permission, and only while you use the app, location is used for two features:",
      },
      {
        ne: "१) पञ्चाङ्ग: सूर्योदय, तिथि, मुहूर्त तपाईंको ठाउँअनुसार गणना गर्न। अक्षांश/देशान्तर हाम्रो सर्भरमा HTTPS बाट पठाइन्छ — त्यो अनुरोध पूरा गर्न मात्र। खातामा बचत हुँदैन जबसम्म तपाईं कुण्डली प्रोफाइलमा जन्मस्थान राख्नुहुन्न।",
        en: "1) Panchanga: to calculate sunrise, tithi and muhurta for your place. Latitude and longitude are sent to our servers over HTTPS solely to complete that calculation. They are not stored on your account unless you save a birth place on a kundali profile.",
      },
      {
        ne: "२) आकाश गोचर: फोनले आकाशतिर तेर्साउँदा कम्पासलाई सही उत्तरमा मिलाउन (iOS ले यस API का लागि स्थान अनुमति चाहन्छ)। दिशा यसै उपकरणमा गणना हुन्छ; सर्भरमा पठाइँदैन।",
        en: "2) Aakash Gochar (3D sky): to align the compass with true north when you point the phone at the sky (iOS requires the location permission for that compass API). Heading is computed on this device and is not sent to our servers.",
      },
      {
        ne: "स्थान विज्ञापन, ट्र्याकिङ वा तेस्रो पक्षलाई बेच्न प्रयोग हुँदैन। सहरको नाम खोजेर पनि उही पञ्चाङ्ग पाउन सकिन्छ।",
        en: "Location is not used for advertising, tracking, or sale to third parties. You can get the same panchanga by searching a city name instead.",
      },
    ],
  },
  {
    heading: { ne: "वंशावली (परिवारको वृक्ष)", en: "Banshabali (family trees)" },
    body: [
      {
        ne: "वंशावली ऐच्छिक हो र खाता चाहिन्छ। हामी राख्छौं: वृक्षमा राखिएका व्यक्तिको नाम, लिङ्ग, जन्म र मृत्युको मिति, थर, गोत्र, जन्मस्थान, पेशा, शिक्षा, नोट र नाता; राखिएका फोटो, कागजात र स्रोत; र कसले के थप्यो वा बदल्यो भन्ने इतिहास। जीवित नातेदारको विवरण पनि यसमा पर्न सक्छ।",
        en: "Family trees are optional and need an account. We keep: the names, gender, birth and death dates, family name, gotra, birthplace, occupation, education, notes and relations of the people put in a tree; the photos, documents and sources added; and a history of who added or changed what. This can include living relatives.",
      },
      {
        ne: "जीवित नातेदारको विवरण वा फोटो राख्नुअघि उनको अनुमति लिने जिम्मेवारी राख्ने व्यक्तिको हो। बालबालिकाको हकमा अभिभावकको अनुमति चाहिन्छ।",
        en: "Whoever adds a living relative's details or photo is responsible for having that person's permission. For a child, a parent's or guardian's permission is needed.",
      },
      {
        ne: "कसले देख्छ: वृक्ष सुरुमा निजी हुन्छ र परिवारका सदस्यले मात्र देख्छन्। जीवित व्यक्तिको जन्म मितिको वर्ष मात्र अरू सदस्यले देख्छन्; पूरा मिति मालिक, समीक्षक र उनी आफैंले देख्छन्। अरूले पठाएको परिवर्तन, फोटो वा दाबी वृक्षका मालिक र समीक्षकले हेरेर स्वीकार वा अस्वीकार गर्छन्। निमन्त्रणा लिङ्क पाउने जोसुकै त्यसबाट सामेल हुन सक्छ, त्यसैले परिवारलाई मात्र दिनुहोस्।",
        en: "Who sees it: a tree starts private and only its members see it. Other members see only the year a living person was born; the owner, reviewers and that person see the full date. Changes, photos and claims sent by others are read by the tree's owner and reviewers, who accept or refuse them. Anyone holding an invitation link can join with it, so give it to family only.",
      },
      {
        ne: "सार्वजनिक वृक्ष: मालिकले मागेमा र हाम्रो प्रशासकले हेरेर स्वीकृति दिएपछि मात्र वृक्ष सबैले देख्छन्। सार्वजनिक वृक्षमा जीवित व्यक्तिको नाम वा विवरण देखिँदैन; नामविनाको ठाउँ र लिङ्ग मात्र देखिन्छ। मृत्यु नलेखिएको व्यक्ति ११० वर्षसम्म जीवित मानिन्छ।",
        en: "Public trees: a tree is shown to everyone only if its owner asks and our administrator has looked at it and agreed. A living person's name and details are not shown in a public tree, only a nameless place and gender. Someone with no recorded death counts as living until 110 years after birth.",
      },
      {
        ne: "जोडिएका वृक्ष: दुवै परिवारले मानेमा दुई वृक्ष जोडिन्छन्। जोडिएको परिवारले पनि तपाईंको वृक्षका जीवित व्यक्तिको नाम वा विवरण देख्दैन, र जुनसुकै परिवारले जोडाइ टुटाउन सक्छ। मालिकले अनुमति दिएमा मात्र अरू परिवारको वृक्षसँग मिल्ने सुझाव देखाउन वृक्ष खोजिन्छ।",
        en: "Connected trees: two trees are connected only when both families agree. A connected family does not see the names or details of living people in your tree, and either family can end the connection. A tree is searched for possible matches with other families only if its owner allows that, or it is public.",
      },
      {
        ne: "आफ्नो विवरण: वृक्षमा आफू को हो भनी प्रमाणित भएपछि आफ्नो फोन, इमेल, ठेगाना र रक्त समूह राख्न सकिन्छ। तपाईंले साझा नगरेसम्म यी तपाईंले मात्र देख्नुहुन्छ; साझा गरे परिवारका सदस्यले देख्छन्।",
        en: "Your own details: once you are confirmed as a person in a tree, you may add your phone, email, address and blood group. Only you see them unless you choose to share them; then the family members see them.",
      },
      {
        ne: "फोटो र कागजात: तपाईंले छानेको फाइल मात्र पठाइन्छ; फोटो ग्यालरी हेरिँदैन। फोटोमा फोनले लेखेको स्थान, समय र यन्त्रको विवरण राख्नुअघि हटाइन्छ। फाइल निजी भण्डारमा बस्छ र छ घण्टासम्म चल्ने लिङ्कबाट मात्र खुल्छ।",
        en: "Photos and documents: only the file you choose is sent; your photo library is not scanned. The place, time and device a phone writes into a photo are removed before it is stored. Files are kept in private storage and open only through links that work for up to six hours.",
      },
      {
        ne: "सूचना: वृक्षमा केही भएमा फोनमा सूचना र आवश्यक पर्दा इमेल जान्छ। यसमा वृक्षका कसैको नाम हुँदैन। वृक्षको सेटिङबाट बन्द गर्न सकिन्छ।",
        en: "Notices: you may get a push notice, and an email when something needs you. They name nobody in the tree. You can turn them off in the tree's settings.",
      },
      {
        ne: "तपाईंको विवरण अरूले राखेको छ भने: वृक्षका मालिकलाई सच्याउन वा हटाउन भन्नुहोस्, वृक्षबाटै रिपोर्ट गर्नुहोस्, वा vedicnepalpatro@gmail.com मा लेख्नुहोस्। इमेल लेख्न खाता चाहिँदैन। मालिकले व्यक्ति मेटाउँदा इतिहासबाट पनि उनको विवरण हट्छ। रिपोर्ट हाम्रो प्रशासकले हेर्छ र वृक्ष सार्वजनिकबाट हटाउन सक्छ।",
        en: "If someone else added you: ask the tree's owner to correct or remove it, report the tree, or write to vedicnepalpatro@gmail.com. No account is needed to write to us. When an owner erases a person, the history about them is erased too. Our administrator reads reports and can take a tree out of public view.",
      },
    ],
  },
  {
    heading: { ne: "क्यामेरा", en: "Camera" },
    body: [
      {
        ne: "पछाडिको क्यामेरा आकाश गोचरमा मात्र: आकाश नक्सा पछाडि तपाईंले देखिरहेको आकाशको लाइभ दृश्य (overlay)। फोटो खिचिँदैन, भिडियो रेकर्ड हुँदैन, फाइल बचत हुँदैन, केही अपलोड हुँदैन। माइक्रोफोन प्रयोग हुँदैन।",
        en: "The back camera is used only in Aakash Gochar: a live view of the sky behind the sky map (an overlay). We do not take photos, record video, save files, or upload camera data. The microphone is not used.",
      },
      {
        ne: "अनुमति अस्वीकार गरे पनि आकाश नक्सा र फोन तेर्साउने मोड चल्छ; overlay मात्र हुँदैन।",
        en: "If you refuse permission, the sky map and phone-pointing mode still work; only the live overlay is unavailable.",
      },
    ],
  },
  {
    heading: { ne: "गति, जाइरो र कम्पास", en: "Motion, gyroscope and compass" },
    body: [
      {
        ne: "आकाश गोचरमा फोन तेर्साउँदा र घुमाउँदा आकाश सँगै फर्न, र वास्तु चक्र ब्रह्मस्थानमा मिलाउन, एक्सेलेरोमिटर, जाइरो र कम्पास प्रयोग हुन्छ। यो स्ट्रिम यसै फोनमा रहन्छ — बचत हुँदैन, हाम्रो सर्भरमा पठाइँदैन।",
        en: "The accelerometer, gyroscope and compass turn the Aakash Gochar sky as you tilt the phone, and align the Vastu wheel when you stand in the Brahmasthan. This stream stays on the phone — it is not stored and is not sent to our servers.",
      },
      {
        ne: "सेन्सर नचलाए हातले आकाश तान्न सकिन्छ।",
        en: "You can drag the sky by hand instead of using the sensors.",
      },
    ],
  },
  {
    heading: { ne: "तपाईंका विकल्प", en: "Your choices" },
    body: [
      {
        ne: "प्रत्येक अनुमति प्रणाली संवादमा मागिन्छ, र सम्बन्धित बटन थिचेपछि मात्र। iOS/Android सेटिङबाट पछि काट्न सकिन्छ। स्थान बिना: सहर खोज्नुहोस्। क्यामेरा/गति बिना: आकाश नक्सा हातले घुमाउनुहोस्।",
        en: "Each permission is requested by the system dialog, and only after you tap the related control. You can turn it off later in iOS or Android Settings. Without location: search a city. Without camera or motion: drag the sky map by hand.",
      },
    ],
  },
  {
    heading: { ne: "हामी के गर्दैनौं", en: "What we do not do" },
    body: [
      {
        ne: "डेटा बेच्दैनौं। तपाईंको खाता, प्रोफाइल वा वंशावली विज्ञापन नेटवर्क वा ब्रोकरसँग सेयर गर्दैनौं। एपमा IDFA/ATT ट्र्याकिङ छैन। पृष्ठभूमि स्थान छैन।",
        en: "We do not sell data. We do not share your account, profiles or family trees with ad networks or brokers. The app has no IDFA/ATT tracking. There is no background location.",
      },
      {
        ne: "वेबसाइटमा मात्र पृष्ठ हेराइ मापन गर्न Google Analytics हुन सक्छ; मोबाइल एपमा छैन। एपको Meta SDK ले एप इन्स्टल र खोलिएको मात्र, फोनको मोडेल र संस्करणसहित, Meta लाई बताउँछ, हाम्रा विज्ञापनले एप इन्स्टल गरायो कि भनी नाप्न; विज्ञापन ID, खाता वा तपाईंले राखेको कुनै विवरण पठाइँदैन। एप बिग्रँदा वा ढिलो हुँदा त्यसको प्राविधिक विवरण Sentry र Expo मा जान्छ, खातासँग नजोडी।",
        en: "The website may use Google Analytics only to measure page views. The mobile app does not. The Meta SDK in the app tells Meta only that the app was installed or opened, with the phone model and versions, so we can tell whether our own ads led to installs; no advertising ID, account or anything you enter is sent. When the app crashes or is slow, technical details go to Sentry and Expo, not linked to your account.",
      },
      {
        ne: "एपमा कुन पृष्ठ कति पटक र कति समय खोलियो, फोनको मोडेल, एप र प्रणालीको संस्करण, समय क्षेत्र र इन्टरनेट ठेगानाबाट आउने देश वा सहर हाम्रै सर्भरमा एप सुधार्न राखिन्छ, बनावटी इन्स्टल नम्बरसँग (साइन-इन हुँदा खातासँग जोडिएको)। पृष्ठको नाम मात्र पठाइन्छ; कुण्डली, जन्म विवरण, खोजेका शब्द वा GPS स्थान पठाइँदैन। पृष्ठको विवरण ९० दिनपछि मेटिन्छ।",
        en: "To improve the app, our own server keeps which pages are opened, how often and for how long, with the phone's model, the app and system versions, the time zone, and the country or city that comes with the internet address, under a made-up install number (linked to your account while you are signed in). Only page names are sent: never kundali or birth details, search words or GPS location. Page use is deleted after 90 days.",
      },
    ],
  },
  {
    heading: { ne: "साइन-इन प्रदायक", en: "Sign-in providers" },
    body: [
      {
        ne: "Google, Apple र Facebook ले आफ्नै नीतिअनुसार पहिचान प्रमाणित गर्छन्। हामीलाई इमेल (Apple मा Hide My Email भए निजी-रिले) मात्र चाहिन्छ।",
        en: "Google, Apple and Facebook verify your identity under their own policies. We only receive an email (or an Apple Hide My Email private-relay address).",
      },
    ],
  },
  {
    heading: { ne: "राख्ने अवधि र मेटाउने", en: "Retention and deletion" },
    body: [
      {
        ne: "खाता रहँदासम्म प्रोफाइल र लग-इन सत्र राखिन्छ। एप वा वेबको खाता पृष्ठबाट खाता मेटाउँदा इमेल, प्रोफाइल र सेसन तुरुन्त हट्छन्।",
        en: "We keep profiles and login sessions while the account exists. Deleting the account in the app or on the website removes email, profiles and sessions immediately.",
      },
      {
        ne: "पञ्चाङ्ग गणनाका लागि पठाइएको स्थान त्यो अनुरोध पूरा गर्न प्रयोग हुन्छ; खाता मेट्दा प्रोफाइलमा बचत जन्मस्थान पनि जान्छ।",
        en: "Location sent for a panchanga calculation is used to fulfil that request. A birth place saved on a profile is removed when you delete the account.",
      },
      {
        ne: "वंशावली: खाता मेटाउँदा तपाईं एक्लै भएको वृक्ष, त्यसका फोटो र कागजात मेटिन्छन्। अरू सदस्य भएको वृक्ष रहन्छ; मालिक तपाईं मात्र भए अर्को सदस्य मालिक बन्छ। साझा वृक्षमा तपाईंले थपेको कुरा तपाईंको नामसहित रहन्छ; हटाउन चाहे खाता मेटाउनुअघि मालिकलाई भन्नुहोस् वा हामीलाई लेख्नुहोस्। आफ्नो फोन, इमेल, ठेगाना र रक्त समूह खातासँगै मेटिन्छ।",
        en: "Family trees: deleting your account deletes a tree nobody else belongs to, with its photos and documents. A tree with other members stays; if you were its only owner, another member becomes the owner. What you added to a shared tree stays there with your name on it; to have it removed, ask the owner before you delete the account, or write to us. Your own phone, email, address and blood group are deleted with the account.",
      },
      {
        ne: "डेटाबेसको ब्याकअप ३० दिनसम्म निजी भण्डारमा रहन्छ, त्यसपछि मेटिन्छ।",
        en: "Database backups are kept in private storage for up to 30 days and then deleted.",
      },
      {
        ne: "मेटाउन नसकेमा vedicnepalpatro@gmail.com। प्रमाणित अनुरोध ३० दिनभित्र पूरा गर्छौं।",
        en: "If you cannot use in-app deletion, email vedicnepalpatro@gmail.com. We complete verified requests within 30 days.",
      },
    ],
  },
  {
    heading: { ne: "सुरक्षा", en: "Security" },
    body: [
      {
        ne: "पासवर्ड bcrypt ले ह्यास। एक्सेस टोकन छोटो JWT; रिफ्रेस टोकन ह्यास गरेर राखिन्छ। मोबाइलले टोकन उपकरणको सुरक्षित भण्डारमा राख्छ। API HTTPS मा छ।",
        en: "Passwords are hashed with bcrypt. Access tokens are short-lived JWTs; refresh tokens are stored hashed. The mobile app keeps tokens in the device secure store. The API is served over HTTPS.",
      },
    ],
  },
  {
    heading: { ne: "बालबालिका", en: "Children" },
    body: [
      {
        ne: "यो सेवा १३ वर्षमुनिका बालबालिकाका लागि होइन र हामी त्यो उमेरकासँग जानाजानी डेटा लिँदैनौं। परिवारले वंशावलीमा बालबालिकाको नाम राख्न सक्छ; अभिभावकको अनुमति चाहिन्छ, र सार्वजनिक वृक्षमा उनीहरूको नाम वा विवरण देखिँदैन।",
        en: "This service is not directed at children under 13, and we do not knowingly collect data from them. A family may list a child in its tree: a parent's or guardian's permission is needed, and a child's name and details are never shown in a public tree.",
      },
    ],
  },
  {
    heading: { ne: "सम्पर्क", en: "Contact" },
    body: [
      {
        ne: "प्रश्न वा डेटा अनुरोध: vedicnepalpatro@gmail.com — Vedic Patro, vedicpatro.com",
        en: "Questions or data requests: vedicnepalpatro@gmail.com — Vedic Patro, vedicpatro.com",
      },
    ],
  },
];

export const TERMS_INTRO = {
  ne: "वैदिक पात्रो प्रयोग गरेर तपाईं यी सर्तहरू मान्नुहुन्छ। सेवा निःशुल्क पञ्चाङ्ग, पात्रो र ज्योतिष उपकरण हो; यो कानुनी, चिकित्सा वा वित्तीय सल्लाह होइन।",
  en: "By using Vedic Patro you agree to these terms. The service is a free panchanga, calendar and jyotish toolkit. It is not legal, medical or financial advice.",
};

export const TERMS_SECTIONS: LegalSection[] = [
  {
    heading: { ne: "सेवा", en: "The service" },
    body: [
      {
        ne: "हामी नेपाली विक्रम संवत् पात्रो, दैनिक पञ्चाङ्ग, मुहूर्त, कुण्डली र सिकाइ सामग्री देखाउँछौं। गणना खगोलीय इन्जिनमा आधारित छन्; छापिएको पात्रोसँग फरक पर्न सक्छ।",
        en: "We show a Nepali Bikram Sambat calendar, daily panchanga, muhurta, kundali and learning material. Figures come from an astronomical engine and can differ from a printed almanac.",
      },
    ],
  },
  {
    heading: { ne: "उपकरण अनुमति", en: "Device permissions" },
    body: [
      {
        ne: "स्थान, क्यामेरा र गति ऐच्छिक हुन्। तपाईंले सम्बन्धित सुविधा चलाएपछि मात्र प्रणालीले अनुमति सोध्छ। अस्वीकार गरे: सहर खोजेर पञ्चाङ्ग हेर्न सकिन्छ; आकाश नक्सा हातले घुमाउन सकिन्छ। विस्तृत विवरण गोपनीयता नीतिमा छ।",
        en: "Location, camera and motion are optional. The system asks only after you turn on the related feature. If you refuse: you can still search a city for panchanga and drag the sky map by hand. Details are in the Privacy Policy.",
      },
    ],
  },
  {
    heading: { ne: "खाता", en: "Accounts" },
    body: [
      {
        ne: "खाता ऐच्छिक हो। तपाईं आफ्नो लग-इनको जिम्मेवार हुनुहुन्छ। एप वा वेबबाट जुनसुकै बेला खाता मेटाउन सकिन्छ।",
        en: "An account is optional. You are responsible for your login. You may delete the account at any time from the app or website.",
      },
    ],
  },
  {
    heading: { ne: "स्वीकार्य प्रयोग", en: "Acceptable use" },
    body: [
      {
        ne: "सेवालाई दुरुपयोग, स्वचालित स्क्र्यापिङले अति भार, वा अरूको खातामा प्रवेश नगर्नुहोस्।",
        en: "Do not abuse the service, overload it with automated scraping, or access someone else’s account.",
      },
    ],
  },
  {
    heading: { ne: "वंशावली", en: "Family trees" },
    body: [
      {
        ne: "राख्ने अधिकार भएको र सत्य ठानेको विवरण, फोटो र कागजात मात्र राख्नुहोस्। जीवित नातेदारको अनुमति लिनुहोस्। अपमानजनक, झूटो वा अरूको गोप्य कुरा नराख्नुहोस्। हामी यस्तो सामग्री वा वृक्ष हटाउन सक्छौं।",
        en: "Add only details, photos and documents you have the right to add and believe to be true. Have the permission of living relatives. Do not add anything abusive, false or private to someone else. We may remove such content or a tree.",
      },
    ],
  },
  {
    heading: { ne: "बौद्धिक सम्पत्ति", en: "Intellectual property" },
    body: [
      {
        ne: "एप, वेबसाइट र ब्रान्ड Vedic Patro का हुन्। पञ्चाङ्ग अंक व्यक्तिगत प्रयोगका लागि हेर्न र साझा गर्न सकिन्छ।",
        en: "The app, website and brand belong to Vedic Patro. You may view and share panchanga figures for personal use.",
      },
    ],
  },
  {
    heading: { ne: "अस्वीकरण", en: "Disclaimer" },
    body: [
      {
        ne: "ज्योतिष र मुहूर्त सामग्री सांस्कृतिक/शैक्षिक प्रयोजनका लागि हुन्। महत्त्वपूर्ण निर्णय आफ्नै विवेक वा योग्य सल्लाहकारसँग गर्नुहोस्। सेवा «जस्ताको तस्तै» उपलब्ध छ।",
        en: "Jyotish and muhurta content is cultural and educational. Make important decisions with your own judgement or a qualified adviser. The service is provided as is.",
      },
    ],
  },
  {
    heading: { ne: "चार्ट", en: "Charts" },
    body: [
      {
        // Credit TradingView asks for in place of the logo on each chart (Lightweight Charts, Apache 2.0).
        ne: "बजारका चार्ट TradingView को Lightweight Charts™ (Apache 2.0 इजाजतपत्र) ले बनाइएका हुन्। TradingView वित्तीय बजार हेर्ने चार्ट प्लेटफर्म हो — https://www.tradingview.com",
        en: "Market charts are drawn with Lightweight Charts™ by TradingView (Apache 2.0 licence). TradingView is a charting platform for following financial markets — https://www.tradingview.com",
      },
    ],
  },
  {
    heading: { ne: "परिवर्तन", en: "Changes" },
    body: [
      {
        ne: "हामी यी सर्त वा गोपनीयता नीति अद्यावधिक गर्न सक्छौं। यस पृष्ठको मिति नै पछिल्लो संस्करण हो।",
        en: "We may update these terms or the privacy policy. The date on this page is the current version.",
      },
    ],
  },
  {
    heading: { ne: "सम्पर्क", en: "Contact" },
    body: [
      {
        ne: "vedicnepalpatro@gmail.com — vedicpatro.com",
        en: "vedicnepalpatro@gmail.com — vedicpatro.com",
      },
    ],
  },
];
