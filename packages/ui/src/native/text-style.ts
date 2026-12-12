// Native text helpers the kit's charts and cards share.
import { Platform, type TextStyle } from "react-native";
import { useColorScheme } from "nativewind";
import { fontFamily, mobileRoles } from "@vedic-patro/design-tokens";

export function nepaliTextStyle(): TextStyle {
  return { fontFamily: fontFamily.native.regular, ...(Platform.OS === "android" ? { includeFontPadding: true } : {}) };
}

/** The colour roles for the current light/dark scheme. */
export function useRoles() {
  return mobileRoles(useColorScheme().colorScheme === "dark" ? "dark" : "light");
}
