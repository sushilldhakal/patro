/**
 * The kundali report stream is bounded: a body past the size cap, or one that stalls after the
 * headers, ends with an error instead of holding the page (and its buffer) forever.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { configureApiClient, streamKundaliReport } from "../src/client";
import { NetworkError, TimeoutError } from "../src/http";

const realFetch = globalThis.fetch;
const moment = { date: "2000-01-01", time: "06:00" } as Parameters<typeof streamKundaliReport>[0];

function serve(body: ReadableStream<Uint8Array>) {
  globalThis.fetch = (async () =>
    new Response(body, { status: 200, headers: { "content-type": "application/x-ndjson" } })) as unknown as typeof fetch;
}

beforeEach(() => {
  configureApiClient({
    baseUrl: "https://x/api",
    dataBaseUrl: "https://x/api/v1",
    get: async () => ({}) as never,
    appendLocation: (p) => p,
    locationKey: () => "",
  });
});
afterEach(() => {
  globalThis.fetch = realFetch;
  mock.timers.reset();
});

test("a normal report streams every record", async () => {
  const lines = ['{"kind":"header"}', '{"kind":"meta"}', '{"kind":"done"}'].join("\n") + "\n";
  serve(new Response(lines).body!);
  const seen: string[] = [];
  await streamKundaliReport(moment, undefined, { lang: "ne" }, (r) => seen.push((r as { kind: string }).kind));
  assert.deepEqual(seen, ["header", "meta", "done"]);
});

test("a body past the size cap is cut off", async () => {
  const chunk = new TextEncoder().encode(`{"kind":"section","text":"${"x".repeat(1_000_000)}"}\n`);
  let sent = 0;
  serve(
    new ReadableStream({
      pull(controller) {
        if (sent++ > 10) controller.close();
        else controller.enqueue(chunk);
      },
    }),
  );
  await assert.rejects(streamKundaliReport(moment, undefined, {}, () => {}), (e) => e instanceof NetworkError && /too large/.test(e.message));
});

test("a body that stalls after the headers times out", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  serve(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"kind":"header"}\n'));
        // …and then nothing more, ever.
      },
    }),
  );
  const done = streamKundaliReport(moment, undefined, {}, () => {});
  await new Promise((r) => setImmediate(r));
  mock.timers.tick(60_000);
  await assert.rejects(done, (e) => e instanceof TimeoutError);
});

test("the cap counts bytes: Devanagari under 4M characters but over 4 MiB is cut off", async () => {
  // 3 bytes a character: 1.5M characters is ~4.5 MB.
  const chunk = new TextEncoder().encode(`{"kind":"section","text":"${"क".repeat(500_000)}"}\n`);
  let sent = 0;
  serve(
    new ReadableStream({
      pull(controller) {
        if (sent++ >= 3) controller.close();
        else controller.enqueue(chunk);
      },
    }),
  );
  await assert.rejects(streamKundaliReport(moment, undefined, {}, () => {}), (e) => e instanceof NetworkError && /too large/.test(e.message));
});

test("a body with no stream is read only when it declares a size under the cap", async () => {
  const noStream = (headers: Record<string, string>) =>
    (globalThis.fetch = (async () => ({
      ok: true,
      status: 200,
      body: null,
      headers: new Headers(headers),
      text: async () => '{"kind":"section","text":"ok"}\n',
    })) as unknown as typeof fetch);
  noStream({});
  await assert.rejects(streamKundaliReport(moment, undefined, {}, () => {}), (e) => e instanceof NetworkError);
  noStream({ "content-length": String(5 * 1024 * 1024) });
  await assert.rejects(streamKundaliReport(moment, undefined, {}, () => {}), (e) => e instanceof NetworkError);
  noStream({ "content-length": "31" });
  const got: unknown[] = [];
  await streamKundaliReport(moment, undefined, {}, (r) => got.push(r));
  assert.equal(got.length, 1);
});
