import { useLocalSearchParams, useRouter } from "expo-router";
import { useFamilyJoin } from "@vedic-patro/features/banshabali";
import { FamilyJoinView } from "@vedic-patro/ui/kit/family";
import { MarketListPage } from "@/components/market/MarketListPage";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n";
import { requestSignIn } from "@/lib/menu-request";

/** An opened invitation link (vedicpatro.com/banshabali/join?token=…). */
export default function BanshabaliJoinScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { user, loading } = useAuth();
  const page = useFamilyJoin({
    token: token ?? "",
    userId: user?.id ?? null,
    onJoined: (treeId, person) => router.replace({ pathname: "/banshabali/[treeId]", params: person ? { treeId, person } : { treeId } }),
  });
  return (
    <MarketListPage title={t("banshabali.join_title")}>
      {loading ? null : <FamilyJoinView page={page} onSignIn={requestSignIn} onHome={() => router.replace("/banshabali")} />}
    </MarketListPage>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
