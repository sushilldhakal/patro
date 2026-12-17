/** What the Lock Screen Panchanga card (a Live Activity, iOS) shows, already in the reader's language. */
export const CARD_LOOKS = ["night", "day"] as const;
export type CardLook = (typeof CARD_LOOKS)[number];

/** What the Dynamic Island shows beside the Moon: the BS date, another city's clock, the temperature or the rising lagna. */
export const ISLAND_SHOWS = ["date", "city", "temp", "lagna"] as const;
export type IslandShow = (typeof ISLAND_SHOWS)[number];

/** Cities for the Dynamic Island clock: where Nepali families most often live. */
export const CARD_CITIES = [
  { id: "kathmandu", tz: "Asia/Kathmandu", en: "Kathmandu", ne: "काठमाडौं" },
  { id: "delhi", tz: "Asia/Kolkata", en: "Delhi", ne: "दिल्ली" },
  { id: "dubai", tz: "Asia/Dubai", en: "Dubai", ne: "दुबई" },
  { id: "doha", tz: "Asia/Qatar", en: "Doha", ne: "दोहा" },
  { id: "riyadh", tz: "Asia/Riyadh", en: "Riyadh", ne: "रियाद" },
  { id: "kualalumpur", tz: "Asia/Kuala_Lumpur", en: "Kuala Lumpur", ne: "क्वालालम्पुर" },
  { id: "seoul", tz: "Asia/Seoul", en: "Seoul", ne: "सोल" },
  { id: "tokyo", tz: "Asia/Tokyo", en: "Tokyo", ne: "टोकियो" },
  { id: "hongkong", tz: "Asia/Hong_Kong", en: "Hong Kong", ne: "हङकङ" },
  { id: "sydney", tz: "Australia/Sydney", en: "Sydney", ne: "सिड्नी" },
  { id: "melbourne", tz: "Australia/Melbourne", en: "Melbourne", ne: "मेलबर्न" },
  { id: "london", tz: "Europe/London", en: "London", ne: "लन्डन" },
  { id: "newyork", tz: "America/New_York", en: "New York", ne: "न्युयोर्क" },
  { id: "toronto", tz: "America/Toronto", en: "Toronto", ne: "टोरन्टो" },
  { id: "dallas", tz: "America/Chicago", en: "Dallas", ne: "डालस" },
  { id: "sanfrancisco", tz: "America/Los_Angeles", en: "San Francisco", ne: "सान फ्रान्सिस्को" },
] as const;
export type CardCityId = (typeof CARD_CITIES)[number]["id"];

export type PanchangaCardProps = {
  look: CardLook;
  weekday: string;
  day: string;
  month: string;
  year: string;
  adDate: string;
  tithiFull: string;
  tithiUntil: string;
  moonSymbol: string;
  sunrise: string;
  sunset: string;
  /** The next festival and when: "पुष १५ · तमु ल्होसार" */
  festival: string;
  island: IslandShow;
  /** Beside the Moon in the Dynamic Island (date, temperature or lagna; empty for the city clock). */
  islandText: string;
  /** The line in the expanded Dynamic Island: "लग्न मकर · १३:४२ सम्म", "काठमाडौं". */
  islandDetail: string;
  /** City clock: the city's last midnight (ms); the island counts the time from it. 0 = none. */
  cityFrom: number;
  /** The yoga and karana in force: "योग शिव · करण बव". */
  limbs: string;
};
