import { useRef, useState } from "react";
import { Box, Icon, Input, Pressable, Sheet, Text } from "@vedic-patro/ui";
import { EMPTY_DETAILS } from "@vedic-patro/features/banshabali";
import { SAMPLE_TREE_ID } from "@vedic-patro/domain/family/sample-tree";
import { useLocale } from "@vedic-patro/i18n/react";
import type { FamilyJoinProps, FamilyListProps } from "./contract";
import { FAMILY_ICONS } from "./icons";
import { ErrorText, fieldClass, FullMessage, MainButton, TextField } from "./parts";
import { SaveContext, useSheetSave } from "./save";

function CreateForm({ page }: { page: FamilyListProps["page"] }) {
  const { t } = useLocale();
  const [d, setD] = useState(EMPTY_DETAILS);
  const [name, setName] = useState("");
  useSheetSave(() => void page.create(d, name));
  return (
    <Box className="flex-col gap-4 pb-2">
      <TextField label={t("banshabali.tree_name")} placeholder={t("banshabali.tree_name_hint")} value={d.name} onChange={(v) => setD({ ...d, name: v })} autoFocus />
      <TextField label={t("banshabali.thar")} value={d.thar} onChange={(v) => setD({ ...d, thar: v })} />
      <TextField label={t("banshabali.gotra")} value={d.gotra} onChange={(v) => setD({ ...d, gotra: v })} />
      <TextField label={t("banshabali.multhalo")} value={d.multhalo} onChange={(v) => setD({ ...d, multhalo: v })} />
      <TextField label={t("banshabali.my_name")} hint={t("banshabali.my_name_hint")} value={name} onChange={setName} />
      <Text className="text-sm text-muted-foreground">{t("banshabali.private_note")}</Text>
    </Box>
  );
}

/** Trees their families made public, found by name. */
function PublicTrees({ page }: { page: FamilyListProps["page"] }) {
  const { t, digits } = useLocale();
  return (
    <Box className="w-full flex-col gap-2 pt-4">
      <Pressable onPress={() => page.open(SAMPLE_TREE_ID)} className="w-full flex-row items-center gap-3 rounded-2xl border border-secondary bg-card p-4" webClassName="hover:bg-muted">
        <Box className="min-w-0 flex-1 flex-col">
          <Text className="text-base font-semibold text-foreground">{t("banshabali.sample_title")}</Text>
          <Text className="text-sm text-muted-foreground">{t("banshabali.sample_note")}</Text>
        </Box>
        <Icon node={FAMILY_ICONS.chevronRight} size={20} tone="muted" />
      </Pressable>
      <Text as="h2" className="text-lg font-semibold text-foreground pt-2">
        {t("banshabali.public_title")}
      </Text>
      <Input label={t("banshabali.public_search")} type="search" placeholder={t("banshabali.public_search")} value={page.publicQuery} onChange={page.setPublicQuery} className={fieldClass} />
      {page.publicTrees.map((tree) => (
        <Pressable key={tree.id} onPress={() => page.open(tree.id)} className="w-full flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4" webClassName="hover:bg-muted">
          <Box className="min-w-0 flex-1 flex-col">
            <Text numberOfLines={1} className="text-base font-semibold text-foreground">
              {tree.name}
            </Text>
            <Text numberOfLines={1} className="text-sm text-muted-foreground">
              {[tree.thar, tree.gotra, tree.multhalo, t("banshabali.people_count", { n: digits(tree.people) })].filter(Boolean).join(" · ")}
            </Text>
          </Box>
          <Icon node={FAMILY_ICONS.chevronRight} size={20} tone="muted" />
        </Pressable>
      ))}
      {page.publicQuery.trim() && !page.publicTrees.length ? <Text className="text-sm text-muted-foreground">{t("banshabali.public_none")}</Text> : null}
    </Box>
  );
}

/** The reader's family trees, and starting one. */
export function FamilyListView({ page, onSignIn }: FamilyListProps) {
  const { t, digits } = useLocale();
  const save = useRef<(() => void) | null>(null);
  if (page.status === "signed-out")
    return (
      <Box className="w-full flex-col gap-3">
        <FullMessage title={t("banshabali.sign_in_title")} body={t("banshabali.sign_in_body")} action={t("banshabali.log_in")} onAction={onSignIn} />
        <PublicTrees page={page} />
      </Box>
    );
  if (page.status === "loading") return <FullMessage title={t("banshabali.loading")} />;
  if (page.status === "error") return <FullMessage title={page.loadError ?? t("banshabali.errors.other")} action={t("banshabali.retry")} onAction={page.retry} />;
  return (
    <Box className="w-full flex-col gap-3">
      <Text className="text-base text-muted-foreground">{t("banshabali.subtitle")}</Text>
      {page.trees.length ? null : <Text className="text-base text-foreground">{t("banshabali.empty_list")}</Text>}
      {page.trees.map((tree) => (
        <Pressable key={tree.id} onPress={() => page.open(tree.id)} className="w-full flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4" webClassName="hover:bg-muted">
          <Box className="size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-muted">
            <Icon node={FAMILY_ICONS.network} size={22} tone="secondary" />
          </Box>
          <Box className="min-w-0 flex-1 flex-col">
            <Text numberOfLines={1} className="text-lg font-semibold text-foreground">
              {tree.name}
            </Text>
            <Text className="text-sm text-muted-foreground">
              {[tree.people === 1 ? t("banshabali.people_one") : t("banshabali.people_count", { n: digits(tree.people) }), t(`banshabali.role.${tree.role}`), tree.pending ? t("banshabali.pending_count", { n: digits(tree.pending) }) : null].filter(Boolean).join(" · ")}
            </Text>
          </Box>
          <Icon node={FAMILY_ICONS.chevronRight} size={20} tone="muted" />
        </Pressable>
      ))}
      <MainButton label={t("banshabali.new_tree")} onPress={page.openCreate} />
      <Box className="flex-row items-center justify-center gap-2">
        <Icon node={FAMILY_ICONS.lock} size={16} tone="muted" />
        <Text className="text-sm text-muted-foreground">{t("banshabali.private_note")}</Text>
      </Box>
      <PublicTrees page={page} />
      <SaveContext.Provider value={save}>
        <Sheet open={page.creating} onClose={page.closeCreate} title={t("banshabali.new_tree")} closeLabel={t("banshabali.close")} fullHeight onSave={() => save.current?.()} saveLabel={t("banshabali.create")} saveDisabled={page.saving} saveError={page.error}>
          <CreateForm page={page} />
        </Sheet>
      </SaveContext.Provider>
    </Box>
  );
}

/** An opened invitation link. */
export function FamilyJoinView({ page, onSignIn, onHome }: FamilyJoinProps) {
  const { t } = useLocale();
  const [name, setName] = useState("");
  if (page.status === "loading") return <FullMessage title={t("banshabali.loading")} />;
  if (page.status === "invalid" || !page.preview) return <FullMessage title={page.loadError ?? t("banshabali.join_invalid")} action={t("banshabali.join_open")} onAction={onHome} />;
  const body = t("banshabali.join_body", { by: page.preview.by, tree: page.preview.tree });
  if (!page.signedIn) return <FullMessage title={body} body={t("banshabali.sign_in_body")} action={t("banshabali.log_in")} onAction={onSignIn} />;
  return (
    <Box className="w-full flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <Text as="h2" className="text-lg font-semibold text-foreground">
        {body}
      </Text>
      <TextField label={t("banshabali.my_name")} hint={t("banshabali.my_name_hint")} value={name} onChange={setName} onSubmit={() => void (name.trim() && page.join(name))} />
      <ErrorText>{page.error}</ErrorText>
      <MainButton label={t("banshabali.join")} disabled={page.saving || !name.trim()} onPress={() => void page.join(name)} />
    </Box>
  );
}
