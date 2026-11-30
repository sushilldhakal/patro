/** Opening an invitation link: whose family it is, then joining with a name. */
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { acceptFamilyInvite, previewFamilyInvite } from "@vedic-patro/api-client";
import { useLocale } from "@vedic-patro/i18n/react";
import { familyError } from "./family-text";
import { familyListKey } from "./use-family-list";

export function useFamilyJoin({ token, userId, onJoined }: { token: string; userId: string | null; onJoined: (tree: string, person: string | null) => void }) {
  const { t } = useLocale();
  const client = useQueryClient();
  const preview = useQuery({ queryKey: ["banshabali-invite", token], queryFn: () => previewFamilyInvite(token), retry: false, gcTime: 0, enabled: token !== "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const join = async (myName: string) => {
    setSaving(true);
    setError(null);
    try {
      const { tree, person } = await acceptFamilyInvite(token, myName);
      await client.invalidateQueries({ queryKey: familyListKey(userId ?? "") });
      onJoined(tree, person);
    } catch (e) {
      setError(familyError(e, t));
    } finally {
      setSaving(false);
    }
  };

  return {
    status: preview.isError || token === "" ? ("invalid" as const) : preview.isPending ? ("loading" as const) : ("ready" as const),
    loadError: preview.isError ? familyError(preview.error, t) : null,
    preview: preview.data ?? null,
    signedIn: userId !== null,
    join,
    saving,
    error,
  };
}
export type FamilyJoin = ReturnType<typeof useFamilyJoin>;
