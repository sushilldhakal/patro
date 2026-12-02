import { useMemo } from "react";
import { useParams } from "@tanstack/react-router";
import { Triangle } from "lucide-react";
import { useLocale } from "@vedic-patro/i18n/react";
import { yantraGuide } from "@vedic-patro/features/yantra";
import { YantraDrawing } from "@vedic-patro/ui/kit/yantra";
import { PageHeader, PageShell } from "@/components/PageShell";
import { useRouteLoading } from "@/lib/route-loading";

/** A yantra's page: the finished yantra on top, its mantra, then how to draw it step by step. */
export function YantraGuide() {
  const { id } = useParams({ strict: false }) as { id?: string };
  const { t, lang, digits } = useLocale();
  useRouteLoading(false);
  const guide = useMemo(() => yantraGuide(id ?? ""), [id]);
  const final = useMemo(() => guide?.frame("final"), [guide]);
  const frames = useMemo(() => guide?.steps.map((_, i) => guide.frame(i + 1)) ?? [], [guide]);
  const icon = <Triangle className="size-7 text-secondary dark:text-primary" strokeWidth={1.8} />;
  if (!guide || !final) return <PageShell><PageHeader icon={icon} title={t("nav.yantra")} /></PageShell>;

  return (
    <PageShell>
      <PageHeader icon={icon} title={guide.yantra[lang]} />

      <div className="grid items-start gap-6 md:grid-cols-2">
        <YantraDrawing frame={final} label={guide.yantra[lang]} />
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
            <h2 className="text-sm font-bold text-muted-foreground">{t("yantra.mantra")}</h2>
            <p className="text-center text-lg font-bold text-foreground">{guide.intro.mantra.ne}</p>
            {lang === "en" ? <p className="text-center text-sm italic text-muted-foreground">{guide.intro.mantra.en}</p> : null}
            <p className="text-sm text-muted-foreground">{guide.intro.mantraNote[lang]}</p>
          </section>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-foreground">
            {guide.intro.facts.map((fact, i) => (
              <li key={i}>{fact[lang]}</li>
            ))}
          </ul>
          {guide.table ? (
            <section className="flex flex-col gap-2">
              <h2 className="font-bold text-foreground">{guide.table.title[lang]}</h2>
              <table className="overflow-hidden rounded-2xl border border-border bg-card text-left">
                <thead className="bg-muted text-sm text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2">{t("yantra.triangle")}</th>
                    <th className="px-4 py-2 text-right">{t("yantra.traditional")}</th>
                    <th className="px-4 py-2 text-right">{t("yantra.exact")}</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.table.rows.map((row) => (
                    <tr key={row.label.en} className="border-t border-border">
                      <td className="px-4 py-2">{row.label[lang]}</td>
                      <td className="px-4 py-2 text-right">{digits(row.traditional)}</td>
                      <td className="px-4 py-2 text-right">{digits(row.exact)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-sm text-muted-foreground">{guide.table.note[lang]}</p>
            </section>
          ) : null}
        </div>
      </div>

      {guide.puja ? (
        <>
          <h2 className="mt-8 text-xl font-bold text-foreground">{t("yantra.meaning")}</h2>
          <div className="mt-3 flex flex-col gap-2 text-foreground">
            {guide.puja.meaning.map((m, i) => (
              <p key={i}>{m[lang]}</p>
            ))}
          </div>

          <h2 className="mt-8 text-xl font-bold text-foreground">{t("yantra.how_to_worship")}</h2>
          <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-6 text-foreground">
            {guide.puja.steps.map((s, i) => (
              <li key={i}>{s[lang]}</li>
            ))}
          </ol>

          {guide.puja.rounds.length ? (
            <>
              <h2 className="mt-8 text-xl font-bold text-foreground">{t("yantra.puja_mantras")}</h2>
              <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
                {guide.puja.rounds.map((round, r) => (
                  <section key={r} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
                    <h3 className="font-bold text-foreground">{round.title[lang]}</h3>
                    <p className="text-sm text-muted-foreground">{round.place[lang]}</p>
                    {round.note ? <p className="text-sm text-muted-foreground">{round.note[lang]}</p> : null}
                    <ul className="flex flex-col gap-1">
                      {round.items.map((item, i) => (
                        <li key={i} className="flex gap-3 border-t border-border pt-1">
                          <span className="w-8 shrink-0 text-right font-bold text-primary">{item.n !== undefined ? digits(item.n) : "•"}</span>
                          <span className="flex-1 text-foreground">
                            {item.mantra}
                            {item.where ? <span className="text-sm text-muted-foreground"> · {item.where[lang]}</span> : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {round.pushpanjali ? (
                      <p className="rounded-xl bg-muted p-3 text-sm text-foreground">
                        <span className="font-semibold">{t("yantra.pushpanjali")}:</span> {round.pushpanjali}
                      </p>
                    ) : null}
                  </section>
                ))}
              </div>
            </>
          ) : null}
        </>
      ) : null}

      <h2 className="mt-8 text-xl font-bold text-foreground">{t("yantra.how_to_draw")}</h2>
      <ol className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {guide.steps.map((step, i) => (
          <li key={i} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <span className="text-sm font-bold text-primary">{t("yantra.step", { n: digits(i + 1) })}</span>
            <h3 className="font-bold text-foreground">{step.title[lang]}</h3>
            <YantraDrawing frame={frames[i]!} label={step.title[lang]} />
            <p className="text-foreground">{step.body[lang]}</p>
            {step.geometry ? <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">{step.geometry[lang]}</p> : null}
          </li>
        ))}
      </ol>
    </PageShell>
  );
}

export default YantraGuide;
