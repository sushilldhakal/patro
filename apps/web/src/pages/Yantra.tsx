import { useMemo } from "react";
import { ChevronRight, Triangle } from "lucide-react";
import { useLocale } from "@vedic-patro/i18n/react";
import { Link } from "@tanstack/react-router";
import { YANTRA_LIST, yantraGuide } from "@vedic-patro/features/yantra";
import { YantraDrawing } from "@vedic-patro/ui/kit/yantra";
import { PageHeader, PageShell } from "@/components/PageShell";
import { useRouteLoading } from "@/lib/route-loading";

/** यन्त्र — one card per deity group (Lakshmi, Shiva, Vishnu …), each with the figure of its first yantra. */
export function Yantra() {
  const { t, lang, digits } = useLocale();
  useRouteLoading(false);
  const covers = useMemo(() => YANTRA_LIST.map((g) => yantraGuide(g.yantras[0]!.id)!.frame("final")), []);

  return (
    <PageShell>
      <PageHeader
        icon={<Triangle className="size-7 text-secondary dark:text-primary" strokeWidth={1.8} />}
        title={t("nav.yantra")}
        subtitle={t("yantra.subtitle")}
      />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {YANTRA_LIST.map((group, i) => (
          <Link
            key={group.id}
            to="/yantra/group/$group"
            params={{ group: group.id }}
            className="flex flex-col gap-2 overflow-hidden rounded-2xl border border-border bg-card p-2 hover:bg-muted"
          >
            <YantraDrawing frame={covers[i]!} label={group[lang]} />
            <span className="flex items-center gap-1 px-1">
              <span className="flex-1 font-semibold text-primary">{group[lang]}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </span>
            <span className="px-1 pb-1 text-sm text-muted-foreground">{t("yantra.count", { n: digits(group.yantras.length) })}</span>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}

export default Yantra;
