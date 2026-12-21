// The on-device calendar run in a worker (`calendar-worker.ts`). Each call is posted with the
// calculation the page uses; a browser without module workers, or a worker that fails to load,
// answers on the page's thread with `fallback` instead.
import { skyNotice } from "@vedic-patro/domain/astronomy/sky-notice";
import type { LocalCalendar } from "@vedic-patro/domain/festivals/local-calendar";

import type { CalendarWorkerReply, CalendarWorkerRequest } from "./calendar-worker-protocol";

type Call = Extract<CalendarWorkerRequest, { type: "call" }>;

/** A call the worker has not answered by then (a hung sky download, a stuck loop) gives up on the worker. */
const CALL_TIMEOUT_MS = 90_000;

export function calendarInWorker(
  fallback: LocalCalendar,
  options: {
    baseUrl: string;
    dataBaseUrl: string;
    choice: () => Pick<Call, "system" | "enabled">;
    onEngineError: (message: string) => void;
  },
): LocalCalendar {
  let worker: Worker | null = null;
  // Headless Chromium (the server's /og-image screenshots) runs on virtual time that never waits for a
  // worker, so the captured card stayed blank: answer on the page's thread there.
  let broken = typeof Worker === "undefined" || /HeadlessChrome/.test(globalThis.navigator?.userAgent ?? "");
  let nextId = 0;
  const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
  // A worker that cannot load or stopped answering: every call in flight, and every later one, answers on this thread.
  const fail = () => {
    broken = true;
    worker?.terminate();
    worker = null;
    for (const call of pending.values()) call.reject(new Error("calendar worker failed"));
    pending.clear();
  };

  const start = (): Worker | null => {
    if (worker || broken) return worker;
    try {
      worker = new Worker(new URL("./calendar-worker.ts", import.meta.url), { type: "module" });
    } catch {
      broken = true;
      return null;
    }
    worker.onmessage = (event: MessageEvent<CalendarWorkerReply>) => {
      const reply = event.data;
      if (reply.type === "notice") skyNotice.set(reply.approximate);
      else if (reply.type === "engine-error") options.onEngineError(reply.message);
      else {
        const call = pending.get(reply.id);
        pending.delete(reply.id);
        if (reply.type === "result") call?.resolve(reply.value);
        else call?.reject(new Error(reply.message));
      }
    };
    worker.onerror = fail;
    const init: CalendarWorkerRequest = { type: "init", baseUrl: options.baseUrl, dataBaseUrl: options.dataBaseUrl };
    worker.postMessage(init);
    return worker;
  };

  const inPage = (method: PropertyKey, args: unknown[]): Promise<unknown> => {
    const own: unknown = Reflect.get(fallback, method);
    return typeof own === "function" ? Promise.resolve(Reflect.apply(own, fallback, args)) : Promise.resolve(null);
  };

  const wrappers = new Map<PropertyKey, unknown>();
  return new Proxy(fallback, {
    get(target, key) {
      if (typeof Reflect.get(target, key) !== "function" || typeof key !== "string") return Reflect.get(target, key);
      let wrapper = wrappers.get(key);
      if (!wrapper) {
        wrapper = async (...args: unknown[]) => {
          const w = start();
          if (!w) return inPage(key, args);
          const id = (nextId += 1);
          const answer = new Promise<unknown>((resolve, reject) => pending.set(id, { resolve, reject }));
          const call: Call = { type: "call", id, method: key, args, ...options.choice() };
          const timer = setTimeout(fail, CALL_TIMEOUT_MS);
          try {
            w.postMessage(call);
            return await answer;
          } catch (error) {
            // Not sent (an argument that cannot be copied) or the worker died: answer here.
            pending.delete(id);
            if (broken || error instanceof DOMException) return inPage(key, args);
            throw error;
          } finally {
            clearTimeout(timer);
          }
        };
        wrappers.set(key, wrapper);
      }
      return wrapper;
    },
  });
}
