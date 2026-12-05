/** Banshabali: the family trees (`/banshabali`), for members only except an invitation's preview. */
import type { FamilyChange, FamilyDetails, FamilyOp, FamilyRole, FamilyTreeData, MarkedFact, PastDate, Sex } from "@vedic-patro/domain/family/family-tree";
import { AuthError, authFetch } from "./auth";
import { apiBaseUrl } from "./client";
import { errorDetail, fetchWithTimeout } from "./http";

export type FamilyTreeSummary = { id: string; name: string; role: FamilyRole; people: number; pending: number };
export type FamilyInvitePreview = { tree: string; by: string };
export type FamilyInvite = { id: string; role: FamilyRole; by: string; uses_left: number; expires_at: string };
export type FamilyChangeAction = "approve" | "reject" | "undo" | "withdraw";

const send = <T>(method: string, path: string, body?: unknown) =>
  authFetch<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export const listFamilyTrees = () => authFetch<FamilyTreeSummary[]>("/banshabali");
export const createFamilyTree = (details: FamilyDetails, myName: string) =>
  send<{ id: string }>("POST", "/banshabali", { ...details, my_name: myName });
export const getFamilyTree = (tree: string) => authFetch<FamilyTreeData>(`/banshabali/${tree}`);
export const updateFamilyTree = (tree: string, details: FamilyDetails) => send<void>("PATCH", `/banshabali/${tree}`, details);
export const deleteFamilyTree = (tree: string) => send<void>("DELETE", `/banshabali/${tree}`);

export const getFamilyHistory = (tree: string) => authFetch<FamilyChange[]>(`/banshabali/${tree}/changes`);
/** The owner's change applies at once; anyone else's waits (`status`). */
export const submitFamilyChange = (tree: string, op: FamilyOp, baseVersion?: number | null, note = "", myName = "") =>
  send<{ id: string; person: string; status: "approved" | "pending" }>("POST", `/banshabali/${tree}/changes`, {
    op,
    base_version: baseVersion ?? null,
    note,
    my_name: myName,
  });
export const actOnFamilyChange = (tree: string, change: string, action: FamilyChangeAction, options: { reason?: string; anyway?: boolean } = {}) =>
  send<void>("POST", `/banshabali/${tree}/changes/${change}/${action}`, options);
/** Removes a person and erases what the history says about them. */
export const eraseFamilyPerson = (tree: string, person: string) => send<void>("DELETE", `/banshabali/${tree}/people/${person}`);

/** `person` "" means nobody. */
export const setFamilyMember = (tree: string, member: string, change: { role?: FamilyRole; person?: string }) =>
  send<void>("PATCH", `/banshabali/${tree}/members/${member}`, change);
export const removeFamilyMember = (tree: string, member: string) => send<void>("DELETE", `/banshabali/${tree}/members/${member}`);

export const createFamilyInvite = (tree: string, role: "contributor" | "viewer", person?: string | null) =>
  send<{ token: string; expires_at: string }>("POST", `/banshabali/${tree}/invites`, { role, person: person ?? null });
export const listFamilyInvites = (tree: string) => authFetch<FamilyInvite[]>(`/banshabali/${tree}/invites`);
export const deleteFamilyInvite = (tree: string, invite: string) => send<void>("DELETE", `/banshabali/${tree}/invites/${invite}`);

/** A request that works signed out. */
async function open<T>(path: string): Promise<T> {
  const res = await fetchWithTimeout(`${apiBaseUrl()}${path}`, path);
  if (!res.ok) throw new AuthError(res.status, await errorDetail(res), path);
  return res.json() as Promise<T>;
}

/** Works signed out: the tree's name and who sent the link, nobody in the tree. */
export const previewFamilyInvite = (token: string) => open<FamilyInvitePreview>(`/banshabali/join/${encodeURIComponent(token)}`);
export const acceptFamilyInvite = (token: string, myName: string) =>
  send<{ tree: string; person: string | null }>("POST", `/banshabali/join/${encodeURIComponent(token)}`, { my_name: myName });

// ─── Photos, documents and sources ────────────────────────────────────────────

export type FamilyMediaKind = "portrait" | "photo" | "document";
export type FamilyMedia = { id: string; person: string | null; by: string; kind: FamilyMediaKind; title: string; type: string; status: "approved" | "pending"; mine: boolean; url: string; created_at: string };
export const FAMILY_SOURCE_KINDS = ["banshabali", "book", "record", "photo", "oral", "other"] as const;
export type FamilySourceKind = (typeof FAMILY_SOURCE_KINDS)[number];
export type FamilySource = {
  id: string;
  by: string;
  kind: FamilySourceKind;
  title: string;
  reference: string;
  note: string;
  media: string | null;
  status: "approved" | "pending";
  mine: boolean;
  person: string;
  fields: (MarkedFact | "person")[];
  created_at: string;
};
export type FamilyEvidence = { media: FamilyMedia[]; sources: FamilySource[] };
export type NewFamilySource = Pick<FamilySource, "kind" | "title" | "reference" | "note" | "media" | "person" | "fields"> & { my_name?: string };

/** A file's full address, for an image or a link. */
export const familyMediaUrl = (path: string) => `${apiBaseUrl()}${path}`;
export const getFamilyEvidence = (tree: string) => authFetch<FamilyEvidence>(`/banshabali/${tree}/evidence`);
export const addFamilyMedia = (tree: string, file: { body: BodyInit; person: string | null; kind: FamilyMediaKind; title: string; myName?: string }) => {
  const q = new URLSearchParams({ kind: file.kind, title: file.title, my_name: file.myName ?? "" });
  if (file.person) q.set("person", file.person);
  return authFetch<{ id: string; status: "approved" | "pending" }>(`/banshabali/${tree}/media?${q.toString()}`, {
    method: "POST",
    body: file.body,
    headers: { "Content-Type": "application/octet-stream" },
  });
};
export const addFamilySource = (tree: string, source: NewFamilySource) => send<{ id: string; status: "approved" | "pending" }>("POST", `/banshabali/${tree}/sources`, source);
export const answerFamilyEvidence = (tree: string, kind: "media" | "sources", id: string, action: "approve" | "reject") =>
  send<void>("POST", `/banshabali/${tree}/evidence/${kind}/${id}/${action}`);
export const deleteFamilyEvidence = (tree: string, kind: "media" | "sources", id: string) => send<void>("DELETE", `/banshabali/${tree}/evidence/${kind}/${id}`);

// ─── Who the living people are ────────────────────────────────────────────────

export type FamilyPrivate = { phone: string; email: string; address: string; blood_group: string; shared: boolean };
export const claimFamilyPerson = (tree: string, person: string, note: string) => send<void>("POST", `/banshabali/${tree}/people/${person}/claim`, { reason: note });
export const answerFamilyClaim = (tree: string, claim: string, action: "approve" | "reject") => send<void>("POST", `/banshabali/${tree}/claims/${claim}/${action}`);
export const getFamilyPrivate = (tree: string, person: string) => authFetch<FamilyPrivate | null>(`/banshabali/${tree}/people/${person}/private`);
export const setFamilyPrivate = (tree: string, person: string, details: FamilyPrivate) => send<void>("PUT", `/banshabali/${tree}/people/${person}/private`, details);

// ─── Public trees ─────────────────────────────────────────────────────────────

export type PublicFamilyTree = FamilyDetails & { id: string; people: number };
export const listPublicFamilyTrees = (query: string) => open<PublicFamilyTree[]>(`/banshabali/public?q=${encodeURIComponent(query)}`);
export const getPublicFamilyTree = (tree: string) => open<FamilyTreeData>(`/banshabali/public/${tree}`);
export const getPublicFamilyEvidence = (tree: string) => open<FamilyEvidence>(`/banshabali/public/${tree}/evidence`);
export const setFamilySharing = (tree: string, change: { visibility?: "private" | "public"; discoverable?: boolean; notices?: boolean }) => send<void>("PATCH", `/banshabali/${tree}/sharing`, change);
export const reportFamilyTree = (tree: string, reason: string) => send<void>("POST", `/banshabali/${tree}/report`, { reason });
export type FamilyBlock = { id: string; name: string };
export const listFamilyBlocks = (tree: string) => authFetch<FamilyBlock[]>(`/banshabali/${tree}/blocks`);
/** Blocks whoever sent this change, file or source. */
export const blockFamilySender = (tree: string, sent: string) => send<void>("POST", `/banshabali/${tree}/blocks/${sent}`);
export const unblockFamilySender = (tree: string, who: string) => send<void>("DELETE", `/banshabali/${tree}/blocks/${who}`);

// ─── Connected families ───────────────────────────────────────────────────────

export type FamilyBrief = {
  id: string;
  name: string;
  unknown: boolean;
  sex: Sex;
  birth: PastDate | null;
  death: PastDate | null;
  birthplace: string;
  father: string | null;
  mother: string | null;
  spouses: string[];
};
export type FamilyPair = { id: string; mine: FamilyBrief | null; theirs: FamilyBrief | null; ok_mine: string | null; ok_theirs: string | null; joined: boolean };
export type FamilyConnection = {
  id: string;
  status: "asked" | "comparing" | "connected";
  /** This family asked. */
  ours: boolean;
  name: string | null;
  pairs: FamilyPair[];
  suggested: { mine: FamilyBrief; theirs: FamilyBrief; score: number }[];
  people?: FamilyBrief[];
};
export type FamilySuggestion = { tree: string; name: string | null; matches: number };
export const listFamilyConnections = (tree: string) => authFetch<FamilyConnection[]>(`/banshabali/${tree}/links`);
export const listFamilySuggestions = (tree: string) => authFetch<FamilySuggestion[]>(`/banshabali/${tree}/suggestions`);
export const createConnectCode = (tree: string) => send<{ code: string; expires_at: string }>("POST", `/banshabali/${tree}/connect-code`);
export const askFamilyConnection = (tree: string, by: { code: string } | { tree: string }) => send<{ id: string; status: string }>("POST", `/banshabali/${tree}/links`, by);
export const actOnFamilyConnection = (tree: string, link: string, action: "agree" | "end") => send<void>("POST", `/banshabali/${tree}/links/${link}/${action}`);
export const proposeFamilyPair = (tree: string, link: string, mine: string, theirs: string) => send<void>("POST", `/banshabali/${tree}/links/${link}/pairs`, { mine, theirs });
export const actOnFamilyPair = (tree: string, link: string, pair: string, action: "approve" | "end") => send<void>("POST", `/banshabali/${tree}/links/${link}/pairs/${pair}/${action}`);
