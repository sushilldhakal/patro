import { CalendarHeart } from "lucide-react";
import { getCurrentBs, shiftBsMonth } from "@vedic-patro/domain/calendar/bs-calendar";
import { PageHeader, PageShell } from "@/components/PageShell";
import { SaitAsidePanel } from "@/components/home/SaitAsidePanel";
import { HubPanel } from "@/components/navigation/HubSections";
import { usePanchangaLocation } from "@/components/panchanga/use-panchanga-location";
import { useLocale } from "@/i18n/locale";
import { HUBS, type Hub } from "@/lib/nav-hubs";
import { useRouteLoading } from "@/lib/route-loading";

const jyotish = HUBS.find((h) => h.id === "jyotish")!;
const linksOf = (id: string) => jyotish.sections.find((s) => s.id === id)!.links;
/** The ceremonies and today's good-hour tables, as the app's साइत page lists them. */
const SAIT_LINKS: Hub = {
  ...jyotish,
  sections: [
    { id: "ceremonies", titleKey: "sait_hub.ceremonies", links: linksOf("sait").filter((l) => l.href !== "/sait") },
    {
      id: "daily",
      titleKey: "sait_hub.daily",
      links: linksOf("muhurta").filter((l) => l.href !== "/panchak-patro" && l.href !== "/shanti-vidhi"),
    },
  ],
};

function MonthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0 text-base font-bold">{title}</h2>
      <div className="rounded-2xl border border-border bg-card p-3">{children}</div>
    </section>
  );
}

/** `/sait`: this month's and next month's auspicious days per ceremony, every ceremony's page, and today's tables. */
export function SaitHub() {
  const { t } = useLocale();
  const { location } = usePanchangaLocation();
  useRouteLoading(false);
  const today = getCurrentBs();
  const next = shiftBsMonth(today.year, today.month, 1);
  return (
    <PageShell>
      <PageHeader
        icon={<CalendarHeart className="size-7 text-secondary dark:text-primary" strokeWidth={1.8} />}
        title={t("panchanga.tabs.sait")}
        subtitle={t("sait_hub.subtitle")}
      />
      <div className="flex flex-col gap-6">
        <MonthCard title={t("sait_hub.this_month")}>
          <SaitAsidePanel year={today.year} month={today.month} highlightDay={today.day} location={location} />
        </MonthCard>
        <HubPanel hub={SAIT_LINKS} header={false} />
        <MonthCard title={t("sait_hub.next_month")}>
          <SaitAsidePanel year={next.year} month={next.month} location={location} />
        </MonthCard>
      </div>
    </PageShell>
  );
}

export default SaitHub;
