/** What the Lock Screen Panchanga card (a Live Activity, iOS) shows, already in the reader's language. */
export const CARD_LOOKS = ["night", "day"] as const;
export type CardLook = (typeof CARD_LOOKS)[number];

/** What the Dynamic Island shows beside its picture: the BS date, another city's clock, the weather, the Moon's lit share or the rising lagna. */
export const ISLAND_SHOWS = ["date", "city", "temp", "moon", "lagna"] as const;
export type IslandShow = (typeof ISLAND_SHOWS)[number];

/** The Dynamic Island's picture: the Moon in its phase, or the sky (the Sun by day, the Moon by night). */
export const ISLAND_PICTURES = ["moon", "sky"] as const;
export type IslandPicture = (typeof ISLAND_PICTURES)[number];

/** The card's text size: the date and tithi grow; the small rows stay readable. */
export const CARD_SIZES = ["small", "medium", "large"] as const;
export type CardSize = (typeof CARD_SIZES)[number];

/** The card's layout: the BS date large, or two cities' clocks. */
export const CARD_LAYOUTS = ["panchanga", "cities"] as const;
export type CardLayout = (typeof CARD_LAYOUTS)[number];

/** What the reader can put on the card besides the date. */
export const CARD_PARTS = ["tithi", "limbs", "daylight", "festival", "calendar", "tasks", "weather"] as const;
export type CardPart = (typeof CARD_PARTS)[number];

/** When the card is up: always, or only while the chosen weather is here or due within three hours. */
export const CARD_WHEN = ["always", "weather"] as const;
export type CardWhen = (typeof CARD_WHEN)[number];
export const WATCH_WEATHER = ["rain", "snow", "storm", "fog"] as const;
export type WatchWeather = (typeof WATCH_WEATHER)[number];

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
  size: CardSize;
  layout: CardLayout;
  weekday: string;
  day: string;
  month: string;
  year: string;
  adDate: string;
  tithiFull: string;
  tithiUntil: string;
  /** The tithi line is on the card (the Dynamic Island shows it either way). */
  tithiOn: boolean;
  moonSymbol: string;
  sunrise: string;
  sunset: string;
  /** The next festival and when: "पुष १५ · तमु ल्होसार"; empty = not on the card. */
  festival: string;
  /** Sunrise to sunset (by day) or sunset to sunrise (by night) as ms, for the live bar; 0 = no daylight row. */
  dayFrom: number;
  dayTo: number;
  /** The bar's ends as clock text, and whether it is the night's bar. */
  dayStart: string;
  dayEnd: string;
  dayNight: boolean;
  /** The reader's next calendar entry and next task: "१४:३० · डाक्टर"; empty = none or not on the card. */
  event: string;
  task: string;
  /** The weather now: "बदली · १८° · २२°/९°", with its SF Symbol; empty = not on the card. */
  weather: string;
  weatherIcon: string;
  /** Two cities: names, their last 12-hour marks (ms) for the live clocks, and whether the hour has two digits
   *  (10 to 12 o'clock); empty name = not in that layout. */
  cityA: string;
  cityAFrom: number;
  cityAWide: boolean;
  cityB: string;
  cityBFrom: number;
  cityBWide: boolean;
  /** The Dynamic Island's picture (an SF Symbol) and the small symbol beside its text ("" = none). */
  islandSymbol: string;
  islandIcon: string;
  island: IslandShow;
  /** Beside the Moon in the Dynamic Island (date, temperature or lagna; empty for the city clock). */
  islandText: string;
  /** The line in the expanded Dynamic Island: "लग्न मकर · १३:४२ सम्म", "काठमाडौं". */
  islandDetail: string;
  /** City clock: the city's last 12-hour mark (ms); the island counts the time from it. 0 = none. */
  cityFrom: number;
  cityWide: boolean;
  /** The yoga and karana in force: "योग शिव · करण बव"; empty = not on the card. */
  limbs: string;
};
