import { Linking, Platform, Share, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { __iconNode as GitForkNode } from "lucide-react/dist/esm/icons/git-fork.mjs";
import { __iconNode as MapPinNode } from "lucide-react/dist/esm/icons/map-pin.mjs";
import { __iconNode as NetworkNode } from "lucide-react/dist/esm/icons/network.mjs";
import { LEGAL_SITE } from "@vedic-patro/domain/identity/legal-copy";
import { useFamilyTree } from "@vedic-patro/features/banshabali";
import { FamilyPicture, FamilyTree, type FamilyPlatform, type FamilyTab } from "@vedic-patro/ui/kit/family";
import { BackHeader } from "@/components/home/BackHeader";
import { TabPill } from "@/components/navigation/PageTabs";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n";
import { requestSignIn } from "@/lib/menu-request";
import { useNavBottomPadding } from "@/lib/mobile-nav";
import { pickFamilyFile } from "@/lib/pick-family-file";

const TAB_ICON = { tree: NetworkNode, both: GitForkNode, origins: MapPinNode } as const;

/** The app's own page tabs. */
function Tabs({ tabs }: { tabs: FamilyTab[] }) {
  return <TabPill options={tabs.map((t) => ({ key: t.key, label: t.label, active: t.active, onPress: t.onPress, icon: TAB_ICON[t.icon] }))} />;
}

const platform: FamilyPlatform = {
  Picture: FamilyPicture,
  open: (url) => void Linking.openURL(url),
  pickFile: pickFamilyFile,
};

async function share(text: string): Promise<boolean> {
  await Share.share({ message: text }).catch(() => undefined);
  return false;
}

/** One family tree. The drawing ends above the floating bar, so nothing on it hides behind the bar. */
export default function BanshabaliTreeScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const { treeId, person } = useLocalSearchParams<{ treeId: string; person?: string }>();
  const { user, loading } = useAuth();
  const bottom = useNavBottomPadding(false);
  const page = useFamilyTree({ treeId, userId: user?.id ?? null, startAt: person ?? null, onGone: () => router.replace("/banshabali"), onOpenTree: (id) => router.push({ pathname: "/banshabali/[treeId]", params: { treeId: id } }) });
  return (
    <View className="flex-1 bg-background">
      <BackHeader title={page.data?.name ?? t("nav.banshabali")} />
      <View className="min-h-0 flex-1" style={{ paddingBottom: bottom }}>
        {loading ? null : <FamilyTree page={page} platform={platform} onShare={share} onSignIn={requestSignIn} siteUrl={Platform.OS === "web" ? window.location.origin : LEGAL_SITE} Tabs={Tabs} />}
      </View>
    </View>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
