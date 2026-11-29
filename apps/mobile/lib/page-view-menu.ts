import type { IconNode } from "@vedic-patro/ui/contract";
import type { NavIconName } from "@vedic-patro/icons";
import { useEffect, useRef } from "react";
import { useChromeScope, useChromeValue, useOwnsChrome, type ChromeScope } from "@/lib/chrome-scope";

/** One choice in the header's view menu: the same shape as a page's header tab. */
export type PageViewOption = {
  key: string;
  label: string;
  active: boolean;
  onPress: () => void;
  /** Drawn before the label in the view menu (the home calendar's views). */
  icon?: IconNode;
  /** A nav icon by name, for a group drawn as the header's tab bar. */
  navIcon?: NavIconName;
  /** Ionicons name, for a group drawn as the header's tab bar. */
  ionicon?: string;
};

/** A group of choices; a titled group (e.g. the profiles) gets its own heading in the menu. */
export type PageViewSection = {
  key: string;
  title?: string;
  options: PageViewOption[];
  /** "tabs": a full-width tab bar under the header that stays pinned (rashifal's दैनिक…वार्षिक). */
  placement?: "tabs";
};

/** Every contributor's groups of one page (the page and, say, its profile list), merged in `order`. */
function publish(scope: ChromeScope) {
  const all = [...scope.views.values()].sort((a, b) => a.order - b.order).flatMap((e) => e.sections);
  scope.mergedViews = all.length > 0 ? all : null;
  scope.emit();
}

/** What the menu shows; a change in any of it is worth a redraw of the header. */
function signature(sections: PageViewSection[]): string {
  return sections
    .map((s) => `${s.key}|${s.placement ?? ""}|${s.title ?? ""}|${s.options.map((o) => `${o.key}:${o.label}:${o.active ? 1 : 0}`).join(",")}`)
    .join(";");
}

/**
 * A page hands its view choices (the tabs it used to draw: वि.सं. | पञ्चाङ्ग, अहोरात्र | दिन-रात,
 * पूरै | कृष्ण | शुक्ल, a profile list…) to the header's view menu instead of drawing them. Only the
 * focused screen's choices are shown; a screen without any leaves the menu icon out. Several parts of
 * one page may each add groups; `order` puts them in sequence (lower first).
 */
export function usePageViewMenu(sections: PageViewSection[] | null, order = 0) {
  const scope = useChromeScope();
  const focused = useOwnsChrome();
  const owner = useRef({}).current;
  const latest = useRef(sections);
  latest.current = sections;
  const sig = sections ? signature(sections) : "";

  useEffect(() => {
    const list = latest.current?.filter((s) => s.options.length > 0) ?? [];
    if (!focused || list.length === 0) {
      if (scope.views.delete(owner)) publish(scope);
      return;
    }
    // The page's handlers change every render: each choice calls the newest one.
    const wired = list.map((section) => ({
      ...section,
      options: section.options.map((option) => ({
        ...option,
        onPress: () =>
          latest.current?.find((s) => s.key === section.key)?.options.find((o) => o.key === option.key)?.onPress(),
      })),
    }));
    scope.views.set(owner, { order, sections: wired });
    publish(scope);
  }, [focused, sig, owner, order, scope]);

  useEffect(
    () => () => {
      if (scope.views.delete(owner)) publish(scope);
    },
    [owner, scope],
  );
}

/** The focused page's view choices, or null when it has none (the header then hides the icon). */
export function usePageViewSections(): PageViewSection[] | null {
  return useChromeValue((scope) => scope.mergedViews);
}
