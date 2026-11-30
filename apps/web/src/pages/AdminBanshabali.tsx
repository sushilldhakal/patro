import { useQuery } from "@tanstack/react-query";
import { authFetch } from "@vedic-patro/api-client";
import type { FamilyTreeData } from "@vedic-patro/domain/family/family-tree";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/AuthContext";
import { useRouteLoading } from "@/lib/route-loading";

/**
 * Family trees that ask to be public, and reports about them, for the site's admin (`/admin/banshabali`).
 * Not linked from anywhere and English only. The server decides who may see it, as for `/admin/installs`.
 */
type Tree = { id: string; name: string; thar: string; visibility: string; people: number; created_at: string };
type Report = { id: string; tree: string; name: string; reason: string; created_at: string };
const BASE = "/v1/admin/banshabali";

export function AdminBanshabali() {
  const { user, loading } = useAuth();
  useRouteLoading(loading);
  const [shown, setShown] = useState<string | null>(null);
  const list = useQuery({ queryKey: ["admin-banshabali", user?.id], queryFn: () => authFetch<{ trees: Tree[]; reports: Report[] }>(BASE), enabled: user !== null, retry: false });
  const preview = useQuery({ queryKey: ["admin-banshabali", shown], queryFn: () => authFetch<FamilyTreeData>(`${BASE}/trees/${shown}`), enabled: shown !== null, retry: false });
  const act = async (path: string) => {
    await authFetch(`${BASE}/${path}`, { method: "POST" });
    await list.refetch();
  };
  if (loading) return null;
  if (!user || list.isError) return <main className="p-6">{user ? "Not allowed." : "Sign in first."}</main>;
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-4">
      <h1 className="text-xl font-semibold">Banshabali</h1>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Reports</h2>
        {list.data?.reports.length === 0 ? <p className="text-muted-foreground">None open.</p> : null}
        {list.data?.reports.map((r) => (
          <div key={r.id} className="flex flex-col gap-2 rounded-lg border border-border p-3">
            <strong>{r.name}</strong>
            <p>{r.reason}</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShown(r.tree)}>Look</Button>
              <Button variant="outline" onClick={() => void act(`reports/${r.id}/close`)}>Close</Button>
              <Button variant="destructive" onClick={() => void act(`trees/${r.tree}/suspend`)}>Take down</Button>
            </div>
          </div>
        ))}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Trees</h2>
        {list.data?.trees.map((x) => (
          <div key={x.id} className="flex flex-col gap-2 rounded-lg border border-border p-3">
            <strong>{x.name}</strong>
            <span className="text-sm text-muted-foreground">{`${x.visibility} · ${x.people} people · ${x.thar}`}</span>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setShown(x.id)}>What the public would see</Button>
              {x.visibility === "requested" ? (
                <>
                  <Button onClick={() => void act(`trees/${x.id}/approve`)}>Make public</Button>
                  <Button variant="outline" onClick={() => void act(`trees/${x.id}/refuse`)}>Refuse</Button>
                </>
              ) : null}
              {x.visibility === "public" ? <Button variant="destructive" onClick={() => void act(`trees/${x.id}/suspend`)}>Take down</Button> : null}
            </div>
            {shown === x.id && preview.data ? (
              <ul className="list-disc pl-5 text-sm">
                {preview.data.people.map((p) => (
                  <li key={p.id}>{p.hidden ? "Living person (hidden)" : [p.facts.name || "Unknown", p.facts.birth?.year, p.facts.death?.year, p.facts.notes].filter(Boolean).join(" · ")}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </section>
    </main>
  );
}
