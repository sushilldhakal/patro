import { useState } from "react";
import { Linking, Platform, Pressable, Switch, View } from "react-native";
import { useSiteFooter } from "@vedic-patro/features/common";
import { Sheet } from "@vedic-patro/ui";
import { runningBuildLine } from "@/lib/build-info";
import { useRouter } from "expo-router";
import { useAccountPage } from "@vedic-patro/features/account";
import { brand, illustration } from "@vedic-patro/design-tokens";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { ListGroup, ListRow } from "@/components/account/AccountList";
import { AppShell } from "@/components/AppShell";
import { VedicPatroLoader } from "@/components/branding/VedicPatroLoader";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/lib/auth/AuthContext";
import { useCalculationSystem, useLocale } from "@/lib/i18n";
import { useAyanamshaMode, useAyanamshaSelector } from "@vedic-patro/features/kundali";
import { screenSharing, setScreenSharing } from "@/lib/screen-usage";
import { requestSignIn } from "@/lib/menu-request";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { afterProfileDeleted } from "@/lib/notifications/triggers";
import { useOfflineData } from "@/lib/offline/OfflineDataContext";
import { useTheme, useThemeColors } from "@/lib/theme-context";
import { appPath } from "@/lib/routes";

/**
 * Settings: who you are (opens My profile, which holds Face ID and the account data) with calendar sync and sign-in
 * methods under it, or the way in; then Calculation (the ayanamsha, with Drik only), Appearance & home,
 * Notifications, Widgets & lock screen (its own page), My data, Account, About. The side menu holds BS | AD, the
 * language, Drik | Surya Siddhanta, the place, birth profiles, rate, feedback and share: never repeated here.
 */
export default function AccountScreen() {
  const { t, lang, digits } = useLocale();
  const colors = useThemeColors();
  const { isDark } = useTheme();
  const router = useRouter();
  const auth = useAuth();
  const offline = useOfflineData();
  const page = useAccountPage({
    auth,
    onProfileDeleted: () => void afterProfileDeleted(lang === "en" ? "en" : "ne"),
  });
  const { status, user, copy, verification } = page;
  const signedIn = status !== "signed-out" && Boolean(user);
  const go = (href: string) => () => router.push(appPath(href));
  const [aboutOpen, setAboutOpen] = useState(false);
  const [sharing, setSharing] = useState(screenSharing);
  const { system } = useCalculationSystem();
  const [mode, setMode] = useAyanamshaMode();
  const ayanamsha = useAyanamshaSelector({ mode, onModeChange: setMode });
  const ayanamshaName = ayanamsha.chips.find((c) => c.active)?.label.replace(/\s*\(.*?\)/, "");

  if (status === "loading") {
    return (
      <AppShell title={copy.title}>
        <View className="items-center py-12">
          <VedicPatroLoader />
        </View>
      </AppShell>
    );
  }

  const years = offline.summary.years.length;
  const name = (page.profiles.find((p) => p.isDefault) ?? page.profiles[0])?.name || user?.email?.split("@")[0] || "";
  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <AppShell title={copy.title} showHeader={false}>
      <View className={cn("w-full gap-5", accountClasses.column)}>
        <PageBackBar title={t("ui.settings.title")} fallback="/" />

        {/* Who you are (opens My profile: the details, Face ID and deleting the account), with calendar sync and
            sign-in methods under it. Signed out: the way in. */}
        <View className="overflow-hidden rounded-3xl border border-border bg-card">
          <Pressable
            onPress={signedIn ? go("/account/me") : requestSignIn}
            accessibilityRole="button"
            className="flex-row items-center gap-3 bg-secondary/10 p-4 active:opacity-80"
          >
            <View className="size-14 items-center justify-center rounded-full border-2 border-secondary/40 bg-card">
              {signedIn && initial ? (
                <Text className="text-2xl font-bold text-secondary">{initial}</Text>
              ) : (
                <Ionicons name="person" size={24} color={colors.secondary} />
              )}
            </View>
            <View className="min-w-0 flex-1 gap-0.5">
              <Text className="text-xl font-bold text-foreground" numberOfLines={1} style={nepaliTextStyle()}>
                {signedIn ? name : t("ui.nav.log_in")}
              </Text>
              <Text className="text-sm text-muted-foreground" numberOfLines={1} style={nepaliTextStyle(13)}>
                {signedIn && user ? user.email : t("ui.account.log_in_to_view_your_account")}
              </Text>
            </View>
          </Pressable>
          {signedIn ? (
            <View className="flex-row border-t border-border">
              <QuickLink icon="calendar-outline" label={t("ui.me.calendar_sync")} onPress={go("/account/events")} />
              <View className="w-px bg-border" />
              <QuickLink icon="key-outline" label={t("ui.me.signin_methods")} onPress={go("/account/me")} />
            </View>
          ) : null}
        </View>

        {signedIn && verification.needed ? (
          <View className={cn("flex-row", accountClasses.banner)}>
            <View className={accountClasses.bannerIcon}>
              <Ionicons name="mail-unread-outline" size={16} color={isDark ? illustration.amber56 : brand.saffron} />
            </View>
            <View className="flex-1">
              <Text className={accountClasses.bannerText} style={nepaliTextStyle()}>
                {copy.verifyEmail}
              </Text>
              <Pressable
                disabled={verification.sent}
                onPress={verification.resend}
                className={cn("self-start", verification.sent && "opacity-60")}
              >
                <Text className={accountClasses.bannerAction} style={nepaliTextStyle()}>
                  {verification.label}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* The side menu holds BS | AD, the language, Drik | Surya Siddhanta and the place: never repeated here. */}
        {system === "drik" ? (
          <ListGroup title={t("ui.settings.group_calculation")}>
            <ListRow icon="sparkles" tint="violet" title={ayanamsha.heading} value={ayanamshaName} onPress={go("/account/preferences?tab=calculation")} />
          </ListGroup>
        ) : null}

        <ListGroup>
          <ListRow
            icon="palette"
            tint="indigo"
            title={t("ui.settings.group_appearance_home")}
            subtitle={t("ui.settings.appearance_home_body")}
            onPress={go("/account/preferences?tab=appearance")}
          />
        </ListGroup>

        <ListGroup>
          <ListRow
            icon="notifications"
            tint="amber"
            title={t("ui.settings.notifications_reminders")}
            subtitle={t("ui.settings.notifications_body")}
            onPress={go("/account/notifications")}
          />
        </ListGroup>

        {Platform.OS === "web" ? null : (
          <ListGroup>
            <ListRow icon="layout" tint="blue" title={t(Platform.OS === "ios" ? "ui.settings.group_widgets" : "ui.settings.widgets")} onPress={go("/account/widgets")} />
          </ListGroup>
        )}

        <ListGroup title={t("ui.settings.group_my_data")}>
          <ListRow icon="calendar" tint="green" title={t("ui.account.events_and_sync")} subtitle={t("ui.account.events_body")} onPress={go("/account/events")} />
          <ListRow
            icon="download"
            tint="orange"
            title={t("ui.account.offline_data")}
            value={years > 0 ? digits(years) : undefined}
            onPress={go("/account/offline-data")}
          />
        </ListGroup>

        <ListGroup title={t("ui.account.group_account")}>
          <ListRow
            icon="shield"
            tint="teal"
            title={t("ui.settings.usage_share")}
            subtitle={t("ui.settings.usage_share_body")}
            trailing={
              <Switch
                value={sharing}
                onValueChange={(on) => {
                  setScreenSharing(on);
                  setSharing(on);
                }}
                trackColor={{ true: colors.secondary }}
                accessibilityLabel={t("ui.settings.usage_share")}
              />
            }
          />
          {signedIn ? <ListRow icon="logout" title={t("account_page.sign_out")} tone="danger" onPress={() => void auth.logout()} /> : null}
        </ListGroup>

        <ListGroup title={t("ui.settings.about")}>
          <ListRow icon="info" tint="gray" title={t("ui.settings.about_legal")} subtitle={t("ui.settings.about_body")} onPress={() => setAboutOpen(true)} />
        </ListGroup>
      </View>
      <AboutSheet open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </AppShell>
  );
}

/** One of the two links under the profile card. */
function QuickLink({ icon, label, onPress }: { icon: "calendar-outline" | "key-outline"; label: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="flex-1 flex-row items-center justify-center gap-2 py-2.5 active:bg-muted">
      <Ionicons name={icon} size={18} color={colors.secondary} />
      <Text className="text-sm font-semibold text-foreground" numberOfLines={1} style={nepaliTextStyle(13)}>
        {label}
      </Text>
    </Pressable>
  );
}

const ABOUT_ICON = { privacy: "lock", terms: "file-text", support: "mail", site: "globe" } as const;

/** About & legal, as a bottom sheet: the running version, then privacy, terms, support and the website. */
function AboutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLocale();
  const router = useRouter();
  const about = useSiteFooter();
  return (
    <Sheet open={open} onClose={onClose} title={t("ui.settings.about_legal")} closeLabel={t("ui.account.back")}>
      <View className="gap-3 pb-4">
        <Text className="text-sm text-muted-foreground" selectable>
          {t("ui.settings.version")} · {runningBuildLine()}
        </Text>
        <ListGroup>
          {about.map((link) => (
            <ListRow
              key={link.id}
              icon={ABOUT_ICON[link.id as keyof typeof ABOUT_ICON] ?? "globe"}
              tint="gray"
              title={link.label}
              onPress={() => {
                onClose();
                if (link.kind === "page") router.push(appPath(link.path));
                else void Linking.openURL(link.url);
              }}
            />
          ))}
        </ListGroup>
      </View>
    </Sheet>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
