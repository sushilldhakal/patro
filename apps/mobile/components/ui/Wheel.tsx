import { memo, useCallback, useEffect, useRef } from "react";
import { FlatList, Pressable, View } from "react-native";
import { haptics } from "@vedic-patro/ui/motion";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";

const ROW = 44;
/** Rows above and below the chosen one. */
const SIDE = 2;

export type WheelItem<V extends string | number> = { value: V; label: string };

/**
 * A column of values that snaps to the one in the middle. Drawn in JS on purpose: the native picker
 * reloads its rows on every prop update, and a touch landing during that reload crashes iOS
 * (EXC_BAD_ACCESS in UIPickerView's hit test, Sentry PATRO-15; no release of the library fixes it).
 */
function WheelColumn<V extends string | number>({
  value,
  items,
  onChange,
  flex = 1,
}: {
  value: V;
  items: WheelItem<V>[];
  onChange: (v: V) => void;
  flex?: number;
}) {
  const list = useRef<FlatList<WheelItem<V>>>(null);
  const index = Math.max(0, items.findIndex((it) => it.value === value));
  const at = useRef(index);
  // Only a finger (or a tap on a row) picks: the list also reports offset 0 before its first placement.
  const touched = useRef(false);

  const pick = useCallback(
    (to: number) => {
      const next = Math.min(items.length - 1, Math.max(0, to));
      if (next === at.current || !items[next]) return;
      at.current = next;
      haptics.tick();
      onChange(items[next].value);
    },
    [items, onChange],
  );

  // A value set from outside, or a list that changed around it: follow without animation.
  useEffect(() => {
    if (index === at.current) return;
    at.current = index;
    list.current?.scrollToOffset({ offset: index * ROW, animated: false });
  }, [index]);

  const scrollTo = (to: number) => {
    touched.current = true;
    list.current?.scrollToOffset({ offset: to * ROW, animated: true });
  };

  return (
    <View
      style={{ flex, height: ROW * (SIDE * 2 + 1) }}
      accessible
      accessibilityRole="adjustable"
      accessibilityValue={{ text: items[index]?.label ?? "" }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        const to = index + (e.nativeEvent.actionName === "increment" ? 1 : -1);
        if (items[to]) scrollTo(to);
      }}
    >
      <View pointerEvents="none" className="absolute inset-x-1 rounded-xl bg-secondary/15" style={{ top: SIDE * ROW, height: ROW }} />
      <FlatList
        ref={list}
        data={items}
        extraData={index}
        keyExtractor={(it) => String(it.value)}
        initialScrollIndex={index}
        initialNumToRender={9}
        windowSize={7}
        // The padding puts the first row in the middle, so a row's scroll offset is its index alone.
        getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })}
        contentContainerStyle={{ paddingVertical: SIDE * ROW }}
        snapToInterval={ROW}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          touched.current = true;
        }}
        onScroll={(e) => touched.current && pick(Math.round(e.nativeEvent.contentOffset.y / ROW))}
        renderItem={({ item, index: i }) => (
          <Pressable onPress={() => scrollTo(i)} className="items-center justify-center" style={{ height: ROW }}>
            <Text
              numberOfLines={1}
              className={i === index ? "text-xl font-semibold text-foreground" : "text-lg text-muted-foreground"}
              style={nepaliTextStyle()}
            >
              {item.label}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

export const Wheel = memo(WheelColumn) as typeof WheelColumn;
