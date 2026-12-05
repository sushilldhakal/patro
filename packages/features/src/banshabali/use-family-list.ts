/** The reader's family trees, and starting a new one. */
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFamilyTree, listFamilyTrees, listPublicFamilyTrees } from "@vedic-patro/api-client";
import { useLocale } from "@vedic-patro/i18n/react";
import type { FamilyDetails } from "@vedic-patro/domain/family/family-tree";
import { familyError } from "./family-text";

export const EMPTY_DETAILS: FamilyDetails = { name: "", thar: "", gotra: "", kuldevata: "", multhalo: "" };
/** Relatives change a tree too, so it is asked for again soon. */
export const FAMILY_STALE_TIME = 15_000;
/** Keyed by account, so one account's trees are never shown to the next on a shared device. */
export const familyListKey = (userId: string) => ["banshabali", userId] as const;

export function useFamilyList({ userId, onOpen }: { userId: string | null; onOpen: (tree: string) => void }) {
  const { t } = useLocale();
  const client = useQueryClient();
  const trees = useQuery({ queryKey: familyListKey(userId ?? ""), queryFn: listFamilyTrees, staleTime: FAMILY_STALE_TIME, enabled: userId !== null });
  const [publicQuery, setPublicQuery] = useState("");
  const publicTrees = useQuery({ queryKey: ["banshabali-public", publicQuery.trim()], queryFn: () => listPublicFamilyTrees(publicQuery.trim()), staleTime: 60_000, placeholderData: keepPreviousData });
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async (details: FamilyDetails, myName: string) => {
    setSaving(true);
    setError(null);
    try {
      const { id } = await createFamilyTree(details, myName);
      await client.invalidateQueries({ queryKey: familyListKey(userId ?? "") });
      setCreating(false);
      onOpen(id);
    } catch (e) {
      setError(familyError(e, t));
    } finally {
      setSaving(false);
    }
  };

  return {
    status: userId === null ? ("signed-out" as const) : trees.isPending ? ("loading" as const) : trees.isError ? ("error" as const) : ("ready" as const),
    trees: trees.data ?? [],
    loadError: trees.isError ? familyError(trees.error, t) : null,
    retry: () => void trees.refetch(),
    publicQuery,
    setPublicQuery,
    publicTrees: (publicTrees.data ?? []).filter((p) => !trees.data?.some((m) => m.id === p.id)),
    creating,
    openCreate: () => {
      setError(null);
      setCreating(true);
    },
    closeCreate: () => setCreating(false),
    create,
    saving,
    error,
    open: onOpen,
  };
}
export type FamilyList = ReturnType<typeof useFamilyList>;
