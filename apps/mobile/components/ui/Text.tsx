import { createContext, isValidElement, useContext, type ReactNode } from "react";
import { Platform, StyleSheet, Text as RNText, type TextProps as RNTextProps } from "react-native";
import {
  NOTO_DEVANAGARI_BOLD,
  NOTO_DEVANAGARI_MEDIUM,
  NOTO_DEVANAGARI_REGULAR,
  NOTO_DEVANAGARI_SEMIBOLD,
} from "@/lib/fonts";
import { cn } from "@vedic-patro/design-tokens/cn";
import { spec } from "@vedic-patro/design-tokens";

/** Text styles from the shared spec. Colour stays a class, never a JS override. */
const TEXT_VARIANTS = [
  "pageTitle",
  "pageSubtitle",
  "sectionTitle",
  "cardTitle",
  "label",
  "eyebrow",
  "body",
  "caption",
  "statValue",
] as const;

export type TextVariant = (typeof TEXT_VARIANTS)[number];

type Props = RNTextProps & { className?: string; variant?: TextVariant };

/**
 * Size, alignment and wrapping utilities. Anything else that starts with
 * `text-` is a colour (`text-danger`, `text-ill-sky84`, `text-[var(--x)]`),
 * and a default foreground must not be stacked on top of it: two colour
 * utilities have the same specificity, so the stylesheet order would win.
 */
const TEXT_NOT_COLOR =
  /\btext-(?:left|center|right|justify|start|end|ellipsis|clip|wrap|nowrap|balance|pretty|caption|body|title|display|diagram-2xs|diagram-xs|diagram-sm|xs|sm|base|lg|xl|2xl|3xl|4xl|5xl)\b/g;
const TEXT_LENGTH = /\btext-\[(?:length:)?-?\d*\.?\d+(?:px|rem|em|%|vw|vh|pt)\]/g;

function hasTextColor(className: string): boolean {
  const rest = className.replace(TEXT_NOT_COLOR, "").replace(TEXT_LENGTH, "");
  return /\btext-/.test(rest);
}

/**
 * Custom fonts on iOS/Android ignore `fontWeight` — a weight needs its own font
 * file. `nepaliTextStyle` pins the Regular file, so every `font-bold` heading
 * rendered at regular weight (the main reason the app looked lighter than web).
 * Pick the file that matches the requested weight instead.
 */
const NOTO_FAMILIES = new Set([
  NOTO_DEVANAGARI_REGULAR,
  NOTO_DEVANAGARI_MEDIUM,
  NOTO_DEVANAGARI_SEMIBOLD,
  NOTO_DEVANAGARI_BOLD,
]);

function weightFamily(weight: string | number | undefined, className?: string): string | undefined {
  let w: number | undefined;
  if (weight === "bold") w = 700;
  else if (weight != null && weight !== "normal") w = Number(weight);
  if (w == null || Number.isNaN(w)) {
    if (className) {
      if (/\bfont-(?:bold|extrabold|black)\b/.test(className)) w = 700;
      else if (/\bfont-semibold\b/.test(className)) w = 600;
      else if (/\bfont-medium\b/.test(className)) w = 500;
    }
  }
  if (w == null) return undefined;
  if (w >= 700) return NOTO_DEVANAGARI_BOLD;
  if (w >= 600) return NOTO_DEVANAGARI_SEMIBOLD;
  if (w >= 500) return NOTO_DEVANAGARI_MEDIUM;
  return undefined;
}

const TYPE_SCALE =
  /\btext-(?:caption|body|title|display|xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|\[[^\]]+\])\b/;

/** Drop inline fontSize / lineHeight so only the shared type scale sets type. */
function withoutInlineType(style: RNTextProps["style"]): RNTextProps["style"] {
  if (style == null) return style;
  const flat = StyleSheet.flatten(style);
  if (!flat) return style;
  const { fontSize: _size, lineHeight: _line, ...rest } = flat;
  return rest;
}

/** Devanagari letters and marks; the digits ०–९ (U+0966–096F) carry no marks to crop or space. */
const DEVANAGARI = /[\u0900-\u0965\u0970-\u097F]/;

/* iOS spaces each glyph of a shaped Devanagari cluster, so `tracking-*` pulled
   conjuncts and matras apart. The browser keeps clusters whole. */
function hasDevanagari(children: ReactNode): boolean {
  if (typeof children === "string") return DEVANAGARI.test(children);
  if (Array.isArray(children)) return children.some((child) => typeof child === "string" && DEVANAGARI.test(child));
  return false;
}

/* Android measures a line-height-styled run that ends in a Devanagari
   cluster short of what it draws, so a label sized to its text ("राज
   पञ्चक", "रूपान्तरण गर्नुहोस्", a chip, a button) wrapped its last word —
   or clipped it — with room to spare. Ending the run on a no-break space
   (which never wraps on its own) keeps measure and draw in step. */
const ENDS_DEVANAGARI = /[\u0900-\u097F]$/;

/** Set inside a Text: a nested span is part of its parent's run, not the end of one. */
const InsideText = createContext(false);

function padAndroidDevanagari(children: RNTextProps["children"]): RNTextProps["children"] {
  if (Platform.OS !== "android") return children;
  if (typeof children === "string") return ENDS_DEVANAGARI.test(children) ? `${children}\u00A0` : children;
  if (Array.isArray(children) && children.length > 0) {
    const last = children[children.length - 1];
    /* A run that ends in a nested span ("श्रावण <Text>३१ दिन</Text>") ends on that span's text. */
    if ((typeof last === "string" && ENDS_DEVANAGARI.test(last)) || isValidElement(last)) return [...children, "\u00A0"];
  }
  return children;
}

/* A line box of 1–1.25× the size crops the marks above and below a Devanagari
   line on iOS. The browser paints the overflow. */
const TIGHT_LEADING = /\bleading-(?:none|tight)\b/g;

/* The large steps carry their own tight line (3xl 36/30, 4xl 40/36, 5xl 48/48),
   which crops a Devanagari heading's matras just the same ("नेपाली पात्रो र
   पञ्चाङ्ग" on the Learn hero), and the top of Devanagari digits too (the home
   weather card's "१५.२°", which the letter test above does not see). With no
   `leading-*` of its own, any large text gets the normal line, whatever script. */
const LARGE_TYPE = /\btext-(?:3xl|4xl|5xl)\b/;
const ANY_LEADING = /\bleading-/;

/** Default Text. Size comes from `variant` or a type class; colour comes from the class only. */
export function Text({ className, style, variant, ...props }: Props) {
  const merged = cn(variant ? spec[variant] : undefined, className);
  const sized = TYPE_SCALE.test(merged) ? merged : cn("text-body", merged);
  const devanagari = hasDevanagari(props.children);
  const tinted = hasTextColor(sized) ? sized : cn("text-foreground", sized);
  const relaxed = devanagari ? tinted.replace(TIGHT_LEADING, "leading-normal") : tinted;
  const colored = LARGE_TYPE.test(relaxed) && !ANY_LEADING.test(relaxed) ? cn(relaxed, "leading-normal") : relaxed;
  const typeStyle = withoutInlineType(style);
  const flat = StyleSheet.flatten(typeStyle) as { fontFamily?: string; fontWeight?: string | number } | undefined;
  const family = !flat?.fontFamily || NOTO_FAMILIES.has(flat.fontFamily)
    ? weightFamily(flat?.fontWeight, colored)
    : undefined;

  const nested = useContext(InsideText);

  return (
    <InsideText.Provider value>
    <RNText
      {...props}
      className={cn("font-sans", colored)}
      children={nested ? props.children : padAndroidDevanagari(props.children)}
      style={[
        typeStyle,
        family ? { fontFamily: family, fontWeight: "normal" } : undefined,
        devanagari ? { letterSpacing: 0 } : undefined,
      ]}
    />
    </InsideText.Provider>
  );
}

export default Text;
