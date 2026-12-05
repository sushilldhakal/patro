import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authFetch } from "@vedic-patro/api-client";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { APP_VERSION } from "@/lib/store-links";

/** An address a reply can reach: not the stand-in an Apple sign-in without an email gets. */
const replyable = (e: string | null | undefined) =>
  !!e && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && !e.endsWith("@users.vedicpatro.com");

/**
 * "Send feedback": a message typed in the app, mailed to us by the server (no mail app opens).
 * The card sits at the top of the screen, so the keyboard never covers the text box.
 */
export function FeedbackSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLocale();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  // A signed-in reader's own address is filled in each time the sheet opens; they can still change it.
  useEffect(() => {
    if (open && replyable(user?.email)) setEmail((e) => e || user!.email);
  }, [open, user]);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const close = () => {
    if (state === "sent") setMessage("");
    setState("idle");
    onClose();
  };
  const send = async () => {
    setState("sending");
    try {
      await authFetch("/v1/feedback", {
        method: "POST",
        body: JSON.stringify({
          message: message.trim(),
          email: email.trim(),
          app_version: APP_VERSION,
          platform: Platform.OS,
        }),
      });
      setState("sent");
    } catch {
      setState("failed");
    }
  };
  const sent = state === "sent";
  // We can't answer without an address, so one is needed before sending.
  const disabled = !sent && (state === "sending" || message.trim().length < 3 || !replyable(email.trim()));
  const input = "rounded-xl border border-border bg-background px-3 text-base text-foreground";
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1 justify-start">
        <Pressable className="absolute inset-0 bg-black/45" onPress={close} accessibilityRole="button" accessibilityLabel={t("ui.common.close")} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          className="flex-grow-0"
          contentContainerStyle={{ paddingTop: insets.top + 12 /* design-ok */, paddingHorizontal: 16, paddingBottom: 12 }}
        >
          <View className="gap-3 self-center rounded-3xl border border-border bg-card p-4" style={{ width: "100%", maxWidth: 480 }}>
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-bold text-foreground" style={nepaliTextStyle()}>
                {t("ui.more.send_feedback")}
              </Text>
              <Pressable onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("ui.common.close")}>
                <Ionicons name="close" size={22} color={colors.mutedForeground} />
              </Pressable>
            </View>
            {sent ? (
              <Text className="py-4 text-base text-foreground" style={nepaliTextStyle()}>
                {t("ui.more.feedback_sent")}
              </Text>
            ) : (
              <>
                <Text className="text-sm text-muted-foreground" style={nepaliTextStyle(13)}>
                  {t("ui.more.feedback_hint")}
                </Text>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder={t("ui.more.feedback_placeholder")}
                  placeholderTextColor={colors.mutedForeground}
                  multiline
                  autoFocus
                  maxLength={4000}
                  textAlignVertical="top"
                  className={`${input} min-h-28 py-3`}
                />
                <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder={t("ui.more.feedback_email")}
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="emailAddress"
                    autoComplete="email"
                    className={`${input} h-11`}
                  />
                {state === "failed" ? (
                  <Text className="text-sm text-danger" style={nepaliTextStyle(13)}>
                    {t("ui.more.feedback_failed")}
                  </Text>
                ) : null}
              </>
            )}
            <Pressable
              onPress={sent ? close : () => void send()}
              disabled={disabled}
              accessibilityRole="button"
              className={`h-12 items-center justify-center rounded-xl bg-secondary active:opacity-80 ${disabled ? "opacity-50" : ""}`}
            >
              <Text className="text-base font-bold text-white" style={nepaliTextStyle()}>
                {sent ? t("ui.common.close") : t("ui.more.feedback_send")}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
