import { View } from "react-native";
import Svg, { Path, Rect, Text as SvgText } from "react-native-svg";
import { svgFonts } from "../../../native/svg-font";
import type { YantraDrawingProps } from "../contract";

export function YantraDrawing({ frame, label }: YantraDrawingProps) {
  const [x, y, size] = frame.viewBox.split(" ").map(Number);
  return (
    <View className="aspect-square w-full overflow-hidden rounded-2xl">
      <Svg viewBox={frame.viewBox} width="100%" height="100%" accessibilityRole="image" accessibilityLabel={label}>
        <Rect x={x} y={y} width={size} height={size} fill={frame.paper} />
        {frame.paths.map((p) => (
          <Path key={p.key} d={p.d} stroke={p.stroke} fill={p.fill} strokeWidth={p.strokeWidth} strokeDasharray={p.dash} strokeLinejoin="round" />
        ))}
        {frame.labels.map((l) => (
          <SvgText
            key={l.key}
            x={l.x}
            y={l.y + l.size * 0.35}
            fontSize={l.size}
            fontFamily={l.bold ? svgFonts.bold : svgFonts.medium}
            textAnchor="middle"
            fill={l.fill}
            transform={l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : undefined}
          >
            {l.text}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}
