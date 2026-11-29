import { NativeTabs } from "expo-router/native-tabs";
import { DuoToolbar, TAB_SF } from "@/components/navigation/DuoToolbar";
import { FloatingNavBar } from "@/components/FloatingNavBar";
import { ALL_TABS, planRail, useDuoRail } from "@/lib/duo-rail";
import { useLocale } from "@/lib/i18n";
import { HUB_BAR } from "@/lib/nav-hubs";

/**
 * iPhone Duo only. iOS 27.1 moves the bars it owns (the tab bar and the native header's toolbar)
 * into a vertical rail beside the app, on the side the app sits on, and back to horizontal bars in
 * portrait (Expo's iPhone Duo guide). So the tabs are the system tab bar and the header actions are
 * native toolbar items, icons only. When the rail is short, the least used tabs are left out of it.
 * Every other device keeps the floating bar and the JS header.
 */
export function DuoNativeTabs() {
  const { t } = useLocale();
  const { slots, folded, horizontal } = useDuoRail();
  const plan = planRail(slots, folded);
  return (
    <>
      <DuoToolbar tabsInBar />
      <NativeTabs hidden={horizontal}>
        {HUB_BAR.map((item, i) => (
          <NativeTabs.Trigger key={ALL_TABS[i]} name={ALL_TABS[i]!} hidden={!plan.tabs.has(ALL_TABS[i]!)}>
            <NativeTabs.Trigger.Icon sf={TAB_SF[i]!} />
            <NativeTabs.Trigger.Label>{t(item.tabKey)}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
      {/* Portrait: the system tab bar is hidden and the app's own bottom bar (the same as every phone's)
          takes its place. Landscape and folded keep the system tabs in the rail. */}
      <FloatingNavBar duoPortrait />
    </>
  );
}
