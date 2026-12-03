import { Box, Pressable, Text } from "@vedic-patro/ui";
import { usePlanetEvents } from "@vedic-patro/features/panchanga";
import type { PlanetEventsPanelProps } from "../contract";

/** What is coming in the sky, as a timeline on the page: a dot per event on a rail, the countdown on the right. */
export function PlanetEventsPanel({ jdUt, refDateAd, location, onViewMore }: PlanetEventsPanelProps) {
  const panel = usePlanetEvents({ jdUt, refDateAd, location, showViewMore: Boolean(onViewMore) });

  return (
    <Box className="gap-3 py-2">
      <Box nativeClassName="flex-row" className="items-center justify-between gap-2">
        <Text as="h2" className="text-2xl font-bold text-foreground">
          {panel.title}
        </Text>
        {onViewMore && panel.viewMore ? (
          <Pressable onPress={onViewMore} className="shrink-0 rounded-full bg-secondary/10 px-3.5 py-1.5" nativeClassName="active:opacity-80">
            <Text className="text-sm font-semibold text-secondary">{panel.viewMore}</Text>
          </Pressable>
        ) : null}
      </Box>

      {panel.stateText ? <Text className="py-4 text-sm text-muted-foreground">{panel.stateText}</Text> : null}

      {panel.status === "ready" ? (
        <Box>
          {panel.events.map((event, i) => (
            <Box key={event.key} nativeClassName="flex-row" className="gap-3">
              <Box className="w-3 items-center">
                <Box className={i === 0 ? "h-3 w-3 rounded-full bg-secondary" : "h-3 w-3 rounded-full border-2 border-secondary bg-background"} />
                {i < panel.events.length - 1 ? <Box className="w-px flex-1 bg-border" /> : null}
              </Box>
              <Box nativeClassName="flex-row" className="min-w-0 flex-1 items-start justify-between gap-3 pb-5">
                <Box className="min-w-0 flex-1 gap-0.5">
                  <Text className="text-base font-semibold text-foreground">{event.text}</Text>
                  <Text className="font-mono text-sm text-muted-foreground">{event.time}</Text>
                </Box>
                <Box className="rounded-full bg-muted/60 px-2.5 py-1">
                  <Text className="font-mono text-sm font-semibold text-foreground">{event.rel}</Text>
                </Box>
              </Box>
            </Box>
          ))}
        </Box>
      ) : null}
    </Box>
  );
}
