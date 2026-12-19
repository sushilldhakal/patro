import { useMemo } from "react";
import { Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { yantraGroup, yantraGuide } from "@vedic-patro/features/yantra";
import { YantraDrawing } from "@vedic-patro/ui/kit/yantra";
import { AppShell } from "@/components/AppShell";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";

/** One deity group: every yantra in it with its figure and name, each opening its own page. */
export default function YantraGroupScreen() {
  const { group: id } = useLocalSearchParams<{ group: string }>();
  const { t, lang } = useLocale();
  const router = useRouter();
  const group = useMemo(() => yantraGroup(id ?? ""), [id]);
  const frames = useMemo(() => group?.yantras.map((y) => yantraGuide(y.id)!.frame("final")) ?? [], [group]);
  const title = group ? group[lang] : t("nav.yantra");

  return (
    <AppShell title={title} showHeader={false}>
      <PageBackBar title={title} fallback="/yantra" />
      {group?.noteNe ? (
        <Text className="mb-3 text-caption text-muted-foreground" style={nepaliTextStyle(13)}>
          {lang === "en" ? group.noteEn : group.noteNe}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {group?.yantras.map((yantra, i) => (
          <Pressable
            key={yantra.id}
            onPress={() => router.push(`/yantra/${yantra.id}`)}
            accessibilityRole="link"
            className="w-[48%] gap-2 rounded-2xl border border-border bg-card p-2"
          >
            <YantraDrawing frame={frames[i]!} label={yantra[lang]} />
            <Text className="px-1 pb-1 text-body font-bold text-foreground" style={nepaliTextStyle(14)}>
              {yantra[lang]}
            </Text>
          </Pressable>
        ))}
      </View>
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
