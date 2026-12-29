import { mock, test } from "node:test";
import assert from "node:assert/strict";
import {
  buildCityTable,
  configureStaticData,
  chapterPageRange,
  haversineKm,
  nearestInRows,
  searchCityRows,
  staticFileFor,
  staticFileUrl,
  staticFolder,
  staticChapterPage,
  staticResponseFor,
  staticShapeOk,
  valueKey,
  verseLabelForms,
} from "../src/static-data";

test("a static file of the wrong shape is a miss, so the API answers", () => {
  assert.equal(staticShapeOk("documents/index.json", { count: 0, documents: [] }), true);
  assert.equal(staticShapeOk("documents/index.json", { detail: "Not Found" }), false);
  assert.equal(staticShapeOk("documents/rigveda.json", { slug: "rigveda" }), true);
  assert.equal(staticShapeOk("documents/rigveda/3.json", []), false);
  assert.equal(staticShapeOk("festivals/bs/2082-ne.json", { festivals: [] }), true);
  assert.equal(staticShapeOk("holidays/ad/2026-en.json", null), false);
  assert.equal(staticShapeOk("news/feed-ne.json", { stories: [] }), true);
  assert.equal(staticShapeOk("metals/history.json", { days: "x" }), false);
  // The reader's chapter files, the verse-detail files and the city table, shaped as published.
  assert.equal(staticShapeOk("documents/rigveda/1/index.json", { header: {}, total: 191, orders: [], labels: [], chunk: 200 }), true);
  assert.equal(staticShapeOk("documents/rigveda/1/index.json", { detail: "Not Found" }), false);
  assert.equal(staticShapeOk("documents/rigveda/1/c0.json", [{ id: 1 }]), true);
  assert.equal(staticShapeOk("documents/rigveda/1/c0.json", { slug: "rigveda" }), false);
  assert.equal(staticShapeOk("veda/details/devata/agni/index.json", { slugs: [], chunk: 200 }), true);
  assert.equal(staticShapeOk("veda/details/devata/agni/c1.json", []), true);
  assert.equal(staticShapeOk("cities/all.json", [[362, "Shahrak-e Qods"]]), true);
  assert.equal(staticShapeOk("cities/all.json", { detail: "x" }), false);
});

test("API paths map to their static files, and only static ones do", () => {
  assert.equal(staticFileFor("/nepal/cities/popular"), "cities/popular.json");
  assert.equal(staticFileFor("/documents?v=7"), "documents/index.json");
  assert.equal(staticFileFor("/documents/rigveda"), "documents/rigveda.json");
  assert.equal(staticFileFor("/documents/rigveda/chapters/3?siddhanta=drik&ayanamsha=lahiri"), "documents/rigveda/3.json");
  assert.equal(staticFileFor("/veda/details/rishi/values?slug=rigveda&v=7"), "veda/details/rishi/values-rigveda.json");
  assert.equal(staticFileFor("/veda/details/rishi/values?v=7"), "veda/details/rishi/values.json");
  // paged chapters, searches and anything with its own parameters stay on the API
  assert.equal(staticFileFor("/documents/rigveda/chapters/3?limit=40&v=7"), null);
  assert.equal(staticFileFor("/documents/rigveda?slug=x"), null);
  assert.equal(staticFileFor("/nepal/cities/search?q=kath"), null);
  assert.equal(staticFileFor("/documents/..%2Fx"), null);
  assert.equal(staticFileFor("/veda/details/rishi?value=x"), null);
});

const row = (id: number, lat: number, lon: number, country = "NP", population = 1) =>
  [id, `c${id}`, `c${id}`, lat, lon, country, population, "Asia/Kathmandu", null, null] as const;

test("nearest city follows the server's box, population and tie rules", () => {
  const rows = [row(3, 27.71, 85.32), row(1, 27.7, 85.3), row(2, 27.7, 85.3, "NP", 0), row(9, 30, 85.3)];
  assert.equal(nearestInRows(rows as never, 27.7, 85.3)?.id, 1);
  // equal distance: the later candidate in (lat, id) order wins
  const tie = [row(5, 27.7, 85.31), row(4, 27.7, 85.31)];
  assert.equal(nearestInRows(tie as never, 27.7, 85.3)?.id, 5);
  // nothing within 60 km → null (the API widens the search)
  assert.equal(nearestInRows([row(9, 30, 85.3)] as never, 27.7, 85.3), null);
  assert.equal(nearestInRows(rows as never, 27.7, 85.3, "IN"), null);
  assert.ok(Math.abs(haversineKm(27.7, 85.3, 28.2, 83.98) - 141.5) < 1);
});

test("chapter pages pick the route's verses", () => {
  const orders = [10, 20, 30, 40, 50];
  const labels = ["1", "2", "3", "4", "5"];
  assert.deepEqual(chapterPageRange(orders, labels, { limit: 2 }), [0, 2]);
  assert.deepEqual(chapterPageRange(orders, labels, { cursor: 20, limit: 2 }), [2, 4]);
  assert.deepEqual(chapterPageRange(orders, labels, { cursor: 50, limit: 2 }), [5, 5]);
  assert.deepEqual(chapterPageRange(orders, labels, { cursor: 40, direction: "prev", limit: 2 }), [1, 3]);
  assert.deepEqual(chapterPageRange(orders, labels, { direction: "prev", limit: 2 }), [3, 5]);
  // centred on the verse, shifted when it is near an end; Devanagari digits find Latin labels
  assert.deepEqual(chapterPageRange(orders, labels, { verse: "३", limit: 3 }), [1, 4]);
  assert.deepEqual(chapterPageRange(orders, labels, { verse: "5", limit: 3 }), [2, 5]);
  assert.equal(chapterPageRange(orders, labels, { verse: "9" }), null);
  assert.deepEqual(verseLabelForms(" १.२ "), ["१.२", "1.2"]);
});

test("detail values hash like the exporter", () => {
  assert.equal(valueKey(""), "cbf29ce484222325");
  assert.equal(valueKey("a"), "af63dc4c8601ec8c");
});

test("city search matches the reader's text literally, folding ASCII only, as the server does", () => {
  const r = (id: number, name: string, population: number) => [id, name, name, 0, 0, "NP", population, "UTC", "3", null] as never;
  const table = buildCityTable([r(1, "Kathmandu", 100), r(2, "Ñepal", 10)]);
  assert.deepEqual(searchCityRows(table, "MAN", 5).map((c) => c.id), [1]);
  assert.deepEqual(searchCityRows(table, "k_th", 5), [], "_ is not a wildcard");
  assert.deepEqual(searchCityRows(table, "%", 5), [], "% is not a wildcard");
  assert.deepEqual(searchCityRows(table, "ñ", 5), [], "non-ASCII case is not folded");
});

test("city search groups duplicates and ranks exact, prefix, then population", () => {
  const r = (id: number, name: string, country: string, population: number, admin1: string | null = "3") =>
    [id, name, name, 0, 0, country, population, "UTC", admin1, null] as never;
  const table = buildCityTable([r(1, "Pokhara", "NP", 100), r(2, "Pokhara", "NP", 500), r(3, "Old Pokhara", "IN", 900), r(4, "Pokhara Bazar", "IN", 50)]);
  assert.deepEqual(
    searchCityRows(table, "pokhara", 10).map((c) => c.id),
    [2, 4, 3],
  );
});

test("a republished folder overrides the base version, nothing else does", () => {
  assert.equal(staticFolder("documents/rigveda/3/c0.json"), "documents/rigveda");
  assert.equal(staticFolder("documents/rigveda.json"), "documents");
  assert.equal(staticFolder("veda/details/rishi/values.json"), "veda/details");
  const m = { version: "1", dirs: { "documents/rigveda": "2", documents: "3", bad: "../x" } };
  assert.match(staticFileUrl(m, "documents/rigveda/3.json"), /\/v2\/documents\/rigveda\/3\.json$/);
  assert.match(staticFileUrl(m, "documents/rigveda.json"), /\/v3\/documents\/rigveda\.json$/);
  assert.match(staticFileUrl(m, "documents/samaveda/1.json"), /\/v1\//);
  assert.match(staticFileUrl(m, "bad/x/y.json"), /\/v1\//);
  assert.match(staticFileUrl({ version: "1" }, "cities/popular.json"), /\/v1\/cities\/popular\.json$/);
});

test("a republished file beats its folder, which beats the base version", () => {
  const m = {
    version: "1",
    dirs: { "documents/rigveda": "2" },
    files: { "documents/index.json": "4", "documents/rigveda/3.json": "5", "documents/x.json": "../y" },
  };
  assert.match(staticFileUrl(m, "documents/index.json"), /\/v4\/documents\/index\.json$/);
  assert.match(staticFileUrl(m, "documents/rigveda/3.json"), /\/v5\//);
  assert.match(staticFileUrl(m, "documents/rigveda/4.json"), /\/v2\//);
  assert.match(staticFileUrl(m, "documents/samaveda.json"), /\/v1\//);
  // a bad file version falls through to the folder, then the base
  assert.match(staticFileUrl(m, "documents/x.json"), /\/v1\//);
  assert.match(staticFileUrl({ ...m, dirs: { documents: "3" } }, "documents/x.json"), /\/v3\//);
});

test("a manifest older than 10 minutes is read again, so newly published documents show up", async () => {
  const urls: string[] = [];
  let version = "v1";
  mock.method(globalThis, "fetch", async (url: string) => {
    urls.push(url);
    return new Response(JSON.stringify(url.endsWith("manifest.json") ? { version } : []), { status: 200 });
  });
  let now = 1_000_000;
  mock.method(Date, "now", () => now);
  configureStaticData("https://static.test");
  await staticResponseFor("/documents");
  version = "v2";
  now += 5 * 60_000;
  await staticResponseFor("/documents");
  now += 6 * 60_000;
  await staticResponseFor("/documents");
  mock.restoreAll();
  configureStaticData(null);
  assert.deepEqual(urls.filter((u) => u.includes("/documents/")), [
    "https://static.test/vv1/documents/index.json",
    "https://static.test/vv1/documents/index.json",
    "https://static.test/vv2/documents/index.json",
  ]);
});

test("a chapter index malformed below its top level is a miss, not a thrown error", async () => {
  // Passes staticShapeOk (chunk > 0) but has no orders/labels lists.
  mock.method(globalThis, "fetch", async (url: string) =>
    new Response(JSON.stringify(url.endsWith("manifest.json") ? { version: "m1" } : { chunk: 50, orders: null }), { status: 200 }),
  );
  configureStaticData("https://static.test");
  try {
    assert.equal(await staticChapterPage("gita", 1, {}), null);
  } finally {
    mock.restoreAll();
    configureStaticData(null);
  }
});
