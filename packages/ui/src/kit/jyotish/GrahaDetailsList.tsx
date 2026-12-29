// The graha table, one copy for web and app (it uses only the shared primitives).
import { cn } from "@vedic-patro/design-tokens/cn";
import { kundaliDetailClasses } from "@vedic-patro/design-tokens/classes/kundali-detail-classes";
import { useGrahaDetailsList } from "@vedic-patro/features/kundali";
import { Box, Icon, Table, Text } from "@vedic-patro/ui";
import type { GrahaDetailsListProps } from "./contract";
import { iconRotateCcw } from "./icons";

const g = kundaliDetailClasses.grahaList;

export function GrahaDetailsList(props: GrahaDetailsListProps) {
  const list = useGrahaDetailsList(props);
  if (list.rows.length === 0) return null;
  const widths = [140, 180, 64, 160, 150, 120, 100, 100, 88];
  const columns = list.columns.map((c, i) => ({ key: c.key, header: c.label, width: widths[i] ?? 96 }));
  return (
    <Table
      columns={columns}
      rows={list.rows}
      rowKey={(row) => row.key}
      renderCell={(row, column) => {
        if (column.key === "graha") {
          return (
            <Box className="flex-row items-center gap-1.5" webClassName="inline-flex">
              {row.isLagna ? null : props.renderGraha({ graha: row.key, size: 22 })}
              <Text className={g.name}>{row.name}</Text>
              {row.retrograde ? (
                <Text className={cn(g.retroBadge, g.retroText, "inline-flex")}>
                  <Icon node={iconRotateCcw} size={10} tone="secondary" /> {list.retroLabel}
                </Text>
              ) : null}
            </Box>
          );
        }
        if (column.key === "rashi_lon") return <Text className={g.dms}><Text className={g.dmsDeg}>{row.deg}</Text> <Text className={g.dmsRashi}>{row.rashiName}</Text> {row.min} {row.sec}</Text>;
        if (column.key === "bhava") return <Text className={g.bhava}>{row.bhava}</Text>;
        if (column.key === "nak") return <Text>{row.nakName} {row.pada}</Text>;
        if (column.key === "lord_sub") return <Text>{row.nakLord.name} / {row.subLord.name}</Text>;
        if (column.key === "owner") return <Text>{row.owner.name}{row.owner.bhava ? ` ${row.owner.bhava}` : ""}</Text>;
        if (column.key === "rel") return <Text>{row.relation}</Text>;
        if (column.key === "dignity") return <Text>{row.dignity}</Text>;
        return <Text>{row.rules}</Text>;
      }}
    />
  );
}
