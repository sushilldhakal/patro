import type { ComponentType, ReactNode } from "react";
import type { PersonKind } from "@vedic-patro/domain/family/family-tree";
import type { FamilyLineBox } from "@vedic-patro/drawing/family/family-layout";
import type { FamilyPlatform } from "./platform";
import type { FamilyJoin, FamilyList, FamilyTreePage } from "@vedic-patro/features/banshabali";

/** One thing placed on the drawing, drawn only while it is in sight. */
export type CanvasItem = {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** A person: zoomed far out they are a plain block of this kind. */
  tone?: PersonKind;
  /** Left out by the filter: drawn faint. */
  faded?: boolean;
  /** Shown on the block when zoomed far out: the first name. */
  short?: string;
  render: () => ReactNode;
};

export type CanvasRow = { key: string; x: number; y: number; title: string; label: string; current: boolean };

/** The drawing a tree is read on: drag to move, pinch to zoom out to the whole family and back in. */
export type FamilyCanvasProps = {
  width: number;
  height: number;
  /** Lines under the items. */
  lines: FamilyLineBox[];
  items: CanvasItem[];
  /** The generations, beside the drawing: they follow it up and down, and a tap goes to one. */
  rows: CanvasRow[];
  /** Bring this item into the middle (moved by `shift`, so a couple is); a new `n` asks again. */
  target: { key: string; shift: number; n: number } | null;
  /** Who the locate button goes to. */
  home: { key: string; shift: number } | null;
  labels: { zoomIn: string; zoomOut: string; fit: string; locate: string; map: string; drawing: string };
  /** A control above the others on the right. */
  corner?: ReactNode;
};

export type FamilyTab = { key: string; label: string; icon: "tree" | "both" | "origins"; active: boolean; onPress: () => void };

/** Two thumbs on one line: a first and a last whole number. */
export type RangeSliderProps = { min: number; max: number; from: number; to: number; fromLabel: string; toLabel: string; onPreview: (from: number, to: number) => void; onChange: (from: number, to: number) => void };

export type { FamilyPlatform };

export type FamilyTreeProps = {
  page: FamilyTreePage;
  /** Hands a link to the phone's share sheet or the clipboard; true when it was copied. */
  onShare: (text: string, url: string) => Promise<boolean>;
  onSignIn: () => void;
  platform: FamilyPlatform;
  /** Where invitation links open. */
  siteUrl: string;
  /** The app's own page tabs, when the platform has them. */
  Tabs?: ComponentType<{ tabs: FamilyTab[] }>;
};

export type FamilyListProps = { page: FamilyList; onSignIn: () => void };
export type FamilyJoinProps = { page: FamilyJoin; onSignIn: () => void; onHome: () => void };
