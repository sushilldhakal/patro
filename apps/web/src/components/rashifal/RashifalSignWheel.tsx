import { useState } from "react";
import type { RashifalPeriod, RashifalSignBlock } from "@vedic-patro/api-client";
import { useHomeRashifalSignPicker } from "@vedic-patro/features/home";
import { RashiWheel } from "@vedic-patro/ui/kit/jyotish";
import { RashiGlyphIcon } from "@vedic-patro/ui/kit/panchanga";
import { RashifalSignCard } from "@/components/rashifal/RashifalSignCard";

const MY_SIGN_KEY = "rashifal.my-sign.v1";

function readMySign(): number | undefined {
  try {
    const v = Number(window.localStorage.getItem(MY_SIGN_KEY));
    return v >= 1 && v <= 12 ? v : undefined;
  } catch {
    return undefined;
  }
}

/** As in the app on every device: the twelve rashis on a wheel, the chosen sign's reading below; the reader's sign is remembered. */
export function RashifalSignWheel({ signs, period }: { signs: { sign: RashifalSignBlock; taraLine?: string }[]; period: RashifalPeriod }) {
  const [mySign] = useState(readMySign);
  const blocks = signs.map((s) => s.sign);
  const picker = useHomeRashifalSignPicker(blocks, mySign);
  if (!blocks.length) return null;
  const selected = signs[picker.selectedIndex];
  const select = (i: number) => {
    picker.selectIndex(i);
    const sign = blocks[((i % blocks.length) + blocks.length) % blocks.length];
    try {
      if (sign) window.localStorage.setItem(MY_SIGN_KEY, String(sign.id));
    } catch {
      // private mode: the choice just isn't remembered
    }
  };
  return (
    <>
      <RashiWheel
        items={picker.thumbs.map((s) => ({ id: s.id, name: s.name, percentLabel: s.percentLabel, glyph: <RashiGlyphIcon name={s.glyphName} number={s.id} size={34} /> }))}
        selectedIndex={picker.selectedIndex}
        onSelect={select}
        ratio={1.1}
      />
      {selected ? <RashifalSignCard sign={selected.sign} period={period} taraLine={selected.taraLine} /> : null}
    </>
  );
}
