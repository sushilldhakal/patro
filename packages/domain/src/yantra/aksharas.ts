/**
 * Splits Devanagari into aksharas (one written syllable each: a consonant cluster joined by virama,
 * or a vowel, with its vowel sign, anusvara, chandrabindu or visarga) so each can be placed on its
 * own around a yantra's ring. Spaces are dropped; `null` marks where a word ended.
 */
const isMark = (c: number) =>
  (c >= 0x0900 && c <= 0x0903) || c === 0x093c || (c >= 0x093a && c <= 0x094c) || (c >= 0x094e && c <= 0x094f) || c === 0x0962 || c === 0x0963;

export function splitAksharas(text: string): (string | null)[] {
  const out: (string | null)[] = [];
  let cur = "";
  let joinNext = false;
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (ch === " ") {
      if (cur) out.push(cur);
      cur = "";
      if (out.length && out[out.length - 1] !== null) out.push(null);
      continue;
    }
    if (c === 0x094d) {
      cur += ch;
      joinNext = true;
    } else if (isMark(c) || joinNext) {
      cur += ch;
      joinNext = false;
    } else {
      if (cur) out.push(cur);
      cur = ch;
    }
  }
  if (cur) out.push(cur);
  return out;
}
