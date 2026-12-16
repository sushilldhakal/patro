/** What the Lock Screen Panchanga card (a Live Activity, iOS) shows, already in the reader's language. */
export const CARD_LOOKS = ["night", "day", "saffron"] as const;
export type CardLook = (typeof CARD_LOOKS)[number];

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
};
