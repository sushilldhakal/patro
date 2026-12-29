import { useRouter } from "expo-router";
import { useFamilyList } from "@vedic-patro/features/banshabali";
import { FamilyListView } from "@vedic-patro/ui/kit/family";
import { MarketListPage } from "@/components/market/MarketListPage";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n";
import { requestSignIn } from "@/lib/menu-request";

/** The reader's family trees. */
export default function BanshabaliScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const { user, loading } = useAuth();
  const page = useFamilyList({ userId: user?.id ?? null, onOpen: (treeId) => router.push({ pathname: "/banshabali/[treeId]", params: { treeId } }) });
  return <MarketListPage title={t("nav.banshabali")}>{loading ? null : <FamilyListView page={page} onSignIn={requestSignIn} />}</MarketListPage>;
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
