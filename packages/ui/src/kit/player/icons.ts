import type { IconNode } from "@vedic-patro/ui/contract";

/** Lucide node lists for the player. Copied so neither half imports lucide-react. */
export const iconShare: IconNode = [
  ["circle", { cx: "18", cy: "5", r: "3" }],
  ["circle", { cx: "6", cy: "12", r: "3" }],
  ["circle", { cx: "18", cy: "19", r: "3" }],
  ["line", { x1: "8.59", x2: "15.42", y1: "13.51", y2: "17.49" }],
  ["line", { x1: "15.41", x2: "8.59", y1: "6.51", y2: "10.49" }],
];

export const iconListPlus: IconNode = [
  ["path", { d: "M11 12H3" }],
  ["path", { d: "M16 6H3" }],
  ["path", { d: "M16 18H3" }],
  ["path", { d: "M18 9v6" }],
  ["path", { d: "M21 12h-6" }],
];

export const iconTrash: IconNode = [
  ["path", { d: "M3 6h18" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" }],
];

export const iconCopy: IconNode = [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }],
];

export const iconBookmark: IconNode = [["path", { d: "m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" }]];

export const iconRepeat: IconNode = [
  ["path", { d: "m17 2 4 4-4 4" }],
  ["path", { d: "M3 11v-1a4 4 0 0 1 4-4h14" }],
  ["path", { d: "m7 22-4-4 4-4" }],
  ["path", { d: "M21 13v1a4 4 0 0 1-4 4H3" }],
];

export const iconRepeatOne: IconNode = [...iconRepeat, ["path", { d: "M11 10h1v4" }]];
