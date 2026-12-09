/**
 * Client-only, code-split entry for the Sun–Earth–Moon lab (same reasons as
 * {@link ../TwoSystemsDiagram}): WebGL has nothing to prerender, and three.js
 * plus the lab is paid for only by the reader who opens this article.
 */
import { lazy, Suspense, useSyncExternalStore } from "react";
import { useTranslation } from "@vedic-patro/i18n/react";
import { importWithRetry } from "@/lib/lazy-route";

const Study = lazy(() => importWithRetry(() => import("./MoonLabStudy")).then((m) => ({ default: m.MoonLabStudy })));

function Placeholder() {
  const { t } = useTranslation();
  return (
    <div
      className="mt-5 grid place-items-center rounded-2xl border border-[var(--tm-border)] bg-[color-mix(in_srgb,var(--tm-teal)_6%,transparent)] text-sm text-[var(--tm-ink-faint)]"
      style={{ height: "clamp(520px, 76vh, 800px)" }}
    >
      {t("learn.diagrams.scene_loading")}
    </div>
  );
}

const noopSubscribe = () => () => {};

export function MoonLabDiagram() {
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  if (!mounted) return <Placeholder />;
  return (
    <Suspense fallback={<Placeholder />}>
      <Study />
    </Suspense>
  );
}
