import type { WeatherFactIconName } from "@vedic-patro/features/weather";
import { memo, useMemo } from "react";
import LottieView, { type AnimationObject } from "lottie-react-native";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import { useColorScheme } from "nativewind";
import { useReducedMotion } from "react-native-reanimated";
import { weatherInk } from "@vedic-patro/design-tokens";
import { weatherClasses as wc } from "@vedic-patro/design-tokens/classes/weather-classes";
import { Box, Text } from "@vedic-patro/ui";
import type {
  NowWeather,
  WeatherFactIcon,
  WeatherGlyph as Glyph,
  WeatherUv,
  WeatherWind,
} from "@vedic-patro/features/weather";
import { Icon } from "../../../native/Icon";
import { weatherIconNodes, type WeatherUiIcon } from "../icon-nodes";
import type { MeteoconName } from "../generated/meteocon-names";
import { meteocons } from "../generated/meteocons-static";
import { lottieOnLight, meteoconOnLight } from "../cloud-ink";
import { meteoconLottie } from "../generated/meteocons-lottie";

const onLight = new Map<MeteoconName, string>();

/** On the light theme the white clouds vanish on a white card, so they are drawn grey instead. */
function lightXml(name: MeteoconName): string {
  let xml = onLight.get(name);
  if (!xml) {
    xml = meteoconOnLight(meteocons[name]);
    onLight.set(name, xml);
  }
  return xml;
}

/** Static Meteocons: react-native-svg does not play the website's SMIL animation. Memoised, as 48 hours draw at once. */
const Meteocon = memo(function Meteocon({
  name,
  size,
  light,
}: {
  name: MeteoconName;
  size: number;
  light: boolean;
}) {
  return <SvgXml xml={light ? lightXml(name) : meteocons[name]} width={size} height={size} />;
});

type Keyframe = { s?: number[]; e?: number[] };
type Prop = { a?: number; k?: unknown };
type Layer = { nm?: string; ks?: { p?: Prop; r?: Prop } };

/** Spread each keyframe's distance from the first one `by` times. */
function widen(prop: Prop | undefined, by: number): void {
  if (prop?.a !== 1 || !Array.isArray(prop.k)) return;
  const frames = prop.k as Keyframe[];
  const base = frames[0]?.s;
  if (!base) return;
  const far = (v?: number[]) => v?.map((x, i) => (base[i] ?? 0) + (x - (base[i] ?? 0)) * by);
  for (const f of frames) {
    f.s = far(f.s);
    if (f.e) f.e = far(f.e);
  }
}

/**
 * The Meteocons bob their clouds 3 units of 128 and rock the moon 6°, under a pixel at icon size,
 * so on a phone they look still. Clouds, moon and fog lines move about three times as far here;
 * rain, snow and sun rays already move plainly.
 */
function livelier(anim: object): object {
  const out = JSON.parse(JSON.stringify(anim)) as { layers?: Layer[] };
  for (const layer of out.layers ?? []) {
    if (!/cloud|moon|line/i.test(layer.nm ?? "")) continue;
    widen(layer.ks?.p, 3);
    widen(layer.ks?.r, 2.5);
  }
  return out;
}

const lively = new Map<string, object>();
const lottieLight = new Map<string, object>();

/** The Meteocon's own animation (Lottie, as the website's SMIL), white clouds grey on a light card. */
const LottieMeteocon = memo(function LottieMeteocon({
  name,
  size,
  light,
}: {
  name: MeteoconName;
  size: number;
  light: boolean;
}) {
  const source = useMemo(() => {
    let dark = lively.get(name);
    if (!dark) {
      dark = livelier(meteoconLottie[name]);
      lively.set(name, dark);
    }
    if (!light) return dark;
    let anim = lottieLight.get(name);
    if (!anim) {
      anim = lottieOnLight(dark);
      lottieLight.set(name, anim);
    }
    return anim;
  }, [name, light]);
  return <LottieView source={source as AnimationObject} autoPlay loop style={{ width: size, height: size }} />;
});

/** A weather condition (Meteocons); the label is its accessible name. */
export function WeatherGlyph({
  glyph,
  size = 32,
  onSky,
  animated,
}: {
  glyph: Glyph;
  size?: number;
  /** Drawn on the dark sky: keep the white clouds in both themes. */
  onSky?: boolean;
  /**
   * The Meteocon's own animation (Lottie, the same motion as the website's SMIL). Every weather
   * icon in the app asks for it; still when the reader asked for reduced motion.
   */
  animated?: boolean;
}) {
  const { colorScheme } = useColorScheme();
  const reduced = useReducedMotion();
  const light = onSky ? false : colorScheme !== "dark";
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={glyph.label}>
      {animated && !reduced ? (
        <LottieMeteocon name={glyph.icon} size={size} light={light} />
      ) : (
        <Meteocon name={glyph.icon} size={size} light={light} />
      )}
    </View>
  );
}

/** A page-chrome glyph in a theme tone (back arrow, pin, chevron, ⓘ). */
export function UiIcon({
  name,
  size = 18,
  tone = "secondary",
}: {
  name: WeatherUiIcon;
  size?: number;
  /** `onBrand`: light ink on the dark sky. */
  tone?: "secondary" | "foreground" | "onBrand";
}) {
  return (
    <Icon
      node={weatherIconNodes[name]}
      size={size}
      tone={tone}
      strokeWidth={2}
    />
  );
}

/** Arrow pointing where the wind goes. */
export function WindArrow({
  wind,
  size = 16,
}: {
  wind: Pick<WeatherWind, "arrowDeg">;
  size?: number;
}) {
  return (
    <View style={{ transform: [{ rotate: `${wind.arrowDeg}deg` }] }}>
      <UiIcon name="arrow" size={size} />
    </View>
  );
}

/** UV band dot. */
export function UvDot({ uv }: { uv: WeatherUv }) {
  return (
    <View
      className="size-2.5 rounded-full"
      style={{ backgroundColor: weatherInk.uv[uv.level] }}
    />
  );
}

/** The mark beside a fact: the wind's arrow, or its Meteocon, animated unless the reader asked for less motion. */
export function FactIcon({
  icon,
  size = 22,
}: {
  icon: WeatherFactIcon;
  size?: number;
}) {
  const { colorScheme } = useColorScheme();
  const reduced = useReducedMotion();
  if (icon.kind === "arrow")
    return <WindArrow wind={{ arrowDeg: icon.deg }} size={size - 4} />;
  const light = colorScheme !== "dark";
  return reduced ? (
    <Meteocon name={icon.name} size={size} light={light} />
  ) : (
    <LottieMeteocon name={icon.name} size={size} light={light} />
  );
}

/** The weather now (home's today card): the place, then icon and temperature, then feels-like. */
export function NowWeatherBadge({ weather }: { weather: NowWeather }) {
  return (
    <Box className={wc.nowBadge}>
      <Text className={wc.nowBadgePlace} numberOfLines={1}>{weather.place}</Text>
      <Box className={wc.nowBadgeRow}>
        <WeatherGlyph glyph={weather.glyph} size={30} animated />
        <Text className={wc.nowBadgeTemp}>{weather.temperature}</Text>
      </Box>
      <Text className={wc.nowBadgeLabel}>{weather.feelsLike}</Text>
    </Box>
  );
}


/** The Meteocon moon for a tithi (0-based: पूर्णिमा 14, औंसी 29). */
export function moonPhaseIconName(tithiIndex: number): WeatherFactIconName {
  const t = ((Math.round(tithiIndex) % 30) + 30) % 30;
  if (t === 29) return "moon-new";
  if (t <= 5) return "moon-waxing-crescent";
  if (t <= 7) return "moon-first-quarter";
  if (t <= 13) return "moon-waxing-gibbous";
  if (t === 14) return "moon-full";
  if (t <= 20) return "moon-waning-gibbous";
  if (t <= 22) return "moon-last-quarter";
  return "moon-waning-crescent";
}

/** The day's moon as its Meteocon, from the tithi. */
export function MoonPhaseIcon({ tithiIndex, size = 28 }: { tithiIndex: number; size?: number }) {
  return <FactIcon icon={{ kind: "icon", name: moonPhaseIconName(tithiIndex) }} size={size} />;
}
