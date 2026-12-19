import { useQuery } from "@tanstack/react-query";
import { authFetch } from "@vedic-patro/api-client";
import { type FamilyTreeData, generationOf, indexFamily } from "@vedic-patro/domain/family/family-tree";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/AuthContext";
import { useRouteLoading } from "@/lib/route-loading";

/**
 * Family trees that ask to be public, and reports about them, for the site's admin (`/admin/banshabali`).
 * Not linked from anywhere and English only. The server decides who may see it, as for `/admin/installs`.
 * The admin cannot edit a tree: a report is answered by writing to the reporter or the owner, closing it, or
 * taking the tree down.
 */
type Visibility = "private" | "requested" | "public" | "suspended";
type Tree = { id: string; name: string; thar: string; visibility: Visibility; people: number; created_at: string };
type Person = { name: string | null; email: string | null };
type Report = {
  id: string;
  tree: string;
  name: string;
  thar: string;
  visibility: Visibility;
  people: number;
  reason: string;
  created_at: string;
  by: Person & { role: string | null };
  owner: Person;
};
const BASE = "/v1/admin/banshabali";
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const PILL: Record<Visibility, string> = {
  private: "bg-muted text-muted-foreground",
  requested: "bg-primary/10 text-primary",
  public: "bg-secondary text-secondary-foreground",
  suspended: "bg-destructive/10 text-destructive",
};

export function AdminBanshabali() {
  const { user, loading } = useAuth();
  useRouteLoading(loading);
  const [shown, setShown] = useState<string | null>(null);
  const list = useQuery({ queryKey: ["admin-banshabali", user?.id], queryFn: () => authFetch<{ trees: Tree[]; reports: Report[] }>(BASE), enabled: user !== null, retry: false });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  // One action at a time, and a failure says so (a failed take-down must not look done).
  const act = async (path: string, confirmText?: string) => {
    if (busy || (confirmText && !window.confirm(confirmText))) return;
    setBusy(true);
    setFailed(null);
    try {
      await authFetch(`${BASE}/${path}`, { method: "POST" });
    } catch (e) {
      setFailed(`${path} failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    await list.refetch().catch(() => undefined);
    setBusy(false);
  };
  if (loading) return null;
  if (!user || list.isError) return <main className="p-6">{user ? "Not allowed." : "Sign in first."}</main>;
  const reports = list.data?.reports ?? [];
  const trees = list.data?.trees ?? [];
  const asking = trees.filter((t) => t.visibility === "requested");
  // A private tree is listed only for its open report, which already shows above.
  const reported = new Set(reports.map((r) => r.tree));
  const others = trees.filter((t) => t.visibility !== "requested" && !(t.visibility === "private" && reported.has(t.id)));
  const toggle = (id: string) => setShown((s) => (s === id ? null : id));
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-6">
      {failed ? <p role="alert" className="text-sm text-destructive">{failed}</p> : null}
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Banshabali admin</h1>
        <div className="flex flex-wrap gap-2 text-sm">
          <Count n={reports.length} label={["open report", "open reports"]} strong={reports.length > 0} />
          <Count n={asking.length} label={["asking to be public", "asking to be public"]} strong={asking.length > 0} />
          <Count n={trees.filter((t) => t.visibility === "public").length} label={["public tree", "public trees"]} />
        </div>
      </header>

      <Section title="Reports" empty={reports.length === 0 ? "No open reports." : null}>
        {reports.map((r) => (
          <article key={r.id} className="flex flex-col gap-4 rounded-xl border bg-card p-5">
            <TreeHead name={r.name} thar={r.thar} people={r.people} visibility={r.visibility} />
            <blockquote className="rounded-lg border-l-4 border-primary bg-muted/50 px-4 py-3">
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">What they ask</div>
              <p className="mt-1 whitespace-pre-wrap text-lg leading-relaxed">{r.reason}</p>
            </blockquote>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="text-muted-foreground">Reported by</dt>
              <dd>
                <Who person={r.by} role={r.by.role ?? "not a member"} />
              </dd>
              <dt className="text-muted-foreground">Tree owner</dt>
              <dd>
                <Who person={r.owner} />
              </dd>
              <dt className="text-muted-foreground">Sent</dt>
              <dd>{when(r.created_at)}</dd>
            </dl>
            <p className="text-sm text-muted-foreground">
              Only the tree's owner and reviewers can change people in it. If the reporter is the owner, tell them how; otherwise pass it to the owner.
            </p>
            <div className="flex flex-wrap gap-2">
              {r.by.email ? (
                <Button variant="outline" asChild>
                  <a href={mail(r.by.email, `About your report on ${r.name}`, r.reason)}>Reply to reporter</a>
                </Button>
              ) : null}
              {r.owner.email && r.owner.email !== r.by.email ? (
                <Button variant="outline" asChild>
                  <a href={mail(r.owner.email, `A request about ${r.name}`, r.reason)}>Email the owner</a>
                </Button>
              ) : null}
              <Button variant="outline" onClick={() => toggle(r.tree)}>
                {shown === r.tree ? "Hide people" : "See people"}
              </Button>
              <Button disabled={busy} onClick={() => void act(`reports/${r.id}/close`)}>Mark done</Button>
              <Button variant="destructive" className="ml-auto" disabled={busy} onClick={() => void act(`trees/${r.tree}/suspend`, `Take down ${r.name}? It cannot be made public again.`)}>
                Take down tree
              </Button>
            </div>
            {shown === r.tree ? <People tree={r.tree} /> : null}
          </article>
        ))}
      </Section>

      <Section title="Asking to be public" empty={asking.length === 0 ? "No trees are waiting." : null}>
        {asking.map((t) => (
          <article key={t.id} className="flex flex-col gap-4 rounded-xl border bg-card p-5">
            <TreeHead name={t.name} thar={t.thar} people={t.people} visibility={t.visibility} />
            <p className="text-sm text-muted-foreground">Asked {when(t.created_at)}. Check what the public would see before you agree: living people stay hidden.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => toggle(t.id)}>
                {shown === t.id ? "Hide preview" : "What the public would see"}
              </Button>
              <Button disabled={busy} onClick={() => void act(`trees/${t.id}/approve`)}>Make public</Button>
              <Button variant="outline" disabled={busy} onClick={() => void act(`trees/${t.id}/refuse`)}>Keep private</Button>
            </div>
            {shown === t.id ? <People tree={t.id} /> : null}
          </article>
        ))}
      </Section>

      <Section title="Other trees" empty={others.length === 0 ? "None." : null}>
        <ul className="divide-y rounded-xl border bg-card">
          {others.map((t) => (
            <li key={t.id} className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <TreeHead name={t.name} thar={t.thar} people={t.people} visibility={t.visibility} />
                <div className="ml-auto flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => toggle(t.id)}>
                    {shown === t.id ? "Hide" : "Look"}
                  </Button>
                  {t.visibility === "public" ? (
                    <Button variant="destructive" size="sm" disabled={busy} onClick={() => void act(`trees/${t.id}/suspend`, `Take down ${t.name}?`)}>
                      Take down
                    </Button>
                  ) : null}
                </div>
              </div>
              {shown === t.id ? <People tree={t.id} /> : null}
            </li>
          ))}
        </ul>
      </Section>
    </main>
  );
}

const mail = (to: string, subject: string, quoted: string) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`\n\n> ${quoted.replace(/\n/g, "\n> ")}`)}`;

function Count({ n, label, strong }: { n: number; label: readonly [string, string]; strong?: boolean }) {
  return (
    <span className={`rounded-full px-3 py-1 ${strong ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
      <strong className="tabular-nums">{n}</strong> {label[n === 1 ? 0 : 1]}
    </span>
  );
}

function Section({ title, empty, children }: { title: string; empty: string | null; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {empty ? <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">{empty}</p> : children}
    </section>
  );
}

function TreeHead({ name, thar, people, visibility }: { name: string; thar: string; people: number; visibility: Visibility }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-semibold">{name}</h3>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PILL[visibility]}`}>{visibility}</span>
      </div>
      <span className="text-sm text-muted-foreground">{[thar, `${people} people`].filter(Boolean).join(" · ")}</span>
    </div>
  );
}

function Who({ person, role }: { person: Person; role?: string }) {
  if (!person.email) return <span className="text-muted-foreground">Unknown</span>;
  return (
    <span>
      {person.name ? <strong>{person.name}</strong> : null}
      {role ? <span className="text-muted-foreground">{` (${role})`}</span> : null}
      {person.name ? " · " : null}
      <a className="text-primary underline-offset-4 hover:underline" href={`mailto:${person.email}`}>
        {person.email}
      </a>
    </span>
  );
}

/** The tree as a visitor sees it (living people hidden), with each person's generation and father, searchable. */
function People({ tree }: { tree: string }) {
  const [find, setFind] = useState("");
  const q = useQuery({ queryKey: ["admin-banshabali", tree], queryFn: () => authFetch<FamilyTreeData>(`${BASE}/trees/${tree}`), retry: false });
  const rows = useMemo(() => {
    if (!q.data) return [];
    const index = indexFamily(q.data);
    const byId = new Map(q.data.people.map((p) => [p.id, p]));
    const nameOf = (id: string | null) => (id ? byId.get(id)?.facts.name || "" : "");
    return q.data.people
      .map((p) => ({
        id: p.id,
        generation: generationOf(index, p.id),
        name: p.hidden ? "Living person (hidden)" : p.facts.name || "Unknown",
        father: nameOf(p.father),
        years: p.hidden ? "" : [p.facts.birth?.year, p.facts.death?.year].filter(Boolean).join("–"),
        notes: p.hidden ? "" : (p.facts.notes ?? ""),
      }))
      .sort((a, b) => a.generation - b.generation || a.name.localeCompare(b.name));
  }, [q.data]);
  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading people…</p>;
  if (q.isError) return <p className="text-sm text-destructive">Could not load the tree.</p>;
  const needle = find.trim().toLowerCase();
  const shown = needle ? rows.filter((r) => `${r.generation} ${r.name} ${r.father}`.toLowerCase().includes(needle)) : rows;
  return (
    <div className="flex flex-col gap-2">
      <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a name or generation" />
      <div className="max-h-96 overflow-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Gen</th>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Father</th>
              <th className="px-3 py-2 font-medium">Years</th>
              <th className="px-3 py-2 font-medium">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2 tabular-nums text-muted-foreground">{r.generation}</td>
                <td className="px-3 py-2">{r.name}</td>
                <td className="px-3 py-2 text-muted-foreground">{r.father}</td>
                <td className="px-3 py-2 tabular-nums text-muted-foreground">{r.years}</td>
                <td className="px-3 py-2 text-muted-foreground">{r.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{`${shown.length} of ${rows.length} people · living people are hidden here, as the public would see them`}</p>
    </div>
  );
}
