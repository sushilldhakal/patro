import { useRef, useState } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { haptics } from "@vedic-patro/ui/motion";
import type { RangeSliderProps } from "../contract";

const THUMB = 30;
const HEIGHT = 48;

/** Two thumbs on one line; the nearer one follows the finger, and neither passes the other. */
export function RangeSlider({ min, max, from, to, fromLabel, toLabel, onPreview, onChange }: RangeSliderProps) {
  const [v, setV] = useState({ from, to });
  const [width, setWidth] = useState(0);
  // Kept beside the state: a quick tap ends before the next render.
  const live = useRef(v);
  const held = useRef<"from" | "to" | null>(null);
  const track = Math.max(1, width - THUMB);
  const at = (n: number) => ((n - min) / (max - min)) * track;
  const valueAt = (x: number) => Math.min(max, Math.max(min, Math.round(min + ((x - THUMB / 2) / track) * (max - min))));

  const set = (next: { from: number; to: number }) => {
    if (next.from === live.current.from && next.to === live.current.to) return;
    haptics.tick();
    live.current = next;
    setV(next);
    onPreview(next.from, next.to);
  };
  const move = (value: number) => {
    const now = live.current;
    if (held.current === "from") set({ from: Math.min(value, now.to), to: now.to });
    else if (held.current === "to") set({ from: now.from, to: Math.max(value, now.from) });
  };
  const start = (x: number) => {
    const value = valueAt(x);
    const now = live.current;
    const nearer = Math.abs(value - now.from) <= Math.abs(value - now.to) ? "from" : "to";
    // Both together: the side of the touch says which is meant.
    held.current = now.from !== now.to ? nearer : value > now.to || now.from === min ? "to" : "from";
    move(value);
  };
  const drag = (x: number) => move(valueAt(x));
  const end = () => {
    held.current = null;
    onChange(live.current.from, live.current.to);
  };
  // A sideways finger is the slider's; an up-and-down one still scrolls the sheet.
  const pan = Gesture.Pan()
    .minDistance(0)
    .failOffsetY([-14, 14])
    .onBegin((e) => {
      scheduleOnRN(start, e.x);
    })
    .onUpdate((e) => {
      scheduleOnRN(drag, e.x);
    })
    .onFinalize(() => {
      scheduleOnRN(end);
    });

  const step = (which: "from" | "to", by: number) => {
    const now = live.current;
    const next = which === "from" ? { from: Math.min(now.to, Math.max(min, now.from + by)), to: now.to } : { from: now.from, to: Math.max(now.from, Math.min(max, now.to + by)) };
    set(next);
    onChange(next.from, next.to);
  };
  const thumb = (which: "from" | "to", label: string) => (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: v[which] }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => step(which, e.nativeEvent.actionName === "increment" ? 1 : -1)}
      className="rounded-full border-2 border-secondary bg-card"
      style={{ position: "absolute", left: at(v[which]), top: (HEIGHT - THUMB) / 2, width: THUMB, height: THUMB }}
    />
  );
  return (
    <GestureDetector gesture={pan}>
      <View style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} collapsable={false}>
        <View className="rounded-full bg-muted" style={{ position: "absolute", left: THUMB / 2, right: THUMB / 2, top: HEIGHT / 2 - 3, height: 6 }} />
        {width > 0 ? (
          <>
            <View className="rounded-full bg-secondary" style={{ position: "absolute", left: THUMB / 2 + at(v.from), width: at(v.to) - at(v.from), top: HEIGHT / 2 - 3, height: 6 }} />
            {thumb("from", fromLabel)}
            {thumb("to", toLabel)}
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}
