import { Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useDocumentsPage } from "@vedic-patro/features/documents";
import { isDocumentCategoryId } from "@vedic-patro/domain/learn/document-categories";
import { cn } from "@vedic-patro/design-tokens/cn";
import { documentsClasses } from "@vedic-patro/design-tokens/classes/documents-classes";
import { useThemeColors } from "@/lib/theme-context";
import { AppNavIcon } from "@/components/icons/AppNavIcon";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppShell } from "@/components/AppShell";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { useHeaderHasBack } from "@/lib/header-back";
import { DocumentCard } from "@vedic-patro/ui/kit/jyotish";
import { Grid } from "@vedic-patro/ui";
import { Text } from "@/components/ui/Text";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { usePageViewMenu } from "@/lib/page-view-menu";
import { DocumentListRows } from "@/components/documents/DocumentListRow";

/** Documents library — the app's drawing of `useDocumentsPage` (@vedic-patro/features). */
export default function DocumentsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const params = useLocalSearchParams<{ category?: string; view?: string }>();
  const active = typeof params.category === "string" && isDocumentCategoryId(params.category) ? params.category : "all";
  const view = params.view === "list" ? "list" : "grid";
  const page = useDocumentsPage(active);
  const phoneBar = useHeaderHasBack();
  const select = (id: string, nextView: string = view) =>
    router.setParams({
      category: id === "all" ? undefined : id,
      view: nextView === "list" ? "list" : undefined,
    });

  const openDoc = (slug: string) => router.push(`/documents/${slug}`);

  // कार्ड | सूची in the header's view menu, once there is a library to show.
  usePageViewMenu(
    page.status !== "loading" && page.documents.length > 0
      ? [
          {
            key: "view",
            options: (["grid", "list"] as const).map((mode) => ({
              key: mode,
              label: mode === "grid" ? page.copy.viewGrid : page.copy.viewList,
              active: view === mode,
              onPress: () => select(active, mode),
            })),
          },
        ]
      : null,
  );

  return (
    <AppShell title={page.copy.title} showHeader={false}>
      <PageBackBar title={page.copy.title} fallback="/" />
      <View className="gap-8">
        {/* The app has the title in its top bar; only the line under it stays in the page. */}
        {phoneBar ? (
          <Text className="text-body text-muted-foreground">{page.copy.subtitle}</Text>
        ) : (
          <PageHeader
            icon={<AppNavIcon name="book-open" size={24} color={colors.secondary} />}
            title={page.copy.title}
            subtitle={page.copy.subtitle}
          />
        )}
        {page.status === "loading" ? (
          <LoadingState />
        ) : page.status === "error" ? (
          <ErrorState message={page.copy.loadError} onRetry={page.retry} />
        ) : page.documents.length === 0 ? (
          <Text className={documentsClasses.mutedText}>{page.copy.empty}</Text>
        ) : (
          <>
            <View className="gap-3">
              <View className={documentsClasses.tabsBar} accessibilityRole="tablist" accessibilityLabel={page.copy.tabsLabel}>
                {page.tabs.map((tab) => (
                  <Pressable
                    key={tab.id}
                    onPress={() => select(tab.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: tab.active }}
                    className={cn(
                      documentsClasses.tab,
                      "flex-row items-center border",
                      tab.active ? cn(documentsClasses.tabSelected, "border-border/60") : "border-transparent shadow-none",
                    )}
                  >
                    <Text className={cn(documentsClasses.tabLabel, tab.active ? documentsClasses.tabLabelSelected : documentsClasses.tabLabelIdle)}>
                      {tab.label}
                    </Text>
                    {"countLabel" in tab ? <Text className={documentsClasses.tabCount}>{tab.countLabel}</Text> : null}
                  </Pressable>
                ))}
              </View>
            </View>

            {view === "list" || !page.isHub ? (
              <View className="gap-10">
                {page.sections.map((section) => (
                  <View key={section.group.id} className="gap-3">
                    <View className={documentsClasses.sectionHeader}>
                      <Text className={cn(documentsClasses.sectionTitle, "min-w-0 flex-1")}>
                        <Text className={cn(documentsClasses.sectionTitle, documentsClasses.sectionIndex)}>{section.indexLabel}. </Text>
                        {section.title}
                      </Text>
                      <Text className={documentsClasses.sectionCount}>{section.countLabel}</Text>
                    </View>
                    {view === "list" ? (
                      <DocumentListRows documents={section.documents} onOpen={(doc) => openDoc(doc.slug)} />
                    ) : (
                      <Grid cols={4} cards gap={12}>
                        {section.documents.map((doc) => (
                          <DocumentCard key={doc.slug} doc={doc} onPress={() => openDoc(doc.slug)} />
                        ))}
                      </Grid>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <View className="gap-4">
                <View>
                  <Text className={documentsClasses.sectionTitle}>{page.copy.hubTitle}</Text>
                  <Text className={documentsClasses.mutedText}>{page.copy.hubSubtitle}</Text>
                </View>
                <Grid cols={4} cards gap={12}>
                {page.sections.map((section) => (
                  <Pressable
                    key={section.group.id}
                    onPress={() => select(section.group.id)}
                    className={cn(documentsClasses.hubCard, "grow border border-border")}
                  >
                    <View className={documentsClasses.hubCardTop} style={{ flexDirection: "row", alignItems: "center" }}>
                      <View className={documentsClasses.hubEmojiBox}>
                        <Text className={documentsClasses.hubEmojiGlyph} accessible={false}>
                          {section.group.emoji}
                        </Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text className={documentsClasses.hubTitle}>{section.name}</Text>
                        <Text className={documentsClasses.hubCount}>{page.copy.docsInCategory(section.count)}</Text>
                      </View>
                    </View>
                    {section.blurb ? <Text className={documentsClasses.hubBlurb}>{section.blurb}</Text> : null}
                    <View className={documentsClasses.hubPreview}>
                      {section.preview.map((title) => (
                        <View key={title} className={documentsClasses.hubPreviewItem} style={{ flexDirection: "row", alignItems: "center" }}>
                          <View className={documentsClasses.hubPreviewDot} />
                          <Text className="min-w-0 flex-1 text-sm text-foreground/85" numberOfLines={1}>
                            {title}
                          </Text>
                        </View>
                      ))}
                      {section.moreLabel ? <Text className={documentsClasses.hubMore}>{section.moreLabel}</Text> : null}
                    </View>
                  </Pressable>
                ))}
                </Grid>
              </View>
            )}
          </>
        )}
      </View>
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
