import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton } from "@/components/navigation/BackButton";
import { BarTitle } from "@/components/navigation/BarTitle";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";

/**
 * The top bar of a page with no app header, outside the scroll: the back key on the left (home when there
 * is nothing to go back to), the title centred, an optional line under it. Same row as the app header's.
 */
export function BackHeader({
  title,
  subtitle,
  date,
  right,
}: {
  title: string;
  subtitle?: string;
  /** The page's date title, as in the app's date header: it takes the row, with no back key. */
  date?: ReactNode;
  /** A round button on the right, across from back (a watchlist star). */
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-background px-2.5" style={{ paddingTop: insets.top }}>
      <View className="min-h-14 flex-row items-center justify-between gap-2">
        {date ?? (
          <>
            <BarTitle title={title} />
            <BackButton />
          </>
        )}
        {right}
      </View>
      {subtitle ? (
        <Text className="pb-2 text-center text-sm text-muted-foreground" style={nepaliTextStyle()} numberOfLines={2}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
