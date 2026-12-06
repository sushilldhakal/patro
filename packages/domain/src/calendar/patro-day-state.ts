import type { Era, Language } from "./era";

/** The calendar a day is shown in, and the UI language. */
export type PatroDisplayContext = {
  era: Era;
  language: Language;
};

/** Which day a page asks for: a Julian Day, today, or a typed date in some era. */
export type PatroDayFetchState =
  | { kind: "jd"; jd: number; display: PatroDisplayContext }
  | { kind: "today"; display: PatroDisplayContext }
  | {
      kind: "input";
      inputEra: Era;
      year: number;
      month: number;
      day: number;
      display: PatroDisplayContext;
    };
