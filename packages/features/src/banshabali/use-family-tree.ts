/** One family tree: what is drawn, which sheet is open, and every change made to it. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  actOnFamilyChange,
  actOnFamilyConnection,
  actOnFamilyPair,
  addFamilyMedia,
  addFamilySource,
  answerFamilyClaim,
  answerFamilyEvidence,
  askFamilyConnection,
  blockFamilySender,
  claimFamilyPerson,
  createConnectCode,
  deleteFamilyEvidence,
  getFamilyEvidence,
  getFamilyPrivate,
  getPublicFamilyEvidence,
  getPublicFamilyTree,
  listFamilyBlocks,
  listFamilyConnections,
  listFamilySuggestions,
  proposeFamilyPair,
  reportFamilyTree,
  setFamilyPrivate,
  setFamilySharing,
  unblockFamilySender,
  ApiError,
  createFamilyInvite,
  deleteFamilyInvite,
  deleteFamilyTree,
  eraseFamilyPerson,
  getFamilyHistory,
  getFamilyTree,
  listFamilyInvites,
  removeFamilyMember,
  setFamilyMember,
  submitFamilyChange,
  updateFamilyTree,
  type FamilyChangeAction,
  type FamilyMediaKind,
  type FamilyPrivate,
  type NewFamilySource,
} from "@vedic-patro/api-client";
import { useLocale } from "@vedic-patro/i18n/react";
import { layoutBothSides, layoutTree } from "@vedic-patro/drawing/family/family-layout";
import {
  familyRanks,
  familyLines,
  generationOf,
  indexFamily,
  lineOf,
  lineParent,
  lineRoot,
  searchFamily,
  standsWith,
  type FamilyDetails,
  type FamilyFacts,
  type FamilyOp,
  type FamilyRelation,
  type FamilyRole,
} from "@vedic-patro/domain/family/family-tree";
import { SAMPLE_TREE, SAMPLE_TREE_ID } from "@vedic-patro/domain/family/sample-tree";
import { familyError } from "./family-text";
import { FAMILY_STALE_TIME, familyListKey } from "./use-family-list";

export type FamilyView = "tree" | "both" | "origins";
/** Who is shown clearly. */
export type FamilyPeople = "all" | "living" | "deceased";

/** The sheet over the tree. */
export type FamilySheet =
  | { kind: "person"; id: string }
  | { kind: "add"; anchor: string | null; relation: FamilyRelation }
  | { kind: "edit"; id: string }
  | { kind: "remove"; id: string }
  | { kind: "menu" }
  | { kind: "generations" }
  | { kind: "line"; id: string }
  | { kind: "review" }
  | { kind: "history" }
  | { kind: "invite"; person: string | null }
  | { kind: "members" }
  | { kind: "details" }
  | { kind: "leave" }
  | { kind: "delete" }
  | { kind: "evidence"; id: string }
  | { kind: "source"; id: string }
  | { kind: "marks"; id: string }
  | { kind: "claim"; id: string }
  | { kind: "private"; id: string }
  | { kind: "sharing" }
  | { kind: "connect" }
  | { kind: "report" }
  | { kind: "blocks" };

/** A file the platform's picker gave. */
/** A chosen file; `tooBig` when it is over the server's 12 MB and was never read (its body is empty). */
export type PickedFile = { body: BodyInit; name: string; tooBig?: boolean };

/** The largest file the server keeps (`MAX_BYTES` in apps/rust/crates/accounts/src/family/media.rs). */
export const FAMILY_FILE_MAX_BYTES = 12 * 1024 * 1024;

export type AddInput = { facts: FamilyFacts; existing: string | null; otherParent: string | null; shares: "father" | "mother" | null; order: number | null; note: string; parentOf?: string[] };

export function useFamilyTree({ treeId, userId, startAt, onGone, onOpenTree }: { treeId: string; userId: string | null; startAt?: string | null; onGone: () => void; onOpenTree: (tree: string) => void }) {
  const { t } = useLocale();
  const client = useQueryClient();
  const key = useMemo(() => [...familyListKey(userId ?? ""), treeId] as const, [userId, treeId]);
  const signedIn = userId !== null;
  const query = useQuery({ queryKey: key, queryFn: () => (treeId === SAMPLE_TREE_ID ? SAMPLE_TREE : signedIn ? getFamilyTree(treeId) : getPublicFamilyTree(treeId)), staleTime: FAMILY_STALE_TIME, enabled: treeId !== "" });
  const data = query.data;
  // Connected families continue this tree; one that does not load just leaves it shorter.
  const linked = useQueries({
    queries: (data?.links ?? []).map((l) => ({ queryKey: [...familyListKey(userId ?? ""), l.tree], queryFn: () => getFamilyTree(l.tree), staleTime: FAMILY_STALE_TIME })),
    combine: (all) => all.flatMap((q) => (q.data ? [q.data] : [])),
  });
  const index = useMemo(() => (data ? indexFamily(data, linked) : null), [data, linked]);

  const [view, setView] = useState<FamilyView>("tree");
  const [focusId, setFocus] = useState<string | null>(startAt ?? null);
  const [range, setRange] = useState<{ from: number; to: number } | null>(null);
  const [people, setPeople] = useState<FamilyPeople>("all");
  const [sheet, setSheet] = useState<FamilySheet | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  /** Where the drawing should scroll to; `n` grows so the same place can be asked for again. */
  const [target, setTarget] = useState<{ id: string; n: number } | null>(null);
  const [search, setSearchText] = useState<string | null>(null);
  const [hit, setHit] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undo: string | null } | null>(null);
  const busy = useRef(false);
  // A notice goes by itself, with time to press Undo.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  const canEdit = signedIn && data !== undefined && data.role !== "viewer" && data.role !== "linked";
  const isFamily = data !== undefined && data.role !== "guest" && data.role !== "linked";
  const isGuest = data?.role === "guest";
  /** The name a visitor to a public tree sends changes under. */
  const [guestName, setGuestName] = useState("");
  const canReview = data?.role === "owner" || data?.role === "reviewer";
  const isOwner = data?.role === "owner";

  // The person the tree opens on: where the invitation pointed, the reader, else the first recorded.
  const fallback = data && index ? (data.my_person && index.people.has(data.my_person) ? data.my_person : (data.people[0]?.id ?? [...index.people.keys()][0] ?? null)) : null;
  const focus = focusId && index?.people.has(focusId) ? focusId : fallback;

  const lastGeneration = useMemo(() => (index && focus ? [...familyRanks(index).values()].reduce((m, r) => Math.max(m, r), 1) : 1), [index, focus]);
  const shown = useMemo(() => (index && focus ? (range ?? { from: 1, to: lastGeneration }) : { from: 1, to: 1 }), [index, focus, range, lastGeneration]);

  const layout = useMemo(() => {
    if (!index || !focus) return null;
    return view === "both" ? layoutBothSides(index, focus, canEdit) : layoutTree(index, { focus, ...shown, canAdd: canEdit, merged: true });
  }, [index, focus, view, shown, canEdit]);

  const aim = useCallback((id: string) => {
    setTarget((was) => ({ id, n: (was?.n ?? 0) + 1 }));
  }, []);

  /** Shows the tree around someone; keeps the range when they are already in it. */
  const show = useCallback(
    (id: string, keepView = false) => {
      if (!index) return;
      const generation = generationOf(index, id);
      const sameLine = focus !== null && lineRoot(index, id) === lineRoot(index, focus);
      if (!sameLine || generation < shown.from || generation > shown.to) setRange(null);
      setFocus(id);
      setSelected(id);
      if (!keepView) setView("tree");
      setSheet(null);
      aim(id);
    },
    [aim, focus, index, shown],
  );

  // First opening: bring the focus into the middle.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !focus) return;
    opened.current = true;
    aim(focus);
  }, [aim, focus]);

  const refresh = async () => {
    await client.invalidateQueries({ queryKey: familyListKey(userId ?? "") });
  };

  /** Runs one change at a time; a failure is shown and the sheet stays open. */
  const run = async <R>(work: () => Promise<R>): Promise<R | undefined> => {
    if (busy.current) return undefined;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      const done = await work();
      await refresh();
      return done;
    } catch (e) {
      setError(familyError(e, t));
      // Someone else changed it: show what it is now under the open form.
      if (e instanceof ApiError && e.status === 409) void refresh();
      return undefined;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const openSheet = (next: FamilySheet) => {
    setError(null);
    setToast(null);
    setSheet(next);
    if ("id" in next) setSelected(next.id);
  };

  const submit = async (op: FamilyOp, version: number | null, note: string) => {
    const done = await run(() => submitFamilyChange(treeId, op, version, note, guestName));
    if (!done) return undefined;
    setSheet(null);
    const applied = done.status === "approved";
    setToast({ text: t(applied ? "banshabali.saved" : "banshabali.sent"), undo: applied ? done.id : null });
    return done;
  };

  const add = async (anchor: string | null, relation: FamilyRelation, input: AddInput) => {
    const done = await submit(
      { kind: "add", relation, anchor, existing: input.existing, other_parent: input.otherParent, shares: input.shares, order: input.order, facts: input.facts, parent_of: input.parentOf ?? [] },
      null,
      input.note,
    );
    if (!done) return;
    const me = data?.members.find((m) => m.me);
    // The first person of a tree is whoever starts it.
    if (relation === "root" && me && isOwner) {
      await setFamilyMember(treeId, me.id, { person: done.person }).then(refresh, () => undefined);
    }
    // A new earliest ancestor moves every generation down by one.
    if (relation === "father" || relation === "mother") setRange(null);
    setSelected(done.person);
    // An ancestor is added above whoever the tree is on; their branch stays open below.
    const above = relation === "father" || relation === "mother";
    const onLine = index !== null && focus !== null && lineOf(index, focus).some((p) => p.id === anchor);
    setFocus(above ? (onLine ? focus : anchor) : relation === "spouse" ? anchor : done.person);
    aim(done.person);
  };

  const edit = (id: string, facts: FamilyFacts, order: number | null, note: string) =>
    submit({ kind: "edit", person: id, facts, order }, index?.people.get(id)?.version ?? null, note);

  const remove = (id: string, note: string) => submit({ kind: "remove", person: id }, index?.people.get(id)?.version ?? null, note);
  const unlink = (id: string, parent: "father" | "mother") => submit({ kind: "unlink", person: id, parent }, null, "");
  const unspouse = (id: string, spouse: string) => submit({ kind: "unspouse", person: id, spouse }, null, "");

  const erase = async (id: string) => {
    const done = await run(async () => {
      await eraseFamilyPerson(treeId, id);
      return true;
    });
    if (!done) return;
    setSheet(null);
    setToast({ text: t("banshabali.erased"), undo: null });
  };

  /** The change a reviewer was told is out of date, so they can insist. */
  const [stale, setStale] = useState<string | null>(null);
  const decide = async (change: string, action: FamilyChangeAction, options: { reason?: string; anyway?: boolean } = {}) => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      await actOnFamilyChange(treeId, change, action, options);
      setStale(null);
      setToast({ text: t(`banshabali.done.${action}`), undo: null });
    } catch (e) {
      const conflict = e instanceof ApiError && e.status === 409;
      if (conflict && action === "approve") setStale(change);
      else setError(familyError(e, t));
    } finally {
      busy.current = false;
      setSaving(false);
      await refresh();
    }
  };

  const undo = async () => {
    const change = toast?.undo;
    if (!change) return;
    setToast(null);
    await decide(change, "undo");
  };

  const history = useQuery({ queryKey: [...key, "history"], queryFn: () => getFamilyHistory(treeId), staleTime: 0, enabled: sheet?.kind === "history" });
  const evidenceOpen = sheet?.kind === "evidence" || sheet?.kind === "source" || sheet?.kind === "review";
  const evidence = useQuery({
    queryKey: [...key, "evidence"],
    queryFn: () => (signedIn ? getFamilyEvidence(treeId) : getPublicFamilyEvidence(treeId)),
    staleTime: 0,
    enabled: evidenceOpen && data !== undefined && treeId !== SAMPLE_TREE_ID,
  });
  const connections = useQuery({ queryKey: [...key, "links"], queryFn: () => listFamilyConnections(treeId), staleTime: 0, enabled: sheet?.kind === "connect" });
  const suggestions = useQuery({ queryKey: [...key, "suggestions"], queryFn: () => listFamilySuggestions(treeId), staleTime: 0, enabled: sheet?.kind === "connect" });
  const blocks = useQuery({ queryKey: [...key, "blocks"], queryFn: () => listFamilyBlocks(treeId), staleTime: 0, enabled: sheet?.kind === "blocks" });
  const privateOf = sheet?.kind === "person" || sheet?.kind === "private" ? sheet.id : null;
  const privately = useQuery({
    queryKey: [...key, "private", privateOf],
    queryFn: () => getFamilyPrivate(treeId, privateOf!),
    staleTime: 0,
    enabled: isFamily && signedIn && privateOf !== null && index?.own(privateOf) === true && index.people.get(privateOf)?.living === true,
  });

  /** Runs one thing, then says it is done (and closes the sheet when `close`). */
  const act = async (work: () => Promise<unknown>, done: string, close = false): Promise<boolean> => {
    const ok = await run(async () => {
      await work();
      return true;
    });
    if (!ok) return false;
    if (close) setSheet(null);
    setToast({ text: t(done), undo: null });
    return true;
  };

  const invites = useQuery({ queryKey: [...key, "invites"], queryFn: () => listFamilyInvites(treeId), staleTime: 0, enabled: sheet?.kind === "invite" && canReview });

  const found = useMemo(() => (index && search ? searchFamily(index, search) : []), [index, search]);
  const step = (by: 1 | -1) => {
    if (!found.length) return;
    const next = (hit + by + found.length) % found.length;
    setHit(next);
    show(found[next]!.id);
  };

  const notThere = query.isError && query.error instanceof ApiError && query.error.status === 404;
  return {
    status: !signedIn && notThere ? ("signed-out" as const) : query.isPending ? ("loading" as const) : data && index ? ("ready" as const) : ("error" as const),
    loadError: query.isError ? familyError(query.error, t) : null,
    retry: () => void query.refetch(),
    data,
    index,
    focus,
    selected,
    layout,
    view,
    setView: (next: FamilyView) => {
      setView(next);
      setError(null);
      if (focus) aim(focus);
    },
    shown,
    lastGeneration,
    setGenerations: (from: number, to: number) => setRange(from <= 1 && to >= lastGeneration ? null : { from, to }),
    people,
    setPeople,
    /** Whether the chosen filter leaves this person out (they are drawn faint, so the lines stay whole). */
    isFaded: (id: string) => {
      const p = index?.people.get(id);
      return people !== "all" && p !== undefined && (people === "living" ? !p.living : p.living || p.facts.unknown);
    },
    target,
    show,
    /** A married-in person's own family: shown when known, else the way to add it. */
    openBirthFamily: (id: string) => {
      if (index && lineParent(index, id)) {
        if (view === "both") {
          setFocus(id);
          setSelected(id);
          aim(id);
        } else show(id);
      } else openSheet({ kind: "person", id });
    },
    lines: useMemo(() => (index && focus && view === "origins" ? familyLines(index, focus) : []), [index, focus, view]),
    sheet,
    openSheet,
    closeSheet: () => {
      setSheet(null);
      setError(null);
      setStale(null);
    },
    canEdit,
    canReview,
    /** Everything this reader may still act on. */
    waiting: (data?.pending.length ?? 0) + (data?.waiting_evidence ?? 0) + (data?.claims.length ?? 0),
    isOwner,
    isFamily,
    isGuest,
    signedIn,
    guestName,
    setGuestName,
    evidence: { loading: evidence.isPending, media: evidence.data?.media ?? [], sources: evidence.data?.sources ?? [] },
    addMedia: (person: string, kind: FamilyMediaKind, file: PickedFile) =>
      run(() =>
        file.tooBig
          ? Promise.reject(new ApiError(422, "file_too_big", `/banshabali/${treeId}/media`))
          : addFamilyMedia(treeId, { body: file.body, person, kind, title: file.name.replace(/\.[a-z0-9]{2,5}$/i, "").slice(0, 200), myName: guestName }),
      ).then((done) => {
        if (done) setToast({ text: t(done.status === "approved" ? "banshabali.saved" : "banshabali.sent"), undo: null });
        return done;
      }),
    addSource: async (source: NewFamilySource) => {
      const done = await run(() => addFamilySource(treeId, { ...source, my_name: guestName }));
      if (!done) return;
      setToast({ text: t(done.status === "approved" ? "banshabali.saved" : "banshabali.sent"), undo: null });
      setSheet({ kind: "evidence", id: source.person });
    },
    answerEvidence: (kind: "media" | "sources", id: string, action: "approve" | "reject") => act(() => answerFamilyEvidence(treeId, kind, id, action), `banshabali.done.${action}`),
    deleteEvidence: (kind: "media" | "sources", id: string) => act(() => deleteFamilyEvidence(treeId, kind, id), "banshabali.done.delete"),
    claim: (person: string, note: string) => act(() => claimFamilyPerson(treeId, person, note), "banshabali.claim_sent", true),
    answerClaim: (id: string, action: "approve" | "reject") => act(() => answerFamilyClaim(treeId, id, action), `banshabali.done.${action}`),
    privateDetails: privately.data ?? null,
    savePrivate: (person: string, details: FamilyPrivate) => act(() => setFamilyPrivate(treeId, person, details), "banshabali.saved", true),
    setSharing: (change: Parameters<typeof setFamilySharing>[1]) => act(() => setFamilySharing(treeId, change), "banshabali.saved"),
    report: (reason: string) => act(() => reportFamilyTree(treeId, reason), "banshabali.reported", true),
    blocks: blocks.data ?? [],
    block: (sent: string) => act(() => blockFamilySender(treeId, sent), "banshabali.done.block"),
    unblock: (who: string) => act(() => unblockFamilySender(treeId, who), "banshabali.done.unblock"),
    connections: { loading: connections.isPending, list: connections.data ?? [], suggestions: suggestions.data ?? [] },
    connectCode: () => run(() => createConnectCode(treeId)),
    askConnection: (by: { code: string } | { tree: string }) => act(() => askFamilyConnection(treeId, by), "banshabali.connect.asked"),
    actOnConnection: (link: string, action: "agree" | "end") => act(() => actOnFamilyConnection(treeId, link, action), `banshabali.connect.done_${action}`),
    proposePair: (link: string, mine: string, theirs: string) => act(() => proposeFamilyPair(treeId, link, mine, theirs), "banshabali.sent"),
    actOnPair: (link: string, pair: string, action: "approve" | "end") => act(() => actOnFamilyPair(treeId, link, pair, action), action === "approve" ? "banshabali.done.approve" : "banshabali.connect.done_end"),
    saving,
    error,
    /** A form said why it cannot be saved. */
    fail: (why: string) => setError(why),
    /** Someone already in the tree is this person's father or mother. */
    setParent: (child: string, side: "father" | "mother", parent: string) =>
      submit({ kind: "add", relation: side, anchor: child, existing: parent }, null, ""),
    openTree: onOpenTree,
    toast,
    closeToast: () => setToast(null),
    undo,
    add,
    edit,
    remove,
    unlink,
    unspouse,
    erase,
    stale,
    decide,
    history: { loading: history.isPending, changes: history.data ?? [] },
    invites: invites.data ?? [],
    invite: (role: "contributor" | "viewer", person: string | null) => run(() => createFamilyInvite(treeId, role, person)),
    cancelInvite: (id: string) => run(() => deleteFamilyInvite(treeId, id)),
    saveDetails: async (details: FamilyDetails) => {
      const done = await run(async () => {
        await updateFamilyTree(treeId, details);
        return true;
      });
      if (done) setSheet(null);
    },
    setMember: (member: string, change: { role?: FamilyRole; person?: string }) => run(() => setFamilyMember(treeId, member, change)),
    removeMember: (member: string) => run(() => removeFamilyMember(treeId, member)),
    leave: async () => {
      const me = data?.members.find((m) => m.me);
      if (!me) return;
      const done = await run(async () => {
        await removeFamilyMember(treeId, me.id);
        return true;
      });
      if (done) {
        client.removeQueries({ queryKey: key });
        onGone();
      }
    },
    deleteTree: async () => {
      const done = await run(async () => {
        await deleteFamilyTree(treeId);
        return true;
      });
      if (done) {
        client.removeQueries({ queryKey: key });
        onGone();
      }
    },
    search,
    setSearch: (text: string | null) => {
      setSearchText(text);
      setHit(-1);
    },
    found,
    hit,
    step,
    generation: (id: string) => (index ? generationOf(index, id) : 1),
    standsWith: (id: string) => (index ? standsWith(index, id) : id),
  };
}
export type FamilyTreePage = ReturnType<typeof useFamilyTree>;
