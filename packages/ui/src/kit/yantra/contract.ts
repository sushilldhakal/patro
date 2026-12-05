import type { ReactNode } from "react";
import type { YantraFrame } from "@vedic-patro/drawing/yantra/yantra-frame";

export type YantraDrawingProps = {
  frame: YantraFrame;
  /** Accessible name of the picture. */
  label: string;
};

export type YantraKit = {
  YantraDrawing: (props: YantraDrawingProps) => ReactNode;
};
