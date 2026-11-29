import { View } from "react-native";
import { BackButton } from "@/components/navigation/BackButton";
import { BarTitle } from "@/components/navigation/BarTitle";
import { TopBarSlot } from "@/components/navigation/TopBarSlot";
import { useHeaderHasBack } from "@/lib/header-back";
import { IS_IPHONE_DUO } from "@/lib/iphone-duo";

/**
 * The app's page bar (iPhone, iPad, iPhone Duo, Android): back key on the left, the page's title (and a
 * second line, e.g. "Mandala 1") in the middle, the bar's search key on the right. It stays put while the
 * page scrolls (on a page with tabs it leaves and only the tabs stay). The website draws nothing here and keeps the page's own "← back" link (useHeaderHasBack).
 */
export function PageBackBar({ title, subtitle, fallback, withPlace }: { title: string; subtitle?: string | null; fallback: string; withPlace?: boolean }) {
  if (!useHeaderHasBack()) return null;
  return (
    <TopBarSlot pinned title={{ title, subtitle, place: withPlace }}>
      <View className="flex-1 flex-row items-center">
        <BackButton fallback={fallback} />
        {/* AppHeader draws the title; the Duo's native bar has only this slot. */}
        {IS_IPHONE_DUO ? <BarTitle title={title} subtitle={subtitle} /> : null}
      </View>
    </TopBarSlot>
  );
}
