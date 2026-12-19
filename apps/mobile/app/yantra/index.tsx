import { useMemo } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { YANTRA_LIST, yantraGuide } from "@vedic-patro/features/yantra";
import { YantraDrawing } from "@vedic-patro/ui/kit/yantra";
import { AppShell } from "@/components/AppShell";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";

/** यन्त्र — one card per deity group (Lakshmi, Shiva, Vishnu …), each with the figure of its first yantra. */
export default function YantraScreen() {
  const { t, lang, digits } = useLocale();
  const title = t("nav.yantra");
  const router = useRouter();
  const covers = useMemo(() => YANTRA_LIST.map((g) => yantraGuide(g.yantras[0]!.id)!.frame("final")), []);

  return (
    <AppShell title={title} showHeader={false}>
      <PageBackBar title={title} fallback="/hub/tools" />
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {YANTRA_LIST.map((group, i) => (
          <Pressable
            key={group.id}
            onPress={() => router.push(`/yantra/group/${group.id}`)}
            accessibilityRole="link"
            className="w-[48%] gap-2 rounded-2xl border border-border bg-card p-2"
          >
            <YantraDrawing frame={covers[i]!} label={group[lang]} />
            <Text className="px-1 text-body font-bold text-foreground" style={nepaliTextStyle(15)}>
              {group[lang]}
            </Text>
            <Text className="px-1 pb-1 text-caption text-muted-foreground" style={nepaliTextStyle(13)}>
              {t("yantra.count", { n: digits(group.yantras.length) })}
            </Text>
          </Pressable>
        ))}
      </View>
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
