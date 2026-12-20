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
import { useBiometricLock } from "@/lib/auth/BiometricLock";
import { screenSharing, setScreenSharing } from "@/lib/screen-usage";
import { SupportGroup } from "@/components/account/SupportGroup";
import { WidgetStyleSettings } from "@/components/account/SettingsPanel";
import { requestSignIn } from "@/lib/menu-request";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { afterProfileDeleted } from "@/lib/notifications/triggers";
import { useOfflineData } from "@/lib/offline/OfflineDataContext";
import { useTheme, useThemeColors } from "@/lib/theme-context";
import { appPath } from "@/lib/routes";

/**
 * Settings: who you are (opens My profile) or the way in, then seven groups — Calculation (the ayanamsha, with
 * Drik only), Appearance & home, Notifications, Widgets & lock screen, My data, Account, About (with rate, feedback
 * and share). BS | AD, the language, Drik | Surya Siddhanta and the place stay in the side menu, never here.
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
  const biometric = useBiometricLock();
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

        {/* Who you are (opens My profile), or the way in. */}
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

        {Platform.OS === "web" ? null : <WidgetStyleSettings title={t(Platform.OS === "ios" ? "ui.settings.group_widgets" : "ui.settings.widgets")} />}

        <ListGroup title={t("ui.settings.group_my_data")}>
          <ListRow icon="calendar" tint="green" title={t("ui.account.events_and_sync")} subtitle={t("ui.account.events_body")} onPress={go("/account/events")} />
          {signedIn ? (
            <ListRow icon="people" tint="indigo" title={t("account_page.profiles_title")} subtitle={t("ui.account.profiles_body")} onPress={go("/account/profiles")} />
          ) : null}
          <ListRow
            icon="download"
            tint="orange"
            title={t("ui.account.offline_data")}
            value={years > 0 ? digits(years) : undefined}
            onPress={go("/account/offline-data")}
          />
        </ListGroup>

        <ListGroup title={t("ui.account.group_account")}>
          {signedIn && biometric.available ? (
            <ListRow
              icon="fingerprint"
              tint="pink"
              title={t("ui.me.face_id", { label: biometric.label })}
              trailing={
                <Switch
                  value={biometric.enabled}
                  onValueChange={(on) => void biometric.setEnabled(on)}
                  trackColor={{ true: colors.secondary }}
                  accessibilityLabel={t("ui.me.face_id", { label: biometric.label })}
                />
              }
            />
          ) : null}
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
          {signedIn ? (
            <ListRow icon="user" tint="blue" title={t("ui.account.account_data")} subtitle={t("ui.account.account_data_body")} onPress={go("/account/me")} />
          ) : null}
          {signedIn ? <ListRow icon="logout" title={t("account_page.sign_out")} tone="danger" onPress={() => void auth.logout()} /> : null}
        </ListGroup>

        <SupportGroup title={t("ui.settings.about")}>
          <ListRow icon="info" tint="gray" title={t("ui.settings.about_legal")} subtitle={t("ui.settings.about_body")} onPress={() => setAboutOpen(true)} />
        </SupportGroup>
      </View>
      <AboutSheet open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </AppShell>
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
