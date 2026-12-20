import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import * as Sentry from "@sentry/react-native";
import { router, type ErrorBoundaryProps } from "expo-router";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { Observe } from "@/lib/observe";

/**
 * Every screen exports this as its `ErrorBoundary`: a page that throws while rendering is replaced
 * by this message inside the app's frame, so the header, the bar and every other page keep working
 * (the root boundary in app/_layout.tsx would replace the whole app). Reported like the root one.
 */
export function ScreenErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { t } = useLocale();
  useEffect(() => {
    Observe.reportError(error);
    Sentry.captureException(error);
  }, [error]);
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-background p-8">
      <Text className="text-center text-base text-foreground" style={nepaliTextStyle()}>
        {t("common.route_error_body")}
      </Text>
      <Pressable accessibilityRole="button" onPress={() => void retry()} className="rounded-xl bg-secondary px-5 py-3">
        <Text className="text-base font-bold text-secondary-foreground" style={nepaliTextStyle()}>
          {t("common.reload")}
        </Text>
      </Pressable>
      {/* A page that keeps failing must not trap the reader on it. */}
      <Pressable accessibilityRole="button" onPress={() => router.replace("/")} className="px-5 py-3">
        <Text className="text-base text-foreground underline" style={nepaliTextStyle()}>
          {t("common.back_home")}
        </Text>
      </Pressable>
    </View>
  );
}
