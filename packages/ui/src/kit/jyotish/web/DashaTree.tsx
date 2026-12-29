import type { DashaSystem } from "@vedic-patro/api-client";
import type { SpanWithChildren } from "@vedic-patro/read-models/jyotish/kundali/dasha-tree";
import { cn } from "@vedic-patro/design-tokens/cn";
import { kundaliDetailClasses } from "@vedic-patro/design-tokens/classes/kundali-detail-classes";
import { DASHA_MAX_LEVEL, useDashaNode, useDashaTree, type DashaChainRow } from "@vedic-patro/features/kundali";
import { Box, Icon, Text } from "@vedic-patro/ui";
import type { DashaTreeProps, GrahaSlot } from "../contract";
import { iconArrowDown, iconArrowRight, iconChevronDown, iconChevronRight } from "../icons";
import { accent, dot } from "../dasha-colors";

const tree = kundaliDetailClasses.dashaTree;
type Copy = ReturnType<typeof useDashaTree>["copy"];

function Progress({ pct }: { pct: number }) {
  return (
    <Box className={tree.progressTrack}>
      <Box className={tree.progressFill} widthPercent={pct} />
    </Box>
  );
}

function ChainRow({ row, copy, renderGraha }: { row: DashaChainRow; copy: Copy; renderGraha: GrahaSlot }) {
  return (
    <Box className={tree.detail}>
      <Box className={tree.detailHead} webClassName="flex">
        {row.graha ? renderGraha({ graha: row.graha, size: 26 }) : null}
        <Text className={tree.detailTitle}>{row.name}<Text className={tree.detailLevel}> — {row.level}</Text></Text>
        {row.running ? <Text className={cn(tree.runningBadge, tree.runningBadgeText)}>{copy.running}</Text> : null}
      </Box>
      <Box className={tree.detailFlowRow}><Icon node={iconArrowRight} size={14} tone="muted" /><Text className={tree.detailFlowText}>{row.start}</Text></Box>
      <Box className={tree.detailFlowRow}><Icon node={iconArrowRight} size={14} tone="foreground" /><Text className={tree.detailFlowText}>{row.end}</Text></Box>
      <Text className={tree.detailTotalText}>{copy.total} — <Text className={tree.detailStrong}>{row.total}</Text></Text>
      {row.left ? <Text className={tree.detailTotalText}>{copy.left} — <Text className={tree.detailStrong}>{row.left}</Text></Text> : null}
      {row.progress != null ? <Progress pct={row.progress} /> : null}
      {row.grid ? (
        <table className="mt-2 w-full min-w-[280px] border-collapse text-sm">
          <thead><tr>{row.grid.columns.map((col) => <th key={col} className={cn(tree.durationHeadCell, "border text-left")}>{col}</th>)}</tr></thead>
          <tbody><tr>{row.grid.values.map((value, i) => <td key={row.grid!.columns[i]} className={cn(tree.durationCell, tree.durationValue, "border")}>{value}</td>)}</tr></tbody>
        </table>
      ) : null}
    </Box>
  );
}

function Node({ span, level, now, timeZone, isLast, system, maxLevel, copy }: {
  span: SpanWithChildren; level: number; now: number; timeZone?: string; isLast?: boolean; system: DashaSystem; maxLevel: number; copy: Copy;
}) {
  const node = useDashaNode({ span, level, now, timeZone, system, maxLevel });
  return (
    <li className={cn("relative", level === 0 ? "pb-4" : "pb-2", level > 0 && "ml-1")}>
      <span className={cn("absolute top-[1.125rem] z-10 rounded-full border-2 border-background", level === 0 ? "size-3.5" : "size-2.5", node.running ? "bg-secondary ring-2 ring-secondary/35" : dot(span.lord, system))} />
      <article className={cn("ml-5 overflow-hidden rounded-xl border", accent(span.lord, system), node.running && "border-secondary/40 ring-1 ring-secondary/20", isLast && !node.open ? "" : "")}>
        <button type="button" onClick={node.toggle} disabled={!node.expandable} aria-expanded={node.expandable ? node.open : undefined} className="w-full px-3 py-2.5 text-left">
          <span className={cn(tree.spanHead, "flex")}>
            {node.expandable ? <Icon node={node.open ? iconChevronDown : iconChevronRight} size={14} tone="muted" /> : <span className="w-3.5" />}
            <Text className={tree.spanLord}>{node.name}</Text>
            <Text className={tree.spanMeta}>{node.level} · {node.duration}</Text>
            {node.running ? <Text className={cn(tree.runningBadge, tree.runningBadgeText)}>{copy.running}</Text> : null}
          </span>
          <Text as="p" className={kundaliDetailClasses.prose.bodyTight}><Text className={tree.momentLabel}>{copy.begin}</Text> <Text className={tree.momentValue}>{node.start}</Text></Text>
          <Text as="p" className={kundaliDetailClasses.prose.bodyTight}><Text className={tree.momentLabel}>{copy.end}</Text> <Text className={tree.momentValue}>{node.end}</Text></Text>
          {node.progress != null ? <Progress pct={node.progress} /> : null}
        </button>
        {node.children ? (
          <Box className={tree.childrenBox}>
            <ul className="relative ml-3 flex flex-col">
              {node.children.map((child, i) => (
                <Node key={`${child.lord}-${child.start.getTime()}-${i}`} span={child} level={level + 1} now={now} timeZone={timeZone} isLast={i === node.children!.length - 1} system={system} maxLevel={maxLevel} copy={copy} />
              ))}
            </ul>
          </Box>
        ) : null}
      </article>
    </li>
  );
}

export function DashaTree({ tree: roots, timeZone, system = "vimshottari", maxLevel = DASHA_MAX_LEVEL, cycleYears, renderGraha }: DashaTreeProps) {
  const dasha = useDashaTree({ tree: roots, timeZone, system, maxLevel, cycleYears });
  return (
    <Box className="gap-5">
      {dasha.chain.length > 0 ? (
        <Box className="gap-2">
          <Box className={tree.runningHead} webClassName="flex">
            <Text className={tree.runningTitle}>{dasha.copy.runningDasha}</Text>
            {dasha.cycle ? <Text className={cn(tree.cycleChip, tree.cycleChipText)}>{dasha.cycle}</Text> : null}
          </Box>
          <Box className={tree.pathBox}>
            {dasha.chain.map((row, i) => (
              <Box key={row.key}>
                {i > 0 ? <Box className="items-center py-0.5"><Icon node={iconArrowDown} size={16} tone="muted" /></Box> : null}
                <ChainRow row={row} copy={dasha.copy} renderGraha={renderGraha} />
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
      {dasha.range ? (
        <Text className={cn(tree.range, tree.rangeText)}>
          <Text className={tree.rangeLabel}>{dasha.copy.from}</Text> <Text className={tree.rangeValue}>{dasha.range.from}</Text>
          {" → "}
          <Text className={tree.rangeLabel}>{dasha.copy.to}</Text> <Text className={tree.rangeValue}>{dasha.range.to}</Text>
        </Text>
      ) : null}
      <Box>
        <Text className={tree.timelineLabel}>{dasha.copy.fullTimeline}</Text>
        <ol className="relative m-0 list-none pl-3">
          {dasha.mahadashas.map((span, i) => (
            <Node key={`${span.lord}-${span.start.getTime()}-${i}`} span={span} level={0} now={dasha.now} timeZone={timeZone} isLast={i === dasha.mahadashas.length - 1} system={system} maxLevel={maxLevel} copy={dasha.copy} />
          ))}
        </ol>
      </Box>
    </Box>
  );
}
