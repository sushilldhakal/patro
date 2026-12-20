/** What the Lock Screen Panchanga card (a Live Activity, iOS) shows, already in the reader's language. */
export const CARD_LOOKS = ["night", "day"] as const;
export type CardLook = (typeof CARD_LOOKS)[number];
/** The choghadiya strip under the bar: shubh green, ashubh red; chara takes the card's muted ink. */
export const CHOGHA_COLOR = { g: "#34C759", b: "#FF453A" } as const;

/** What the Dynamic Island can show on each side of the camera: the Moon in its phase, the sky (the Sun by day, the
 *  Moon by night), the BS date, another city's clock, the weather, the Moon's lit share or the rising lagna. */
export const ISLAND_ITEMS = ["moon", "sky", "date", "city", "temp", "lit", "lagna"] as const;
export type IslandItem = (typeof ISLAND_ITEMS)[number];
/** The island's picks, in the reader's order, one to three: the first alone when another app shares the island,
 *  the first and second either side of the camera, all three when the island is held. */
export const ISLAND_MAX = 3;
/** One pick of the Dynamic Island: a symbol, text, or a city's clock counting from its 12-hour mark (`from`, ms;
 *  `wide` from 10 o'clock), and its name (`label`) under it when the island is held. */
export type IslandBit = { k: IslandItem; sym?: string; text?: string; from?: number; wide?: boolean; label?: string };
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

/** A city for the card's clocks: one of the reader's saved places (its name and time zone). */
export type CardPlace = { label: string; tz: string };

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
  /** The next festival and when: "पुष १५ · तमु ल्होसार"; empty = none. */
  festival: string;
  /** Sunrise to sunset (by day) or sunset to sunrise (by night) as ms, for the live bar; 0 = none. */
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
  /** The expanded Dynamic Island's picture (an SF Symbol; "" = the Moon). */
  islandSymbol: string;
  /** The compact Dynamic Island's two sides, in the reader's order. Missing (props from before them): the picture
   *  on the left, `islandText` (or the date) on the right. */
  islandLeft?: IslandBit[];
  islandRight?: IslandBit[];
  islandText?: string;
  /** The expanded Dynamic Island's line for the picked lagna, weather and city: "लग्न मकर · १३:४२ सम्म · काठमाडौं". */
  islandDetail: string;
  /** The yoga and karana in force: "योग शिव · करण बव"; empty = none. */
  limbs: string;
  /** The card's panchanga line: the nakshatra, yoga and karana in force, "नक्षत्र अश्विनी · योग शिव · करण बव".
   *  Missing (props from before it): `limbs`. */
  angas?: string;
  /** The nakshatra in force and its end: "नक्षत्र पूर्वाषाढा · ०८:३७ सम्म" (the expanded Dynamic Island). */
  nakshatra?: string;
  /** Whether the yoga and karana, the festival row and the daylight bar are on the card; the expanded Dynamic
   *  Island shows them either way. Missing (props from before these flags) = on. */
  limbsOn?: boolean;
  festivalOn?: boolean;
  daylightOn?: boolean;
  /** The bar's eight choghadiya, in order: "g" shubh, "b" ashubh, "n" chara (neither); missing = no strip. */
  chogha?: string;
};
