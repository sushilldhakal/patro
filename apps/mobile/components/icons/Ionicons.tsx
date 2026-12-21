import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";
import { Ionicons as RealIonicons } from "@expo/vector-icons";
import { FILLED_IONICONS, iconStrokeWidth, lucideForIonicon, type IoniconLucideName } from "@vedic-patro/icons";
import { LucideNative, type LucideIconNode } from "./LucideNative";
import { __iconNode as ActivityNode } from "lucide-react/dist/esm/icons/activity.mjs";
import { __iconNode as ArrowDownNode } from "lucide-react/dist/esm/icons/arrow-down.mjs";
import { __iconNode as ArrowLeftNode } from "lucide-react/dist/esm/icons/arrow-left.mjs";
import { __iconNode as ArrowLeftRightNode } from "lucide-react/dist/esm/icons/arrow-left-right.mjs";
import { __iconNode as ArrowRightNode } from "lucide-react/dist/esm/icons/arrow-right.mjs";
import { __iconNode as ArrowUpNode } from "lucide-react/dist/esm/icons/arrow-up.mjs";
import { __iconNode as BanknoteNode } from "lucide-react/dist/esm/icons/banknote.mjs";
import { __iconNode as BookOpenNode } from "lucide-react/dist/esm/icons/book-open.mjs";
import { __iconNode as BriefcaseNode } from "lucide-react/dist/esm/icons/briefcase.mjs";
import { __iconNode as CalculatorNode } from "lucide-react/dist/esm/icons/calculator.mjs";
import { __iconNode as CalendarNode } from "lucide-react/dist/esm/icons/calendar.mjs";
import { __iconNode as CalendarDaysNode } from "lucide-react/dist/esm/icons/calendar-days.mjs";
import { __iconNode as ChartColumnNode } from "lucide-react/dist/esm/icons/chart-column.mjs";
import { __iconNode as CheckNode } from "lucide-react/dist/esm/icons/check.mjs";
import { __iconNode as ChevronDownNode } from "lucide-react/dist/esm/icons/chevron-down.mjs";
import { __iconNode as ChevronLeftNode } from "lucide-react/dist/esm/icons/chevron-left.mjs";
import { __iconNode as ChevronRightNode } from "lucide-react/dist/esm/icons/chevron-right.mjs";
import { __iconNode as ChevronUpNode } from "lucide-react/dist/esm/icons/chevron-up.mjs";
import { __iconNode as CircleNode } from "lucide-react/dist/esm/icons/circle.mjs";
import { __iconNode as CircleAlertNode } from "lucide-react/dist/esm/icons/circle-alert.mjs";
import { __iconNode as CircleArrowDownNode } from "lucide-react/dist/esm/icons/circle-arrow-down.mjs";
import { __iconNode as CircleArrowLeftNode } from "lucide-react/dist/esm/icons/circle-arrow-left.mjs";
import { __iconNode as CircleArrowRightNode } from "lucide-react/dist/esm/icons/circle-arrow-right.mjs";
import { __iconNode as CircleCheckNode } from "lucide-react/dist/esm/icons/circle-check.mjs";
import { __iconNode as CircleHelpNode } from "lucide-react/dist/esm/icons/circle-question-mark.mjs";
import { __iconNode as CircleMinusNode } from "lucide-react/dist/esm/icons/circle-minus.mjs";
import { __iconNode as CirclePlusNode } from "lucide-react/dist/esm/icons/circle-plus.mjs";
import { __iconNode as CircleUserNode } from "lucide-react/dist/esm/icons/circle-user.mjs";
import { __iconNode as CircleXNode } from "lucide-react/dist/esm/icons/circle-x.mjs";
import { __iconNode as ClockNode } from "lucide-react/dist/esm/icons/clock.mjs";
import { __iconNode as CloudNode } from "lucide-react/dist/esm/icons/cloud.mjs";
import { __iconNode as CloudDownloadNode } from "lucide-react/dist/esm/icons/cloud-download.mjs";
import { __iconNode as CloudOffNode } from "lucide-react/dist/esm/icons/cloud-off.mjs";
import { __iconNode as CloudSunNode } from "lucide-react/dist/esm/icons/cloud-sun.mjs";
import { __iconNode as CompassNode } from "lucide-react/dist/esm/icons/compass.mjs";
import { __iconNode as DownloadNode } from "lucide-react/dist/esm/icons/download.mjs";
import { __iconNode as EllipsisNode } from "lucide-react/dist/esm/icons/ellipsis.mjs";
import { __iconNode as EyeNode } from "lucide-react/dist/esm/icons/eye.mjs";
import { __iconNode as EyeOffNode } from "lucide-react/dist/esm/icons/eye-off.mjs";
import { __iconNode as FastForwardNode } from "lucide-react/dist/esm/icons/fast-forward.mjs";
import { __iconNode as FileTextNode } from "lucide-react/dist/esm/icons/file-text.mjs";
import { __iconNode as FingerprintNode } from "lucide-react/dist/esm/icons/fingerprint-pattern.mjs";
import { __iconNode as FlagNode } from "lucide-react/dist/esm/icons/flag.mjs";
import { __iconNode as FlameNode } from "lucide-react/dist/esm/icons/flame.mjs";
import { __iconNode as Flower2Node } from "lucide-react/dist/esm/icons/flower-2.mjs";
import { __iconNode as GemNode } from "lucide-react/dist/esm/icons/gem.mjs";
import { __iconNode as GiftNode } from "lucide-react/dist/esm/icons/gift.mjs";
import { __iconNode as GitBranchNode } from "lucide-react/dist/esm/icons/git-branch.mjs";
import { __iconNode as GitCompareNode } from "lucide-react/dist/esm/icons/git-compare.mjs";
import { __iconNode as GlobeNode } from "lucide-react/dist/esm/icons/globe.mjs";
import { __iconNode as GraduationCapNode } from "lucide-react/dist/esm/icons/graduation-cap.mjs";
import { __iconNode as GripNode } from "lucide-react/dist/esm/icons/grip.mjs";
import { __iconNode as HeadphonesNode } from "lucide-react/dist/esm/icons/headphones.mjs";
import { __iconNode as HeartNode } from "lucide-react/dist/esm/icons/heart.mjs";
import { __iconNode as HouseNode } from "lucide-react/dist/esm/icons/house.mjs";
import { __iconNode as InfinityNode } from "lucide-react/dist/esm/icons/infinity.mjs";
import { __iconNode as InfoNode } from "lucide-react/dist/esm/icons/info.mjs";
import { __iconNode as LanguagesNode } from "lucide-react/dist/esm/icons/languages.mjs";
import { __iconNode as LayersNode } from "lucide-react/dist/esm/icons/layers.mjs";
import { __iconNode as LayoutGridNode } from "lucide-react/dist/esm/icons/layout-grid.mjs";
import { __iconNode as LeafNode } from "lucide-react/dist/esm/icons/leaf.mjs";
import { __iconNode as ListNode } from "lucide-react/dist/esm/icons/list.mjs";
import { __iconNode as LocateNode } from "lucide-react/dist/esm/icons/locate.mjs";
import { __iconNode as LockNode } from "lucide-react/dist/esm/icons/lock.mjs";
import { __iconNode as LogOutNode } from "lucide-react/dist/esm/icons/log-out.mjs";
import { __iconNode as MailNode } from "lucide-react/dist/esm/icons/mail.mjs";
import { __iconNode as MapPinNode } from "lucide-react/dist/esm/icons/map-pin.mjs";
import { __iconNode as Maximize2Node } from "lucide-react/dist/esm/icons/maximize-2.mjs";
import { __iconNode as MenuNode } from "lucide-react/dist/esm/icons/menu.mjs";
import { __iconNode as Minimize2Node } from "lucide-react/dist/esm/icons/minimize-2.mjs";
import { __iconNode as MinusNode } from "lucide-react/dist/esm/icons/minus.mjs";
import { __iconNode as MoonNode } from "lucide-react/dist/esm/icons/moon.mjs";
import { __iconNode as MusicNode } from "lucide-react/dist/esm/icons/music.mjs";
import { __iconNode as NavigationNode } from "lucide-react/dist/esm/icons/navigation.mjs";
import { __iconNode as OrbitNode } from "lucide-react/dist/esm/icons/orbit.mjs";
import { __iconNode as PaletteNode } from "lucide-react/dist/esm/icons/palette.mjs";
import { __iconNode as PauseNode } from "lucide-react/dist/esm/icons/pause.mjs";
import { __iconNode as PencilNode } from "lucide-react/dist/esm/icons/pencil.mjs";
import { __iconNode as PlaneNode } from "lucide-react/dist/esm/icons/plane.mjs";
import { __iconNode as PlayNode } from "lucide-react/dist/esm/icons/play.mjs";
import { __iconNode as PlusNode } from "lucide-react/dist/esm/icons/plus.mjs";
import { __iconNode as RefreshCwNode } from "lucide-react/dist/esm/icons/refresh-cw.mjs";
import { __iconNode as RewindNode } from "lucide-react/dist/esm/icons/rewind.mjs";
import { __iconNode as ScanNode } from "lucide-react/dist/esm/icons/scan.mjs";
import { __iconNode as ScissorsNode } from "lucide-react/dist/esm/icons/scissors.mjs";
import { __iconNode as SearchNode } from "lucide-react/dist/esm/icons/search.mjs";
import { __iconNode as ServerNode } from "lucide-react/dist/esm/icons/server.mjs";
import { __iconNode as ShieldNode } from "lucide-react/dist/esm/icons/shield.mjs";
import { __iconNode as SkipBackNode } from "lucide-react/dist/esm/icons/skip-back.mjs";
import { __iconNode as SkipForwardNode } from "lucide-react/dist/esm/icons/skip-forward.mjs";
import { __iconNode as SlidersHorizontalNode } from "lucide-react/dist/esm/icons/sliders-horizontal.mjs";
import { __iconNode as SmartphoneNode } from "lucide-react/dist/esm/icons/smartphone.mjs";
import { __iconNode as SmileNode } from "lucide-react/dist/esm/icons/smile.mjs";
import { __iconNode as SparklesNode } from "lucide-react/dist/esm/icons/sparkles.mjs";
import { __iconNode as SquareNode } from "lucide-react/dist/esm/icons/square.mjs";
import { __iconNode as StarNode } from "lucide-react/dist/esm/icons/star.mjs";
import { __iconNode as SunNode } from "lucide-react/dist/esm/icons/sun.mjs";
import { __iconNode as TelescopeNode } from "lucide-react/dist/esm/icons/telescope.mjs";
import { __iconNode as Trash2Node } from "lucide-react/dist/esm/icons/trash-2.mjs";
import { __iconNode as TriangleNode } from "lucide-react/dist/esm/icons/triangle.mjs";
import { __iconNode as TriangleAlertNode } from "lucide-react/dist/esm/icons/triangle-alert.mjs";
import { __iconNode as TypeNode } from "lucide-react/dist/esm/icons/type.mjs";
import { __iconNode as UserNode } from "lucide-react/dist/esm/icons/user.mjs";
import { __iconNode as WrenchNode } from "lucide-react/dist/esm/icons/wrench.mjs";
import { __iconNode as XNode } from "lucide-react/dist/esm/icons/x.mjs";
import { __iconNode as ZapNode } from "lucide-react/dist/esm/icons/zap.mjs";

import { neutral } from "@vedic-patro/design-tokens";
/**
 * Drop-in for `@expo/vector-icons`' `Ionicons` that draws the Lucide icon the
 * website uses for the same meaning (web renders Lucide everywhere), so native
 * screens stop looking like a different icon set. Names with no Lucide
 * counterpart (brand logos, rare glyphs) fall back to the real Ionicons.
 *
 * Which Lucide icon each name draws is shared with the website
 * (`IONICON_TO_LUCIDE` in @vedic-patro/icons); this file only holds the artwork.
 */
const NODES: Record<IoniconLucideName, LucideIconNode> = {
  "activity": ActivityNode,
  "arrow-down": ArrowDownNode,
  "arrow-left": ArrowLeftNode,
  "arrow-left-right": ArrowLeftRightNode,
  "arrow-right": ArrowRightNode,
  "arrow-up": ArrowUpNode,
  "banknote": BanknoteNode,
  "book-open": BookOpenNode,
  "briefcase": BriefcaseNode,
  "calculator": CalculatorNode,
  "calendar": CalendarNode,
  "calendar-days": CalendarDaysNode,
  "chart-column": ChartColumnNode,
  "check": CheckNode,
  "chevron-down": ChevronDownNode,
  "chevron-left": ChevronLeftNode,
  "chevron-right": ChevronRightNode,
  "chevron-up": ChevronUpNode,
  "circle": CircleNode,
  "circle-alert": CircleAlertNode,
  "circle-arrow-down": CircleArrowDownNode,
  "circle-arrow-left": CircleArrowLeftNode,
  "circle-arrow-right": CircleArrowRightNode,
  "circle-check": CircleCheckNode,
  "circle-help": CircleHelpNode,
  "circle-minus": CircleMinusNode,
  "circle-plus": CirclePlusNode,
  "circle-user": CircleUserNode,
  "circle-x": CircleXNode,
  "clock": ClockNode,
  "cloud": CloudNode,
  "cloud-download": CloudDownloadNode,
  "cloud-off": CloudOffNode,
  "cloud-sun": CloudSunNode,
  "compass": CompassNode,
  "download": DownloadNode,
  "ellipsis": EllipsisNode,
  "eye": EyeNode,
  "eye-off": EyeOffNode,
  "fast-forward": FastForwardNode,
  "file-text": FileTextNode,
  "fingerprint": FingerprintNode,
  "flag": FlagNode,
  "flame": FlameNode,
  "flower-2": Flower2Node,
  "gem": GemNode,
  "gift": GiftNode,
  "git-branch": GitBranchNode,
  "git-compare": GitCompareNode,
  "globe": GlobeNode,
  "graduation-cap": GraduationCapNode,
  "grip": GripNode,
  "headphones": HeadphonesNode,
  "heart": HeartNode,
  "house": HouseNode,
  "infinity": InfinityNode,
  "info": InfoNode,
  "languages": LanguagesNode,
  "layers": LayersNode,
  "layout-grid": LayoutGridNode,
  "leaf": LeafNode,
  "list": ListNode,
  "locate": LocateNode,
  "lock": LockNode,
  "log-out": LogOutNode,
  "mail": MailNode,
  "map-pin": MapPinNode,
  "maximize-2": Maximize2Node,
  "menu": MenuNode,
  "minimize-2": Minimize2Node,
  "minus": MinusNode,
  "moon": MoonNode,
  "music": MusicNode,
  "navigation": NavigationNode,
  "orbit": OrbitNode,
  "palette": PaletteNode,
  "pause": PauseNode,
  "pencil": PencilNode,
  "plane": PlaneNode,
  "play": PlayNode,
  "plus": PlusNode,
  "refresh-cw": RefreshCwNode,
  "rewind": RewindNode,
  "scan": ScanNode,
  "scissors": ScissorsNode,
  "search": SearchNode,
  "server": ServerNode,
  "shield": ShieldNode,
  "skip-back": SkipBackNode,
  "skip-forward": SkipForwardNode,
  "sliders-horizontal": SlidersHorizontalNode,
  "smartphone": SmartphoneNode,
  "smile": SmileNode,
  "sparkles": SparklesNode,
  "square": SquareNode,
  "star": StarNode,
  "sun": SunNode,
  "telescope": TelescopeNode,
  "trash-2": Trash2Node,
  "triangle": TriangleNode,
  "triangle-alert": TriangleAlertNode,
  "type": TypeNode,
  "user": UserNode,
  "wrench": WrenchNode,
  "x": XNode,
  "zap": ZapNode,
};

type Props = ComponentProps<typeof RealIonicons>;

function IoniconsImpl(props: Props) {
  const { name, size = 24, color = neutral.black, style } = props;
  const lucide = lucideForIonicon(name);
  const node = lucide ? NODES[lucide] : undefined;
  if (!node) return <RealIonicons {...props} />;
  // A platform colour object (iOS dynamic colours) has no lucide equivalent: those draw black.
  const ink = typeof color === "string" ? color : neutral.black;
  return (
    <LucideNative
      node={node}
      size={size}
      color={ink}
      fill={FILLED_IONICONS.has(name) ? ink : undefined}
      style={StyleSheet.flatten(style) ?? undefined}
      strokeWidth={iconStrokeWidth(size)}
    />
  );
}

export const Ionicons = Object.assign(IoniconsImpl, { glyphMap: RealIonicons.glyphMap });
