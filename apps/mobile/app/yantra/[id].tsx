import { useMemo } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { yantraGuide } from "@vedic-patro/features/yantra";
import { YantraDrawing } from "@vedic-patro/ui/kit/yantra";
import { AppShell } from "@/components/AppShell";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";

/** A yantra's page: the finished yantra on top, its mantra, then how to draw it step by step. */
export default function YantraGuideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, digits } = useLocale();
  const guide = useMemo(() => yantraGuide(id ?? ""), [id]);
  const final = useMemo(() => guide?.frame("final"), [guide]);
  const frames = useMemo(() => guide?.steps.map((_, i) => guide.frame(i + 1)) ?? [], [guide]);
  const title = guide ? guide.yantra[lang] : t("nav.yantra");

  return (
    <AppShell title={title} showHeader={false}>
      <PageBackBar title={title} fallback="/yantra" />
      {guide && final ? (
        <View className="gap-6">
          <YantraDrawing frame={final} label={title} />

          <View className="gap-2 rounded-2xl border border-border bg-card p-4">
            <Text className="text-caption font-bold text-muted-foreground" style={nepaliTextStyle(13)}>
              {t("yantra.mantra")}
            </Text>
            <Text className="text-center text-body font-bold text-foreground" style={nepaliTextStyle(17)}>
              {guide.intro.mantra.ne}
            </Text>
            {lang === "en" ? <Text className="text-center text-caption italic text-muted-foreground">{guide.intro.mantra.en}</Text> : null}
            <Text className="text-caption text-muted-foreground" style={nepaliTextStyle(13)}>
              {guide.intro.mantraNote[lang]}
            </Text>
          </View>

          <View className="gap-1.5">
            {guide.intro.facts.map((fact, i) => (
              <Text key={i} className="text-body text-foreground" style={nepaliTextStyle(15)}>
                • {fact[lang]}
              </Text>
            ))}
          </View>

          {guide.table ? (
            <View className="gap-2">
              <Text className="text-body font-bold text-foreground" style={nepaliTextStyle(16)}>
                {guide.table.title[lang]}
              </Text>
              <View className="overflow-hidden rounded-2xl border border-border bg-card">
                <View className="flex-row bg-muted px-4 py-2">
                  <Text className="flex-1 text-caption font-bold text-muted-foreground">{t("yantra.triangle")}</Text>
                  <Text className="w-24 text-right text-caption font-bold text-muted-foreground">{t("yantra.traditional")}</Text>
                  <Text className="w-24 text-right text-caption font-bold text-muted-foreground">{t("yantra.exact")}</Text>
                </View>
                {guide.table.rows.map((row) => (
                  <View key={row.label.en} className="flex-row border-t border-border px-4 py-2">
                    <Text className="flex-1 text-body text-foreground" style={nepaliTextStyle(14)}>
                      {row.label[lang]}
                    </Text>
                    <Text className="w-24 text-right text-body text-foreground">{digits(row.traditional)}</Text>
                    <Text className="w-24 text-right text-body text-foreground">{digits(row.exact)}</Text>
                  </View>
                ))}
              </View>
              <Text className="text-caption text-muted-foreground" style={nepaliTextStyle(13)}>
                {guide.table.note[lang]}
              </Text>
            </View>
          ) : null}

          {guide.puja ? (
            <View className="gap-6">
              <View className="gap-2">
                <Text className="text-body font-bold text-foreground" style={nepaliTextStyle(18)}>
                  {t("yantra.meaning")}
                </Text>
                {guide.puja.meaning.map((m, i) => (
                  <Text key={i} className="text-body text-foreground" style={nepaliTextStyle(15)}>
                    {m[lang]}
                  </Text>
                ))}
              </View>

              <View className="gap-2">
                <Text className="text-body font-bold text-foreground" style={nepaliTextStyle(18)}>
                  {t("yantra.how_to_worship")}
                </Text>
                {guide.puja.steps.map((s, i) => (
                  <Text key={i} className="text-body text-foreground" style={nepaliTextStyle(15)}>
                    {digits(i + 1)}. {s[lang]}
                  </Text>
                ))}
              </View>

              {guide.puja.rounds.length ? (
                <Text className="text-body font-bold text-foreground" style={nepaliTextStyle(18)}>
                  {t("yantra.puja_mantras")}
                </Text>
              ) : null}
              {guide.puja.rounds.map((round, r) => (
                <View key={r} className="gap-2 rounded-2xl border border-border bg-card p-4">
                  <Text className="text-body font-bold text-foreground" style={nepaliTextStyle(16)}>
                    {round.title[lang]}
                  </Text>
                  <Text className="text-caption text-muted-foreground" style={nepaliTextStyle(13)}>
                    {round.place[lang]}
                  </Text>
                  {round.note ? (
                    <Text className="text-caption text-muted-foreground" style={nepaliTextStyle(13)}>
                      {round.note[lang]}
                    </Text>
                  ) : null}
                  {round.items.map((item, i) => (
                    <View key={i} className="flex-row gap-3 border-t border-border pt-1">
                      <Text className="w-8 text-right text-body font-bold text-primary" style={nepaliTextStyle(15)}>
                        {item.n !== undefined ? digits(item.n) : "•"}
                      </Text>
                      <Text className="flex-1 text-body text-foreground" style={nepaliTextStyle(15)}>
                        {item.mantra}
                        {item.where ? <Text className="text-caption text-muted-foreground"> · {item.where[lang]}</Text> : null}
                      </Text>
                    </View>
                  ))}
                  {round.pushpanjali ? (
                    <View className="border-l-2 border-primary/40 pl-3">
                      <Text className="text-body text-foreground" style={nepaliTextStyle(14)}>
                        <Text className="font-semibold">{t("yantra.pushpanjali")}:</Text> {round.pushpanjali}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ))}

            </View>
          ) : null}

          <Text className="text-body font-bold text-foreground" style={nepaliTextStyle(18)}>
            {t("yantra.how_to_draw")}
          </Text>
          {guide.steps.map((step, i) => (
            <View key={i} className="gap-3 rounded-2xl border border-border bg-card p-4">
              <Text className="text-caption font-bold text-primary" style={nepaliTextStyle(13)}>
                {t("yantra.step", { n: digits(i + 1) })}
              </Text>
              <Text className="text-body font-bold text-foreground" style={nepaliTextStyle(16)}>
                {step.title[lang]}
              </Text>
              <YantraDrawing frame={frames[i]!} label={step.title[lang]} />
              <Text className="text-body text-foreground" style={nepaliTextStyle(15)}>
                {step.body[lang]}
              </Text>
              {step.geometry ? (
                <View className="border-l-2 border-primary/40 pl-3">
                  <Text className="text-caption text-muted-foreground" style={nepaliTextStyle(13)}>
                    {step.geometry[lang]}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
