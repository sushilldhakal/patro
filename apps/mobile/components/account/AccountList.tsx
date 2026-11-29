import type { ReactNode } from "react";
import { View } from "react-native";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { withAlpha } from "@vedic-patro/design-tokens";
import { Icon } from "@vedic-patro/ui";
import { ACCOUNT_ICONS, ACCOUNT_TINTS, type AccountIconName, type AccountTint } from "@vedic-patro/ui/kit/account";
import { AppShell } from "@/components/AppShell";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";

export { ListGroup, ListRow } from "@vedic-patro/ui/kit/account";

/**
 * An inner page of the profile page: the app's back bar (PageBackBar), then a line that opens the page.
 */
export function InnerPage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <AppShell title={title} showHeader={false}>
      <PageBackBar title={title} fallback="/account" />
      <View className={cn("w-full gap-5", accountClasses.column)}>
        {subtitle ? (
          <Text className={accountClasses.heroSubtitle} style={nepaliTextStyle(15)}>
            {subtitle}
          </Text>
        ) : null}
        {children}
      </View>
    </AppShell>
  );
}

/** A section of an inner page: a tinted icon and title, a line under it, then the controls. */
export function SettingsCard({
  icon,
  tint = "teal",
  title,
  caption,
  children,
}: {
  icon: AccountIconName;
  tint?: AccountTint;
  title: string;
  caption?: string;
  children: ReactNode;
}) {
  const color = ACCOUNT_TINTS[tint];
  return (
    <View className={accountClasses.sectionCard}>
      <View className="flex-row items-center gap-3">
        <View className={accountClasses.rowIcon} style={{ backgroundColor: withAlpha(color, 0.16) }}>
          <Icon node={ACCOUNT_ICONS[icon]} size={20} color={color} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-lg font-bold text-foreground" style={nepaliTextStyle(17)}>
            {title}
          </Text>
          {caption ? (
            <Text className="text-sm leading-snug text-muted-foreground" style={nepaliTextStyle(13)}>
              {caption}
            </Text>
          ) : null}
        </View>
      </View>
      {children}
    </View>
  );
}
