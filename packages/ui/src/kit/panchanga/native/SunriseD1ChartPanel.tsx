import { Box, Text } from "@vedic-patro/ui";
import { useSunriseD1Chart } from "@vedic-patro/features/panchanga";
import type { SunriseD1ChartPanelProps } from "../contract";

/** The sunrise chart stands on the page itself: a heading, then the chart at full width, no card around it. */
export function SunriseD1ChartPanel({ p, renderChart, renderLegend }: SunriseD1ChartPanelProps) {
  const chart = useSunriseD1Chart(p);
  if (!chart) return null;

  return (
    <Box className="gap-4 py-2">
      <Box className="gap-1">
        <Text className="text-2xl font-bold text-foreground">{chart.title}</Text>
        <Text className="text-sm text-muted-foreground">{chart.anchor}</Text>
      </Box>
      <Box className="items-center">{renderChart(chart.houses)}</Box>
      {chart.showStatusLegend ? renderLegend() : null}
    </Box>
  );
}
