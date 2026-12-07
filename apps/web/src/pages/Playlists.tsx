import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { playPlaylistItem, shlokaAnchor } from "@vedic-patro/features/documents";
import { useLocale } from "@vedic-patro/i18n/react";
import { PlaylistsView } from "@vedic-patro/ui/kit/player";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { MarketHeader } from "@/components/market/MarketWebParts";
import { PageShell } from "@/components/PageShell";
import { useAuth } from "@/lib/auth/AuthContext";
import { useRouteLoading } from "@/lib/route-loading";

/** The reader's recitation playlists: a row opens its chapter and plays it there. */
export function Playlists() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const auth = useAuth();
  const [signIn, setSignIn] = useState(false);
  useRouteLoading(auth.loading);
  return (
    <PageShell showRelatedLinks={false}>
      <MarketHeader title={t("playlists.title")} />
      <PlaylistsView
        signedIn={auth.isAuthenticated}
        onSignIn={() => setSignIn(true)}
        onPlay={(item) => {
          const { path, verse } = playPlaylistItem(item);
          // Same anchor a verse link uses (DocumentChapterDetail reads it).
          void navigate({ to: path, hash: verse ? shlokaAnchor(verse) : undefined });
        }}
      />
      <AuthDialog open={signIn} onOpenChange={setSignIn} initialMode="login" />
    </PageShell>
  );
}
