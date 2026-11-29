import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/Text";

/** A few choices side by side in one pill. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <View className="flex-row rounded-full border border-border bg-background p-1">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            className={`flex-1 items-center rounded-full py-2 ${on ? "bg-secondary" : ""}`}
          >
            <Text
              numberOfLines={1}
              className={`text-base font-semibold ${on ? "text-secondary-foreground" : "text-muted-foreground"}`}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
