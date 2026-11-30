import { useState } from "react";
import { Box, Input, Pressable, Text } from "@vedic-patro/ui";
import type { AddInput, FamilyTreePage } from "@vedic-patro/features/banshabali";
import { personName } from "@vedic-patro/features/banshabali";
import { EMPTY_FACTS, lineParent, parsePastDate, pastDateText, type DatePrecision, type FamilyFacts, type FamilyRelation, type PastDate, type Sex } from "@vedic-patro/domain/family/family-tree";
import { toAsciiDigits } from "@vedic-patro/domain/identity/birth-date";
import { useCalendarSystem, useLocale } from "@vedic-patro/i18n/react";
import { Check, Choices, Field, fieldClass, PlainButton, TextField } from "./parts";
import { GuestName, ownMatches } from "./FamilyMore";
import { useSheetSave } from "./save";

type DateDraft = { text: string; era: PastDate["era"]; precision: DatePrecision };
const draftOf = (d: PastDate | null, era: PastDate["era"]): DateDraft => ({ text: pastDateText(d), era: d?.era ?? era, precision: d?.precision ?? "exact" });

function DateField({ label, note, value, onChange }: { label: string; note?: string; value: DateDraft; onChange: (v: DateDraft) => void }) {
  const { t } = useLocale();
  return (
    <Box className="flex-col gap-2">
      <TextField label={label} hint={note} placeholder={t("banshabali.field.date_hint")} value={value.text} onChange={(text) => onChange({ ...value, text })} />
      {value.text.trim() ? (
        <Box className="flex-row flex-wrap gap-2">
          <Choices label={label} value={value.era} onChange={(era) => onChange({ ...value, era })} options={[{ id: "bs", label: t("banshabali.era.bs") }, { id: "ad", label: t("banshabali.era.ad") }]} />
          <Choices label={t("banshabali.precision.about")} value={value.precision} onChange={(precision) => onChange({ ...value, precision })} options={(["exact", "about", "before", "after"] as const).map((id) => ({ id, label: t(`banshabali.precision.${id}`) }))} />
        </Box>
      ) : null}
    </Box>
  );
}

const RELATION_SEX: Partial<Record<FamilyRelation, Sex>> = { father: "m", mother: "f" };

/** Adds someone (a new person, or one already in the tree) or edits a person. Only the name is needed. */
export function PersonForm({ page, anchor, relation, editing }: { page: FamilyTreePage; anchor: string | null; relation: FamilyRelation | null; editing: string | null }) {
  const { t } = useLocale();
  const { calendar } = useCalendarSystem();
  const era = calendar === "ad" ? "ad" : "bs";
  const index = page.index!;
  const anchored = anchor ? index.people.get(anchor) : undefined;
  const edited = editing ? index.people.get(editing) : undefined;
  const opposite: Sex = anchored?.facts.sex === "f" ? "m" : anchored?.facts.sex === "m" ? "f" : "u";
  const [facts, setFacts] = useState<FamilyFacts>(() =>
    edited
      ? { ...edited.facts, unknown: false }
      : {
          ...EMPTY_FACTS,
          sex: (relation && RELATION_SEX[relation]) ?? (relation === "spouse" ? opposite : "m"),
          // Children and fathers carry the family name; a wife's birth family is her own.
          thar: relation === "father" || (relation === "child" && anchored?.facts.sex === "m") || relation === "sibling" ? (anchored?.facts.thar ?? "") : relation === "root" ? (page.data?.thar ?? "") : "",
          gotra: relation === "father" || (relation === "child" && anchored?.facts.sex === "m") || relation === "sibling" ? (anchored?.facts.gotra ?? "") : relation === "root" ? (page.data?.gotra ?? "") : "",
        },
  );
  const [birth, setBirth] = useState(() => draftOf(edited?.facts.birth ?? null, era));
  const [death, setDeath] = useState(() => draftOf(edited?.facts.death ?? null, era));
  const [order, setOrder] = useState(edited ? String(edited.order) : "");
  const spouses = anchored ? index.spouses(anchored.id) : [];
  const [otherParent, setOtherParent] = useState<string>(spouses[0] ?? "");
  const [shares, setShares] = useState<"both" | "father" | "mother">("both");
  const [note, setNote] = useState("");
  const [more, setMore] = useState(false);
  const [existing, setExisting] = useState<string | null>(null);
  const [find, setFind] = useState<string | null>(null);
  // Children whose other parent is not recorded: a wife added later is usually their mother.
  const orphans = relation === "spouse" && anchored ? index.children(anchored.id).filter((c) => (anchored.facts.sex === "f" ? !c.father : !c.mother) && !index.waiting.has(c.id)) : [];
  const [parentOf, setParentOf] = useState<ReadonlySet<string>>(() => new Set(anchored && index.spouses(anchored.id).length === 0 ? orphans.map((c) => c.id) : []));
  const set = (change: Partial<FamilyFacts>) => setFacts((was) => ({ ...was, ...change }));

  const parents = anchored ? index.parents(anchored.id) : { father: null, mother: null };
  const halfPossible = relation === "sibling" && parents.father !== null && parents.mother !== null;
  const canPickExisting = !edited && relation !== null && relation !== "root" && index.people.size > 1;
  const matches = find?.trim() ? ownMatches(page, find).filter((p) => p.id !== anchor && !index.waiting.has(p.id)).slice(0, 6) : [];
  const showOrder = edited ? lineParent(index, edited.id) !== null : relation === "child" || relation === "sibling";
  const sexFixed = relation === "father" || relation === "mother";

  const save = () => {
    const b = parsePastDate(birth.text, birth.era, birth.precision);
    const d = parsePastDate(death.text, death.era, death.precision);
    if (b === "bad" || d === "bad") return page.fail(t("banshabali.errors.bad_date"));
    if (!existing && !facts.name.trim()) return page.fail(t("banshabali.errors.name_required"));
    const next = { ...facts, name: facts.name.trim(), birth: b, death: facts.died ? d : null };
    const place = Number.parseInt(toAsciiDigits(order), 10);
    const placed = showOrder && place > 0 ? place : null;
    if (editing) {
      void page.edit(editing, next, placed, note);
      return;
    }
    const input: AddInput = {
      facts: existing ? EMPTY_FACTS : next,
      existing,
      otherParent: relation === "child" ? otherParent || null : null,
      shares: halfPossible && shares !== "both" ? shares : null,
      order: placed,
      note,
      parentOf: relation === "spouse" ? orphans.filter((c) => parentOf.has(c.id)).map((c) => c.id) : [],
    };
    if (relation) void page.add(anchor, relation, input);
  };
  useSheetSave(save);

  return (
    <Box className="flex-col gap-4 pb-2">
      <GuestName page={page} />
      {anchored ? <Text className="text-sm text-muted-foreground">{t("banshabali.add_for", { name: personName(anchored, t) })}</Text> : null}

      {existing ? (
        <Field label={t("banshabali.field.existing")}>
          <Box className="flex-row items-center justify-between gap-3 rounded-xl border border-secondary bg-secondary/10 p-3">
            <Text className="min-w-0 flex-1 text-base font-semibold text-foreground">{personName(index.people.get(existing), t)}</Text>
            <PlainButton label={t("banshabali.field.new_person")} onPress={() => setExisting(null)} />
          </Box>
        </Field>
      ) : (
        <>
          <TextField label={t("banshabali.field.name")} value={facts.name} onChange={(name) => set({ name })} autoFocus={!edited} />
          {sexFixed ? null : (
            <Choices label={t("banshabali.field.sex")} value={facts.sex} onChange={(sex) => set({ sex })} options={(["m", "f", "u"] as const).map((id) => ({ id, label: t(`banshabali.sex.${id}`) }))} />
          )}
        </>
      )}

      {canPickExisting && !existing ? (
        find === null ? (
          <PlainButton label={t("banshabali.field.existing")} onPress={() => setFind("")} />
        ) : (
          <Field label={t("banshabali.field.existing")}>
            <Input label={t("banshabali.field.existing")} value={find} onChange={setFind} placeholder={t("banshabali.field.existing_hint")} type="search" autoFocus className={fieldClass} />
            {matches.map((p) => (
              <Pressable key={p.id} onPress={() => setExisting(p.id)} className="min-h-11 w-full flex-col justify-center border-b border-border px-2">
                <Text className="text-base text-foreground">{personName(p, t)}</Text>
              </Pressable>
            ))}
          </Field>
        )
      ) : null}

      {relation === "child" && anchored ? (
        <Choices
          label={t(anchored.facts.sex === "f" ? "banshabali.field.other_father" : "banshabali.field.other_mother")}
          value={otherParent}
          onChange={setOtherParent}
          options={[...spouses.map((id) => ({ id, label: personName(index.people.get(id), t) })), { id: "", label: t("banshabali.field.not_known") }]}
        />
      ) : null}
      {orphans.length ? (
        <Field label={t(anchored?.facts.sex === "f" ? "banshabali.field.father_of" : "banshabali.field.mother_of")}>
          {orphans.map((c) => (
            <Check
              key={c.id}
              label={personName(c, t)}
              checked={parentOf.has(c.id)}
              onChange={(on) => {
                const next = new Set(parentOf);
                if (on) next.add(c.id);
                else next.delete(c.id);
                setParentOf(next);
              }}
            />
          ))}
        </Field>
      ) : null}
      {halfPossible ? (
        <Choices
          label={t("banshabali.field.shares")}
          value={shares}
          onChange={setShares}
          options={[
            { id: "both", label: t("banshabali.field.shares_both") },
            { id: "father", label: personName(parents.father, t) },
            { id: "mother", label: personName(parents.mother, t) },
          ]}
        />
      ) : null}

      {existing ? null : (
        <>
          <DateField label={t("banshabali.field.birth")} note={facts.died ? undefined : t("banshabali.field.living_date_note")} value={birth} onChange={setBirth} />
          <Check label={t("banshabali.field.alive")} checked={!facts.died} onChange={(alive) => set({ died: !alive })} />
          {facts.died ? <DateField label={t("banshabali.field.death")} value={death} onChange={setDeath} /> : null}
          <TextField label={t("banshabali.thar_birth")} value={facts.thar} onChange={(thar) => set({ thar })} />
        </>
      )}
      {showOrder ? <TextField label={t("banshabali.field.order")} placeholder={t("banshabali.field.order_hint")} value={order} onChange={setOrder} /> : null}

      {existing ? null : more ? (
        <>
          <TextField label={t("banshabali.gotra")} value={facts.gotra} onChange={(gotra) => set({ gotra })} />
          <TextField label={t("banshabali.field.other_names")} value={facts.other_names} onChange={(other_names) => set({ other_names })} />
          <TextField label={t("banshabali.field.birthplace")} value={facts.birthplace} onChange={(birthplace) => set({ birthplace })} />
          <TextField label={t("banshabali.field.occupation")} value={facts.occupation} onChange={(occupation) => set({ occupation })} />
          <TextField label={t("banshabali.field.education")} value={facts.education} onChange={(education) => set({ education })} />
          <TextField label={t("banshabali.field.notes")} value={facts.notes} onChange={(notes) => set({ notes })} multiline />
        </>
      ) : (
        <PlainButton label={t("banshabali.field.more")} onPress={() => setMore(true)} />
      )}

      {more || existing || !page.isOwner ? <TextField label={t("banshabali.field.evidence")} placeholder={t("banshabali.field.evidence_hint")} value={note} onChange={setNote} multiline /> : null}

    </Box>
  );
}
