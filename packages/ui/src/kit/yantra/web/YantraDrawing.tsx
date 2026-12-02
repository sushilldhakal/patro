import type { YantraDrawingProps } from "../contract";

export function YantraDrawing({ frame, label }: YantraDrawingProps) {
  const [x, y, size] = frame.viewBox.split(" ").map(Number);
  return (
    <svg viewBox={frame.viewBox} className="aspect-square w-full rounded-2xl" role="img" aria-label={label}>
      <rect x={x} y={y} width={size} height={size} fill={frame.paper} />
      {frame.paths.map((p) => (
        <path key={p.key} d={p.d} stroke={p.stroke} fill={p.fill} strokeWidth={p.strokeWidth} strokeDasharray={p.dash} strokeLinejoin="round" />
      ))}
      {frame.labels.map((l) => (
        <text
          key={l.key}
          x={l.x}
          y={l.y + l.size * 0.35}
          fontSize={l.size}
          fontWeight={l.bold ? 700 : 500}
          textAnchor="middle"
          fill={l.fill}
          transform={l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : undefined}
        >
          {l.text}
        </text>
      ))}
    </svg>
  );
}
