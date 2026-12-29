import { useRouter } from "expo-router";
import { HeaderButton } from "@/components/AppHeader";
import { useLocale } from "@/lib/i18n";
import { appPath } from "@/lib/routes";

/** The app's one back key: every page that has a back key draws this. Pages with the date header have none. */
export function BackButton({ fallback = "/", onPress, bare }: { fallback?: string; onPress?: () => void; bare?: boolean }) {
  const { t } = useLocale();
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace(appPath(fallback)));
  return <HeaderButton icon="chevron-back" label={t("ui.account.back")} onPress={onPress ?? back} bare={bare} />;
}
