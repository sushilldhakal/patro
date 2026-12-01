import qrcode from "qrcode-generator";
import type { IconNode } from "@vedic-patro/ui/contract";

/** A QR code as an icon's artwork (24 × 24), with the quiet border scanners need. */
export function qrNode(text: string): IconNode {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const n = code.getModuleCount();
  const unit = 24 / (n + 8);
  let d = "";
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      if (code.isDark(row, col)) d += `M${((col + 4) * unit).toFixed(3)} ${((row + 4) * unit).toFixed(3)}h${unit.toFixed(3)}v${unit.toFixed(3)}h-${unit.toFixed(3)}z`;
    }
  }
  return [["path", { d }]];
}
