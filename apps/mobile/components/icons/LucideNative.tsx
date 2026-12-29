import { View, type StyleProp, type ViewStyle } from "react-native";
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Polyline,
  Rect,
} from "react-native-svg";

export type LucideIconNode = ReadonlyArray<readonly [string, Record<string, string | number>]>;

/**
 * Renders a Lucide icon's own node data with react-native-svg — the same
 * artwork (24 × 24 grid, round caps and joins) the website draws with
 * `lucide-react`, so native icons are identical to web instead of the nearest
 * Ionicons look-alike.
 */
export function LucideNative({
  node,
  size,
  color,
  strokeWidth = 1.75,
  fill,
  style,
}: {
  node: LucideIconNode;
  size: number;
  color: string;
  strokeWidth?: number;
  /** Solid glyphs (a filled star, flame…). */
  fill?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const svg = (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <G
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={fill ?? "none"}
      >
        {node.map(([tag, a], i) => {
          // Lucide's node data: one SVG element and its attributes (numbers or numeric strings) per entry.
          switch (tag) {
            case "path":
              return <Path key={i} d={String(a.d ?? "")} />;
            case "circle":
              return <Circle key={i} cx={a.cx} cy={a.cy} r={a.r} {...(a.fill === "currentColor" ? { fill: color } : null)} />;
            case "ellipse":
              return <Ellipse key={i} cx={a.cx} cy={a.cy} rx={a.rx} ry={a.ry} />;
            case "rect":
              return <Rect key={i} x={a.x} y={a.y} width={a.width} height={a.height} rx={a.rx} ry={a.ry} />;
            case "line":
              return <Line key={i} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} />;
            case "polyline":
              return <Polyline key={i} points={String(a.points ?? "")} />;
            case "polygon":
              return <Polygon key={i} points={String(a.points ?? "")} />;
            default:
              return null;
          }
        })}
      </G>
    </Svg>
  );
  // The caller's style (margins, transforms) goes on a wrapper: react-native-svg's web typings refuse a style object.
  return style ? <View style={style}>{svg}</View> : svg;
}
