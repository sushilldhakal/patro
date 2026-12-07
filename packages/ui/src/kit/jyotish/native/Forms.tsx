import { useEffect } from "react";
import { Switch, ActivityIndicator } from "react-native";
import type { AshtakutaResult } from "@vedic-patro/api-client";
import { cn } from "@vedic-patro/design-tokens/cn";
import { patroNavataraToneBg } from "@vedic-patro/design-tokens/classes/patro-classes";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { kundaliDetailClasses } from "@vedic-patro/design-tokens/classes/kundali-detail-classes";
import { vastuClasses } from "@vedic-patro/design-tokens/classes/vastu-classes";
import { EMPTY_PROFILE, profileToInput, useProfileForm } from "@vedic-patro/features/account";
import { useAyanamshaSelector, useKundaliMilanResult, useKundaliProfilePicker } from "@vedic-patro/features/kundali";
import { useHouseRequirements, useOwnerCompatibility } from "@vedic-patro/features/vastu";
import { Box, Button, Icon, Input, Pressable, Sheet, Text } from "@vedic-patro/ui";
import type {
  AyanamshaSelectorProps,
  HouseRequirementsFormProps,
  KundaliMilanResultProps,
  KundaliProfilePickerProps,
  OwnerCompatibilityProps,
  ProfileFormProps,
} from "../contract";
import { useLocale } from "@vedic-patro/i18n/react";
import { Segmented, StepperRow, ToggleChips } from "./FormControls";
import { iconCalendarClock, iconScrollText, iconChevronDown, iconChevronRight, iconClock, iconGlobe, iconMapPin, iconPencil, iconSparkles, iconStar } from "../icons";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box className={accountClasses.field}>
      <Text className={accountClasses.label}>{label}</Text>
      {children}
    </Box>
  );
}

function Chips({ options }: { options: { value: string; label: string; active: boolean; select: () => void }[] }) {
  return (
    <Box nativeClassName="flex-row flex-wrap" className="gap-2">
      {options.map((option) => (
        <Pressable key={option.value} onPress={option.select} className={cn("h-8 items-center justify-center rounded-lg border px-2.5", option.active ? "border-secondary bg-secondary/10" : "border-border")}>
          <Text className={cn("text-sm", option.active ? "font-semibold text-secondary" : "text-foreground")}>{option.label}</Text>
        </Pressable>
      ))}
    </Box>
  );
}

export function AyanamshaSelector(props: AyanamshaSelectorProps) {
  const sel = useAyanamshaSelector(props);
  return (
    <Box className={cn(kundaliDetailClasses.ayanamsha.card, "mb-4 overflow-hidden border border-border")}>
      <Box className={cn(kundaliDetailClasses.ayanamsha.header, "bg-secondary/10")}>
        <Text className={kundaliDetailClasses.ayanamsha.heading}>{sel.heading}</Text>
      </Box>
      <Box className={kundaliDetailClasses.ayanamsha.body}>
        <Box className={kundaliDetailClasses.ayanamsha.chips} nativeClassName="flex-row flex-wrap">
          {sel.chips.map((chip) => (
            <Pressable key={chip.id} onPress={chip.select} label={chip.title} className={cn(kundaliDetailClasses.ayanamsha.chip, chip.active ? kundaliDetailClasses.ayanamsha.chipActive : kundaliDetailClasses.ayanamsha.chipIdle)}>
              <Text className={cn(kundaliDetailClasses.ayanamsha.chipText, chip.active ? kundaliDetailClasses.ayanamsha.chipActiveText : kundaliDetailClasses.ayanamsha.chipIdleText)}>{chip.label}</Text>
            </Pressable>
          ))}
        </Box>
        <Text className={kundaliDetailClasses.ayanamsha.note}>{sel.note}</Text>
      </Box>
    </Box>
  );
}

export function ProfileForm({ initial, existing, onCancel, onSaved, afterSave, store, minimal, renderPlace, renderDate, renderTime }: ProfileFormProps) {
  const f = useProfileForm({ initial, existing, onSaved, afterSave, store });
  const { form, copy } = f;
  // In cards, as the reference edit-profile screen: who, birth details, contact; then a full-width save.
  return (
    <Box className={accountClasses.profileForm}>
      <Box className={accountClasses.formHead}>
        <Box className={accountClasses.formAvatar}>
          {form.full_name.trim() ? (
            <Text className={accountClasses.formAvatarText}>{form.full_name.trim().charAt(0).toUpperCase()}</Text>
          ) : (
            <Icon node={iconSparkles} size={30} tone="secondary" />
          )}
        </Box>
        {form.full_name.trim() ? <Text numberOfLines={1} className={accountClasses.formHeadName}>{form.full_name.trim()}</Text> : null}
      </Box>
      <FormSection icon={iconStar} title={copy.sectionBasic}>
        <Field label={copy.fullName}><Input value={form.full_name} onChange={f.setName} className={accountClasses.input} /></Field>
        <Field label={copy.gender}><Chips options={f.genders} /></Field>
      </FormSection>
      <FormSection icon={iconCalendarClock} title={copy.sectionBirth}>
        <Field label={copy.calendar}><Chips options={f.eras} /></Field>
        <Field label={copy.birthDate}>
          {renderDate ? (
            renderDate({ value: form.birth_date ?? "", era: form.birth_era ?? "bs", onChange: f.setBirthDate, placeholder: copy.birthDatePlaceholder })
          ) : (
            <Input value={form.birth_date ?? ""} onChange={f.setBirthDate} placeholder={copy.birthDatePlaceholder} className={accountClasses.input} />
          )}
        </Field>
        <Field label={copy.birthTime}>
          {renderTime ? (
            renderTime({ value: form.birth_time ?? "", onChange: f.setBirthTime, placeholder: copy.birthTimePlaceholder })
          ) : (
            <Input value={form.birth_time ?? ""} onChange={f.setBirthTime} placeholder={copy.birthTimePlaceholder} className={accountClasses.input} />
          )}
        </Field>
        <Field label={copy.birthPlace}>
          {renderPlace({ value: f.placeValue, onSelect: f.selectPlace, onSelectLabel: f.selectPlaceByLabel })}
          {f.placeHint ? <Text className={accountClasses.hint}>{f.placeHint}</Text> : null}
        </Field>
      </FormSection>
      {minimal ? null : (
        <FormSection icon={iconGlobe} title={copy.sectionContact}>
          <Field label={copy.phone}><Input value={form.phone ?? ""} onChange={f.setPhone} placeholder={copy.phonePlaceholder} className={accountClasses.input} /></Field>
          <Field label={copy.email}><Input type="email" value={form.email ?? ""} onChange={f.setEmail} className={accountClasses.input} /></Field>
          <Box className={accountClasses.checkRow} nativeClassName="flex-row">
            <Switch value={!!form.is_default} onValueChange={f.setDefault} />
            <Text className={accountClasses.checkText}>{copy.setDefault}</Text>
          </Box>
        </FormSection>
      )}
      {f.error ? <Text className={accountClasses.formError}>{f.error}</Text> : null}
      <Button label={copy.submit} onPress={() => void f.submit()} disabled={f.busy} />
      <Button variant="ghost" label={copy.cancel} onPress={onCancel} disabled={f.busy} />
    </Box>
  );
}

/** One card of the profile form: a tinted icon and title, then its fields. */
export function FormSection({ icon, title, blurb, children }: { icon: typeof iconStar; title: string; blurb?: string; children: React.ReactNode }) {
  return (
    <Box className={accountClasses.sectionCard}>
      <Box nativeClassName="flex-row" className="items-center gap-2">
        <Icon node={icon} size={18} tone="secondary" />
        <Text className="min-w-0 flex-1 text-lg font-bold text-foreground">{title}</Text>
      </Box>
      {blurb ? <Text className="text-sm text-muted-foreground">{blurb}</Text> : null}
      {children}
    </Box>
  );
}

/** Counted by a stepper; every other field is a few choices side by side. */
const STEPPER_FIELDS = new Set(["plan-bedrooms", "plan-toilets", "plan-bathrooms", "plan-combined", "plan-storeys"]);

export function HouseRequirementsForm({ plan, onChange }: HouseRequirementsFormProps) {
  const { t, digits } = useLocale();
  const v = useHouseRequirements({ plan, onChange });
  const master = v.fields.find((field) => field.id === "plan-master");
  const mode = v.fields.find((field) => field.id === "plan-mode");
  return (
    <FormSection icon={iconScrollText} title={v.copy.heading} blurb={v.copy.blurb}>
      <Box>
        {v.fields.filter((field) => STEPPER_FIELDS.has(field.id)).map((field) => <StepperRow key={field.id} {...field} />)}
      </Box>
      {master && master.options.length > 1 ? (
        <Field label={master.label}>
          <Segmented {...master} options={master.options.map((option) => ({ ...option, label: digits(option.id) }))} />
        </Field>
      ) : null}
      {mode ? (
        <Field label={mode.label}>
          <Segmented {...mode} />
          <Text className="text-sm text-muted-foreground">{t(`vastu.plan.mode.${plan.mode}_hint`)}</Text>
        </Field>
      ) : null}
      <Field label={v.copy.essential}><ToggleChips chips={v.essential} /></Field>
      <Box className={vastuClasses.formSwitchRow} nativeClassName="flex-row">
        <Box className="min-w-0 flex-1 gap-1">
          <Text className="text-base font-semibold text-foreground">{v.combine.title}</Text>
          <Text className="text-sm text-muted-foreground">{v.combine.note}</Text>
        </Box>
        <Switch value={v.combine.checked} onValueChange={v.combine.toggle} accessibilityLabel={v.combine.title} />
      </Box>
      <Field label={v.copy.optional}><ToggleChips chips={v.optional} /></Field>
      {v.floorFields.map((field) => (
        <Field key={field.id} label={field.label}>
          <ToggleChips chips={field.options.map((option) => ({ ...option, on: option.id === field.value, toggle: () => field.onChange(option.id) }))} />
        </Field>
      ))}
    </FormSection>
  );
}

export function OwnerCompatibility({ fetchDay, renderProfile, renderPlace, renderSelect }: OwnerCompatibilityProps) {
  const v = useOwnerCompatibility({ fetchDay });
  const dateFields = v.dateFields;
  return (
    <FormSection icon={iconCalendarClock} title={v.copy.heading} blurb={v.copy.blurb}>
      {renderProfile({ selectedId: v.selectedProfile?.id ?? null, onSelect: v.setSelectedProfile })}
      {v.hasProfile ? (
        <>
          <Field label={v.copy.dateLabel}>
            {/* Each select fills only its third: the app's select is width 100%, so in a bare row the
                year took the whole width and pushed month and day off the card. */}
            <Box nativeClassName="flex-row" className="gap-2">
              {renderSelect ? (
                dateFields.map((field) => (
                  <Box key={field.id} className="min-w-0 flex-1">
                    {renderSelect(field)}
                  </Box>
                ))
              ) : (
                <Text>{v.candidateDate}</Text>
              )}
            </Box>
          </Field>
          <Field label={v.copy.placeLabel}>{renderPlace({ location: v.plotLocation, onChange: v.setPlotLocation })}</Field>
          {v.status ? <Text className={vastuClasses.mutedNote}>{v.status}</Text> : null}
          {v.error ? <Text className={vastuClasses.destructiveText}>{v.error}</Text> : null}
          {v.result ? (
            <Box className={cn(vastuClasses.ownerResult, patroNavataraToneBg(v.result.tone))}>
              <Text className={vastuClasses.ownerResultTitle}>{v.result.title}</Text>
              <Text className={vastuClasses.ownerResultVerdict}>{v.result.verdict}</Text>
              <Text className={vastuClasses.infoDisclaimer}>{v.result.disclaimer}</Text>
            </Box>
          ) : null}
        </>
      ) : null}
    </FormSection>
  );
}

const milan = kundaliDetailClasses.milanResult;
const REC: Record<AshtakutaResult["recommendation"], string> = {
  excellent: milan.recExcellent,
  very_good: milan.recVeryGood,
  middling: milan.recMiddling,
  inauspicious: milan.recInauspicious,
};

export function KundaliMilanResult({ boyName, girlName, result }: KundaliMilanResultProps) {
  const view = useKundaliMilanResult({ boyName, girlName, result });
  return (
    <Box className={milan.root}>
      <Box className={milan.card}>
        <Box className={milan.totalRow} nativeClassName="flex-row">
          <Box>
            <Text className={milan.eyebrow}>{view.copy.totalGuna}</Text>
            <Text className={cn(milan.recommendation, REC[view.recommendation])}>{view.recommendationLabel}</Text>
          </Box>
          <Box>
            <Text className={milan.totalValue}>{view.total}<Text className={milan.totalMax}>{view.totalMax}</Text></Text>
            <Text className={milan.gunaLabel}>{view.copy.guna}</Text>
          </Box>
        </Box>
        {view.partners.map((partner) => (
          <Text key={partner.label} className={milan.partner}>{partner.label}: <Text className={milan.partnerName}>{partner.name}</Text></Text>
        ))}
        {view.advisory ? (
          <Box className={milan.advisory}>
            <Text className={milan.advisoryTitle}>{view.advisory.title}</Text>
            <Text className={milan.advisoryText}>{view.advisory.text}</Text>
          </Box>
        ) : null}
      </Box>
      <Box className={milan.card}>
        <Text className={milan.cardTitle}>{view.copy.doshaTitle}</Text>
        {view.doshas.map((dosha, index) => (
          <Box key={dosha.id} className={cn(milan.doshaRow, index === view.doshas.length - 1 && "pb-0")} nativeClassName="flex-row">
            <Text className={milan.doshaLabel}>{dosha.label}{dosha.alt ? ` ${dosha.alt}` : ""}</Text>
            <Text className={cn(milan.doshaVerdict, dosha.present ? milan.doshaPresent : milan.doshaAbsent)}>{dosha.verdict}</Text>
          </Box>
        ))}
      </Box>
      <Box className={milan.tableCard}>
        {view.kutas.map((kuta, index) => (
          <Box key={kuta.id} className={cn(index > 0 && milan.kutaDivider)}>
            <Pressable onPress={kuta.toggle} label={kuta.label} className={milan.kutaRow}>
              <Icon node={kuta.open ? iconChevronDown : iconChevronRight} size={16} tone="muted" />
              <Text className={milan.kutaLabel}>{kuta.label}</Text>
              <Text className={milan.kutaScore}>{kuta.score}</Text>
            </Pressable>
            {kuta.open ? (
              <Box className={milan.kutaPanel}>
                <Text className={milan.panelTitle}>{kuta.detail.title}</Text>
                <Box className={milan.panelPeople}>
                  {kuta.detail.people.map((person) => (
                    <Box key={person.who} className={milan.panelPerson}>
                      <Text className={milan.panelPersonName}>{person.who}</Text>
                      <Text className={milan.panelPersonValue}>{person.value}</Text>
                    </Box>
                  ))}
                </Box>
                <Text className={milan.panelInfo}>{kuta.detail.info}</Text>
              </Box>
            ) : null}
          </Box>
        ))}
      </Box>
      <Box className={milan.card}>
        <Text className={milan.cardTitle}>{view.copy.notesTitle}</Text>
        {view.notes.map((note) => <Text key={note.slice(0, 40)} className={milan.noteText}>{note}</Text>)}
      </Box>
    </Box>
  );
}

const pickerCard = kundaliDetailClasses.profilePicker;

export function KundaliProfilePicker({ selectedId, onSelect, bindOpen, onPrefetch, renderForm }: KundaliProfilePickerProps) {
  const picker = useKundaliProfilePicker({ selectedId, onSelect });
  useEffect(() => {
    bindOpen?.(picker.openAdd);
  }, [bindOpen, picker.openAdd]);
  if (picker.status === "loading") {
    return (
      <Box className={kundaliDetailClasses.milanPicker.loadingBox} nativeClassName="flex-row">
        <ActivityIndicator size="small" />
        <Text>{picker.loadingText}</Text>
      </Box>
    );
  }
  if (picker.status === "error") return <Text className={kundaliDetailClasses.milanPicker.errorText}>{picker.errorText}</Text>;
  return (
    <>
      {picker.cards.length === 0 ? (
        <Box className={kundaliDetailClasses.milanPicker.emptyBoxCentered}>
          <Box className={pickerCard.emptyIcon}>
            <Icon node={iconSparkles} size={28} tone="secondary" />
          </Box>
          <Text className={pickerCard.emptyTitle}>{picker.empty.title}</Text>
          <Text className={pickerCard.emptyHint}>{picker.empty.hint}</Text>
          <Button label={picker.empty.action} onPress={picker.openAdd} icon={<Icon node={iconSparkles} size={16} tone="foreground" />} />
        </Box>
      ) : (
        <Box className="gap-3">
          {picker.cards.map((card) => (
            // The whole card opens the kundali; the pencil edits. No raw lat/lon or timezone: the place says it.
            <Pressable
              key={card.id}
              onPress={() => { onPrefetch?.(card.id); card.view(); }}
              label={card.viewLabel}
              className={cn(pickerCard.card, card.active ? pickerCard.cardActive : pickerCard.cardIdle)}
            >
              <Box className="items-center gap-3" nativeClassName="flex-row">
                <Box className={card.active ? pickerCard.avatarActive : pickerCard.avatar}>
                  <Text className={card.active ? pickerCard.avatarTextActive : pickerCard.avatarText}>{card.name.trim().charAt(0).toUpperCase()}</Text>
                </Box>
                <Box className="min-w-0 flex-1 gap-0.5">
                  <Text numberOfLines={1} className={cn(pickerCard.nameText, "text-lg")}>{card.name}</Text>
                  <Box className="items-center gap-2" nativeClassName="flex-row flex-wrap">
                    {card.isDefault ? (
                      <Box className={pickerCard.badge}>
                        <Icon node={iconStar} size={11} tone="secondary" />
                        <Text className={pickerCard.badgeText}>{picker.defaultLabel}</Text>
                      </Box>
                    ) : null}
                    {card.gender ? <Text className={pickerCard.subText}>{card.gender}</Text> : null}
                  </Box>
                </Box>
                <Pressable onPress={card.edit} label={picker.editLabel} className={pickerCard.editButton}>
                  <Icon node={iconPencil} size={16} tone="foreground" />
                </Pressable>
              </Box>
              <Box className={pickerCard.infoBox}>
                <Box className="items-center gap-2" nativeClassName="flex-row">
                  <Icon node={iconClock} size={15} tone="muted" />
                  <Text numberOfLines={1} className={pickerCard.infoText}>{card.rows.dob.value}</Text>
                </Box>
                <Box className="items-center gap-2" nativeClassName="flex-row">
                  <Icon node={iconMapPin} size={15} tone="muted" />
                  <Text numberOfLines={1} className={pickerCard.infoText}>{card.rows.place.value}</Text>
                </Box>
              </Box>
              <Box className="items-center justify-between" nativeClassName="flex-row">
                <Text className={cn(pickerCard.badgeText, "text-sm")}>{card.viewLabel}</Text>
                <Icon node={iconChevronRight} size={18} tone="secondary" />
              </Box>
            </Pressable>
          ))}
        </Box>
      )}
      <Sheet open={picker.dialogOpen} onClose={picker.closeDialog} title={picker.dialogTitle}>
        {picker.dialog ? (
          <>
            <Text className={pickerCard.emptyHint}>{picker.dialogHint}</Text>
            {renderForm({
              initial: picker.dialog.existing ? profileToInput(picker.dialog.existing) : EMPTY_PROFILE,
              existing: picker.dialog.existing,
              onCancel: picker.closeDialog,
              onSaved: (saved) => void picker.dialog?.onSaved(saved),
            })}
          </>
        ) : null}
      </Sheet>
    </>
  );
}
