import { useMemo } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { Triangle } from "lucide-react";
import { useLocale } from "@vedic-patro/i18n/react";
import { yantraGroup, yantraGuide } from "@vedic-patro/features/yantra";
import { YantraDrawing } from "@vedic-patro/ui/kit/yantra";
import { PageHeader, PageShell } from "@/components/PageShell";
import { useRouteLoading } from "@/lib/route-loading";

/** One deity group: every yantra in it with its figure and name, each opening its own page. */
export function YantraGroup() {
  const { group: id } = useParams({ strict: false }) as { group?: string };
  const { t, lang } = useLocale();
  useRouteLoading(false);
  const group = useMemo(() => yantraGroup(id ?? ""), [id]);
  const frames = useMemo(() => group?.yantras.map((y) => yantraGuide(y.id)!.frame("final")) ?? [], [group]);
  const icon = <Triangle className="size-7 text-secondary dark:text-primary" strokeWidth={1.8} />;
  if (!group) return <PageShell><PageHeader icon={icon} title={t("nav.yantra")} /></PageShell>;

  return (
    <PageShell>
      <PageHeader icon={icon} title={group[lang]} subtitle={lang === "en" ? group.noteEn : group.noteNe} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {group.yantras.map((yantra, i) => (
          <Link
            key={yantra.id}
            to="/yantra/$id"
            params={{ id: yantra.id }}
            className="flex flex-col gap-2 overflow-hidden rounded-2xl border border-border bg-card p-2 hover:bg-muted"
          >
            <YantraDrawing frame={frames[i]!} label={yantra[lang]} />
            <span className="px-1 pb-1 font-semibold text-primary">{yantra[lang]}</span>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}

export default YantraGroup;
