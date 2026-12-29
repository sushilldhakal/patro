import { useRef, type ComponentRef } from "react";
import { useHeaderHasBack } from "@/lib/header-back";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { useLearnArticle } from "@vedic-patro/features/learn";
import { Ionicons } from "@/components/icons/Ionicons";
import { AppShell } from "@/components/AppShell";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { LearnArticleView } from "@/components/learn/LearnArticleView";
import { sphereScreenFor } from "@/components/learn/sphere/sphere-pages";
import { MERGED_BY_SLUG } from "@vedic-patro/domain/learn/merged-pages";
import { Text } from "@/components/ui/Text";
import { useThemeColors } from "@/lib/theme-context";
import { learnPageClasses } from "@vedic-patro/design-tokens/classes/learn-page-classes";
import { cn } from "@vedic-patro/design-tokens/cn";

function resolveSlug(raw: string | string[] | undefined): string | undefined {
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw)) return raw[0];
  return undefined;
}

/** Learn article — the app's drawing of `useLearnArticle` (@vedic-patro/features). */
export default function LearnArticleScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const params = useLocalSearchParams<{ slug: string | string[]; chapter?: string }>();
  const article = useLearnArticle(resolveSlug(params.slug));
  const { copy } = article;
  const headerHasBack = useHeaderHasBack();
  // A page taught beside a 3D scene scrolls its own lessons under the pinned scene, so the shell does not scroll.
  const slug = article.topic?.slug;
  const pinned = slug ? sphereScreenFor(slug, MERGED_BY_SLUG[slug]) !== null : false;

  if (article.redirect) {
    const { slug, anchor } = article.redirect;
    return <Redirect href={anchor ? `/learn/${slug}?chapter=${anchor}` : `/learn/${slug}`} />;
  }

  return (
    <AppShell scroll={!pinned} scrollRef={scrollRef} showHeader={false} title={copy.navTitle}>
      <PageBackBar title={copy.navTitle} subtitle={article.topic?.sectionLabel} fallback="/learn" />
      {/* Web's "← Learn" link above the article; the app has the top bar's back key instead. */}
      {headerHasBack ? null : (
        <Pressable
          onPress={() => router.push("/learn")}
          accessibilityRole="button"
          className={cn(learnPageClasses.backLink, "mb-8 flex-row self-start active:opacity-70")}
        >
          <Ionicons name="arrow-back" size={16} color={colors.foreground} />
          <Text className={cn(learnPageClasses.backLinkText, "text-foreground")}>{copy.backToHub}</Text>
        </Pressable>
      )}
      {article.topic ? (
        <LearnArticleView key={slug} article={article} scrollRef={scrollRef} initialChapter={params.chapter} />
      ) : (
        <View className={cn(learnPageClasses.notFound, "justify-center")}>
          <Text className="text-center text-sm text-foreground">{copy.notFound}</Text>
          <Pressable onPress={() => router.replace("/learn")} className={cn(learnPageClasses.inlineLink, "flex-row active:opacity-80")}>
            <Ionicons name="arrow-back" size={16} color={colors.secondary} />
            <Text className={learnPageClasses.inlineLinkText}>{copy.backHub}</Text>
          </Pressable>
        </View>
      )}
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
