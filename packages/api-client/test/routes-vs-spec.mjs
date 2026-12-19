#!/usr/bin/env node
/**
 * The Rust route table (apps/rust/crates/api/src/routes/mod.rs) against the published
 * spec (contracts/openapi.json, served at /openapi.json and /docs). Every route must be
 * in the spec or below, under a reason; a new route that is neither fails, and so does
 * a name below that is no longer routed. Keeps /docs from drifting without anyone seeing.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const src = readFileSync(join(root, "apps/rust/crates/api/src/routes/mod.rs"), "utf8");
const spec = JSON.parse(readFileSync(join(root, "packages/api-client/contracts/openapi.json"), "utf8"));

/** Served, but not in the public spec: by family, with why. Paths use `{}` for any parameter. */
const UNDOCUMENTED = {
  // Signed-in, per-user or per-family data for the apps; not a public API.
  account: [
    "GET /watchlist", "PUT /watchlist", "GET /places", "PUT /places", "GET /playlists", "PUT /playlists",
    "GET /calendar/{}", "POST /v1/feedback", "POST /v1/card/sync", "GET /family-media/{}",
  ],
  banshabali: [
    "GET /banshabali", "POST /banshabali", "GET /banshabali/join/{}", "POST /banshabali/join/{}",
    "GET /banshabali/{}", "PATCH /banshabali/{}", "DELETE /banshabali/{}",
    "GET /banshabali/{}/changes", "POST /banshabali/{}/changes", "POST /banshabali/{}/changes/{}/{}",
    "DELETE /banshabali/{}/people/{}", "PATCH /banshabali/{}/members/{}", "DELETE /banshabali/{}/members/{}",
    "GET /banshabali/public", "GET /banshabali/public/{}", "GET /banshabali/public/{}/evidence",
    "GET /banshabali/{}/evidence", "POST /banshabali/{}/media", "POST /banshabali/{}/sources",
    "DELETE /banshabali/{}/evidence/{}/{}", "POST /banshabali/{}/evidence/{}/{}/{}",
    "POST /banshabali/{}/people/{}/claim", "GET /banshabali/{}/people/{}/private", "PUT /banshabali/{}/people/{}/private",
    "POST /banshabali/{}/claims/{}/{}", "PATCH /banshabali/{}/sharing", "POST /banshabali/{}/report",
    "GET /banshabali/{}/blocks", "POST /banshabali/{}/blocks/{}", "DELETE /banshabali/{}/blocks/{}",
    "POST /banshabali/{}/connect-code", "GET /banshabali/{}/suggestions",
    "GET /banshabali/{}/links", "POST /banshabali/{}/links", "POST /banshabali/{}/links/{}/{}",
    "POST /banshabali/{}/links/{}/pairs/{}/{}",
    "GET /banshabali/{}/invites", "POST /banshabali/{}/invites", "DELETE /banshabali/{}/invites/{}",
  ],
  // Admin-key routes stay out of the public docs.
  admin: ["GET /v1/admin/banshabali", "GET /v1/admin/banshabali/trees/{}", "POST /v1/admin/banshabali/{}/{}/{}", "GET /v1/admin/analytics/installs/explore"],
  // Feeds the apps read whose shapes follow outside sources and change with them.
  feeds: [
    "GET /v1/weather/forecast", "GET /v1/news/feed", "GET /v1/news/stories/{}",
    "GET /v1/nepse/live", "GET /v1/nepse/period", "GET /v1/nepse/stocks/{}/intraday", "GET /v1/nepse/stocks/{}/daily",
  ],
  // Binary or engine-internal data the clients compute from, and the shared month cache.
  engine: [
    "GET /v1/siddhanta/cheb", "GET /v1/drik/cheb", "GET /v1/shared/month/{}", "PUT /v1/shared/month/{}",
    "GET /v1/nepal/month-kinds/{}", "GET /v1/asset/{}",
  ],
  // Health, the docs themselves, and the share-card page.
  service: ["GET /ready", "GET /openapi.json", "GET /docs", "GET /docs/oauth2-redirect", "GET /redoc", "GET /share/panchanga"],
};

const norm = (p) => p.replace(/\{[^}]+\}/g, "{}");
const inSpec = new Set(
  Object.entries(spec.paths).flatMap(([p, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${norm(p)}`)),
);
const routed = new Set();
// `.route("/path", get(a).post(b))` up to the next route, the end of the builder or a merge.
for (const m of src.matchAll(/\.route\(\s*"([^"]+)",\s*([\s\S]*?)\)\s*(?=\.route|\n\s*\}|;|\n\s*\.(?:merge|layer|with_state))/g)) {
  for (const verb of m[2].matchAll(/\b(get|post|put|patch|delete)\(/g)) routed.add(`${verb[1].toUpperCase()} ${norm(m[1])}`);
}
const listed = new Set(Object.values(UNDOCUMENTED).flat());

const unknown = [...routed].filter((op) => !inSpec.has(op) && !listed.has(op));
const stale = [...listed].filter((op) => !routed.has(op));
if (routed.size < 150) {
  console.error(`routes-vs-spec: read only ${routed.size} routes from mod.rs; the route parser needs updating.`);
  process.exit(1);
}
for (const op of unknown) console.error(`routed but in neither the spec nor UNDOCUMENTED: ${op}`);
for (const op of stale) console.error(`listed in UNDOCUMENTED but no longer routed: ${op}`);
if (unknown.length || stale.length) process.exit(1);
console.log(`routes-vs-spec: ${routed.size} routes, ${routed.size - listed.size} in the spec, ${listed.size} deliberately not`);
