import { type ReactNode } from "react";
import { Animated, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Svg, {
  Circle,
  G,
  LinearGradient,
  Mask,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { Defs } from "@/lib/svg-defs";
import { illustration, midnight, neutral } from "@vedic-patro/design-tokens";

/** Sun pivot in the inner 100×100 artboard — web `transform-origin: 63.4px 50px`. */
export const PIVOT = { x: 63.4, y: 50 };

/**
 * That pivot after `translate(6, 6) scale(5)` inside the 512 viewBox:
 * 6 + 63.4 * 5 = 323, i.e. 67 units right of the view center (256), on the
 * vertical center. As a fraction of the view width:
 */
export const PIVOT_DX = (323 - 256) / 512;

export const RAYS = [
  "M62.13 30.54 L63.40 18.30 L64.67 30.54 Z",
  "M69.67 31.54 L75.53 20.71 L72.02 32.51 Z",
  "M76.26 35.34 L85.82 27.58 L78.06 37.14 Z",
  "M80.89 41.38 L92.69 37.87 L81.86 43.73 Z",
  "M82.86 48.73 L95.10 50.00 L82.86 51.27 Z",
  "M81.86 56.27 L92.69 62.13 L80.89 58.62 Z",
  "M78.06 62.86 L85.82 72.42 L76.26 64.66 Z",
  "M72.02 67.49 L75.53 79.29 L69.67 68.46 Z",
  "M64.67 69.46 L63.40 81.70 L62.13 69.46 Z",
  "M57.13 68.46 L51.27 79.29 L54.78 67.49 Z",
  "M50.54 64.66 L40.98 72.42 L48.74 62.86 Z",
  "M45.91 58.62 L34.11 62.13 L44.94 56.27 Z",
  "M43.94 51.27 L31.70 50.00 L43.94 48.73 Z",
  "M44.94 43.73 L34.11 37.87 L45.91 41.38 Z",
  "M48.74 37.14 L40.98 27.58 L50.54 35.34 Z",
  "M54.78 32.51 L51.27 20.71 L57.13 31.54 Z",
] as const;

const ART = "translate(6, 6) scale(5)";

/**
 * Web `favicon.svg` motion, driven on native views.
 *
 * react-native-svg does not run the SVG's CSS animations. Animated props on
 * the SVG nodes themselves (Reanimated or otherwise) crash the Android draw
 * loop, so each moving part is its own SVG and the view around it spins,
 * scales, or fades. The sun and rays pivot on the same point as the web file.
 */
export function Layer({
  size,
  id,
  style,
  fade,
  children,
}: {
  size: number;
  id: string;
  style?: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
  fade?: boolean;
  children: ReactNode;
}) {
  return (
    <Animated.View
      pointerEvents="none"
      collapsable={false}
      needsOffscreenAlphaCompositing={fade}
      style={[StyleSheet.absoluteFill, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 512 512">
        <Defs>
          <LinearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={illustration.amber77} />
            <Stop offset="0.5" stopColor={illustration.amber60} />
            <Stop offset="1" stopColor={illustration.orange46} />
          </LinearGradient>
          <RadialGradient id={`${id}-sun`} cx="0.38" cy="0.34" r="0.75">
            <Stop offset="0" stopColor={illustration.amber85} />
            <Stop offset="0.55" stopColor={midnight.gold} />
            <Stop offset="1" stopColor={illustration.orange46} />
          </RadialGradient>
          <RadialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={illustration.amber81} stopOpacity={0.9} />
            <Stop offset="0.55" stopColor={illustration.amber66} stopOpacity={0.35} />
            <Stop offset="1" stopColor={illustration.amber66} stopOpacity={0} />
          </RadialGradient>
          <Mask id={`${id}-cres`}>
            <Rect width={100} height={100} fill={neutral.black} />
            <Circle cx={46.3} cy={50} r={41.5} fill={neutral.white} />
            <Circle cx={68.3} cy={50} r={36.6} fill={neutral.black} />
          </Mask>
        </Defs>
        <G transform={ART}>{children}</G>
      </Svg>
    </Animated.View>
  );
}
