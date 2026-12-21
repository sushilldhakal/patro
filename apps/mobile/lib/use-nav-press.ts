import { useCallback } from "react";
import { usePathname, useRouter } from "expo-router";
import { normalizeMobilePathname } from "@/lib/mobile-nav";
import { HUB_BAR } from "@/lib/nav-hubs";
import { scrollPageToTop } from "@/lib/page-scroll";
import { appPath } from "@/lib/routes";

const isTabPath = (path: string) => HUB_BAR.some((item) => item.href === path);

/**
 * What a top-level nav button (floating nav, sidebar) does when pressed:
 * - already on that page → scroll it to the top, no navigation;
 * - a tab, from a page pushed over the tabs → pop back to it (the native pop animation);
 * - anything else → open it (a tab from a tab just switches).
 */
export function useNavPress() {
  const router = useRouter();
  const pathname = normalizeMobilePathname(usePathname());
  return useCallback(
    (href: string) => {
      const here = pathname === "/index" ? "/" : pathname;
      if (here === href) scrollPageToTop(true);
      else if (isTabPath(href) && !isTabPath(here)) router.dismissTo(appPath(href));
      else router.push(appPath(href));
    },
    [pathname, router],
  );
}
