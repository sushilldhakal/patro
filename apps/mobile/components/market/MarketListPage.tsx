import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { space } from "@vedic-patro/design-tokens";
import { BackHeader } from "@/components/home/BackHeader";
import { Text } from "@/components/ui/Text";
import { useNavBottomPadding, PAGE_HORIZONTAL_PADDING } from "@/lib/mobile-nav";
import { nepaliTextStyle } from "@/lib/nepali-text";

/**
 * A market list page: the back bar over a scroll that keeps clear of the keyboard, so a search on the
 * page never hides its own results.
 */
export function MarketListPage({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const navBottom = useNavBottomPadding(false);
  return (
    <View className="flex-1 bg-background">
      <BackHeader title={title} />
      {/* iOS insets the scroll by itself (automaticallyAdjustKeyboardInsets); Android, drawn edge to
          edge, never resizes the window, so the scroll is shortened by the keyboard's height here. */}
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "android" ? "height" : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingHorizontal: PAGE_HORIZONTAL_PADDING, paddingBottom: navBottom + space["2xl"], gap: space.lg }}
        >
          {subtitle ? (
            <Text className="text-sm leading-relaxed text-muted-foreground" style={nepaliTextStyle()}>
              {subtitle}
            </Text>
          ) : null}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
