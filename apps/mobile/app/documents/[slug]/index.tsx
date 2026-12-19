import { useContentWidth } from "@/lib/responsive";
import { useState } from "react";
import { Alert, FlatList, Platform, Pressable, ScrollView, View } from "react-native";
import { cardGridColumns } from "@vedic-patro/ui";
import { Ionicons } from "@/components/icons/Ionicons";
import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
import { useDocumentDetail, useDocumentLibraryOptions, usePlayOnArrival, type DocumentChapterCard, type DocumentDetailPage } from "@vedic-patro/features/documents";
import { DocumentBackLink } from "@/components/documents/DocumentBackLink";
import { DocumentGroupHeading, DocumentJumpForm } from "@vedic-patro/ui/kit/jyotish";
import { DocumentReader } from "@/components/documents/DocumentReader";
import { PlaybackBar } from "@/components/documents/PlaybackBar";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { playFromPlaylist, useDocumentAudioSession } from "@/lib/documents/document-audio-session";
import { useThemeColors } from "@/lib/theme-context";
import { documentsClasses } from "@vedic-patro/design-tokens/classes/documents-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { reportNavScrollJS } from "@/lib/nav-compact";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { useHeaderHasBack } from "@/lib/header-back";
import { useLocale } from "@/lib/i18n";
import { useWidgetStylePick } from "@/components/account/SettingsPanel";
import { todayIn } from "@vedic-patro/domain/calendar/event-time";

/** iOS: puts this document on the Lock Screen's verse widget, a verse a day from its first, and says how to add it. */
function LockScreenVerse({ slug }: { slug: string }) {
  const { t } = useLocale();
  const colors = useThemeColors();
  const { style, pick } = useWidgetStylePick();
  if (Platform.OS !== "ios") return null;
  const on = style.lock === "verse" && style.verseDoc === slug;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={() => {
        if (!on) pick({ lock: "verse", verseDoc: slug, verseFrom: todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone) });
        Alert.alert(
          t("documents.lock_on"),
          [t("documents.lock_note"), t("ui.settings.help_lock_1"), t("ui.settings.help_lock_2"), t("ui.settings.help_lock_3")].join("\n\n"),
        );
      }}
      className={documentsClasses.lockVerse}
    >
      <Ionicons name={on ? "checkmark-circle" : "lock-closed-outline"} size={16} color={on ? colors.secondary : colors.mutedForeground} />
      <Text className="text-caption font-medium text-foreground">{on ? t("documents.lock_on") : t("documents.lock_show")}</Text>
    </Pressable>
  );
}

function DocHeader({ page, slug, onJumpChapter }: { page: DocumentDetailPage; slug: string; onJumpChapter?: (anchor: string) => void }) {
  const { header, copy } = page;
  const phoneBar = useHeaderHasBack();
  if (!header) return null;
  return (
    <View className="gap-2">
      {/* The app has back and title in its top bar (PageBackBar); the count stays here, on the right. */}
      {phoneBar ? (
        header.subtitle ? (
          <Text className={cn(documentsClasses.readerBarSide, "self-end")} numberOfLines={1}>
            {header.subtitle}
          </Text>
        ) : null
      ) : (
      <View className={documentsClasses.readerBar}>
        <View className={documentsClasses.readerBarSlot}>
          <DocumentBackLink href="/documents" label={copy.backToList} />
        </View>
        <Text className={documentsClasses.readerBarTitle} numberOfLines={1}>
          {header.title}
        </Text>
        <Text className={cn(documentsClasses.readerBarSlot, documentsClasses.readerBarSide)} numberOfLines={1}>
          {header.subtitle}
        </Text>
      </View>
      )}
      <LockScreenVerse slug={slug} />
      {onJumpChapter && page.chapterPills.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="grow-0"
          contentContainerClassName="gap-1.5 pb-1"
          accessibilityLabel={copy.chapterNav}
        >
          {page.chapterPills.map((pill) => (
            <Pressable
              key={pill.number}
              onPress={() => onJumpChapter(pill.anchor)}
              accessibilityRole="button"
              className={cn(documentsClasses.chapterPill, "active:opacity-70")}
            >
              <Text className={documentsClasses.chapterPillText}>{pill.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

/**
 * `fill` shares a row's width between cards. Only in a multi-column grid: in a single column
 * flex-1 (basis 0) inside the list's scroll content let a card shrink to its border, and the
 * chapter list drew as a stack of empty outlines.
 */
function ChapterRow({ slug, card, fill }: { slug: string; card: DocumentChapterCard; fill: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const title = card.title || card.heading;
  return (
    <Pressable
      onPress={() => router.push(`/documents/${slug}/${card.number}`)}
      accessibilityRole="button"
      className={cn(documentsClasses.sectionCard, "mb-0 active:opacity-80", fill && "flex-1")}
    >
      <View className={documentsClasses.sectionCardTop}>
        <Text className={cn(documentsClasses.sectionCardTitle, "min-w-0 flex-1")} numberOfLines={1}>
          {title}
        </Text>
        <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
      </View>
      {card.count ? <Text className={documentsClasses.sectionCardCount}>{card.count}</Text> : null}
    </Pressable>
  );
}

/** A document — the app's drawing of `useDocumentDetail` (@vedic-patro/features). */
export default function DocumentDetailScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const page = useDocumentDetail(slug);
  const library = useDocumentLibraryOptions();
  const windowWidth = useContentWidth();
  const { doc, copy } = page;
  const pathname = usePathname();
  // The shared player: it keeps playing after the reader leaves this page.
  const audio = useDocumentAudioSession({
    key: `${slug}:`,
    route: pathname,
    shlokas: page.shlokas,
    fullAudioUrl: page.fullAudioUrl,
    documentTitle: page.title,
    complete: true,
  });
  // A playlist row opened this page: play what it asked for once the verses are here.
  usePlayOnArrival(pathname, page.shlokas.length > 0, (verse) => playFromPlaylist(audio, page.shlokas, verse));
  const [jumpKey, setJumpKey] = useState<{ key: string; nonce: number } | null>(null);
  const [jumpLabel, setJumpLabel] = useState<{ label: string; nonce: number } | null>(null);
  const bar = <PageBackBar title={page.header?.title ?? page.title ?? ""} fallback="/documents" />;

  if (page.status === "loading") {
    return (
      <View className={cn("flex-1 bg-background", documentsClasses.frame)}>
        {bar}
        <DocumentBackLink href="/documents" label={copy.backToList} />
        <LoadingState />
      </View>
    );
  }
  if (page.status !== "ready" || !doc) {
    return (
      <View className={cn("flex-1 bg-background", documentsClasses.frame)}>
        {bar}
        <DocumentBackLink href="/documents" label={copy.backToList} />
        {page.status === "error" ? (
          <ErrorState message={copy.loadError} onRetry={page.retry} />
        ) : (
          <Text className={documentsClasses.notFound}>{copy.notFound}</Text>
        )}
      </View>
    );
  }

  // Paginated books (Gita, Ashtavakra): chapter cards, verses on their own screen.
  if (page.layout === "chapters") {
    // 2 across on a phone, 3 on iPad portrait, 4 in landscape (page padding is ~32px; content caps at max-w-page).
    const chapterCols = cardGridColumns(Math.min(windowWidth, 1400) - 32);
    return (
      <View className="flex-1 bg-background">
        {bar}
        <FlatList
          data={page.chapters}
          keyExtractor={(c) => String(c.number)}
          renderItem={({ item }) => <ChapterRow slug={doc.slug} card={item} fill={chapterCols > 1} />}
          // Folds the floating bar to its icons while reading down (lib/nav-compact.ts).
          onScroll={(e) => reportNavScrollJS(e.nativeEvent.contentOffset.y)}
          scrollEventThrottle={32}
          ListHeaderComponent={
            <View className="gap-2 pb-3">
              <DocHeader page={page} slug={doc.slug} />
              <DocumentJumpForm
                chapterNumbers={page.chapterNumbers}
                chapterPrefixes={page.chapterPrefixes}
                documents={library}
                currentSlug={doc.slug}
                onSelectDocument={(next) => router.push(`/documents/${next}`)}
                onJump={(chapter, verse) => {
                  router.push(
                    (verse
                      ? `/documents/${doc.slug}/${chapter}?verse=${encodeURIComponent(verse)}`
                      : `/documents/${doc.slug}/${chapter}`),
                  );
                  return true;
                }}
              />
            </View>
          }
          key={`cols-${chapterCols}`}
          numColumns={chapterCols}
          columnWrapperClassName={chapterCols > 1 ? "gap-3" : undefined}
          contentContainerClassName="mx-auto w-full max-w-page gap-3 px-2.5 pb-48 pt-3 sm:px-6 md:pt-4"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
        <PlaybackBar audio={audio} documentTitle={page.title} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      {bar}
      <DocumentReader
        rows={page.rows}
        audio={audio}
        documentTitle={page.title}
        scrollToKey={jumpKey}
        scrollToLabel={jumpLabel?.label}
        scrollNonce={jumpLabel?.nonce}
        header={
          <View className="gap-2 pb-3">
            <DocHeader page={page} slug={doc.slug} onJumpChapter={(anchor) => setJumpKey({ key: anchor, nonce: Date.now() })} />
            <DocumentJumpForm
              chapterNumbers={page.chapterNumbers}
              chapterPrefixes={page.chapterPrefixes}
              documents={library}
              currentSlug={doc.slug}
              onSelectDocument={(next) => router.push(`/documents/${next}`)}
              onJump={(chapter, verse) => {
                if (verse) {
                  const exists = page.shlokas.some((s) => s.verse_label.trim() === verse);
                  if (!exists) return false;
                  setJumpLabel({ label: verse, nonce: Date.now() });
                  return true;
                }
                if (chapter > 0) {
                  setJumpKey({ key: `chapter-${chapter}`, nonce: Date.now() });
                  return true;
                }
                return false;
              }}
            />
            {audio.full.available ? (
              <DocumentGroupHeading
                kind="chapter"
                heading={page.title}
                play={{
                  playing: audio.mode === "full" && audio.full.playing,
                  onPress: () => (audio.mode === "full" ? audio.toggleFull() : audio.startFull()),
                }}
              />
            ) : null}
          </View>
        }
      />
    </View>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
