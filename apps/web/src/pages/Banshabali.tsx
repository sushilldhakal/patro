import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { Maximize2, Minimize2, Network } from "lucide-react";
import { useFamilyJoin, useFamilyList, useFamilyTree } from "@vedic-patro/features/banshabali";
import { LEGAL_SITE } from "@vedic-patro/domain/identity/legal-copy";
import { useLocale } from "@vedic-patro/i18n/react";
import { FamilyJoinView, FamilyListView, FamilyPicture, FamilyTree, type FamilyPlatform } from "@vedic-patro/ui/kit/family";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { PageHeader, PageShell } from "@/components/PageShell";
import { useAuth } from "@/lib/auth/AuthContext";
import { isBrowser } from "@vedic-patro/ui/browser-storage";
import { pickFamilyFile } from "@/lib/pick-family-file";
import { useRouteLoading } from "@/lib/route-loading";
import { useSearchToken } from "@/lib/use-search-token";

function useSignIn() {
  const { user, loading } = useAuth();
  const [open, setOpen] = useState(false);
  useRouteLoading(loading);
  return { userId: user?.id ?? null, loading, ask: () => setOpen(true), dialog: <AuthDialog open={open} onOpenChange={setOpen} initialMode="login" /> };
}

/** Hands an invitation to the phone's share sheet, else copies it. */
async function share(text: string, url: string): Promise<boolean> {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    await navigator.share({ text, url }).catch(() => undefined);
    return false;
  }
  await navigator.clipboard.writeText(text);
  return true;
}

const platform: FamilyPlatform = {
  Picture: FamilyPicture,
  open: (url) => void window.open(url, "_blank", "noopener"),
  pickFile: pickFamilyFile,
};

/** The reader's family trees. */
export function Banshabali() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const signIn = useSignIn();
  const page = useFamilyList({ userId: signIn.userId, onOpen: (treeId) => void navigate({ to: "/banshabali/$treeId", params: { treeId } }) });
  return (
    <PageShell showRelatedLinks={false}>
      <PageHeader icon={<Network className="size-6" />} title={t("banshabali.title")} />
      <div className="mx-auto max-w-2xl">{signIn.loading ? null : <FamilyListView page={page} onSignIn={signIn.ask} />}</div>
      {signIn.dialog}
    </PageShell>
  );
}

/** One family tree. A connected family's tree is another address: its page starts afresh. */
export function BanshabaliTree() {
  const { treeId } = useParams({ strict: false }) as { treeId: string };
  return <TreePage key={treeId} treeId={treeId} />;
}

function TreePage({ treeId }: { treeId: string }) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const signIn = useSignIn();
  const { person } = useSearch({ strict: false }) as { person?: string };
  const page = useFamilyTree({ treeId, userId: signIn.userId, startAt: person ?? null, onGone: () => void navigate({ to: "/banshabali" }), onOpenTree: (id) => void navigate({ to: "/banshabali/$treeId", params: { treeId: id } }) });
  const [full, setFull] = useState(false);
  // Escape leaves full screen; the page behind stops scrolling meanwhile.
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [full]);
  const label = t(full ? "banshabali.exit_full_screen" : "banshabali.full_screen");
  const Toggle = full ? Minimize2 : Maximize2;
  return (
    <PageShell showRelatedLinks={false} className="pb-4">
      <div className={full ? "fixed inset-0 z-50 flex flex-col bg-background p-3" : undefined}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-foreground">{page.data?.name ?? t("banshabali.title")}</h1>
          <button type="button" onClick={() => setFull(!full)} aria-label={label} className="flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted">
            <Toggle className="size-4" />
            {label}
          </button>
        </div>
        <div className={full ? "relative flex min-h-0 flex-1 flex-col" : "relative flex h-[calc(100dvh-15rem)] min-h-[28rem] flex-col lg:h-[calc(100dvh-11rem)]"}>
          {signIn.loading ? null : <FamilyTree page={page} platform={platform} onShare={share} onSignIn={signIn.ask} siteUrl={isBrowser ? window.location.origin : LEGAL_SITE} />}
        </div>
      </div>
      {signIn.dialog}
    </PageShell>
  );
}

/** An opened invitation link. */
export function BanshabaliJoin() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const signIn = useSignIn();
  const token = useSearchToken() ?? "";
  const page = useFamilyJoin({
    token,
    userId: signIn.userId,
    onJoined: (treeId, person) => void navigate({ to: "/banshabali/$treeId", params: { treeId }, search: (person ? { person } : {}), replace: true }),
  });
  return (
    <PageShell showRelatedLinks={false}>
      <h1 className="mb-3 text-xl font-semibold text-foreground">{t("banshabali.join_title")}</h1>
      <div className="mx-auto max-w-lg">
        {signIn.loading ? null : <FamilyJoinView page={page} onSignIn={signIn.ask} onHome={() => void navigate({ to: "/banshabali" })} />}
      </div>
      {signIn.dialog}
    </PageShell>
  );
}
