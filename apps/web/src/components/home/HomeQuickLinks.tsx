import { Link, type LinkProps } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { homeClasses } from "@vedic-patro/design-tokens/classes/home-classes";

const QUICK_LINK_ICON_SIZE = 28;
const QUICK_LINK_ICON_STROKE = 1.75;
/** Phone: content-sized row chips. md+: the original square tiles. */
const quickLinkCardClass = cn(
  homeClasses.quickChip,
  "group flex w-auto shrink-0 text-left no-underline transition-[border-color,background-color,transform] duration-200 hover:border-secondary/35 hover:bg-tab-hover active:scale-[0.98] md:aspect-square md:w-[calc((100%-3rem)/5)] md:max-w-[8rem] md:flex-col md:items-center md:justify-center md:gap-3 md:rounded-2xl md:px-2.5 md:py-3.5 md:text-center md:shadow-none lg:max-w-none lg:w-[calc((100%-5.25rem)/8)]",
);

/** Flat drawer tile — 3 per row under 540px, 4 per row above. */
export const quickLinkIconClass = "shrink-0 text-danger dark:text-danger";

export function QuickLinkCard({
  label,
  description,
  icon: Icon,
  iconNode,
  ...linkProps
}: {
  label: string;
  description?: string;
  icon?: LucideIcon;
  iconNode?: ReactNode;
} & Omit<LinkProps, "className" | "children">) {
  return (
    <Link {...linkProps} className={quickLinkCardClass}>
      <span className="inline-flex shrink-0 items-center justify-center max-md:[&_svg]:size-5">
        {iconNode ??
          (Icon ? (
            <Icon
              size={QUICK_LINK_ICON_SIZE}
              strokeWidth={QUICK_LINK_ICON_STROKE}
              className={quickLinkIconClass}
              aria-hidden
            />
          ) : null)}
      </span>
      <span className={cn(homeClasses.quickLabel, "min-w-0 px-0.5 line-clamp-1 md:line-clamp-2 md:w-full")}>
        {label}
      </span>
      {description ? (
        <span className="hidden w-full min-w-0 text-xs leading-snug text-muted-foreground line-clamp-2 md:block">
          {description}
        </span>
      ) : null}
    </Link>
  );
}
