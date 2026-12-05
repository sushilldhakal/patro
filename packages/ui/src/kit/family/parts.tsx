import type { ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { Box, Icon, Input, Pressable, Text } from "@vedic-patro/ui";
import type { IconTone } from "@vedic-patro/ui/contract";
import { KIND_SYMBOL, lifeLabel, personName } from "@vedic-patro/features/banshabali";
import { personKind, type FamilyIndex, type PersonKind } from "@vedic-patro/domain/family/family-tree";
import { useLocale } from "@vedic-patro/i18n/react";
import { familyMediaUrl } from "@vedic-patro/api-client";
import { FAMILY_ICONS, type FamilyIconName } from "./icons";
import { useFamilyPlatform } from "./platform";

export const KIND_CARD: Record<PersonKind, string> = {
  male: "border-secondary/40 bg-secondary/10",
  daughter: "border-danger/40 bg-danger/10",
  "married-in": "border-slot-spiritual/40 bg-slot-spiritual/15",
  deceased: "border-border bg-muted",
};

export const fieldClass = "min-h-12 w-full rounded-xl border border-border bg-background px-3 text-base text-foreground";

/** The round picture: the portrait, or a first letter until there is one. */
export function Avatar({ name, unknown, portrait, large }: { name: string; unknown: boolean; portrait?: string | null; large?: boolean }) {
  const { Picture } = useFamilyPlatform();
  return (
    <Box className={cn("shrink-0 flex-col items-center justify-center overflow-hidden rounded-full border border-border bg-card", large ? "size-12" : "size-8")}>
      {portrait ? (
        <Picture uri={familyMediaUrl(portrait)} label={name} />
      ) : (
      <Text className={cn("font-semibold text-foreground", large ? "text-lg" : "text-sm")}>{unknown ? "?" : ([...name][0] ?? "?")}</Text>
      )}
    </Box>
  );
}

/** A person on the drawing. */
export function PersonCard({ index, id, asSpouse, selected, waiting, faded, onPress }: { index: FamilyIndex; id: string; asSpouse: boolean; selected: boolean; waiting: boolean; faded: boolean; onPress: () => void }) {
  const { t, digits } = useLocale();
  const p = index.people.get(id);
  if (!p) return null;
  const kind = personKind(index, id, asSpouse);
  const name = personName(p, t);
  return (
    <Pressable
      onPress={onPress}
      label={`${name}. ${lifeLabel(p, t, digits)}. ${t(`banshabali.kind.${kind}`)}`}
      className={cn(
        "size-full flex-row items-center gap-1.5 rounded-xl border-2 px-1.5",
        KIND_CARD[kind],
        (waiting || p.facts.unknown || p.hidden) && "border-dashed",
        waiting && "border-primary",
        selected && "border-primary",
        faded && "opacity-25",
      )}
    >
      <Avatar name={name} unknown={p.facts.unknown || Boolean(p.hidden)} portrait={index.portrait(id)} />
      <Box className="min-w-0 flex-1 flex-col">
        <Text numberOfLines={3} className="text-sm font-semibold leading-snug text-foreground">
          {name}
        </Text>
        <Text numberOfLines={2} className="text-caption text-muted-foreground">
          {waiting ? t("banshabali.waiting") : `${KIND_SYMBOL[kind]} ${!p.facts.birth && !p.facts.death && p.facts.occupation ? p.facts.occupation : lifeLabel(p, t, digits)}`}
        </Text>
      </Box>
      <Icon node={FAMILY_ICONS.ellipsis} size={16} tone="muted" />
    </Pressable>
  );
}

/** A row of an action sheet: a tinted icon, what it does, and a line explaining it. */
export function ActionRow({ icon, title, note, tone = "primary", onPress }: { icon: FamilyIconName; title: string; note?: string; tone?: IconTone; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="w-full flex-row items-center gap-3 rounded-xl py-2" webClassName="hover:bg-muted">
      <Box className="size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-muted">
        <Icon node={FAMILY_ICONS[icon]} size={20} tone={tone} />
      </Box>
      <Box className="min-w-0 flex-1 flex-col">
        <Text className={cn("text-base font-semibold", tone === "destructive" ? "text-destructive" : "text-foreground")}>{title}</Text>
        {note ? <Text className="text-sm text-muted-foreground">{note}</Text> : null}
      </Box>
      <Icon node={FAMILY_ICONS.chevronRight} size={18} tone="muted" />
    </Pressable>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <Box className="flex-col gap-1">
      <Text className="text-sm font-medium text-foreground">{label}</Text>
      {children}
      {hint ? <Text className="text-sm text-muted-foreground">{hint}</Text> : null}
    </Box>
  );
}

export function TextField({ label, hint, value, onChange, placeholder, multiline, autoFocus, onSubmit }: { label: string; hint?: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; autoFocus?: boolean; onSubmit?: () => void }) {
  return (
    <Field label={label} hint={hint}>
      <Input label={label} value={value} onChange={onChange} placeholder={placeholder} multiline={multiline} autoFocus={autoFocus} onSubmit={onSubmit} className={cn(fieldClass, multiline && "min-h-24 py-2")} />
    </Field>
  );
}

/** A choice of a few, all in sight. */
export function Choices<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <Field label={label}>
      <Box className="flex-row flex-wrap gap-2" label={label}>
        {options.map((o) => (
          <Pressable
            key={o.id}
            role="checkbox"
            selected={o.id === value}
            onPress={() => onChange(o.id)}
            className={cn("min-h-11 flex-col justify-center rounded-full border px-4", o.id === value ? "border-secondary bg-secondary/15" : "border-border bg-background")}
          >
            <Text className={cn("text-sm", o.id === value ? "font-semibold text-secondary" : "text-foreground")}>{o.label}</Text>
          </Pressable>
        ))}
      </Box>
    </Field>
  );
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable role="checkbox" selected={checked} onPress={() => onChange(!checked)} label={label} className="min-h-11 flex-row items-center gap-3">
      <Box className={cn("size-6 flex-col items-center justify-center rounded-md border-2", checked ? "border-secondary bg-secondary" : "border-border bg-background")}>
        {checked ? <Icon node={FAMILY_ICONS.check} size={16} tone="onSecondary" /> : null}
      </Box>
      <Text className="text-base text-foreground">{label}</Text>
    </Pressable>
  );
}

export function Note({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <Box className="flex-col gap-1 rounded-xl bg-primary/10 p-3">
      {title ? <Text className="text-sm font-semibold text-foreground">{title}</Text> : null}
      <Text className="text-sm text-foreground">{children}</Text>
    </Box>
  );
}

export function ErrorText({ children }: { children: string | null }) {
  return children ? <Text className="text-sm font-medium text-destructive">{children}</Text> : null;
}

/** A round button on the drawing's toolbar. */
export function RoundButton({ icon, label, onPress, badge, selected }: { icon: FamilyIconName; label: string; onPress: () => void; badge?: string | null; selected?: boolean }) {
  return (
    <Pressable label={badge ? `${label} (${badge})` : label} onPress={onPress} className={cn("size-11 shrink-0 flex-col items-center justify-center rounded-full border bg-card", selected ? "border-secondary" : "border-border")}>
      <Icon node={FAMILY_ICONS[icon]} size={20} tone={selected ? "secondary" : "foreground"} />
      {badge ? (
        <Box className="absolute -right-1 -top-1 min-w-5 flex-col items-center rounded-full bg-primary px-1">
          <Text className="text-caption font-semibold text-primary-foreground">{badge}</Text>
        </Box>
      ) : null}
    </Pressable>
  );
}

/** A generation on the rail: a tap goes there. Only the number when there is no room for more. */
export function RailLabel({ title, label, word, current, onPress }: { title: string; label: string; word: string | null; current: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} label={title} className={cn("size-full flex-col items-center justify-center rounded-xl border bg-card", current ? "border-primary" : "border-border")}>
      {word ? <Text className="text-caption text-muted-foreground">{word}</Text> : null}
      <Text className={cn("text-base font-semibold", current ? "text-primary" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

/** A whole-page message with one thing to do: loading, signed out, failed. */
export function FullMessage({ title, body, action, onAction }: { title: string; body?: string | null; action?: string; onAction?: () => void }) {
  return (
    <Box className="w-full flex-col items-center gap-3 rounded-2xl border border-border bg-card p-6">
      <Text as="h2" className="text-center text-lg font-semibold text-foreground">
        {title}
      </Text>
      {body ? <Text className="text-center text-base text-muted-foreground">{body}</Text> : null}
      {action && onAction ? (
        <Pressable onPress={onAction} className="min-h-12 flex-col justify-center rounded-xl bg-secondary px-6">
          <Text className="text-base font-semibold text-secondary-foreground">{action}</Text>
        </Pressable>
      ) : null}
    </Box>
  );
}

/** The main button of a form. */
export function MainButton({ label, onPress, disabled, tone = "secondary" }: { label: string; onPress: () => void; disabled?: boolean; tone?: "secondary" | "destructive" }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} className={cn("min-h-12 w-full flex-col items-center justify-center rounded-xl px-4", tone === "destructive" ? "bg-destructive" : "bg-secondary")}>
      <Text className={cn("text-base font-semibold", tone === "destructive" ? "text-destructive-foreground" : "text-secondary-foreground")}>{label}</Text>
    </Pressable>
  );
}

export function PlainButton({ label, onPress, tone = "foreground" }: { label: string; onPress: () => void; tone?: "foreground" | "destructive" }) {
  return (
    <Pressable onPress={onPress} className="min-h-11 flex-col items-center justify-center rounded-xl border border-border bg-background px-4">
      <Text className={cn("text-sm font-semibold", tone === "destructive" ? "text-destructive" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}
