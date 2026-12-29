import type { InterpolationValues } from "@vedic-patro/i18n/runtime";
import { useState } from "react";
import { brand } from "@vedic-patro/design-tokens";
import { cn } from "@vedic-patro/design-tokens/cn";
import { Box, Icon, Input, Pressable, Text } from "@vedic-patro/ui";
import { lifeLabel, pastDateLabel, personName, rankLabel, type FamilySheet, type FamilyTreePage } from "@vedic-patro/features/banshabali";
import { lineOf, personKind, type FactMark, type FamilyChange, type FamilyOp, type FamilyRole } from "@vedic-patro/domain/family/family-tree";
import { useLocale } from "@vedic-patro/i18n/react";
import type { FamilyTreeProps } from "./contract";
import { ActionRow, Avatar, Choices, ErrorText, Field, fieldClass, KIND_CARD, MainButton, Note, PlainButton, TextField } from "./parts";
import { PersonForm } from "./PersonForm";
import { useFamilyPlatform } from "./platform";
import { qrNode } from "./qr";
import { BlocksSheet, ClaimForm, ConnectSheet, EvidenceSheet, MarksForm, PersonMore, PrivateForm, ReportForm, ReviewMore, SharingSheet, SourceForm, SureButton } from "./FamilyMore";
import { useSheetSave } from "./save";

const ROLES: FamilyRole[] = ["owner", "reviewer", "contributor", "viewer"];

/** The sheet's title; a person's sheet carries their card instead. */
export function sheetTitle(page: FamilyTreePage, sheet: FamilySheet, t: (k: string, v?: InterpolationValues) => string): string | undefined {
  switch (sheet.kind) {
    case "person":
      return undefined;
    case "add": {
      if (sheet.relation === "root") return t("banshabali.start_title");
      const sex = sheet.anchor ? page.index?.people.get(sheet.anchor)?.facts.sex : "u";
      return t(`banshabali.action.${sheet.relation === "spouse" ? (sex === "f" ? "husband" : sex === "m" ? "wife" : "spouse") : sheet.relation}`);
    }
    case "edit":
      return t("banshabali.action.edit");
    case "remove":
      return t("banshabali.remove_title", { name: personName(page.index?.people.get(sheet.id), t) });
    case "menu":
      return page.data?.name;
    case "generations":
      return t("banshabali.filter_title");
    case "line":
      return t("banshabali.line_title");
    case "review":
      return t("banshabali.review_title");
    case "history":
      return t("banshabali.history_title");
    case "invite":
      return t("banshabali.invite_title");
    case "members":
      return t("banshabali.members_title");
    case "details":
      return t("banshabali.details_title");
    case "leave":
      return t("banshabali.leave");
    case "delete":
      return t("banshabali.delete");
    case "evidence":
      return t("banshabali.evidence_title");
    case "source":
      return t("banshabali.add_source");
    case "marks":
      return t("banshabali.marks_title");
    case "claim":
      return t("banshabali.claim_title");
    case "private":
      return t("banshabali.private_title");
    case "sharing":
      return t("banshabali.sharing_title");
    case "connect":
      return t("banshabali.connect.title");
    case "report":
      return t("banshabali.report_title");
    case "blocks":
      return t("banshabali.blocks_title");
  }
}

/** Sheets that are forms: Save stays in their header. */
export const FORM_SHEETS: ReadonlySet<FamilySheet["kind"]> = new Set(["add", "edit", "details", "source", "marks", "private"]);

function Line({ label, value, mark }: { label: string; value: string; mark?: string }) {
  return (
    <Box className="flex-row gap-3">
      <Text className="w-24 shrink-0 text-sm text-muted-foreground">{label}</Text>
      <Text className="min-w-0 flex-1 text-sm text-foreground">{mark ? `${value} (${mark})` : value}</Text>
    </Box>
  );
}

function PersonSheet({ page, id }: { page: FamilyTreePage; id: string }) {
  const { t, digits } = useLocale();
  const index = page.index!;
  const p = index.people.get(id);
  if (!p) return null;
  const kind = personKind(index, id, page.standsWith(id) !== id);
  const { father, mother } = index.parents(id);
  const children = index.children(id);
  const spouses = index.spouses(id);
  const rank = rankLabel(index, p, t, digits);
  const { sex, thar } = p.facts;
  const waiting = index.waiting.has(id) && p.version === 0;
  const noParents = !father && !mother;
  const open = page.openSheet;
  const hint = p.facts.unknown ? "unknown" : noParents && kind === "married-in" && thar ? "birth" : noParents ? "parents" : null;
  const members = page.data?.members ?? [];
  const linked = members.find((m) => m.person === id);
  const marks = p.facts.marks ?? {};
  const mayEdit = page.canEdit && index.own(id);
  const facts: [string, string, FactMark?][] = [
    ...(marks.name ? ([[t("banshabali.facts.name"), personName(p, t), marks.name]] as [string, string, FactMark][]) : []),
    [t("banshabali.field.birth"), p.facts.birth ? pastDateLabel(p.facts.birth, t, digits) : "", marks.birth],
    [t("banshabali.field.death"), p.facts.death ? pastDateLabel(p.facts.death, t, digits) : "", marks.death],
    [t("banshabali.field.father"), father ? personName(father, t) : t("banshabali.field.not_known"), marks.father],
    [t("banshabali.field.mother"), mother ? personName(mother, t) : t("banshabali.field.not_known"), marks.mother],
    [t("banshabali.thar_birth"), thar, marks.thar],
    [t("banshabali.gotra"), p.facts.gotra],
    [t("banshabali.field.other_names"), p.facts.other_names],
    [t("banshabali.field.birthplace"), p.facts.birthplace],
    [t("banshabali.field.occupation"), p.facts.occupation],
    [t("banshabali.field.education"), p.facts.education],
    [t("banshabali.field.notes"), p.facts.notes],
  ];
  return (
    <Box className="flex-col gap-3 pb-2">
      <Box className={cn("flex-row items-center gap-3 rounded-2xl border p-3", KIND_CARD[kind])}>
        <Avatar name={personName(p, t)} unknown={p.facts.unknown || Boolean(p.hidden)} portrait={index.portrait(id)} large />
        <Box className="min-w-0 flex-1 flex-col">
          <Text className="text-lg font-semibold text-foreground">{personName(p, t)}</Text>
          <Text className="text-sm text-muted-foreground">
            {[t(`banshabali.kind.${kind}`), t("banshabali.generation_n", { n: digits(page.generation(id)) }), rank, lifeLabel(p, t, digits)].filter(Boolean).join(" · ")}
          </Text>
        </Box>
      </Box>
      {p.from ? <Note title={t("banshabali.from_family", { name: p.from.name })}>{t("banshabali.from_family_note")}</Note> : null}
      {(page.data?.links ?? [])
        .filter((l) => l.pairs.some((x) => x.mine === id))
        .map((l) => (
          <ActionRow key={l.id} icon="network" tone="success" title={t("banshabali.connect.door", { name: l.name })} note={t("banshabali.open_family", { name: l.name })} onPress={() => page.openTree(l.tree)} />
        ))}
      {index.disagreements(id).map((d) => (
        <Note key={`${d.family}-${d.side}`}>{t("banshabali.differs", { family: d.family, side: t(`banshabali.field.${d.side}`), name: d.name })}</Note>
      ))}
      {waiting ? <Note>{t("banshabali.status.pending")}</Note> : null}
      {hint && mayEdit && !waiting ? <Note title={t(`banshabali.hint.${hint}_title`, { thar })}>{t(`banshabali.hint.${hint}_body`)}</Note> : null}
      <Box className="flex-col gap-1">
        {p.hidden ? null : facts.filter(([, v]) => v).map(([label, value, mark]) => <Line key={label} label={label} value={value} mark={mark ? t(`banshabali.mark.${mark}`) : undefined} />)}
        {page.privateDetails
          ? (["phone", "email", "address", "blood_group"] as const).map((f) => (page.privateDetails?.[f] ? <Line key={f} label={t(`banshabali.private.${f}`)} value={page.privateDetails[f]} /> : null))
          : null}
        {linked ? <Line label={t("banshabali.members_title")} value={linked.name} /> : null}
      </Box>

      <ActionRow icon="network" tone="secondary" title={t("banshabali.action.show")} note={t("banshabali.action.show_note")} onPress={() => page.show(id)} />
      <ActionRow icon="list" tone="secondary" title={t("banshabali.action.line")} note={t("banshabali.action.line_note")} onPress={() => open({ kind: "line", id })} />
      <ActionRow
        icon="origins"
        tone="secondary"
        title={t("banshabali.action.origins")}
        note={t("banshabali.action.origins_note")}
        onPress={() => {
          page.show(id);
          page.setView("origins");
        }}
      />
      <PersonMore page={page} id={id} />
      {p.from ? <ActionRow icon="network" tone="secondary" title={t("banshabali.open_family", { name: p.from.name })} onPress={() => page.openTree(p.from!.tree)} /> : null}
      {mayEdit ? (
        <>
          <Text className="text-sm font-semibold text-muted-foreground">{t("banshabali.actions")}</Text>
          {/* A couple whose child has only one of them recorded: one tap to say whose child it is. */}
          {waiting || father === null || mother !== null
            ? null
            : index.spouses(father.id).map((s) => (
                <ActionRow key={`mo-${s}`} icon="check" tone="success" title={t("banshabali.action.is_mother", { name: personName(index.people.get(s), t) })} onPress={() => void page.setParent(id, "mother", s)} />
              ))}
          {waiting || mother === null || father !== null
            ? null
            : index.spouses(mother.id).map((s) => (
                <ActionRow key={`fa-${s}`} icon="check" tone="success" title={t("banshabali.action.is_father", { name: personName(index.people.get(s), t) })} onPress={() => void page.setParent(id, "father", s)} />
              ))}
          {waiting || sex === "u"
            ? null
            : spouses
                .flatMap((s) => index.children(s))
                .filter((c) => (sex === "f" ? !c.mother : !c.father))
                .map((c) => (
                  <ActionRow
                    key={`of-${c.id}`}
                    icon="check"
                    tone="success"
                    title={t(sex === "f" ? "banshabali.action.mother_of" : "banshabali.action.father_of", { name: personName(c, t) })}
                    onPress={() => void page.setParent(c.id, sex === "f" ? "mother" : "father", id)}
                  />
                ))}
          {!father ? <ActionRow icon="userPlus" tone="success" title={t("banshabali.action.father")} note={t("banshabali.action.father_note")} onPress={() => open({ kind: "add", anchor: id, relation: "father" })} /> : null}
          {!mother ? <ActionRow icon="userPlus" tone="success" title={t("banshabali.action.mother")} note={t("banshabali.action.mother_note")} onPress={() => open({ kind: "add", anchor: id, relation: "mother" })} /> : null}
          <ActionRow icon="userPlus" tone="success" title={t(`banshabali.action.${sex === "f" ? "husband" : sex === "m" ? "wife" : "spouse"}`)} note={t("banshabali.action.spouse_note")} onPress={() => open({ kind: "add", anchor: id, relation: "spouse" })} />
          {sex !== "u" ? <ActionRow icon="userPlus" tone="success" title={t("banshabali.action.child")} note={t("banshabali.action.child_note")} onPress={() => open({ kind: "add", anchor: id, relation: "child" })} /> : null}
          {father || mother ? <ActionRow icon="userPlus" tone="success" title={t("banshabali.action.sibling")} note={t("banshabali.action.sibling_note")} onPress={() => open({ kind: "add", anchor: id, relation: "sibling" })} /> : null}
          {waiting ? null : (
            <>
              <ActionRow icon="pencil" tone="secondary" title={t("banshabali.action.edit")} note={t("banshabali.action.edit_note")} onPress={() => open({ kind: "edit", id })} />
              {page.isFamily ? <ActionRow icon="share" title={t("banshabali.action.invite")} note={t("banshabali.action.invite_note")} onPress={() => open({ kind: "invite", person: id })} /> : null}
              {page.isOwner
                ? members.filter((m) => m.person !== id && (m.me || !linked)).map((m) => (
                    <ActionRow key={m.id} icon="users" tone="secondary" title={t("banshabali.member_link", { name: m.me ? t("banshabali.member_me") : m.name })} onPress={() => void page.setMember(m.id, { person: id })} />
                  ))
                : null}
              {father ? <ActionRow icon="unlink" tone="muted" title={t("banshabali.action.unlink_father")} note={t("banshabali.action.unlink_note")} onPress={() => void page.unlink(id, "father")} /> : null}
              {mother ? <ActionRow icon="unlink" tone="muted" title={t("banshabali.action.unlink_mother")} note={t("banshabali.action.unlink_note")} onPress={() => void page.unlink(id, "mother")} /> : null}
              {spouses
                .filter((s) => !children.some((c) => c.father === s || c.mother === s))
                .map((s) => (
                  <ActionRow key={s} icon="unlink" tone="muted" title={t("banshabali.action.unspouse", { name: personName(index.people.get(s), t) })} note={t("banshabali.action.unlink_note")} onPress={() => void page.unspouse(id, s)} />
                ))}
              <ActionRow icon="trash" tone="destructive" title={t("banshabali.action.remove")} note={t(children.length ? "banshabali.action.remove_parent_note" : "banshabali.action.remove_note")} onPress={() => open({ kind: "remove", id })} />
            </>
          )}
        </>
      ) : null}
      <ErrorText>{page.error}</ErrorText>
    </Box>
  );
}

function RemoveSheet({ page, id }: { page: FamilyTreePage; id: string }) {
  const { t } = useLocale();
  const [note, setNote] = useState("");
  const [erasing, setErasing] = useState(false);
  const hasChildren = (page.index?.children(id).length ?? 0) > 0;
  return (
    <Box className="flex-col gap-4 pb-2">
      <Text className="text-base text-foreground">{t(hasChildren ? "banshabali.action.remove_parent_note" : "banshabali.action.remove_note")}</Text>
      <Text className="text-sm text-muted-foreground">{t("banshabali.remove_body")}</Text>
      <TextField label={t("banshabali.field.evidence")} value={note} onChange={setNote} multiline />
      <ErrorText>{page.error}</ErrorText>
      <MainButton tone="destructive" label={t(page.isOwner ? "banshabali.action.remove" : "banshabali.send")} disabled={page.saving} onPress={() => void page.remove(id, note)} />
      {page.isOwner ? (
        <Box className="flex-col gap-2 rounded-xl border border-border p-3">
          <Text className="text-sm text-muted-foreground">{t("banshabali.erase_body")}</Text>
          <PlainButton tone="destructive" label={t("banshabali.erase")} onPress={() => setErasing(true)} />
          {erasing ? <MainButton tone="destructive" label={`${t("banshabali.erase")} — ${personName(page.index?.people.get(id), t)}`} disabled={page.saving} onPress={() => void page.erase(id)} /> : null}
        </Box>
      ) : null}
    </Box>
  );
}

/** What a change is, in words: who, as what, of whom. */
function useChangeTitle(page: FamilyTreePage) {
  const { t } = useLocale();
  return (change: FamilyChange): string => {
    const { op } = change;
    const title = change.title || t("banshabali.unknown_person");
    if (op.kind === "add" && op.anchor) {
      return t("banshabali.change.add_relation", { title, anchor: personName(page.index?.people.get(op.anchor), t), relation: t(`banshabali.relation.${op.relation}`) });
    }
    return t(`banshabali.change.${op.kind}`, { title });
  };
}

/** The details a change would leave, so a reviewer sees what they approve. */
function ChangeDetails({ page, op }: { page: FamilyTreePage; op: FamilyOp }) {
  const { t, digits } = useLocale();
  if (op.kind !== "edit" && op.kind !== "add") return null;
  const now = op.kind === "edit" ? page.index?.people.get(op.person)?.facts : undefined;
  const next = op.facts;
  if (!next || (op.kind === "add" && op.existing)) return null;
  const rows: [string, string, string][] = [
    [t("banshabali.field.name"), now?.name ?? "", next.name],
    [t("banshabali.field.sex"), now ? t(`banshabali.sex.${now.sex}`) : "", op.kind === "add" && (op.relation === "father" || op.relation === "mother") ? "" : t(`banshabali.sex.${next.sex}`)],
    [t("banshabali.field.birth"), now?.birth ? pastDateLabel(now.birth, t, digits) : "", next.birth ? pastDateLabel(next.birth, t, digits) : ""],
    [t("banshabali.field.alive"), now ? (now.died ? "–" : "✓") : "", next.died ? "–" : "✓"],
    [t("banshabali.field.death"), now?.death ? pastDateLabel(now.death, t, digits) : "", next.death ? pastDateLabel(next.death, t, digits) : ""],
    [t("banshabali.thar_birth"), now?.thar ?? "", next.thar],
    [t("banshabali.gotra"), now?.gotra ?? "", next.gotra],
    [t("banshabali.field.other_names"), now?.other_names ?? "", next.other_names],
    [t("banshabali.field.birthplace"), now?.birthplace ?? "", next.birthplace],
    [t("banshabali.field.occupation"), now?.occupation ?? "", next.occupation],
    [t("banshabali.field.education"), now?.education ?? "", next.education],
    [t("banshabali.field.notes"), now?.notes ?? "", next.notes],
  ];
  return (
    <Box className="flex-col gap-1">
      {rows
        .filter(([, before, after]) => before !== after)
        .map(([label, before, after]) => (
          <Line key={label} label={label} value={now ? `${before || "–"} → ${after || "–"}` : after} />
        ))}
    </Box>
  );
}

function ReviewSheet({ page }: { page: FamilyTreePage }) {
  const { t } = useLocale();
  const title = useChangeTitle(page);
  const [reasonFor, setReasonFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const pending = page.data?.pending ?? [];
  const nothing = !pending.length && !page.data?.waiting_evidence && !page.data?.claims.length;
  if (nothing) return <Text className="pb-4 text-base text-muted-foreground">{t("banshabali.review_empty")}</Text>;
  return (
    <Box className="flex-col gap-3 pb-2">
      <ErrorText>{page.error}</ErrorText>
      {pending.map((c) => {
        const mayDecide = page.canReview && (page.isOwner || !c.mine);
        return (
          <Box key={c.id} className="flex-col gap-2 rounded-xl border border-border p-3">
            <Text className="text-base font-semibold text-foreground">{title(c)}</Text>
            <Text className="text-sm text-muted-foreground">{c.mine ? t("banshabali.review_mine") : t("banshabali.review_from", { name: c.by })}</Text>
            <ChangeDetails page={page} op={c.op} />
            {c.note ? <Text className="text-sm text-foreground">{t("banshabali.evidence", { note: c.note })}</Text> : null}
            {page.stale === c.id ? <Note>{t("banshabali.stale")}</Note> : null}
            {reasonFor === c.id ? (
              <Field label={t("banshabali.reason")}>
                <Input label={t("banshabali.reason")} value={reason} onChange={setReason} placeholder={t("banshabali.reason_hint")} className={fieldClass} />
              </Field>
            ) : null}
            <Box className="flex-row flex-wrap gap-2">
              {mayDecide ? (
                <>
                  <PlainButton label={t(page.stale === c.id ? "banshabali.approve_anyway" : "banshabali.approve")} onPress={() => void page.decide(c.id, "approve", { anyway: page.stale === c.id })} />
                  <PlainButton
                    tone="destructive"
                    label={t("banshabali.reject")}
                    onPress={() => {
                      if (reasonFor !== c.id) {
                        setReason("");
                        setReasonFor(c.id);
                        return;
                      }
                      setReasonFor(null);
                      void page.decide(c.id, "reject", { reason });
                    }}
                  />
                </>
              ) : null}
              {c.mine ? <PlainButton label={t("banshabali.withdraw")} onPress={() => void page.decide(c.id, "withdraw")} /> : null}
              {mayDecide && !c.mine ? <SureButton label={t("banshabali.block")} sure={t("banshabali.block_sure")} onPress={() => void page.block(c.id)} /> : null}
            </Box>
          </Box>
        );
      })}
      <ReviewMore page={page} />
    </Box>
  );
}

function HistorySheet({ page }: { page: FamilyTreePage }) {
  const { t, digits } = useLocale();
  const title = useChangeTitle(page);
  const { loading, changes } = page.history;
  if (loading) return <Text className="pb-4 text-base text-muted-foreground">{t("banshabali.loading")}</Text>;
  if (!changes.length) return <Text className="pb-4 text-base text-muted-foreground">{t("banshabali.history_empty")}</Text>;
  return (
    <Box className="flex-col gap-2 pb-2">
      <ErrorText>{page.error}</ErrorText>
      {changes.map((c) => (
        <Box key={c.id} className="flex-col gap-1 border-b border-border py-2">
          <Text className="text-base font-semibold text-foreground">{title(c)}</Text>
          <Text className="text-sm text-muted-foreground">
            {[c.by, t(`banshabali.status.${c.status}`), c.reviewer && c.reviewer !== c.by ? t("banshabali.by_reviewer", { name: c.reviewer }) : null, digits((c.decided_at ?? c.created_at).slice(0, 10))].filter(Boolean).join(" · ")}
          </Text>
          {c.note ? <Text className="text-sm text-foreground">{t("banshabali.evidence", { note: c.note })}</Text> : null}
          {c.reason ? <Text className="text-sm text-foreground">{`${t("banshabali.reason")}: ${c.reason}`}</Text> : null}
          {page.canReview && c.status === "approved" ? (
            <Box className="flex-row">
              <PlainButton label={t("banshabali.undo")} onPress={() => void page.decide(c.id, "undo")} />
            </Box>
          ) : null}
        </Box>
      ))}
    </Box>
  );
}

function InviteSheet({ page, person, onShare, siteUrl }: { page: FamilyTreePage; person: string | null } & Pick<FamilyTreeProps, "onShare" | "siteUrl">) {
  const { t, digits } = useLocale();
  const [role, setRole] = useState<"contributor" | "viewer">("contributor");
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const target = person ? page.index?.people.get(person) : undefined;
  return (
    <Box className="flex-col gap-4 pb-2">
      {target ? <Text className="text-base font-semibold text-foreground">{t("banshabali.invite_for", { name: personName(target, t) })}</Text> : null}
      <Text className="text-sm text-muted-foreground">{t("banshabali.invite_body")}</Text>
      {url ? (
        <>
          <Box className="flex-col items-center self-center rounded-2xl bg-white p-2">
            <Icon node={qrNode(url)} size={220} color={brand.ink} filled strokeWidth={0} label={t("banshabali.invite_qr")} />
          </Box>
          <Text className="text-center text-sm text-foreground">{url}</Text>
          <MainButton
            label={t(copied ? "banshabali.invite_copied" : "banshabali.invite_share")}
            onPress={() => void onShare(t("banshabali.invite_text", { tree: page.data?.name ?? "", url }), url).then(setCopied)}
          />
        </>
      ) : (
        <>
          <Choices label={t("banshabali.invite_role")} value={role} onChange={setRole} options={(["contributor", "viewer"] as const).map((id) => ({ id, label: t(`banshabali.invite_${id}`) }))} />
          <ErrorText>{page.error}</ErrorText>
          <MainButton
            label={t("banshabali.invite_make")}
            disabled={page.saving}
            onPress={() =>
              void page.invite(role, person).then((made) => {
                if (made) setUrl(`${siteUrl}/banshabali/join?token=${encodeURIComponent(made.token)}`);
              })
            }
          />
        </>
      )}
      {page.canReview && page.invites.length ? (
        <Field label={t("banshabali.invite_open")}>
          {page.invites.map((i) => (
            <Box key={i.id} className="flex-row items-center justify-between gap-3 py-1">
              <Text className="min-w-0 flex-1 text-sm text-foreground">{`${t(`banshabali.role.${i.role}`)} · ${t("banshabali.invite_by", { name: i.by, n: digits(i.uses_left) })}`}</Text>
              <PlainButton label={t("banshabali.cancel")} onPress={() => void page.cancelInvite(i.id)} />
            </Box>
          ))}
        </Field>
      ) : null}
    </Box>
  );
}

function MembersSheet({ page }: { page: FamilyTreePage }) {
  const { t } = useLocale();
  const members = page.data?.members ?? [];
  const alone = !members.some((m) => !m.me && (m.role === "owner" || m.role === "reviewer"));
  /** The member whose removal is being confirmed: taking someone out also blocks them from every link. */
  const [removing, setRemoving] = useState<string | null>(null);
  return (
    <Box className="flex-col gap-3 pb-2">
      {page.isOwner && alone ? <Note>{t("banshabali.second_owner")}</Note> : null}
      <ErrorText>{page.error}</ErrorText>
      {members.map((m) => (
        <Box key={m.id} className="flex-col gap-2 rounded-xl border border-border p-3">
          <Text className="text-base font-semibold text-foreground">{m.me ? `${m.name} (${t("banshabali.member_me")})` : m.name}</Text>
          <Text className="text-sm text-muted-foreground">
            {`${t(`banshabali.role.${m.role}`)} · ${m.person && page.index?.people.has(m.person) ? t("banshabali.member_is", { name: personName(page.index.people.get(m.person), t) }) : t("banshabali.member_is_none")}`}
          </Text>
          {page.isOwner && !m.me ? (
            <>
              <Choices label={t("banshabali.invite_role")} value={m.role} onChange={(role) => void page.setMember(m.id, { role })} options={ROLES.map((id) => ({ id, label: t(`banshabali.role.${id}`) }))} />
              {removing === m.id ? (
                <Box className="flex-col gap-2">
                  <Note>{t("banshabali.member_remove_confirm", { name: m.name })}</Note>
                  <Box className="flex-row gap-3">
                    <PlainButton tone="destructive" label={t("banshabali.member_remove_yes")} onPress={() => void page.removeMember(m.id).then(() => setRemoving(null))} />
                    <PlainButton label={t("banshabali.cancel")} onPress={() => setRemoving(null)} />
                  </Box>
                </Box>
              ) : (
                <Box className="flex-row">
                  <PlainButton tone="destructive" label={t("banshabali.member_remove")} onPress={() => setRemoving(m.id)} />
                </Box>
              )}
            </>
          ) : null}
        </Box>
      ))}
    </Box>
  );
}

function DetailsSheet({ page }: { page: FamilyTreePage }) {
  const { t } = useLocale();
  const { name, thar, gotra, kuldevata, multhalo } = page.data!;
  const [d, setD] = useState({ name, thar, gotra, kuldevata, multhalo });
  useSheetSave(() => void page.saveDetails(d));
  return (
    <Box className="flex-col gap-4 pb-2">
      <TextField label={t("banshabali.tree_name")} value={d.name} onChange={(v) => setD({ ...d, name: v })} />
      <TextField label={t("banshabali.thar")} value={d.thar} onChange={(v) => setD({ ...d, thar: v })} />
      <TextField label={t("banshabali.gotra")} value={d.gotra} onChange={(v) => setD({ ...d, gotra: v })} />
      <TextField label={t("banshabali.kuldevata")} value={d.kuldevata} onChange={(v) => setD({ ...d, kuldevata: v })} />
      <TextField label={t("banshabali.multhalo")} value={d.multhalo} onChange={(v) => setD({ ...d, multhalo: v })} />
    </Box>
  );
}

function LineSheet({ page, id }: { page: FamilyTreePage; id: string }) {
  const { t, digits } = useLocale();
  const line = lineOf(page.index!, id);
  return (
    <Box className="flex-col gap-1 pb-2">
      <Text className="text-sm text-muted-foreground">{t("banshabali.line_note")}</Text>
      {line.map((p, i) => (
        <ActionRow key={p.id} icon="network" tone={p.id === id ? "primary" : "secondary"} title={`${digits(i + 1)}. ${personName(p, t)}`} note={[lifeLabel(p, t, digits), i === 0 ? t("banshabali.earliest") : null].filter(Boolean).join(" · ")} onPress={() => page.show(p.id)} />
      ))}
    </Box>
  );
}

function MenuSheet({ page }: { page: FamilyTreePage }) {
  const { t, digits } = useLocale();
  const open = page.openSheet;
  const pending = page.waiting;
  return (
    <Box className="flex-col gap-1 pb-2">
      {page.focus ? <ActionRow icon="list" tone="secondary" title={t("banshabali.action.line")} note={t("banshabali.action.line_note")} onPress={() => open({ kind: "line", id: page.focus! })} /> : null}
      {page.canEdit ? <ActionRow icon="check" tone="success" title={t("banshabali.review_title")} note={t("banshabali.pending_count", { n: digits(pending) })} onPress={() => open({ kind: "review" })} /> : null}
      {page.canReview ? <ActionRow icon="network" tone="success" title={t("banshabali.connect.title")} note={t("banshabali.connect.note")} onPress={() => open({ kind: "connect" })} /> : null}
      {page.isFamily ? (
        <>
          <ActionRow icon="history" tone="secondary" title={t("banshabali.history_title")} onPress={() => open({ kind: "history" })} />
          <ActionRow icon="users" tone="secondary" title={t("banshabali.members_title")} onPress={() => open({ kind: "members" })} />
          <ActionRow icon="eye" tone="secondary" title={t("banshabali.sharing_title")} note={t("banshabali.sharing.notices")} onPress={() => open({ kind: "sharing" })} />
        </>
      ) : null}
      {page.canReview ? <ActionRow icon="ban" tone="muted" title={t("banshabali.blocks_title")} onPress={() => open({ kind: "blocks" })} /> : null}
      {page.signedIn ? <ActionRow icon="flag" tone="muted" title={t("banshabali.report_title")} note={t("banshabali.report_note")} onPress={() => open({ kind: "report" })} /> : null}
      {page.isOwner ? <ActionRow icon="settings" tone="muted" title={t("banshabali.details_title")} onPress={() => open({ kind: "details" })} /> : null}
      {page.isFamily ? <ActionRow icon="logOut" tone="muted" title={t("banshabali.leave")} note={t("banshabali.leave_body")} onPress={() => open({ kind: "leave" })} /> : null}
      {page.isOwner ? <ActionRow icon="trash" tone="destructive" title={t("banshabali.delete")} onPress={() => open({ kind: "delete" })} /> : null}
    </Box>
  );
}

/** Which generations are drawn, and whether only the living or the dead stand out. */
function FilterSheet({ page }: { page: FamilyTreePage }) {
  const { t, digits } = useLocale();
  const { RangeSlider } = useFamilyPlatform();
  const last = page.lastGeneration;
  const to = Math.min(page.shown.to, last);
  const from = Math.min(page.shown.from, to);
  const [seen, setSeen] = useState({ from, to });
  return (
    <Box className="flex-col gap-5 pb-2">
      <Box className="flex-col gap-1">
        <Text className="text-center text-lg font-semibold text-foreground">{t("banshabali.generation_range", { from: digits(seen.from), to: digits(seen.to) })}</Text>
        {last > 1 ? (
          <RangeSlider
            min={1}
            max={last}
            from={from}
            to={to}
            fromLabel={t("banshabali.filter.from")}
            toLabel={t("banshabali.filter.to")}
            onPreview={(a, b) => setSeen({ from: a, to: b })}
            onChange={(a, b) => {
              setSeen({ from: a, to: b });
              page.setGenerations(a, b);
            }}
          />
        ) : null}
        <Box className="flex-row justify-between">
          <Text className="text-sm text-muted-foreground">{digits(1)}</Text>
          <Text className="text-sm text-muted-foreground">{digits(last)}</Text>
        </Box>
      </Box>
      <Field label={t("banshabali.filter.people")}>
        <Box className="flex-row gap-2">
          {(["all", "living", "deceased"] as const).map((p) => (
            <Pressable
              key={p}
              role="checkbox"
              selected={page.people === p}
              onPress={() => page.setPeople(p)}
              className={cn("min-h-12 flex-1 flex-col items-center justify-center rounded-xl border px-2", page.people === p ? "border-secondary bg-secondary" : "border-border bg-background")}
            >
              <Text numberOfLines={1} className={cn("text-sm font-semibold", page.people === p ? "text-secondary-foreground" : "text-foreground")}>
                {t(`banshabali.filter.${p}`)}
              </Text>
            </Pressable>
          ))}
        </Box>
      </Field>
    </Box>
  );
}

function DeleteSheet({ page }: { page: FamilyTreePage }) {
  const { t } = useLocale();
  const [typed, setTyped] = useState("");
  return (
    <Box className="flex-col gap-4 pb-2">
      <Text className="text-base text-foreground">{t("banshabali.delete_body")}</Text>
      <TextField label={t("banshabali.delete_confirm")} value={typed} onChange={setTyped} placeholder={page.data?.name} />
      <ErrorText>{page.error}</ErrorText>
      <MainButton tone="destructive" label={t("banshabali.delete")} disabled={page.saving || typed.trim() !== page.data?.name} onPress={() => void page.deleteTree()} />
    </Box>
  );
}

function LeaveSheet({ page }: { page: FamilyTreePage }) {
  const { t } = useLocale();
  return (
    <Box className="flex-col gap-4 pb-2">
      <Text className="text-base text-foreground">{t("banshabali.leave_body")}</Text>
      <ErrorText>{page.error}</ErrorText>
      <MainButton tone="destructive" label={t("banshabali.leave")} disabled={page.saving} onPress={() => void page.leave()} />
    </Box>
  );
}

export function SheetBody({ page, sheet, onShare, siteUrl }: { page: FamilyTreePage; sheet: FamilySheet } & Pick<FamilyTreeProps, "onShare" | "siteUrl">) {
  switch (sheet.kind) {
    case "person":
      return <PersonSheet page={page} id={sheet.id} />;
    case "add":
      return <PersonForm key={`${sheet.anchor}-${sheet.relation}`} page={page} anchor={sheet.anchor} relation={sheet.relation} editing={null} />;
    case "edit":
      return <PersonForm key={sheet.id} page={page} anchor={null} relation={null} editing={sheet.id} />;
    case "remove":
      return <RemoveSheet key={sheet.id} page={page} id={sheet.id} />;
    case "menu":
      return <MenuSheet page={page} />;
    case "generations":
      return <FilterSheet page={page} />;
    case "line":
      return <LineSheet page={page} id={sheet.id} />;
    case "review":
      return <ReviewSheet page={page} />;
    case "history":
      return <HistorySheet page={page} />;
    case "invite":
      return <InviteSheet key={sheet.person} page={page} person={sheet.person} onShare={onShare} siteUrl={siteUrl} />;
    case "members":
      return <MembersSheet page={page} />;
    case "details":
      return page.data ? <DetailsSheet page={page} /> : null;
    case "leave":
      return <LeaveSheet page={page} />;
    case "delete":
      return <DeleteSheet page={page} />;
    case "evidence":
      return <EvidenceSheet page={page} id={sheet.id} />;
    case "source":
      return <SourceForm key={sheet.id} page={page} id={sheet.id} />;
    case "marks":
      return <MarksForm key={sheet.id} page={page} id={sheet.id} />;
    case "claim":
      return <ClaimForm key={sheet.id} page={page} id={sheet.id} />;
    case "private":
      return <PrivateForm key={`${sheet.id}-${page.privateDetails ? 1 : 0}`} page={page} id={sheet.id} />;
    case "sharing":
      return page.data ? <SharingSheet page={page} /> : null;
    case "connect":
      return <ConnectSheet page={page} onShare={onShare} />;
    case "report":
      return <ReportForm page={page} />;
    case "blocks":
      return <BlocksSheet page={page} />;
  }
}

