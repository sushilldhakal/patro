/**
 * How both apps talk HTTP to the API: errors, timeouts, query strings and
 * JSON parsing, written once. Each app still chooses its transport (the
 * website calls fetch; the app also answers from its offline download), but
 * every request goes through these helpers.
 */

import {
  DEFAULT_AYANAMSHA,
  API_DEFAULT_CALCULATION_SYSTEM,
  withCalculation,
  type Calculation,
} from "@vedic-patro/domain/calendar/calculation-system";

// ─── Errors ───────────────────────────────────────────────────────────────────

/** Error from a failed API call, carrying the backend's own explanation. */
export class ApiError extends Error {
  status: number;
  /** The backend's `detail` — e.g. why a date is out of range. */
  detail: string | undefined;
  /** The request path (without the base URL). */
  path: string;

  constructor(status: number, detail: string | undefined, path: string, message?: string) {
    super(message ?? (detail ? `API ${status}: ${detail}` : `API ${status}: ${path}`));
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.path = path;
  }
}

/**
 * The server could not be reached (offline, DNS, TLS, CORS, connection reset).
 * A `TypeError`, as `fetch()` itself rejects with, so code that already treats
 * `TypeError` as "no connection" keeps working.
 */
export class NetworkError extends TypeError {
  path: string;
  constructor(path: string, cause?: unknown, message?: string) {
    super(message ?? `Network error: ${path}`, cause === undefined ? undefined : { cause });
    this.name = "NetworkError";
    this.path = path;
  }
}

/** No response arrived within the timeout. Also a {@link NetworkError}. */
export class TimeoutError extends NetworkError {
  timeoutMs: number;
  constructor(path: string, timeoutMs: number) {
    super(path, undefined, `Timed out after ${timeoutMs} ms: ${path}`);
    this.name = "TimeoutError";
    this.timeoutMs = timeoutMs;
  }
}

/**
 * The backend's explanation from an error response: FastAPI's `detail` string,
 * or the first message of a validation error list.
 */
export async function errorDetail(res: Response): Promise<string | undefined> {
  try {
    const body = await res.clone().json();
    if (typeof body?.detail === "string") return body.detail;
    if (Array.isArray(body?.detail) && typeof body.detail[0]?.msg === "string") return body.detail[0].msg;
  } catch {
    /* non-JSON error body */
  }
  return undefined;
}

/** An {@link ApiError} for a non-OK response, with the backend's `detail`. */
export async function apiErrorFrom(res: Response, path: string): Promise<ApiError> {
  return new ApiError(res.status, await errorDetail(res), path);
}

/** True for errors that mean "could not reach the server" rather than "the server said no". */
export function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError;
}

// ─── Timeouts ─────────────────────────────────────────────────────────────────

/**
 * How long a request may wait for its response. Matches the API proxy's
 * `proxy_read_timeout` (apps/rust/deploy/nginx/*.conf): a request the server is
 * still answering is never cut short, but a hung connection (common on mobile
 * networks, where fetch has no timeout of its own) does end.
 */
export const DEFAULT_TIMEOUT_MS = 120_000;

export interface RequestOptions extends RequestInit {
  /** Milliseconds to wait for the response (headers only for {@link fetchWithTimeout}); `null` waits forever. */
  timeoutMs?: number | null;
}

// ─── Calculation system ───────────────────────────────────────────────────────

let calculationFor: (path: string) => Calculation = () => ({ system: API_DEFAULT_CALCULATION_SYSTEM, ayanamsha: DEFAULT_AYANAMSHA });

/**
 * Which calculation (drik / Surya Siddhanta, and drik's ayanamsha) each request asks
 * for, by path. Both apps send the reader's choice on every request. Without a resolver,
 * requests ask for drik with Lahiri, which the API also assumes without the parameters.
 */
export function setCalculationResolver(resolve: (path: string) => Calculation): void {
  calculationFor = resolve;
}

/** `url` with the `siddhanta` / `ayanamsha` parameters the resolver asks for on `path`. */
export function withRequestCalculation(url: string, path: string): string {
  return withCalculation(url, calculationFor(path));
}

/**
 * `fetch` with a timeout, and with "could not connect" turned into a
 * {@link NetworkError}. A caller's own `signal` still aborts the request with
 * the usual `AbortError`, so cancelled queries stay cancelled, not failed.
 */
export function fetchWithTimeout(url: string, path: string, options: RequestOptions = {}): Promise<Response> {
  return fetchWithin(url, path, options, async (res) => res);
}

const NULL_BODY_STATUS = new Set([101, 204, 205, 304]);

/**
 * {@link fetchWithTimeout} for a text or JSON answer, with the whole body read inside the timeout and
 * handed back as a plain `Response`: a server that sends headers and then drips the body (or stalls)
 * cannot hang the caller. Read as text, not bytes: React Native's `Response` decodes byte bodies as
 * Latin-1, which would garble Devanagari. Only the content type is kept of the headers.
 */
export function fetchBuffered(url: string, path: string, options: RequestOptions = {}): Promise<Response> {
  return fetchWithin(url, path, options, async (res) => {
    const body = NULL_BODY_STATUS.has(res.status) ? null : await res.text();
    const type = res.headers.get("content-type");
    return new Response(body, { status: res.status, statusText: res.statusText, headers: type ? { "content-type": type } : {} });
  });
}

/** GET a binary file (a `.cheb` sky file), its body inside the timeout. */
export function requestBytes(url: string, path: string, options: RequestOptions = {}): Promise<Uint8Array> {
  return fetchWithin(url, path, options, async (res) => {
    if (!res.ok) throw await apiErrorFrom(res, path);
    return new Uint8Array(await res.arrayBuffer());
  });
}

/** The fetch, and `read` of its response, under one timeout (and the caller's `signal`). */
async function fetchWithin<T>(url: string, path: string, options: RequestOptions, read: (res: Response) => Promise<T>): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal: callerSignal, ...init } = options;
  const controller = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => controller.abort(callerSignal?.reason);
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort(callerSignal.reason);
    else callerSignal.addEventListener("abort", onCallerAbort, { once: true });
  }
  const timer =
    timeoutMs == null
      ? undefined
      : setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs);
  try {
    return await read(await fetch(withRequestCalculation(url, path), { ...init, signal: controller.signal }));
  } catch (error) {
    if (timedOut && timeoutMs != null) throw new TimeoutError(path, timeoutMs);
    if (callerSignal?.aborted) throw error;
    // Expo's native fetch rejects with a plain Error, "fetch failed: …", not a TypeError.
    if (error instanceof TypeError || (error instanceof Error && error.message.startsWith("fetch failed:")))
      throw new NetworkError(path, error);
    throw error;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    callerSignal?.removeEventListener("abort", onCallerAbort);
  }
}

/**
 * `fetch` of another host (no calculation parameters added) with `read` of its answer under one
 * timeout: a stalled connection or a body that drips in rejects instead of hanging.
 */
export async function fetchWithDeadline<T>(url: string, ms: number, read: (res: Response) => Promise<T>, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await read(await fetch(url, { ...init, signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
}

/** GET (or any method) a JSON endpoint: timeout, error mapping and parsing in one. */
export function requestJson<T>(baseUrl: string, path: string, options: RequestOptions = {}): Promise<T> {
  return fetchWithin(`${baseUrl}${path}`, path, options, async (res) => {
    if (!res.ok) throw await apiErrorFrom(res, path);
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  });
}

// ─── Query strings ────────────────────────────────────────────────────────────

export type QueryValue = string | number | boolean | Date | null | undefined;

/**
 * Query parameters in the order given, leaving out `null`/`undefined` (an
 * optional field the caller did not set is not sent). Dates are sent as ISO
 * strings, booleans as `true`/`false`.
 */
export function queryParams(params: Record<string, QueryValue | readonly QueryValue[]>): URLSearchParams {
  const out = new URLSearchParams();
  const put = (key: string, value: QueryValue) => {
    if (value == null) return;
    out.append(key, value instanceof Date ? value.toISOString() : String(value));
  };
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) for (const v of value) put(key, v);
    else put(key, value as QueryValue);
  }
  return out;
}

/** `path?query` (or `path&query` when the path already has one); unchanged when there is nothing to add. */
export function withQuery(path: string, params: Record<string, QueryValue | readonly QueryValue[]> | URLSearchParams): string {
  const qs = (params instanceof URLSearchParams ? params : queryParams(params)).toString();
  if (!qs) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${qs}`;
}
