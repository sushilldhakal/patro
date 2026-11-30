import type { ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import type { FamilyTab, FamilyTreeProps } from "../contract";
import { FamilyTreeView } from "../FamilyTreeView";
import { FamilyCanvas } from "./FamilyCanvas";
import { RangeSlider } from "./RangeSlider";

function Scroll({ children }: { children: ReactNode }) {
  return <div className="min-h-0 flex-1 overflow-auto pb-6">{children}</div>;
}

function Tabs({ tabs }: { tabs: FamilyTab[] }) {
  return (
    <div role="tablist" className="flex rounded-full border border-border bg-card p-1">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={t.active}
          onClick={t.onPress}
          className={cn("min-h-11 flex-1 rounded-full px-2 text-sm font-semibold", t.active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted")}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** A picture filling its box. */
export function FamilyPicture({ uri, label }: { uri: string; label: string }) {
  return <img src={uri} alt={label} className="size-full object-cover" loading="lazy" draggable={false} />;
}

export function FamilyTree(props: FamilyTreeProps) {
  return <FamilyTreeView {...props} Tabs={props.Tabs ?? Tabs} Canvas={FamilyCanvas} Scroll={Scroll} RangeSlider={RangeSlider} />;
}
