/**
 * A runtime check on what the server sends back. The TypeScript types only describe what we expect;
 * if a reply is not JSON data, or drops a list a page loops over, the request fails here (the page
 * shows its error state and can retry) instead of the page crashing while it renders.
 *
 * Only the fields pages cannot render without are listed: extra or missing optional fields stay fine.
 */
import { ApiError } from "./http";

type Kind = "array" | "object";

/** Path (without base URL, query included) → required top-level fields. First match wins. */
const SHAPES: [RegExp, Record<string, Kind>][] = [
  [/^\/nepal\/patro\/\d+\/\d+/, { days: "array" }],
  [/^\/nepal\/festivals\/upcoming/, { festivals: "array" }],
  [/^\/nepal\/festivals\?/, { festivals: "array" }],
  [/^\/nepal\/holidays\?/, { holidays: "array" }],
  [/^\/nepal\/sait\/\d+\/[a-z_]+(\?|$)/, { months: "array" }],
  [/^\/nepal\/gochar\//, { gochar: "object" }],
  [/^\/nepse\/live/, { stocks: "array" }],
  [/^\/news\/feed/, { stories: "array", top_stories: "array" }],
  // Only the paged form (with a query) carries verses; the bare path is the chapter detail.
  [/^\/documents\/[^/]+\/chapters\/\d+\?/, { verses: "array" }],
  [/^\/veda\/daily/, { shloka: "object" }],
  [/^\/weather\/forecast/, { forecast: "object" }],
];

function kindOf(value: unknown): Kind | "other" {
  if (Array.isArray(value)) return "array";
  return value !== null && typeof value === "object" ? "object" : "other";
}

/** Returns `body` when it has the shape pages need for `path`; throws an {@link ApiError} otherwise. */
export function checkResponse<T>(path: string, body: unknown): T {
  const bad = (why: string) => new ApiError(502, `Unexpected response: ${why}`, path);
  if (kindOf(body) === "other") throw bad(body === null ? "null" : typeof body);
  const shape = SHAPES.find(([re]) => re.test(path))?.[1];
  if (shape && !Array.isArray(body)) {
    for (const [key, kind] of Object.entries(shape)) {
      const got = kindOf((body as Record<string, unknown>)[key]);
      if (got !== kind) throw bad(`${key} is not ${kind === "array" ? "a list" : "an object"}`);
    }
  }
  return body as T;
}
