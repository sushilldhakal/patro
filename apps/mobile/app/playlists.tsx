import { useRouter } from "expo-router";
import { playPlaylistItem } from "@vedic-patro/features/documents";
import { PlaylistsView } from "@vedic-patro/ui/kit/player";
import { MarketListPage } from "@/components/market/MarketListPage";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n";
import { requestSignIn } from "@/lib/menu-request";
import { appPath } from "@/lib/routes";

/** The reader's recitation playlists: a row opens its chapter and plays it there. */
export default function PlaylistsScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  return (
    <MarketListPage title={t("playlists.title")}>
      <PlaylistsView
        signedIn={isAuthenticated}
        onSignIn={requestSignIn}
        onPlay={(item) => {
          const { path, verse } = playPlaylistItem(item);
          router.push(appPath(verse ? `${path}?verse=${encodeURIComponent(verse)}` : path));
        }}
      />
    </MarketListPage>
  );
}
