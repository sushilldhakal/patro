import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ApiError, authFetch } from "@vedic-patro/api-client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/AuthContext";
import { useRouteLoading } from "@/lib/route-loading";

/**
 * How the app is used, for the site's admin (`/admin/installs`): one row of filters, the totals, one chart
 * and one table, all showing the same filtered slice. Not linked from anywhere and English only. The server
 * decides who may see it (a signed-in, verified account listed in ADMIN_EMAILS).
 */
type Dimension = "screen" | "phone" | "system" | "location" | "version";
type GroupBy = Dimension | "day" | "hour" | "user";
type Option = { value: string; users: number };
type Point = { slot: string; users: number; new: number; opens: number; seconds: number };
type Row = Point & {
  key: string;
  signed_in: number;
  last_seen: string;
  screen: string | null;
  phone: string | null;
  system: string | null;
  location: string | null;
};
type Explore = {
  from: string;
  to: string;
  today: string;
  totals: { users: number; new: number; signed_in: number; today: number; opens: number; seconds: number };
  series: Point[];
  rows: Row[];
  options: Record<Dimension, Option[]>;
};
type Overview = {
  total_installations: number;
  active_30d: number;
  lapsed_30d: number;
  dau_mau: number | null;
  retention: Record<"d1" | "d7" | "d30", { rate: number | null; retained: number; cohort: number }>;
};
type Live = { online_now: { total: number } | null };
type Filters = Record<Dimension, string>;

const BASE = "/v1/admin/analytics/installs";
const LIVE_REFRESH_MS = 15_000;
const DAY_MS = 86_400_000;
const NO_FILTERS: Filters = { location: "", phone: "", screen: "", system: "", version: "" };
const FILTER_LABELS: [Dimension, string, string][] = [
  ["location", "Location", "All locations"],
  ["phone", "Phone", "All phones"],
  ["screen", "Screen", "All screens"],
  ["system", "System", "All systems"],
  ["version", "App version", "All versions"],
];
const GROUPS: [GroupBy, string][] = [
  ["screen", "Screen"],
  ["location", "Location"],
  ["phone", "Phone"],
  ["system", "System"],
  ["day", "Day"],
  ["hour", "Hour"],
  ["version", "App version"],
  ["user", "Each user"],
];
const PRESETS: [number, string][] = [
  [1, "Today"],
  [7, "7 days"],
  [30, "30 days"],
  [90, "90 days"],
];
const METRICS = [
  ["users", "Users"],
  ["opens", "Screen opens"],
  ["seconds", "Time in app"],
] as const;
type Metric = (typeof METRICS)[number][0];

// ─── Words ────────────────────────────────────────────────────────────────────

const n = (v: number) => v.toLocaleString("en");
const percent = (rate: number | null | undefined) => (rate == null ? "—" : `${Math.round(rate * 100)}%`);

/** 75 → "1m 15s". */
function duration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h ? `${h}h ${m}m` : m ? `${m}m ${Math.round(seconds % 60)}s` : `${Math.round(seconds)}s`;
}

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
function country(code: string): string {
  try {
    return code === "??" ? "Unknown country" : (countryNames.of(code) ?? code);
  } catch {
    return code;
  }
}

/** A stored value as people say it: `/panchanga/element/tithi` → "Panchanga › Element › Tithi". */
function label(by: GroupBy, value: string): string {
  if (by === "location") {
    const [code = "", place] = value.split("|");
    return place ? `${place}, ${country(code)}` : country(code);
  }
  if (by === "system") return value.replace(/^ios/, "iOS").replace(/^android/, "Android").replace(" ?", "");
  if (by === "hour") return `${value}:00–${value}:59`;
  if (by === "user") return `User ${value}`;
  if (by === "day") return new Date(`${value}T00:00:00Z`).toLocaleDateString("en", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
  if (by !== "screen") return value;
  if (value === "/") return "Home";
  return value
    .split("/")
    .filter(Boolean)
    .map((part) => (part.startsWith("[") ? "(one item)" : part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, " ")))
    .join(" › ");
}

const addDays = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);
/** Today in Nepal, as the server counts days. */
const nepalToday = () => new Date(Date.now() + 345 * 60_000).toISOString().slice(0, 10);

// ─── Pieces ───────────────────────────────────────────────────────────────────

function Notice({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">{body}</p>
      {children}
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: string | number | null; hint: string }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value == null ? "—" : typeof value === "number" ? n(value) : value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{hint}</div>
    </div>
  );
}

const control = "h-9 w-full rounded-md border bg-card px-2 text-sm";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-36 flex-1 flex-col gap-1 text-xs text-muted-foreground">
      {label}
      {children}
    </label>
  );
}

function FilterSelect({ by, name, all, value, options, onChange }: { by: Dimension; name: string; all: string; value: string; options: Option[]; onChange: (v: string) => void }) {
  // A country before its cities, a platform before its versions: choose all of it or one.
  const groups = by === "location" ? "|" : by === "system" ? " " : null;
  const heads = new Map<string, Option[]>();
  for (const o of options) {
    const head = groups ? o.value.split(groups)[0]! : "";
    heads.set(head, [...(heads.get(head) ?? []), o]);
  }
  return (
    <Field label={name}>
      <select className={`${control} ${value ? "border-primary font-semibold text-foreground" : "text-foreground"}`} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {[...heads].map(([head, list]) =>
          groups ? (
            <optgroup key={head} label={label(by, head)}>
              <option value={head}>All {label(by, head)}</option>
              {list.map((o) => (
                <option key={o.value} value={o.value}>
                  {label(by, o.value)} ({n(o.users)})
                </option>
              ))}
            </optgroup>
          ) : (
            list.map((o) => (
              <option key={o.value} value={o.value}>
                {label(by, o.value)} ({n(o.users)})
              </option>
            ))
          ),
        )}
        {value && !options.some((o) => o.value === value || (groups && o.value.startsWith(`${value}${groups}`))) && (
          <option value={value}>{label(by, value)}</option>
        )}
      </select>
    </Field>
  );
}

/** One bar per day (per hour for a single day). Users stack new on returning; a bar chooses its day. */
function Chart({ data, metric, onMetric, onDay }: { data: Explore; metric: Metric; onMetric: (m: Metric) => void; onDay: (day: string) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const hourly = data.from === data.to;
  const known = new Map(data.series.map((p) => [p.slot, p]));
  const slots: string[] = [];
  if (hourly) for (let h = 0; h < 24; h++) slots.push(String(h).padStart(2, "0"));
  else for (let day = data.from; day <= data.to && slots.length < 400; day = addDays(day, 1)) slots.push(day);
  const points = slots.map((slot) => known.get(slot) ?? { slot, users: 0, new: 0, opens: 0, seconds: 0 });
  const max = Math.max(1, ...points.map((p) => p[metric]));
  const show = (v: number) => (metric === "seconds" ? duration(v) : n(Math.round(v)));
  const name = (slot: string) => (hourly ? `${slot}:00–${slot}:59` : label("day", slot));
  const every = Math.ceil(points.length / 12);
  const at = hover == null ? null : points[hover];
  return (
    <section className="rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">
          {METRICS.find(([key]) => key === metric)![1]} by {hourly ? "hour" : "day"}
        </h2>
        {metric === "users" && (
          <ul className="flex gap-3 text-xs text-muted-foreground">
            <li className="flex items-center gap-1">
              <span className="size-2.5 rounded-sm bg-primary" aria-hidden /> New
            </li>
            <li className="flex items-center gap-1">
              <span className="size-2.5 rounded-sm bg-muted-foreground" aria-hidden /> Returning
            </li>
          </ul>
        )}
        <div className="ml-auto flex gap-1">
          {METRICS.map(([key, text]) => (
            <Button key={key} size="sm" variant={key === metric ? "default" : "outline"} aria-pressed={key === metric} onClick={() => onMetric(key)}>
              {text}
            </Button>
          ))}
        </div>
      </div>
      <p className="mt-2 min-h-5 text-sm text-muted-foreground" aria-live="polite">
        {at ? (
          <>
            <strong className="text-foreground">{name(at.slot)}</strong>: <strong className="text-foreground">{n(at.users)}</strong> users ({n(at.new)} new),{" "}
            <strong className="text-foreground">{n(at.opens)}</strong> screen opens, <strong className="text-foreground">{duration(at.seconds)}</strong> in the app
          </>
        ) : (
          `Point at a bar for its numbers${hourly ? "." : "; choose one to see only that day."}`
        )}
      </p>
      <div className="mt-2 flex gap-2">
        <div className="flex h-56 w-14 shrink-0 flex-col justify-between text-right text-xs tabular-nums text-muted-foreground" aria-hidden>
          <span>{show(max)}</span>
          <span>{show(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-56">
            <div className="absolute inset-x-0 top-0 border-t border-border" aria-hidden />
            <div className="absolute inset-x-0 top-1/2 border-t border-border" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 border-t border-border" aria-hidden />
            <div className="absolute inset-0 flex items-end gap-0.5" onMouseLeave={() => setHover(null)}>
              {points.map((p, i) => (
                <button
                  key={p.slot}
                  type="button"
                  className="flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end outline-offset-2"
                  aria-label={`${name(p.slot)}: ${n(p.users)} users, ${n(p.new)} new, ${n(p.opens)} screen opens, ${duration(p.seconds)}`}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => !hourly && onDay(p.slot)}
                >
                  <span className={`flex w-full max-w-8 flex-col justify-end gap-0.5 ${hover === i ? "opacity-80" : ""}`} style={{ height: `${(p[metric] / max) * 100}%` }} aria-hidden>
                    {metric === "users" ? (
                      <>
                        {p.new > 0 && <span className="rounded-t bg-primary" style={{ flex: p.new }} />}
                        {p.users > p.new && <span className={`bg-muted-foreground ${p.new > 0 ? "" : "rounded-t"}`} style={{ flex: p.users - p.new }} />}
                      </>
                    ) : (
                      <span className="flex-1 rounded-t bg-primary" />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1 flex gap-0.5 text-xs text-muted-foreground" aria-hidden>
            {points.map((p, i) => (
              <span key={p.slot} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center tabular-nums">
                {i % every === 0 ? (hourly ? p.slot : `${Number(p.slot.slice(8))}/${Number(p.slot.slice(5, 7))}`) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

type SortKey = "key" | "users" | "new" | "signed_in" | "opens" | "stay" | "seconds" | "last_seen";
const COLUMNS: [SortKey, string, string][] = [
  ["users", "Users", "Different phones"],
  ["new", "New", "Opened the app for the first time in these dates"],
  ["signed_in", "Signed in", "Users with an account"],
  ["opens", "Opens", "Times a screen was opened"],
  ["stay", "Stay", "Average time on a screen each time it was opened"],
  ["seconds", "Total time", "All the time added together"],
];

/** The one table: a row per screen, phone, place… with every number, and what its users mostly do. */
function Summary({ data, by, onBy, onPick }: { data: Explore; by: GroupBy; onBy: (by: GroupBy) => void; onPick: (by: GroupBy, value: string) => void }) {
  const [sort, setSort] = useState<{ key: SortKey; down: boolean }>({ key: "users", down: true });
  const value = (r: Row): number | string => (sort.key === "stay" ? (r.opens ? r.seconds / r.opens : 0) : r[sort.key]);
  const rows = [...data.rows].sort((a, b) => {
    const [x, y] = [value(a), value(b)];
    const order = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return sort.down ? -order : order;
  });
  const peak = Math.max(1, ...data.rows.map((r) => r.users));
  const mostly: [Exclude<Dimension, "version">, string][] = (
    [
      ["screen", "Mostly on screen"],
      ["phone", "Mostly on phone"],
      ["system", "Mostly on system"],
      ["location", "Mostly from"],
    ] as [Exclude<Dimension, "version">, string][]
  ).filter(([key]) => key !== by);
  const head = (key: SortKey, text: string, title: string, right: boolean) => (
    <TableHead key={key} className={right ? "text-right" : undefined} aria-sort={sort.key === key ? (sort.down ? "descending" : "ascending") : "none"}>
      <button type="button" title={title} className="cursor-pointer whitespace-nowrap hover:underline" onClick={() => setSort({ key, down: sort.key === key ? !sort.down : key !== "key" })}>
        {text}
        {sort.key === key ? (sort.down ? " ↓" : " ↑") : ""}
      </button>
    </TableHead>
  );
  const pickable = by !== "hour" && by !== "user";
  return (
    <section className="rounded-lg border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">One row per</h2>
        {GROUPS.map(([key, text]) => (
          <Button key={key} size="sm" variant={key === by ? "default" : "outline"} aria-pressed={key === by} onClick={() => onBy(key)}>
            {text}
          </Button>
        ))}
      </div>
      <div className="max-h-[40rem] overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {head("key", GROUPS.find(([key]) => key === by)![1], "Choose a row to filter by it", false)}
              {COLUMNS.map(([key, text, title]) => head(key, text, title, true))}
              {mostly.map(([key, text]) => (
                <TableHead key={key} className="whitespace-nowrap">
                  {text}
                </TableHead>
              ))}
              {head("last_seen", "Last opened", "When the latest of these users had the app open", false)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={COLUMNS.length + mostly.length + 2} className="text-muted-foreground">
                  Nothing for these filters.
                </TableCell>
              </TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.key}>
                <TableCell className="min-w-44 font-medium">
                  {pickable ? (
                    <button type="button" className="cursor-pointer text-left hover:underline" title={`Show only ${label(by, r.key)}`} onClick={() => onPick(by, r.key)}>
                      {label(by, r.key)}
                    </button>
                  ) : (
                    label(by, r.key)
                  )}
                  <div className="mt-1 h-1 rounded-full bg-primary" style={{ width: `${(r.users / peak) * 100}%` }} aria-hidden />
                </TableCell>
                <TableCell className="text-right tabular-nums">{n(r.users)}</TableCell>
                <TableCell className="text-right tabular-nums">{n(r.new)}</TableCell>
                <TableCell className="text-right tabular-nums">{n(r.signed_in)}</TableCell>
                <TableCell className="text-right tabular-nums">{r.opens ? n(r.opens) : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{r.opens ? duration(r.seconds / r.opens) : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{r.opens ? duration(r.seconds) : "—"}</TableCell>
                {mostly.map(([key]) => (
                  <TableCell key={key} className="whitespace-nowrap">
                    {r[key] == null ? "—" : label(key, r[key])}
                  </TableCell>
                ))}
                <TableCell className="whitespace-nowrap">{new Date(r.last_seen).toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

// ─── The page ─────────────────────────────────────────────────────────────────

export function AdminInstalls() {
  const { user, loading: authLoading } = useAuth();
  const [range, setRange] = useState(() => ({ from: addDays(nepalToday(), -6), to: nepalToday() }));
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [by, setBy] = useState<GroupBy>("screen");
  const [metric, setMetric] = useState<Metric>("users");

  const query = useQuery({
    queryKey: ["admin", "installs", "explore", user?.id, range, filters, by],
    queryFn: () => authFetch<Explore>(`${BASE}/explore?${new URLSearchParams({ ...range, ...filters, by }).toString()}`),
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
    staleTime: 0,
    retry: false,
  });
  const overview = useQuery({
    queryKey: ["admin", "installs", "overview", user?.id],
    queryFn: () => authFetch<Overview>(`${BASE}/overview`),
    enabled: Boolean(user),
    staleTime: 60_000,
    retry: false,
  });
  const live = useQuery({
    queryKey: ["admin", "installs", "live", user?.id],
    queryFn: () => authFetch<Live>(`${BASE}/live`),
    enabled: Boolean(user),
    refetchInterval: LIVE_REFRESH_MS,
    staleTime: 0,
    retry: false,
  });
  useRouteLoading(authLoading || query.isLoading);

  if (authLoading) return null;
  if (!user) {
    return (
      <Notice title="Sign in to continue" body="This page is for the site's admin.">
        <Button asChild>
          <Link to="/account">Sign in</Link>
        </Button>
      </Notice>
    );
  }
  const data = query.data;
  if (data === undefined) {
    if (!query.error) return null;
    const status = query.error instanceof ApiError ? query.error.status : 0;
    if (status === 403 || status === 404) {
      return <Notice title="Not available" body={`${user.email} is not an admin account.`} />;
    }
    return (
      <Notice title="Could not load the numbers" body="The server did not answer. Try again in a moment.">
        <Button variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </Notice>
    );
  }

  const set = (key: Dimension, value: string) => setFilters((f) => ({ ...f, [key]: value }));
  const oneDay = (day: string) => setRange({ from: day, to: day });
  const pick = (dimension: GroupBy, value: string) => {
    if (dimension === "day") oneDay(value);
    else if (dimension !== "hour" && dimension !== "user") set(dimension, value);
  };
  const today = nepalToday();
  const t = data.totals;
  const o = overview.data;
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">How the app is used</h1>
          <p className="text-sm text-muted-foreground">Everything below follows the filters. Days and hours are Nepal time.</p>
        </div>
        <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
          {query.isFetching ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      <section className="flex flex-col gap-3 rounded-lg border bg-card p-4" aria-label="Filters">
        <div className="flex flex-wrap items-end gap-2">
          {PRESETS.map(([days, text]) => {
            const on = range.to === today && range.from === addDays(today, 1 - days);
            return (
              <Button key={days} size="sm" variant={on ? "default" : "outline"} aria-pressed={on} onClick={() => setRange({ from: addDays(today, 1 - days), to: today })}>
                {text}
              </Button>
            );
          })}
          <Field label="From">
            <input type="date" className={control} value={range.from} max={range.to} onChange={(e) => e.target.value && setRange((r) => ({ ...r, from: e.target.value }))} />
          </Field>
          <Field label="To">
            <input type="date" className={control} value={range.to} min={range.from} max={today} onChange={(e) => e.target.value && setRange((r) => ({ ...r, to: e.target.value }))} />
          </Field>
          <Button size="sm" variant="outline" disabled={!filtered} onClick={() => setFilters(NO_FILTERS)}>
            Clear filters
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTER_LABELS.map(([key, name, all]) => (
            <FilterSelect key={key} by={key} name={name} all={all} value={filters[key]} options={data.options[key]} onChange={(v) => set(key, v)} />
          ))}
        </div>
      </section>
      {query.error && <p className="text-sm text-destructive">Could not refresh. Showing the last numbers.</p>}

      <div className={`flex flex-col gap-4 ${query.isPlaceholderData ? "opacity-60" : ""}`}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile label="Active users" value={t.users} hint="phones that opened the app" />
          <Tile label="New users" value={t.new} hint="first open in these dates" />
          <Tile label="Opened today" value={data.to >= data.today && data.from <= data.today ? t.today : null} hint="users, Nepal day" />
          <Tile label="Signed in" value={t.signed_in} hint="active users with an account" />
          <Tile label="Screen opens" value={t.opens} hint="every time a screen is opened" />
          <Tile label="Average stay" value={t.opens ? duration(t.seconds / t.opens) : null} hint="per screen open" />
          <Tile label="Time in app" value={duration(t.seconds)} hint="all users together" />
          <Tile label="Open right now" value={live.data?.online_now?.total ?? null} hint="all users, not filtered" />
        </div>
        <Chart data={data} metric={metric} onMetric={setMetric} onDay={oneDay} />
        <Summary data={data} by={by} onBy={setBy} onPick={pick} />
      </div>

      <details className="rounded-lg border bg-card p-4 text-sm">
        <summary className="cursor-pointer font-semibold">All time, and what the words mean</summary>
        {o && (
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="Total installs" value={o.total_installations} hint="ever seen" />
            <Tile label="Active 30 days" value={o.active_30d} hint="installs" />
            <Tile label="Not opened for 30 days" value={o.lapsed_30d} hint="uninstalled or stopped using" />
            <Tile label="Open it daily" value={percent(o.dau_mau)} hint="daily ÷ monthly users" />
            {(["d1", "d7", "d30"] as const).map((key) => (
              <Tile key={key} label={`Came back on day ${key.slice(1)}`} value={percent(o.retention[key].rate)} hint={`${o.retention[key].retained} of ${o.retention[key].cohort} new installs`} />
            ))}
          </div>
        )}
        <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>User: one phone that has the app, known by a made-up number. Two phones are two users.</li>
          <li>Opens: how many times a screen was opened. One user opening Home five times is 5 opens.</li>
          <li>Stay: the average time on a screen each time it is opened. Total time adds all of it.</li>
          <li>Screen, stay and phone model come only from apps updated since 30 November 2026. Older apps count as users, without them.</li>
          <li>Location is the country and city of the internet address (an estimate, not GPS), or the phone's time zone when there is no city.</li>
          <li>Screen use is kept 90 days. An uninstall sends nothing, so it cannot be counted here.</li>
        </ul>
      </details>
    </div>
  );
}
