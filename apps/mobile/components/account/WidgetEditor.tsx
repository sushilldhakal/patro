import { useEffect, useState, type ReactNode } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { shiftDate, todayIn } from "@vedic-patro/domain/calendar/event-time";
import { bsFromCivilIso, bsToCivilIso } from "@vedic-patro/domain/calendar/bs-calendar";
import { IosMonthGrid } from "@vedic-patro/ui/kit/events";
import { TitleField } from "@/components/events/SheetParts";
import { countFor } from "@/lib/widgets/countdown";
import { useDocumentLibraryOptions } from "@vedic-patro/features/documents";
import { documentsClasses } from "@vedic-patro/design-tokens/classes/documents-classes";
import { Ionicons } from "@/components/icons/Ionicons";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { cn } from "@vedic-patro/design-tokens/cn";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { useWidgetStylePick } from "@/components/account/SettingsPanel";
import { boxOf, FACE_SIZES, LARGE, WALL, WidgetFace, type FaceKind, type FaceSize, type HomeSize } from "@/components/account/WidgetFaces";
import { contentOf } from "@/components/account/WidgetStudio";
import { Scaled } from "@/components/account/WidgetPreviews";
import { Chip } from "@/components/reminders/AddReminderForm";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { refreshWidgets } from "@/lib/notifications/sync";
import { SHOW_KEY, shapeFor, WIDGET_SHOW } from "@/lib/widgets/widget-content";
import type { WidgetStyle } from "@/lib/widgets/widget-style";
import { useTodayPreview } from "@/lib/widgets/today-widget";
import { useDailyVerse, VERSE_TEXTS } from "@/lib/widgets/daily-verse";
import { BACKDROPS, HOME_STYLES, LOCK_STYLES, PAPERS, PLAIN_LOOK } from "@/widgets/today-widget-props";

// The stage keeps the large widget's height, so the page does not jump between sizes.
const STAGE = { height: LARGE + 32 }; // design-ok: a large widget and its margin
const LOOK_SCALE = 0.5; // design-ok: the looks are drawn at half size
const LOCK_LOOK = { w: 264, h: 150, inline: 96 }; // design-ok: a strip of Lock Screen
const CLS = {
  stage: "w-full items-center justify-center overflow-hidden rounded-3xl",
} as const;

/** A titled block of the editor. */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text className="text-lg text-foreground" style={nepaliTextStyle(17)}>
        {title}
      </Text>
      {children}
    </View>
  );
}

/**
 * Widget Studio → a widget: the widget drawn big at the picked size, what it shows (chips) and its look (cards), all
 * as a draft until Save design, which sets every size of that widget and sends it to the Home and Lock Screens.
 */
export function WidgetEditor({ kind, size }: { kind: FaceKind; size: FaceSize }) {
  const { t, lang } = useLocale();
  const router = useRouter();
  const colors = useThemeColors();
  const { style: saved, pick } = useWidgetStylePick();
  const today = useTodayPreview();
  useEffect(() => {
    if (!today) void refreshWidgets(lang === "en" ? "en" : "ne", { preview: true }).catch(() => {});
  }, [today, lang]);
  const sizes: readonly FaceSize[] = FACE_SIZES[kind];
  const [at, setAt] = useState<FaceSize>(sizes.includes(size) ? size : sizes[0]!);
  const [draft, setDraft] = useState<Partial<WidgetStyle>>({});
  const [stageW, setStageW] = useState(0);
  const style = { ...saved, ...draft };
  const content = contentOf(kind);
  // The verse style: today's verse of the picked document (in the draft), drawn in the preview.
  const day = todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const lockLike = kind === "lock" || kind === "verse";
  const versePick = kind === "verse" || (kind === "lock" && style.lock === "verse") || (kind === "today" && style.home === "verse");
  const verse = useDailyVerse(versePick ? (style.verseDoc ?? "bhagavad-gita") : null, style.verseFrom || day, day, style.verseText, lang === "en" ? "en" : "ne");
  const p = today ? { ...shapeFor(content, { ...today, count: countFor(day, style, lang === "en" ? "en" : "ne"), empty: t("widgets.countdown_empty") }, style), verse: verse ?? undefined } : null;
  const shows: readonly string[] = WIDGET_SHOW[content];
  const showKey = SHOW_KEY[content];
  const shown: readonly string[] = style[showKey];
  const toggle = (id: string) => setDraft({ ...draft, [showKey]: shown.includes(id) ? shown.filter((x) => x !== id) : [...shown, id] });
  const look = style.looks[content] ?? PLAIN_LOOK;
  const setLook = (next: Partial<typeof look>) => setDraft({ ...draft, looks: { ...style.looks, [content]: { ...look, ...next } } });
  const face = (s: FaceSize, home = style.home, lock = style.lock) => <WidgetFace kind={kind} size={s} p={p} home={home} lock={lock} look={look} />;
  // The Home Screen widgets at their real size, a large one a little smaller where the screen is narrow.
  const fit = (s: HomeSize) => Math.min(1, (stageW - 16) / boxOf(s).w);
  const save = () => {
    if (Object.keys(draft).length) pick(draft);
    router.back();
  };
  const looks =
    kind === "today"
      ? HOME_STYLES.map((id) => ({ id, label: t(`ui.settings.widgets_home_${id}`), on: style.home === id, pick: () => setDraft({ ...draft, home: id, ...(id === "verse" && !style.verseDoc ? { verseDoc: "bhagavad-gita", verseFrom: day } : {}) }), face: face("small", id) }))
      : kind === "lock"
        ? LOCK_STYLES.map((id) => ({ id, label: t(`ui.settings.widgets_lock_${id}`), on: style.lock === id, pick: () => setDraft({ ...draft, lock: id, ...(id === "verse" && !style.verseDoc ? { verseDoc: "bhagavad-gita", verseFrom: day } : {}) }), face: face(at, style.home, id) }))
        : [];
  return (
    <View className={cn("w-full gap-6 pb-8", accountClasses.column)}>
      <View className={CLS.stage} style={STAGE} onLayout={(e) => setStageW(e.nativeEvent.layout.width)}>
        <LinearGradient colors={[...WALL]} style={StyleSheet.absoluteFill} />
        {stageW === 0 ? null : lockLike ? (
          face(at)
        ) : (
          <Scaled {...boxOf(at as HomeSize)} s={fit(at as HomeSize)}>
            {face(at)}
          </Scaled>
        )}
      </View>
      <Block title={t("ui.settings.editor_size")}>
        <Segmented value={at} options={sizes.map((id) => ({ id, label: t(`ui.settings.size_${id}`) }))} onChange={setAt} />
        <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
          {t("ui.settings.editor_size_note")}
        </Text>
      </Block>
      {kind === "countdown" ? <CountdownPick day={day} title={style.countTitle} date={style.countDate} onChange={(next) => setDraft({ ...draft, ...next })} /> : null}
      {lockLike ? null : (
        <Block title={t("ui.settings.editor_content")}>
          <View className="flex-row flex-wrap gap-2">
            {shows.map((id) => (
              <Chip key={id} label={t(`ui.settings.show_${id}`)} active={shown.includes(id)} onPress={() => toggle(id)} />
            ))}
          </View>
        </Block>
      )}
      {lockLike ? null : (
        <Block title={t("ui.settings.editor_paper")}>
          <Segmented value={look.paper} options={PAPERS.map((id) => ({ id, label: t(`ui.settings.paper_${id}`) }))} onChange={(paper) => setLook({ paper })} />
          {/* Android's launcher draws its own widget frame: only iOS takes the wallpaper or glass behind. */}
          {Platform.OS === "ios" ? (
            <Segmented value={look.backdrop} options={BACKDROPS.map((id) => ({ id, label: t(`ui.settings.backdrop_${id}`) }))} onChange={(backdrop) => setLook({ backdrop })} />
          ) : null}
        </Block>
      )}
      {looks.length ? (
        <Block title={t("ui.settings.editor_look")}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4" contentContainerClassName="items-start gap-3 px-4">
            {looks.map((l) => (
              <Pressable key={l.id} onPress={l.pick} accessibilityRole="radio" accessibilityState={{ selected: l.on }} accessibilityLabel={l.label} className="items-center gap-2">
                <View className="rounded-3xl p-1" style={{ borderWidth: 2, borderColor: l.on ? colors.secondary : "transparent" }}>
                  {lockLike ? (
                    <Scaled w={LOCK_LOOK.w} h={at === "inline" ? LOCK_LOOK.inline : LOCK_LOOK.h} s={LOOK_SCALE}>
                      {l.face}
                    </Scaled>
                  ) : (
                    <Scaled {...boxOf("small")} s={LOOK_SCALE}>
                      {l.face}
                    </Scaled>
                  )}
                </View>
                <Text className={cn("text-sm", l.on ? "text-foreground" : "text-muted-foreground")} style={nepaliTextStyle(14)}>
                  {l.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </Block>
      ) : null}
      {versePick ? (
        <Block title={t("ui.settings.verse_source")}>
          <DocumentSelect slug={style.verseDoc} onPick={(slug) => setDraft({ ...draft, verseDoc: slug, verseFrom: day })} />
          <Segmented value={style.verseText} options={VERSE_TEXTS.map((id) => ({ id, label: t(`ui.settings.verse_text_${id}`) }))} onChange={(verseText) => setDraft({ ...draft, verseText })} />
          <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
            {t("ui.settings.verse_note")}
          </Text>
        </Block>
      ) : null}
      <Button label={t("ui.settings.editor_save")} size="lg" onPress={save} />
    </View>
  );
}

/** The Countdown widget's title and day: the next festival (the widget finds it), or a day picked on the BS month. */
function CountdownPick({ day, title, date, onChange }: { day: string; title: string; date: string; onChange: (next: { countTitle?: string; countDate?: string }) => void }) {
  const { t } = useLocale();
  const bs = bsFromCivilIso(date || day);
  const years = Array.from({ length: 6 }, (_, i) => bsFromCivilIso(day).year + i);
  return (
    <>
      <Block title={t("ui.settings.countdown_title")}>
        <TitleField value={title} onChange={(countTitle) => onChange({ countTitle })} placeholder={t("ui.settings.countdown_title_hint")} maxLength={40} />
      </Block>
      <Block title={t("ui.settings.countdown_day")}>
        <Segmented
          value={date ? "pick" : "next"}
          options={[
            { id: "next", label: t("ui.settings.countdown_next") },
            { id: "pick", label: t("ui.settings.countdown_pick") },
          ]}
          onChange={(id) => onChange({ countDate: id === "next" ? "" : date || shiftDate(day, 7) })}
        />
        {date ? (
          <IosMonthGrid year={bs.year} month={bs.month} day={bs.day} yearOptions={years} onSelect={(y, m, d) => onChange({ countDate: bsToCivilIso(y, m, d) })} />
        ) : (
          <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
            {t("ui.settings.countdown_next_note")}
          </Text>
        )}
      </Block>
    </>
  );
}

/** The verse style's document: a field that opens the library's titles (as the reader's document picker does). */
function DocumentSelect({ slug, onPick }: { slug: string | null; onPick: (slug: string) => void }) {
  const { t } = useLocale();
  const colors = useThemeColors();
  const library = useDocumentLibraryOptions();
  const [open, setOpen] = useState(false);
  const current = library.find((d) => d.slug === slug);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={t("ui.settings.verse_pick")} className={cn(documentsClasses.jumpSelectTrigger, "h-12 w-full px-4")}>
        <Text className={documentsClasses.jumpSelectLabel} style={nepaliTextStyle(15)} numberOfLines={1}>
          {current?.title ?? t("ui.settings.verse_pick")}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.mutedForeground} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View className={documentsClasses.jumpMenuHost}>
          <Pressable accessibilityRole="button" accessibilityLabel={t("ui.settings.verse_pick")} onPress={() => setOpen(false)} className={documentsClasses.jumpMenuBackdrop} />
          <View className={documentsClasses.jumpMenuSheet}>
            <ScrollView className={documentsClasses.jumpMenuList}>
              {library.map((doc) => (
                <Pressable
                  key={doc.slug}
                  onPress={() => {
                    onPick(doc.slug);
                    setOpen(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: doc.slug === slug }}
                  className={cn(documentsClasses.jumpMenuRow, doc.slug === slug && documentsClasses.jumpMenuRowOn)}
                >
                  <Text className={documentsClasses.jumpSelectLabel} style={nepaliTextStyle(15)}>
                    {doc.title}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
