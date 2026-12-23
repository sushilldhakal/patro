/**
 * What the home-screen widgets show, already in the reader's language and digits.
 * One snapshot feeds both widgets (Today and Month) on both platforms.
 */

/** One row of a day's list. */
export type WidgetItem = {
  /** "१०:१५", "१०:१५–११:००" or "" for all-day */
  time: string;
  title: string;
  /** Colour and icon: a public holiday, a festival, the user's own entries, or a muhurta window. */
  kind: "holiday" | "festival" | "event" | "task" | "appointment" | "shubh" | "ashubh" | "sun";
};

export type WidgetDay = {
  /** "आज" / "भोलि" */
  title: string;
  /** "कार्तिक २५ · बुधबार" */
  sub: string;
  items: WidgetItem[];
};

/** One limb of the day's panchanga: "नक्षत्र" · "अनुराधा" · "११:५३ सम्म". */
export type WidgetAnga = { label: string; value: string; until: string };

/** Labels the layouts print, in the reader's language. */
export type WidgetLabels = {
  allDay: string;
  shubh: string;
  ashubh: string;
  sunrise: string;
  sunset: string;
  moonrise: string;
  moonset: string;
  noEntries: string;
  /** "World time" over the large Two clocks widget; "No events in the next two days" (Two-city calendar). */
  world?: string;
  noEvents?: string;
};

/** One square of the month grid. `k` holds flags: t today, h holiday, s Saturday, o outside the month, f festival, e the user's event, p Purnima, n Aunsi. */
export type WidgetCell = { d: string; a: string; k: string; /** The Moon's elongation at the day's sunrise, degrees (Moon month widget). */ m?: number };

/** What the Today widget shows on the Lock Screen (iOS), picked in Preferences → Appearance → Widgets. */
export const LOCK_STYLES = ["date", "tithi", "moon", "sun", "festival", "verse"] as const;
export type LockStyle = (typeof LOCK_STYLES)[number];
/** How the Today widget looks on the Home Screen. */
export const HOME_STYLES = ["classic", "night", "minimal", "verse"] as const;
export type HomeStyle = (typeof HOME_STYLES)[number];
/** A Home Screen widget's paper: the phone's light or dark, or always one; and what is behind it (iOS): its paper,
 *  nothing (the wallpaper), or frosted glass. Picked per widget in Widget Studio. */
export const PAPERS = ["auto", "light", "dark"] as const;
export type Paper = (typeof PAPERS)[number];
export const BACKDROPS = ["paper", "clear", "glass"] as const;
export type Backdrop = (typeof BACKDROPS)[number];
export const PLAIN_LOOK = { paper: "auto", backdrop: "paper" } as const;

/** The day's verse of the reader's picked document: "भगवद्गीता ४.११" and the verse or its meaning. */
export type WidgetVerse = { title: string; text: string; /** The verse's number alone ("२.४७"), for the round widget. */ label?: string };
/** The Weather and Clock widgets' forecast, already in the reader's units and digits; `sym` is an SF Symbol. */
export type WidgetWeather = {
  place: string;
  temp: string;
  sym: string;
  label: string;
  hi: string;
  lo: string;
  hours: { t: string; c: string; sym: string }[];
  days: { d: string; hi: string; lo: string; sym: string }[];
};

/** The Moon month widget's today: the elongation now (degrees), the lit share ("९७%"), and the next full or new moon
 *  ("पूर्णिमा") with when it falls ("भोलि", "पुष १०"). */
export type WidgetMoon = { e: number; lit: string; next: string; when: string };
/** The Two clocks widget: one city's name, offset from UTC ("UTC+5:45"), this entry's hour ("1" to "12") with the
 *  timer start for its minutes, as the Clock widget, and whether it is day there (by the hour). */
export type WidgetClock = {
  label: string;
  off: string;
  hour: string;
  from: number;
  day: boolean;
  part: string;
  /** Its hour, 0 to 23 (the City status bar's now mark). */
  h?: number;
  /** Its hours at now and 3, 6 and 9 hours on ("06:00"), for the Two-city calendar's ruler. */
  marks?: string[];
  /** Its day by the hour, 24 letters from midnight: n night, m morning, w working hours, e evening. */
  bar?: string;
  /** Its weekday and BS date there ("बुध, पुष ८"). */
  date?: string;
  /** Its hours from the first city ("-५:४५ घण्टा" style, "" for the first). */
  rel?: string;
};

/** The Countdown widget: "२" "दिन" to the reader's day (or the next festival), its name, weekday and date. */
export type WidgetCount = { title: string; n: string; unit: string; weekday: string; date: string };

export type TodayWidgetProps = {
  /** Bumps on every refresh; old snapshots without it draw the empty state. */
  v: number;
  lockStyle: LockStyle;
  /** The day's verse, for the "verse" Lock Screen style; missing = no document picked yet (or not readable). */
  verse?: WidgetVerse;
  homeStyle: HomeStyle;
  /** The Weather and Clock widgets: the forecast from this entry's hour (missing until one is fetched). */
  weather?: WidgetWeather;
  /** The Clock widget: a timer from this hour's 12-hour mark (the seconds are cut, as on the Lock Screen card), "HH"
   *  wide from 10 o'clock, and the Sun's place in its day, 0 at sunrise to 1 at sunset (missing or outside: night). */
  clockFrom?: number;
  clockWide?: boolean;
  /** "PM" / "साँझ": the part of the day beside the clock. */
  clockPart?: string;
  sunAt?: number;
  /** The Clock widget's stacked hour, "1" to "12", for this entry's hour (its minutes are a timer). */
  clockHour?: string;
  /** The Clock widget's Sun curve: sunrise, sunset and this entry's time as fractions of the local day (0 to 1). */
  sunDay?: [number, number, number];
  /** The Moon month widget's today. */
  moon?: WidgetMoon;
  /** The Two clocks widget's cities, the reader's place first (missing outside its hourly entries). */
  clocks?: WidgetClock[];
  /** The place's country or region ("NP"), and the SF Symbol globe its side of the world is on (Hour line). */
  region?: string;
  globe?: string;
  /** The Countdown widget's day as of this entry; missing: no day picked and no festival ahead. */
  count?: WidgetCount;
  /** Missing on snapshots from before Widget Studio's paper picks: auto and paper. */
  paper?: Paper;
  backdrop?: Backdrop;
  /** "कार्तिक २५, २०८३" (kept for builds that still run the first widget layout) */
  bsDate: string;
  weekday: string;
  /** "पञ्चमी" */
  tithi: string;
  /** "कार्तिक शुक्ल द्वितीया" — the lunar month, the paksha and the tithi */
  tithiFull: string;
  /** "१६:०८ सम्म" — when today's tithi ends, or "" */
  tithiUntil: string;
  /** SF Symbol for the moon's phase ("moonphase.waxing.crescent") */
  moonSymbol: string;
  /** The same phase as an emoji, for Android */
  moonEmoji: string;
  /** नक्षत्र, योग, करण, चन्द्र राशि */
  angas: WidgetAnga[];
  moonrise: string;
  moonset: string;
  /** "हेमन्त ऋतु" */
  ritu: string;
  /** The user's events, tasks and appointments (and holidays / a festival) for the coming week, by day. */
  agenda: WidgetDay[];
  labels: WidgetLabels;
  /** "शुक्ल पक्ष" */
  paksha: string;
  /** "२५" */
  day: string;
  /** "कार्तिक" */
  month: string;
  /** "२०८३" */
  year: string;
  /** "Nov 11, 2026" or "११ नोभेम्बर" */
  adDate: string;
  sunrise: string;
  sunset: string;
  /** "कार्तिक २०८३" */
  monthTitle: string;
  /** "Oct – Nov 2026" */
  monthSub: string;
  /** Sunday first: "आ", "सो" … */
  heads: string[];
  /** Whole weeks, Sunday first: 35 or 42 squares. */
  cells: WidgetCell[];
  /** Today, then tomorrow. */
  days: WidgetDay[];
  /** Festivals and holidays to come this month and next, with a date: for the month widget's list. */
  upcoming: WidgetItem[];
  /** "केही छैन" */
  empty: string;
  /** Opens the app on today. */
  url: string;
  /** Old layout fields */
  festival: string;
  festivalWhen: string;
  event: string;
  eventWhen: string;
};

export const EMPTY_WIDGET_PROPS: TodayWidgetProps = {
  v: 0,
  lockStyle: "date",
  homeStyle: "classic",
  bsDate: "",
  weekday: "",
  tithi: "",
  tithiFull: "",
  tithiUntil: "",
  moonSymbol: "moonphase.waxing.crescent",
  moonEmoji: "",
  angas: [],
  moonrise: "",
  moonset: "",
  ritu: "",
  agenda: [],
  labels: { allDay: "", shubh: "", ashubh: "", sunrise: "", sunset: "", moonrise: "", moonset: "", noEntries: "" },
  paksha: "",
  day: "",
  month: "",
  year: "",
  adDate: "",
  sunrise: "",
  sunset: "",
  monthTitle: "",
  monthSub: "",
  heads: [],
  cells: [],
  days: [],
  upcoming: [],
  empty: "",
  url: "vedicpatro://",
  festival: "",
  festivalWhen: "",
  event: "",
  eventWhen: "",
};
