/**
 * The pinned 3D column of a Learn page. On phones and small tablets it sits on
 * top of the text and takes half the screen, so it carries a × that folds it
 * into one round icon (pinned in the same place) and that icon brings it back.
 * From `lg` up it is a side column beside the text and is always shown.
 */
import type { ReactNode, Ref } from "react";
import { Orbit, X } from "lucide-react";
import { useTranslation } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { minWidthQuery } from "@vedic-patro/design-tokens";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { setLearnStageHidden, useLearnStageHidden } from "@vedic-patro/ui/sphere3d/sim/stage-visibility";
import { useMediaQuery } from "@/hooks/use-media-query";

export function LearnStage({ ref, children }: { ref?: Ref<HTMLDivElement>; children: ReactNode }) {
  const { t } = useTranslation();
  const wide = useMediaQuery(minWidthQuery("lg"));
  const folded = useLearnStageHidden() && !wide;

  if (folded) {
    return (
      <div ref={ref} className={S.stageFolded}>
        <button type="button" onClick={() => setLearnStageHidden(false)} className={S.stageToggle} aria-label={t("learn_page.show_animation")} title={t("learn_page.show_animation")}>
          <Orbit className="size-5" />
        </button>
      </div>
    );
  }
  return (
    <div ref={ref} className={cn(S.stageCol, S.stageOpen)}>
      {children}
      <button type="button" onClick={() => setLearnStageHidden(true)} className={cn(S.stageToggle, S.stageClose)} aria-label={t("learn_page.hide_animation")} title={t("learn_page.hide_animation")}>
        <X className="size-4" />
      </button>
    </div>
  );
}
