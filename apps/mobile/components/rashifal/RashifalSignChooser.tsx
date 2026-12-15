import { useEffect, useState } from "react";
import type { RashifalSignBlock } from "@vedic-patro/api-client";
import { useHomeRashifalSignPicker } from "@vedic-patro/features/home";
import { RashiGlyphIcon } from "@vedic-patro/ui/kit/panchanga";
import { deviceStore } from "@/lib/device-store";

const MY_SIGN_KEY = "rashifal.my-sign.v1";

/** The reader's own rashi, remembered on the phone once picked. `undefined` while it is read. */
function useMySign() {
  const [sign, setSign] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    void deviceStore.get<number>(MY_SIGN_KEY).then((v) => setSign(v ?? null));
  }, []);
  const choose = (id: number) => {
    setSign(id);
    void deviceStore.set(MY_SIGN_KEY, id);
  };
  return { sign, choose };
}

type Signs = { sign: RashifalSignBlock; taraLine?: string }[];

/**
 * The chosen rashi for the rashifal page: the reader's own (remembered on the phone) until they
 * turn the wheel or tap a sign. Every screen size shows the wheel and the chosen sign's card.
 */
export function useRashifalSignChoice(signs: Signs) {
  const my = useMySign();
  const blocks = signs.map((s) => s.sign);
  const picker = useHomeRashifalSignPicker(blocks, my.sign ?? undefined);
  const select = (i: number) => {
    picker.selectIndex(i);
    const n = blocks.length;
    const sign = blocks[((i % n) + n) % n];
    if (sign) my.choose(sign.id);
  };
  return {
    ready: blocks.length > 0 && my.sign !== undefined,
    picker,
    select,
    selected: signs[picker.selectedIndex],
    wheelItems: picker.thumbs.map((sign) => ({
      id: sign.id,
      name: sign.name,
      percentLabel: sign.percentLabel,
      glyph: <RashiGlyphIcon name={sign.glyphName} number={sign.id} size={34} />,
    })),
  };
}
