"use no memo";
// The widget runtime has no react/compiler-runtime: keep this file out of the compiler (see TodayWidget.ios.tsx).

import { HStack, Image, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { background, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, monospacedDigit, padding } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";
import type { PanchangaCardProps } from "./panchanga-card-props";

type Sym = NonNullable<ComponentProps<typeof Image>["systemName"]>;

/**
 * The Panchanga card under the Lock Screen clock (a Live Activity, like a clock app's city card): the BS
 * date, the full tithi and when it ends, the Moon in today's phase, sunrise and sunset, and the next
 * festival. In the Dynamic Island: the Moon and the BS date, another city's clock, the temperature or the lagna. Runs in the widget extension's JS runtime.
 */
const PanchangaActivity = (props: PanchangaCardProps, environment: LiveActivityEnvironment) => {
  "widget";
  const looks = {
    night: { bg: "#141A3A", ink: "#EEF0FA", muted: "#C9CFF2", accent: "#F4D58D" }, // design-ok: the widget runtime has no theme tokens
    day: { bg: "#FBF8F2", ink: "#1F1D1A", muted: "#6B655C", accent: "#0E5C5E" }, // design-ok
    saffron: { bg: "#7A2E0E", ink: "#FFF4E6", muted: "#F3C9A8", accent: "#FFC857" }, // design-ok
  };
  const c = environment.isLuminanceReduced ? looks.night : (looks[props.look] ?? looks.night);
  const moon = (props.moonSymbol || "moonphase.waxing.crescent") as Sym;
  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.ink), lineLimit(1), minimumScaleFactor(0.7)]}>{s}</Text>
  );
  const bsDate = `${props.month} ${props.day}`;

  const banner = (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 16 }), frame({ maxWidth: 1000, alignment: "leading" }), background(c.bg)]}>
      <HStack alignment="center" spacing={12}>
        <VStack alignment="leading" spacing={2}>
          <T s={`${props.weekday} · ${props.adDate}`} size={13} weight="semibold" color={c.muted} />
          <T s={`${bsDate}, ${props.year}`} size={30} weight="bold" />
          <T s={props.tithiFull} size={17} weight="semibold" color={c.accent} />
          {props.tithiUntil ? <T s={props.tithiUntil} size={13} color={c.muted} /> : null}
        </VStack>
        <Spacer />
        <Image systemName={moon} size={58} color={c.accent} />
      </HStack>
      <HStack spacing={12}>
        {props.sunrise ? (
          <HStack spacing={4}>
            <Image systemName="sunrise.fill" size={12} color={c.accent} />
            <T s={props.sunrise} size={13} color={c.muted} />
          </HStack>
        ) : null}
        {props.sunset ? (
          <HStack spacing={4}>
            <Image systemName="sunset.fill" size={12} color={c.accent} />
            <T s={props.sunset} size={13} color={c.muted} />
          </HStack>
        ) : null}
        <Spacer />
        {props.festival ? <T s={props.festival} size={13} weight="medium" color={c.muted} /> : null}
      </HStack>
    </VStack>
  );

  // The Dynamic Island beside the Moon: the BS date, another city's clock (counting up from that city's
  // midnight, so it runs without updates), the temperature or the rising lagna.
  const cityClock = (size: number) =>
    props.island === "city" && props.cityFrom ? (
      <Text
        timerInterval={{ lower: new Date(props.cityFrom), upper: new Date(props.cityFrom + 2 * 86_400_000) }}
        countsDown={false}
        modifiers={[font({ size, weight: "semibold" }), monospacedDigit(), foregroundStyle("#FFFFFF"), lineLimit(1)]}
      />
    ) : null;
  const islandValue = (size: number) => cityClock(size) ?? <T s={props.islandText || bsDate} size={size} weight="semibold" color="#FFFFFF" />;
  const detail = props.island && props.island !== "date" ? props.islandDetail : "";

  return {
    banner,
    compactLeading: <Image systemName={moon} size={16} color="#F4D58D" />,
    compactTrailing: islandValue(13),
    minimal: <Image systemName={moon} size={16} color="#F4D58D" />,
    expandedLeading: <Image systemName={moon} size={34} color="#F4D58D" />,
    expandedCenter: <T s={`${bsDate} · ${props.weekday}`} size={15} weight="bold" color="#FFFFFF" />,
    expandedTrailing: detail ? islandValue(15) : undefined,
    expandedBottom: (
      <VStack spacing={2}>
        <T s={props.tithiUntil ? `${props.tithiFull} · ${props.tithiUntil}` : props.tithiFull} size={14} color="#F4D58D" />
        {detail ? <T s={detail} size={13} color="#C9CFF2" /> : null}
      </VStack>
    ),
  };
};

export default createLiveActivity("PanchangaActivity", PanchangaActivity);
