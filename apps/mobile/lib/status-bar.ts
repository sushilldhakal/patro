import { isExpoGo } from "@/lib/auth/google-oauth";

/**
 * A page's clock-and-battery colour, as a screen option. Expo Go's own Info.plist has
 * UIViewControllerBasedStatusBarAppearance off, so there react-native-screens raises a red box on every page that
 * sets it; Expo Go leaves the colour to <StatusBar> (ThemedStatusBar). Our builds have it on.
 */
export const screenStatusBar = (style: "light" | "dark") => (isExpoGo() ? {} : { statusBarStyle: style });
