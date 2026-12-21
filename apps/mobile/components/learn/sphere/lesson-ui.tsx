/**
 * Small pieces the app's 3D lesson cards are built from: a label over a value,
 * chips, a card, a note, a bar row and a tappable table row. The website draws
 * the same cards with `sphereClasses`; these are their native drawings in the
 * app's theme.
 */
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Slider from "@react-native-community/slider";
import { cn } from "@vedic-patro/design-tokens/cn";
import { illustration, withAlpha } from "@vedic-patro/design-tokens";
import type { Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { SANK_UI } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";

const NE = nepaliTextStyle();

/** A label over its value; two or more sit side by side in a {@link ReadGrid}. */
export function Read({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View className="min-w-[44%] flex-1 basis-[44%]">
      <Text className="text-xs text-muted-foreground" style={color ? [NE, { color }] : NE}>
        {label}
      </Text>
      <Text className="text-sm font-semibold text-foreground" style={NE}>
        {value}
      </Text>
    </View>
  );
}

export function ReadGrid({ children }: { children: ReactNode }) {
  return <View className="flex-row flex-wrap gap-x-4 gap-y-3">{children}</View>;
}

/** Small secondary text (the website's `readLabel`). */
export function Small({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Text className={cn("text-xs leading-relaxed text-muted-foreground", className)} style={NE}>
      {children}
    </Text>
  );
}

/** `dot`: a colour swatch before the label (a planet's or a class's colour). */
export function Chip({ label, on = false, onPress, className, dot, disabled }: { label: string; on?: boolean; onPress: () => void; className?: string; dot?: string; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: on, disabled }}
      className={cn("flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 active:opacity-70", on ? "border-transparent bg-secondary" : "border-border", disabled && "opacity-50", className)}
    >
      {dot ? <View className="size-2 rounded-full" style={{ backgroundColor: dot }} /> : null}
      <Text className={cn("text-xs font-medium", on ? "text-secondary-foreground" : "text-muted-foreground")} style={NE}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chips({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={cn("flex-row flex-wrap items-center gap-2", className)}>{children}</View>;
}

export function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <View className={cn("rounded-2xl border border-border bg-card p-4", className)}>
      {title ? (
        <Text className="mb-2.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground" style={NE}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

/** A highlighted aside (the website's `note`). */
export function Note({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-xl border-l-2 border-ill-amber70 px-4 py-3" style={{ backgroundColor: withAlpha(illustration.amber70, 0.08) }}>
      <Text className="text-sm leading-relaxed text-muted-foreground" style={NE}>
        {children}
      </Text>
    </View>
  );
}

/** Label · bar · value on one row; tappable when given `onPress`. */
export function Bar({ label, value, frac, color, onPress }: { label: string; value: string; frac: number; color: string; onPress?: () => void }) {
  const body = (
    <>
      <Text numberOfLines={1} className="w-20 text-xs text-muted-foreground" style={NE}>
        {label}
      </Text>
      <View className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <View className="h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, frac * 100))}%`, backgroundColor: color }} />
      </View>
      <Text className="w-14 text-right text-xs text-foreground" style={NE}>
        {value}
      </Text>
    </>
  );
  return onPress ? (
    <Pressable onPress={onPress} className="flex-row items-center gap-2 active:opacity-70">
      {body}
    </Pressable>
  ) : (
    <View className="flex-row items-center gap-2">{body}</View>
  );
}

/** One row of a small table: cells share the width; a row can be tapped and marked. */
export function Row({ cells, on = false, onPress, head = false, colors }: { cells: string[]; on?: boolean; onPress?: () => void; head?: boolean; colors?: (string | undefined)[] }) {
  const body = cells.map((c, i) => (
    <Text
      key={i}
      className={cn("flex-1 text-xs", head ? "font-medium text-muted-foreground" : i === 0 ? "font-medium text-foreground" : "text-foreground")}
      style={colors?.[i] ? [NE, { color: colors[i] }] : NE}
    >
      {c}
    </Text>
  ));
  const cls = cn("flex-row gap-2 py-1.5", !head && "border-t border-border", on && "bg-secondary/15");
  return onPress ? (
    <Pressable onPress={onPress} className={cn(cls, "active:opacity-70")}>
      {body}
    </Pressable>
  ) : (
    <View className={cls}>{body}</View>
  );
}

export function ErrorNote({ pick }: { pick: Pick }) {
  return <Small>⚠ {pick(SANK_UI.calcError)}</Small>;
}

/** A tap-to-open block (the website's `<details>`). */
export function Details({ summary, open, onToggle, children }: { summary: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <View className="rounded-2xl border border-border px-4 py-3">
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} className="active:opacity-70">
        <Text className="text-sm font-semibold text-secondary" style={NE}>
          {open ? "▾" : "▸"} {summary}
        </Text>
      </Pressable>
      {open ? <View className="mt-3">{children}</View> : null}
    </View>
  );
}

/** The readout over the canvas (the website's `hud`): a title line and labelled cells. */
export function Hud({ title, extra, cells }: { title: string; extra?: string; cells: { label: string; value: string; color?: string }[] }) {
  return (
    <View pointerEvents="none" className="absolute left-2 top-14 rounded-xl border border-white/10 bg-black/55 px-2.5 py-1.5">
      <Text className="text-sm font-bold text-ill-amber70" style={NE}>
        {title}
        {extra ? <Text className="text-sm font-bold text-ill-amber70">{`  ${extra}`}</Text> : null}
      </Text>
      <View className="mt-1 flex-row flex-wrap gap-x-4 gap-y-1">
        {cells.map((c) => (
          <View key={c.label}>
            <Text className="text-diagram-2xs uppercase tracking-wider text-white/60" style={c.color ? [NE, { color: c.color }] : NE}>
              {c.label}
            </Text>
            <Text className="text-sm font-semibold text-white" style={NE}>
              {c.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** A labelled slider (the website's `<input type="range">`); `onChange` fires while dragging. */
export function Range({ label, value, min, max, step, onChange, onDone }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; onDone?: (v: number) => void }) {
  const colors = useThemeColors();
  return (
    <View>
      <Text className="text-xs text-muted-foreground" style={NE}>
        {label}
      </Text>
      <Slider
        minimumValue={min}
        maximumValue={max}
        step={step}
        value={value}
        onValueChange={onChange}
        onSlidingComplete={onDone}
        minimumTrackTintColor={illustration.amber70}
        maximumTrackTintColor={colors.border}
        thumbTintColor={illustration.amber70}
        accessibilityLabel={label}
      />
    </View>
  );
}

/** A coloured dot and its name (a legend entry). */
export function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
      <Text className="text-xs text-muted-foreground" style={NE}>
        {label}
      </Text>
    </View>
  );
}
