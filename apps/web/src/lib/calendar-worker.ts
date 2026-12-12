/// <reference lib="webworker" />
// The on-device calendar, off the page's thread: a month or year solve no longer stalls scrolling
// or taps. The page sends each calendar call here (`calendar-in-worker.ts`) and gets the payload back.
import { configureApiClient, requestJson, sharedMonthStore } from "@vedic-patro/api-client";
import { skyNotice } from "@vedic-patro/domain/astronomy/sky-notice";
import { makeLocalCalendar, type LocalCalendar } from "@vedic-patro/domain/festivals/local-calendar";

import type { CalendarWorkerReply, CalendarWorkerRequest } from "./calendar-worker-protocol";
import { browserResultStore } from "./result-store";
import { getSky } from "./sky";

// The page's tsconfig types `self` as a Window; in this file it is the worker scope.
declare const self: DedicatedWorkerGlobalScope;
const post = (reply: CalendarWorkerReply) => self.postMessage(reply);

skyNotice.subscribe(() => post({ type: "notice", approximate: skyNotice.get() }));

/** One calendar per calculation choice, so calls in flight keep the choice they were sent with. */
const calendars = new Map<string, LocalCalendar>();
const results = browserResultStore(self.location.href);
function calendarFor(request: Extract<CalendarWorkerRequest, { type: "call" }>): LocalCalendar {
  const key = JSON.stringify([request.system, request.enabled]);
  let calendar = calendars.get(key);
  if (!calendar) {
    const { system, enabled } = request;
    calendar = makeLocalCalendar({
      shared: sharedMonthStore,
      results,
      loadSky: getSky,
      system: () => system,
      enabled: () => enabled,
      onError: (error) => post({ type: "engine-error", message: String(error) }),
    });
    calendars.set(key, calendar);
  }
  return calendar;
}

self.onmessage = async (event: MessageEvent<CalendarWorkerRequest>) => {
  const request = event.data;
  if (request.type === "init") {
    // Only the sky batches and shared months are fetched from here; no route goes through `get`.
    configureApiClient({
      baseUrl: request.baseUrl,
      dataBaseUrl: request.dataBaseUrl,
      get: (path) => requestJson(request.dataBaseUrl, path),
      appendLocation: (path) => path,
      locationKey: () => "",
    });
    return;
  }
  const method: unknown = Reflect.get(calendarFor(request), request.method);
  try {
    if (typeof method !== "function") throw new Error(`no calendar method ${request.method}`);
    const value: unknown = await Reflect.apply(method, calendarFor(request), request.args);
    post({ type: "result", id: request.id, value });
  } catch (error) {
    post({ type: "failure", id: request.id, message: String(error) });
  }
};
