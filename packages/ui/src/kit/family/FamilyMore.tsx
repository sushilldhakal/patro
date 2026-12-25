import { useState, type ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { Box, Icon, Input, Pressable, Text } from "@vedic-patro/ui";
import { familyMediaUrl, FAMILY_SOURCE_KINDS, type FamilyBrief, type FamilyConnection, type FamilyMedia, type FamilySource, type FamilySourceKind } from "@vedic-patro/api-client";
import { pastDateLabel, personName, type FamilyTreePage } from "@vedic-patro/features/banshabali";
import { MARKED, searchFamily, type FactMark, type MarkedFact } from "@vedic-patro/domain/family/family-tree";
import { useLocale } from "@vedic-patro/i18n/react";
import { FAMILY_ICONS } from "./icons";
import { ActionRow, Check, Choices, ErrorText, Field, fieldClass, MainButton, Note, PlainButton, TextField } from "./parts";
import { useFamilyPlatform } from "./platform";
import { useSheetSave } from "./save";

type Page = { page: FamilyTreePage };
type OfPerson = Page & { id: string };

/** A button that asks once more before it does something that cannot be taken back. */
export function SureButton({ label, sure, onPress }: { label: string; sure: string; onPress: () => void }) {
  const [asked, setAsked] = useState(false);
  return asked ? <PlainButton tone="destructive" label={sure} onPress={onPress} /> : <PlainButton tone="destructive" label={label} onPress={() => setAsked(true)} />;
}

/** The name a visitor to a public tree sends things under. */
export function GuestName({ page }: Page) {
  const { t } = useLocale();
  return page.isGuest ? <TextField label={t("banshabali.guest_name")} hint={t("banshabali.guest_name_hint")} value={page.guestName} onChange={page.setGuestName} /> : null;
}

function MediaItem({ item, children }: { item: FamilyMedia; children?: ReactNode }) {
  const { t } = useLocale();
  const { Picture, open } = useFamilyPlatform();
  const url = familyMediaUrl(item.url);
  return (
    <Box className="flex-col gap-2 rounded-xl border border-border p-2">
      {item.type.startsWith("image/") ? (
        <Pressable onPress={() => open(url)} label={item.title || t("banshabali.evidence_title")} className="h-56 w-full flex-col overflow-hidden rounded-lg bg-muted">
          <Picture uri={url} label={item.title || t("banshabali.evidence_title")} />
        </Pressable>
      ) : (
        <PlainButton label={t("banshabali.open_document")} onPress={() => open(url)} />
      )}
      <Text className="text-sm text-foreground">{[item.title, item.by, item.status === "pending" ? t("banshabali.waiting") : null].filter(Boolean).join(" · ")}</Text>
      {children}
    </Box>
  );
}

function SourceItem({ item, children }: { item: FamilySource; children?: ReactNode }) {
  const { t } = useLocale();
  return (
    <Box className="flex-col gap-1 rounded-xl border border-border p-3">
      <Text className="text-base font-semibold text-foreground">{item.title}</Text>
      <Text className="text-sm text-muted-foreground">
        {[t(`banshabali.source.kinds.${item.kind}`), item.reference, item.by, item.status === "pending" ? t("banshabali.waiting") : null].filter(Boolean).join(" · ")}
      </Text>
      {item.note ? <Text className="text-sm text-foreground">{item.note}</Text> : null}
      <Text className="text-sm text-secondary">{item.fields.map((f) => t(`banshabali.facts.${f}`)).join(", ")}</Text>
      {children}
    </Box>
  );
}

export function EvidenceSheet({ page, id }: OfPerson) {
  const { t } = useLocale();
  const { pickFile } = useFamilyPlatform();
  const [sending, setSending] = useState(false);
  const person = page.index?.people.get(id);
  const media = page.evidence.media.filter((m) => m.person === id);
  const sources = page.evidence.sources.filter((s) => s.person === id);
  const send = async (kind: "portrait" | "photo" | "document") => {
    const file = await pickFile(kind === "document" ? "document" : "photo");
    if (!file) return;
    setSending(true);
    await page.addMedia(id, kind, file);
    setSending(false);
  };
  const mayDelete = (item: { mine: boolean }, mine: boolean) => page.canReview || item.mine || mine;
  const ofMe = page.data?.my_person === id;
  return (
    <Box className="flex-col gap-3 pb-2">
      {page.canEdit ? (
        <>
          <GuestName page={page} />
          {person?.living ? <Note>{t("banshabali.photo_living_note")}</Note> : null}
          <Box className="flex-row flex-wrap gap-2">
            <PlainButton label={t("banshabali.add_portrait")} onPress={() => void send("portrait")} />
            <PlainButton label={t("banshabali.add_photo")} onPress={() => void send("photo")} />
            <PlainButton label={t("banshabali.add_document")} onPress={() => void send("document")} />
            <PlainButton label={t("banshabali.add_source")} onPress={() => page.openSheet({ kind: "source", id })} />
          </Box>
          <Text className="text-sm text-muted-foreground">{sending ? t("banshabali.uploading") : t("banshabali.file_note")}</Text>
        </>
      ) : null}
      <ErrorText>{page.error}</ErrorText>
      {page.evidence.loading ? <Text className="text-base text-muted-foreground">{t("banshabali.loading")}</Text> : null}
      {!page.evidence.loading && !media.length && !sources.length ? <Text className="text-base text-muted-foreground">{t("banshabali.evidence_empty")}</Text> : null}
      {media.map((m) => (
        <MediaItem key={m.id} item={m}>
          {mayDelete(m, ofMe) ? (
            <Box className="flex-row">
              <SureButton label={t("banshabali.delete_item")} sure={t("banshabali.delete_item")} onPress={() => void page.deleteEvidence("media", m.id)} />
            </Box>
          ) : null}
        </MediaItem>
      ))}
      {sources.map((s) => (
        <SourceItem key={s.id} item={s}>
          {mayDelete(s, false) ? (
            <Box className="flex-row">
              <SureButton label={t("banshabali.delete_item")} sure={t("banshabali.delete_item")} onPress={() => void page.deleteEvidence("sources", s.id)} />
            </Box>
          ) : null}
        </SourceItem>
      ))}
    </Box>
  );
}

export function SourceForm({ page, id }: OfPerson) {
  const { t } = useLocale();
  const [kind, setKind] = useState<FamilySourceKind>("banshabali");
  const [title, setTitle] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [fields, setFields] = useState<ReadonlySet<MarkedFact | "person">>(() => new Set(["person"]));
  const [media, setMedia] = useState("");
  const files = page.evidence.media.filter((m) => m.person === id);
  useSheetSave(() => {
    if (!title.trim()) return page.fail(t("banshabali.errors.name_required"));
    void page.addSource({ person: id, kind, title, reference, note, media: media || null, fields: [...fields] });
  });
  return (
    <Box className="flex-col gap-4 pb-2">
      <GuestName page={page} />
      <Choices label={t("banshabali.source.kind")} value={kind} onChange={setKind} options={FAMILY_SOURCE_KINDS.map((k) => ({ id: k, label: t(`banshabali.source.kinds.${k}`) }))} />
      <TextField label={t("banshabali.source.title")} value={title} onChange={setTitle} />
      <TextField label={t("banshabali.source.reference")} value={reference} onChange={setReference} />
      <TextField label={t("banshabali.source.note")} value={note} onChange={setNote} multiline />
      <Field label={t("banshabali.source.fields")}>
        {(["person", ...MARKED] as const).map((f) => (
          <Check
            key={f}
            label={t(`banshabali.facts.${f}`)}
            checked={fields.has(f)}
            onChange={(on) => {
              const next = new Set(fields);
              if (on) next.add(f);
              else next.delete(f);
              if (next.size) setFields(next);
            }}
          />
        ))}
      </Field>
      {files.length ? (
        <Choices label={t("banshabali.source.media")} value={media} onChange={setMedia} options={[{ id: "", label: t("banshabali.source.no_media") }, ...files.map((m) => ({ id: m.id, label: m.title || m.kind }))]} />
      ) : null}
    </Box>
  );
}

/** How sure the family is of each fact: for reviewers. */
export function MarksForm({ page, id }: OfPerson) {
  const { t } = useLocale();
  const facts = page.index?.people.get(id)?.facts;
  const [marks, setMarks] = useState(facts?.marks ?? {});
  useSheetSave(() => {
    if (facts) void page.edit(id, { ...facts, marks }, null, "");
  });
  return (
    <Box className="flex-col gap-4 pb-2">
      <Text className="text-sm text-muted-foreground">{t("banshabali.marks_note")}</Text>
      {MARKED.map((f) => (
        <Choices<FactMark | "none">
          key={f}
          label={t(`banshabali.facts.${f}`)}
          value={marks[f] ?? "none"}
          onChange={(m) => {
            const next = { ...marks };
            if (m === "none") delete next[f];
            else next[f] = m;
            setMarks(next);
          }}
          options={(["none", "reported", "verified", "estimated", "disputed"] as const).map((m) => ({ id: m, label: t(`banshabali.mark.${m}`) }))}
        />
      ))}
    </Box>
  );
}

export function ClaimForm({ page, id }: OfPerson) {
  const { t } = useLocale();
  const [note, setNote] = useState("");
  return (
    <Box className="flex-col gap-4 pb-2">
      <Text className="text-base text-foreground">{personName(page.index?.people.get(id), t)}</Text>
      <Text className="text-sm text-muted-foreground">{t("banshabali.claim_note")}</Text>
      <TextField label={t("banshabali.claim_why")} value={note} onChange={setNote} multiline />
      <ErrorText>{page.error}</ErrorText>
      <MainButton label={t("banshabali.claim_title")} disabled={page.saving} onPress={() => void page.claim(id, note)} />
    </Box>
  );
}

const NO_DETAILS = { phone: "", email: "", address: "", blood_group: "", shared: false };

export function PrivateForm({ page, id }: OfPerson) {
  const { t } = useLocale();
  const [d, setD] = useState(page.privateDetails ?? NO_DETAILS);
  useSheetSave(() => void page.savePrivate(id, d));
  return (
    <Box className="flex-col gap-4 pb-2">
      <Text className="text-sm text-muted-foreground">{t("banshabali.private_note")}</Text>
      {(["phone", "email", "address", "blood_group"] as const).map((f) => (
        <TextField key={f} label={t(`banshabali.private.${f}`)} value={d[f]} onChange={(v) => setD({ ...d, [f]: v })} />
      ))}
      <Check label={t("banshabali.private.shared")} checked={d.shared} onChange={(shared) => setD({ ...d, shared })} />
    </Box>
  );
}

export function SharingSheet({ page }: Page) {
  const { t } = useLocale();
  const data = page.data!;
  const me = data.members.find((m) => m.me);
  const open = data.visibility === "public";
  return (
    <Box className="flex-col gap-4 pb-2">
      <ErrorText>{page.error}</ErrorText>
      {me ? (
        <Field label={t("banshabali.sharing.notices")} hint={t("banshabali.sharing.notices_note")}>
          <Check label={t("banshabali.sharing.notices")} checked={me.notices ?? true} onChange={(notices) => void page.setSharing({ notices })} />
        </Field>
      ) : null}
      {page.isOwner ? (
        <>
          <Field label={t(open ? "banshabali.sharing.public" : "banshabali.sharing.private")} hint={t(open ? "banshabali.sharing.public_note" : "banshabali.sharing.private_note")}>
            {data.visibility === "requested" ? <Note>{t("banshabali.sharing.requested")}</Note> : null}
            {data.visibility === "suspended" ? <Note>{t("banshabali.sharing.suspended")}</Note> : null}
            {data.visibility === "private" ? (
              <>
                <Text className="text-sm text-muted-foreground">{t("banshabali.sharing.public_note")}</Text>
                <SureButton label={t("banshabali.sharing.ask_public")} sure={t("banshabali.sharing.ask_public")} onPress={() => void page.setSharing({ visibility: "public" })} />
              </>
            ) : null}
            {/* Asks first: it takes the place of the button just pressed, so one tap too many withdrew a fresh request. */}
            {open || data.visibility === "requested" ? <SureButton label={t("banshabali.sharing.make_private")} sure={t("banshabali.sharing.make_private")} onPress={() => void page.setSharing({ visibility: "private" })} /> : null}
          </Field>
          <Field label={t("banshabali.sharing.discoverable")} hint={t("banshabali.sharing.discoverable_note")}>
            <Check label={t("banshabali.sharing.discoverable")} checked={data.discoverable} onChange={(discoverable) => void page.setSharing({ discoverable })} />
          </Field>
        </>
      ) : null}
    </Box>
  );
}

export function ReportForm({ page }: Page) {
  const { t } = useLocale();
  const [reason, setReason] = useState("");
  return (
    <Box className="flex-col gap-4 pb-2">
      <Text className="text-sm text-muted-foreground">{t("banshabali.report_note")}</Text>
      <TextField label={t("banshabali.report_why")} value={reason} onChange={setReason} multiline />
      <ErrorText>{page.error}</ErrorText>
      <MainButton label={t("banshabali.report_send")} disabled={page.saving || !reason.trim()} onPress={() => void page.report(reason)} />
    </Box>
  );
}

export function BlocksSheet({ page }: Page) {
  const { t } = useLocale();
  return (
    <Box className="flex-col gap-2 pb-2">
      <ErrorText>{page.error}</ErrorText>
      {page.blocks.length ? null : <Text className="text-base text-muted-foreground">{t("banshabali.blocks_none")}</Text>}
      {page.blocks.map((b) => (
        <Box key={b.id} className="flex-row items-center justify-between gap-3 py-1">
          <Text className="min-w-0 flex-1 text-base text-foreground">{b.name}</Text>
          <PlainButton label={t("banshabali.unblock")} onPress={() => void page.unblock(b.id)} />
        </Box>
      ))}
    </Box>
  );
}

// ── connecting two families ──────────────────────────────────────────────────

function Brief({ who, person }: { who: string; person: FamilyBrief | null }) {
  const { t, digits } = useLocale();
  if (!person) return null;
  const parents = [person.father, person.mother].filter(Boolean).join(", ");
  return (
    <Box className="min-w-0 flex-1 flex-col gap-0.5 rounded-xl border border-border p-2">
      <Text className="text-caption text-muted-foreground">{who}</Text>
      <Text className="text-sm font-semibold text-foreground">{person.unknown ? t("banshabali.unknown_person") : person.name}</Text>
      {person.birth ? <Text className="text-sm text-muted-foreground">{t("banshabali.born", { year: pastDateLabel(person.birth, t, digits) })}</Text> : null}
      {person.birthplace ? <Text className="text-sm text-muted-foreground">{person.birthplace}</Text> : null}
      {parents ? <Text className="text-sm text-muted-foreground">{t("banshabali.connect.parents", { names: parents })}</Text> : null}
      {person.spouses.length ? <Text className="text-sm text-muted-foreground">{t("banshabali.connect.spouses", { names: person.spouses.join(", ") })}</Text> : null}
    </Box>
  );
}

function Pick({ label, options, value, onChange }: { label: string; options: { id: string; name: string }[]; value: string | null; onChange: (id: string | null) => void }) {
  const [find, setFind] = useState("");
  const chosen = options.find((o) => o.id === value);
  const q = find.trim().toLowerCase();
  return (
    <Field label={label}>
      {chosen ? (
        <PlainButton label={`${chosen.name} ×`} onPress={() => onChange(null)} />
      ) : (
        <>
          <Input label={label} type="search" value={find} onChange={setFind} className={fieldClass} />
          {q
            ? options
                .filter((o) => o.name.toLowerCase().includes(q))
                .slice(0, 5)
                .map((o) => (
                  <Pressable key={o.id} onPress={() => onChange(o.id)} className="min-h-11 w-full flex-col justify-center border-b border-border px-2">
                    <Text className="text-base text-foreground">{o.name}</Text>
                  </Pressable>
                ))
            : null}
        </>
      )}
    </Field>
  );
}

function Connection({ page, link }: Page & { link: FamilyConnection }) {
  const { t } = useLocale();
  const [choosing, setChoosing] = useState(false);
  const [mine, setMine] = useState<string | null>(null);
  const [theirs, setTheirs] = useState<string | null>(null);
  const ours = [...(page.index?.people.values() ?? [])].filter((p) => page.index?.own(p.id) && !p.facts.unknown && p.version > 0).map((p) => ({ id: p.id, name: p.facts.name }));
  const status = link.status === "asked" ? (link.ours ? "asked_ours" : "asked") : link.status;
  return (
    <Box className="flex-col gap-3 rounded-2xl border border-border p-3">
      <Box className="flex-row items-center gap-2">
        <Icon node={FAMILY_ICONS.network} size={20} tone={link.status === "connected" ? "success" : "muted"} />
        <Box className="min-w-0 flex-1 flex-col">
          <Text className="text-base font-semibold text-foreground">{link.name ?? t("banshabali.connect.private_family")}</Text>
          <Text className="text-sm text-muted-foreground">{t(`banshabali.connect.status_${status}`)}</Text>
        </Box>
      </Box>
      {status === "asked" ? <PlainButton label={t("banshabali.connect.agree")} onPress={() => void page.actOnConnection(link.id, "agree")} /> : null}
      {link.pairs.length ? <Text className="text-sm font-semibold text-foreground">{t("banshabali.connect.pairs")}</Text> : null}
      {link.pairs.map((p) => (
        <Box key={p.id} className="flex-col gap-2">
          <Box className="flex-row gap-2">
            <Brief who={t("banshabali.connect.ours")} person={p.mine} />
            <Brief who={t("banshabali.connect.theirs")} person={p.theirs} />
          </Box>
          <Text className={cn("text-sm", p.joined ? "text-success" : "text-muted-foreground")}>{p.joined ? t("banshabali.connect.joined") : p.ok_mine ? t("banshabali.connect.waiting_theirs") : t("banshabali.status.pending")}</Text>
          <Box className="flex-row flex-wrap gap-2">
            {!p.joined && !p.ok_mine ? <PlainButton label={t("banshabali.connect.same")} onPress={() => void page.actOnPair(link.id, p.id, "approve")} /> : null}
            <SureButton label={t(p.joined ? "banshabali.connect.separate" : "banshabali.connect.not_same")} sure={t("banshabali.connect.not_same")} onPress={() => void page.actOnPair(link.id, p.id, "end")} />
          </Box>
        </Box>
      ))}
      {link.suggested.length ? <Text className="text-sm font-semibold text-foreground">{t("banshabali.connect.suggestions")}</Text> : null}
      {link.suggested.map((s) => (
        <Box key={`${s.mine.id}-${s.theirs.id}`} className="flex-col gap-2">
          <Box className="flex-row gap-2">
            <Brief who={t("banshabali.connect.ours")} person={s.mine} />
            <Brief who={t("banshabali.connect.theirs")} person={s.theirs} />
          </Box>
          <Box className="flex-row">
            <PlainButton label={t("banshabali.connect.same")} onPress={() => void page.proposePair(link.id, s.mine.id, s.theirs.id)} />
          </Box>
        </Box>
      ))}
      {link.status !== "asked" ? (
        choosing ? (
          <Box className="flex-col gap-3">
            <Pick label={t("banshabali.connect.ours")} options={ours} value={mine} onChange={setMine} />
            <Pick label={t("banshabali.connect.theirs")} options={(link.people ?? []).map((p) => ({ id: p.id, name: p.name }))} value={theirs} onChange={setTheirs} />
            {mine && theirs ? (
              <PlainButton
                label={t("banshabali.connect.same")}
                onPress={() =>
                  void page.proposePair(link.id, mine, theirs).then((done) => {
                    if (!done) return;
                    setMine(null);
                    setTheirs(null);
                    setChoosing(false);
                  })
                }
              />
            ) : null}
          </Box>
        ) : (
          <PlainButton label={t("banshabali.connect.choose")} onPress={() => setChoosing(true)} />
        )
      ) : null}
      <Box className="flex-row">
        <SureButton label={t("banshabali.connect.end")} sure={t("banshabali.connect.end_sure")} onPress={() => void page.actOnConnection(link.id, "end")} />
      </Box>
    </Box>
  );
}

export function ConnectSheet({ page, onShare }: Page & { onShare: (text: string, url: string) => Promise<boolean> }) {
  const { t, digits } = useLocale();
  const [code, setCode] = useState("");
  const [ours, setOurs] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { loading, list, suggestions } = page.connections;
  return (
    <Box className="flex-col gap-4 pb-2">
      <Text className="text-sm text-muted-foreground">{t("banshabali.connect.note")}</Text>
      <ErrorText>{page.error}</ErrorText>
      {loading ? <Text className="text-base text-muted-foreground">{t("banshabali.loading")}</Text> : null}
      {list.map((l) => (
        <Connection key={l.id} page={page} link={l} />
      ))}
      {suggestions.length ? (
        <Field label={t("banshabali.connect.suggestions")}>
          {suggestions.map((s) => (
            <Box key={s.tree} className="flex-row items-center gap-3 py-1">
              <Box className="min-w-0 flex-1 flex-col">
                <Text className="text-base text-foreground">{s.name ?? t("banshabali.connect.private_family")}</Text>
                <Text className="text-sm text-muted-foreground">{t("banshabali.connect.suggestion", { n: digits(s.matches) })}</Text>
              </Box>
              <PlainButton label={t("banshabali.connect.ask")} onPress={() => void page.askConnection({ tree: s.tree })} />
            </Box>
          ))}
        </Field>
      ) : null}
      <Field label={t("banshabali.connect.their_code")}>
        <Input label={t("banshabali.connect.their_code")} value={code} onChange={setCode} className={fieldClass} />
        {code.trim() ? (
          <PlainButton
            label={t("banshabali.connect.ask")}
            onPress={() =>
              void page.askConnection({ code: code.trim() }).then((done) => {
                if (done) setCode("");
              })
            }
          />
        ) : null}
      </Field>
      <Field label={t("banshabali.connect.our_code")} hint={t("banshabali.connect.our_code_note")}>
        {ours ? (
          <>
            <Text className="text-sm text-foreground">{ours}</Text>
            <PlainButton label={t(copied ? "banshabali.invite_copied" : "banshabali.invite_share")} onPress={() => void onShare(ours, ours).then(setCopied)} />
          </>
        ) : (
          <PlainButton
            label={t("banshabali.connect.our_code")}
            onPress={() =>
              void page.connectCode().then((made) => {
                if (made) setOurs(made.code);
              })
            }
          />
        )}
      </Field>
    </Box>
  );
}

/** Files, sources and claims waiting for a reviewer, after the changes. */
export function ReviewMore({ page }: Page) {
  const { t } = useLocale();
  const media = page.evidence.media.filter((m) => m.status === "pending");
  const sources = page.evidence.sources.filter((s) => s.status === "pending");
  const answers = (kind: "media" | "sources", item: { id: string; mine: boolean }) =>
    page.canReview && (page.isOwner || !item.mine) ? (
      <Box className="flex-row flex-wrap gap-2">
        <PlainButton label={t("banshabali.approve")} onPress={() => void page.answerEvidence(kind, item.id, "approve")} />
        <PlainButton tone="destructive" label={t("banshabali.reject")} onPress={() => void page.answerEvidence(kind, item.id, "reject")} />
        {item.mine ? null : <SureButton label={t("banshabali.block")} sure={t("banshabali.block_sure")} onPress={() => void page.block(item.id)} />}
      </Box>
    ) : null;
  const about = (id: string | null) => (id ? <Text className="text-sm font-semibold text-foreground">{personName(page.index?.people.get(id), t)}</Text> : null);
  return (
    <>
      {(page.data?.claims ?? []).map((c) => (
        <Box key={c.id} className="flex-col gap-2 rounded-xl border border-border p-3">
          <Text className="text-base font-semibold text-foreground">{t("banshabali.claim_by", { name: c.by, person: personName(page.index?.people.get(c.person), t) })}</Text>
          {c.note ? <Text className="text-sm text-foreground">{c.note}</Text> : null}
          {page.canReview && (page.isOwner || !c.mine) ? (
            <Box className="flex-row flex-wrap gap-2">
              <PlainButton label={t("banshabali.approve")} onPress={() => void page.answerClaim(c.id, "approve")} />
              <PlainButton tone="destructive" label={t("banshabali.reject")} onPress={() => void page.answerClaim(c.id, "reject")} />
            </Box>
          ) : (
            <Text className="text-sm text-muted-foreground">{t("banshabali.claim_waiting")}</Text>
          )}
        </Box>
      ))}
      {media.map((m) => (
        <MediaItem key={m.id} item={m}>
          {about(m.person)}
          {answers("media", m)}
        </MediaItem>
      ))}
      {sources.map((s) => (
        <SourceItem key={s.id} item={s}>
          {about(s.person)}
          {answers("sources", s)}
        </SourceItem>
      ))}
    </>
  );
}

/** The rows of a person's sheet that only some people see. */
export function PersonMore({ page, id }: OfPerson) {
  const { t } = useLocale();
  const p = page.index?.people.get(id);
  const data = page.data;
  if (!p || !data) return null;
  const open = page.openSheet;
  const taken = data.members.some((m) => m.person === id);
  const claimed = data.claims.find((c) => c.person === id && c.mine);
  const photos = page.index?.own(id) && p.version > 0;
  return (
    <>
      {photos ? <ActionRow icon="camera" tone="secondary" title={t("banshabali.evidence_title")} note={t("banshabali.evidence_note")} onPress={() => open({ kind: "evidence", id })} /> : null}
      {photos && page.canReview ? <ActionRow icon="check" tone="secondary" title={t("banshabali.marks_title")} note={t("banshabali.marks_note")} onPress={() => open({ kind: "marks", id })} /> : null}
      {data.my_person === id ? <ActionRow icon="lock" tone="secondary" title={t("banshabali.private_title")} note={t("banshabali.private_note")} onPress={() => open({ kind: "private", id })} /> : null}
      {claimed ? <Note>{t("banshabali.claim_waiting")}</Note> : null}
      {page.isFamily && page.signedIn && !data.my_person && p.living && !taken && !claimed && photos ? (
        <ActionRow icon="userCheck" tone="success" title={t("banshabali.claim_title")} note={t("banshabali.claim_note")} onPress={() => open({ kind: "claim", id })} />
      ) : null}
    </>
  );
}

/** Matches for a name already in the tree, its own people only. */
export const ownMatches = (page: FamilyTreePage, query: string) => (page.index ? searchFamily(page.index, query).filter((p) => page.index!.own(p.id)) : []);
