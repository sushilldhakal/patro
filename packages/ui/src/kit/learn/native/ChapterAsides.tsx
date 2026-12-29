import { Image, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { cssInterop } from "nativewind";
import Svg, { Circle, Path } from "react-native-svg";
import { Box, Pressable, Text } from "@vedic-patro/ui";
import { kitIcons } from "@vedic-patro/ui/classes";
import { illustration, neutral, withAlpha } from "@vedic-patro/design-tokens";
import { LEGAL_SITE } from "@vedic-patro/domain/identity/legal-copy";
import { useChapterCaption, useChapterStill, useChapterTip, useChapterTyped, useMoonPhaseHud } from "@vedic-patro/features/learn";
import type { ChapterCaptionProps, ChapterStillProps, ChapterTipProps, ChapterTypedProps, MoonPhaseHudProps } from "../contract";

const MotionView = cssInterop(Animated.View, { className: "style" });
const TYPED_IN = FadeInDown.duration(500);

/** Mount with `key={typedKey}` so each new line types in afresh. */
export function ChapterTyped({ typedKey }: ChapterTypedProps) {
  const line = useChapterTyped(typedKey);
  if (!line) return null;
  return (
    <View pointerEvents="none" className="absolute inset-x-3 bottom-4 z-10 items-center">
      <MotionView entering={TYPED_IN} className="max-w-full rounded-2xl border border-white/15 bg-black/70 px-4 py-2">
        <Text className="text-center text-lg font-bold leading-7 text-white">{line}</Text>
      </MotionView>
    </View>
  );
}

function CloseMark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {kitIcons.x.map(([, attrs], index) => (
        <Path key={index} d={String(attrs.d)} stroke={neutral.white} strokeWidth={2} strokeLinecap="round" />
      ))}
    </Svg>
  );
}

/** Mount with `key={src}` so a failed picture does not hide the next one. */
export function ChapterStill({ src, captionKey, onClose }: ChapterStillProps) {
  const still = useChapterStill(src, captionKey);
  if (!still.visible) return null;
  return (
    <Box className="absolute left-3 top-[5.25rem] z-10 w-[min(240px,45%)] overflow-hidden rounded-xl border border-white/20 bg-black/80">
      <Pressable
        onPress={onClose}
        label={still.closeLabel}
        className="absolute right-1 top-1 z-10 h-6 w-6 items-center justify-center rounded-full bg-black/60"
      >
        <CloseMark size={12} />
      </Pressable>
      <Image
        source={{ uri: `${LEGAL_SITE}/${src}` }}
        onError={still.onError}
        resizeMode="contain"
        style={{ width: "100%", aspectRatio: 1 }}
      />
      {still.caption ? <Text className="px-2 py-1.5 text-xs leading-snug text-white/70">{still.caption}</Text> : null}
    </Box>
  );
}

/** Mount with `key={tipKey}`. The tip retires itself; the key arms the next one. */
export function ChapterTip({ tipKey }: ChapterTipProps) {
  const tip = useChapterTip(tipKey);
  if (!tip) return null;
  return (
    <View pointerEvents="none" className="absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/20 bg-black/75 px-3.5 py-1.5">
      <Text className="text-xs font-semibold text-white/85">{tip}</Text>
    </View>
  );
}

/**
 * The narration line, in its own strip above the transport — never over the
 * scene, where it would cover the bodies it is talking about. The strip keeps
 * a fixed height so the controls under it do not jump as lines change.
 */
export function ChapterCaption({ captionKey }: ChapterCaptionProps) {
  const line = useChapterCaption(captionKey);
  return (
    <View accessibilityLiveRegion="polite" className="min-h-[4.25rem] items-center justify-center px-1">
      <Text className="text-center text-sm leading-relaxed text-white">{line}</Text>
    </View>
  );
}

/** The Moon as the Earth sees it, its tithi, and where the month stands. */
export function MoonPhaseHud({ phase }: MoonPhaseHudProps) {
  const m = useMoonPhaseHud(phase);
  return (
    <View pointerEvents="none" className="absolute left-2 top-2 z-10 w-44 rounded-xl border border-white/20 bg-black/75 p-2">
      <View className="flex-row items-center gap-2">
        <Svg width={40} height={40} viewBox="0 0 56 56">
          <Circle cx={28} cy={28} r={24} fill={withAlpha(neutral.white, 0.1)} stroke={withAlpha(neutral.white, 0.3)} />
          <Path d={m.litPath} fill={neutral.white} />
        </Svg>
        <View className="min-w-0 flex-1">
          <Text className={m.shukla ? "text-sm font-bold text-white" : "text-sm font-bold text-amber-300"}>{m.pakshaLabel}</Text>
          <Text className="text-xs text-white/80">{m.tithiLabel}</Text>
        </View>
      </View>
      <View className="relative mt-2 h-2 flex-row">
        <View className="flex-1 rounded-l-full bg-white/85" />
        <View className="flex-1 rounded-r-full bg-white/15" />
        <View
          className="absolute -top-1 h-4 w-1 rounded-full"
          style={{ left: `${m.phase * 100}%`, marginLeft: -2, backgroundColor: illustration.amber61 }}
        />
      </View>
      <View className="mt-1 flex-row justify-between">
        <Text className="text-xs font-semibold text-white/70">{m.shuklaShort}</Text>
        <Text className="text-xs font-semibold text-white/70">{m.krishnaShort}</Text>
      </View>
    </View>
  );
}
