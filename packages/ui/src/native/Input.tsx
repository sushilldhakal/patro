import { TextInput } from "react-native";
import { useColorScheme } from "nativewind";
import { mobileRoles } from "@vedic-patro/design-tokens";
import { cn } from "@vedic-patro/design-tokens/cn";
import type { InputProps } from "../contract";

const PLACEHOLDER = { light: mobileRoles("light").mutedForeground, dark: mobileRoles("dark").mutedForeground };

export function Input({ value, onChange, onSubmit, placeholder, type = "text", multiline, disabled, autoFocus, label, className, nativeClassName, testID }: InputProps) {
  const { colorScheme } = useColorScheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      onSubmitEditing={onSubmit}
      placeholder={placeholder}
      // Android's default placeholder grey vanished on dark fields.
      placeholderTextColor={PLACEHOLDER[colorScheme === "dark" ? "dark" : "light"]}
      editable={!disabled}
      autoFocus={autoFocus}
      multiline={multiline}
      secureTextEntry={type === "password"}
      keyboardType={type === "email" ? "email-address" : type === "number" ? "numeric" : type === "digits" ? "number-pad" : "default"}
      autoCapitalize={type === "text" || type === "search" ? undefined : "none"}
      returnKeyType={type === "search" ? "search" : undefined}
      accessibilityLabel={label}
      testID={testID}
      className={cn(className, nativeClassName)}
    />
  );
}
