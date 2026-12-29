import { useRef, type ComponentRef } from "react";
import { View } from "react-native";
import { Trans } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { kundaliDetailClasses } from "@vedic-patro/design-tokens/classes/kundali-detail-classes";
import { useShantiVidhiPanel } from "@vedic-patro/features/shanti";
import { Grid, Box, Icon, Pressable, Table, Text } from "@vedic-patro/ui";
import { YantraDrawing } from "../../yantra/native/YantraDrawing";
import type { ShantiVidhiPanelProps } from "../contract";
import { iconBookOpen, iconCalendarClock, iconChevronDown, iconChevronUp, iconClock, iconCoins, iconCompass, iconFlame, iconSparkles, iconStar, iconUserRound } from "../icons";

const sh = kundaliDetailClasses.shanti;
const TILE = { samidha: iconFlame, gem: iconStar, metal: iconSparkles, deity: iconFlame, pratyadhidevata: iconUserRound, disha: iconCompass, pooja: iconSparkles } as const;
const REMEDY = {
  shanti: cn(sh.remedyShanti, sh.remedyShantiText),
  strengthen: cn(sh.remedyStrengthen, sh.remedyStrengthenText),
  pacify: cn(sh.remedyPacify, sh.remedyPacifyText),
  pacify_transit: cn(sh.remedyPacify, sh.remedyPacifyText),
  soothe: cn(sh.remedySoothe, sh.remedySootheText),
} as const;

export function ShantiVidhiPanel({ grahaShanti, isError = false, renderGraha, scrollIntoView, onOpenYantra }: ShantiVidhiPanelProps) {
  const detailRef = useRef<ComponentRef<typeof View>>(null);
  const panel = useShantiVidhiPanel({
    grahaShanti,
    isError,
    scrollToDetail: () => scrollIntoView?.(detailRef.current),
  });
  const { detail, copy } = panel;
  const columns = panel.reference.columns.map((label, i) => ({ key: String(i), header: label, width: i === 0 ? 140 : 110 }));
  return (
    <Box className={sh.root}>
      {panel.status === "error" ? <Text className={cn(sh.errorBox, sh.errorText)}>{copy.loadError}</Text> : null}
      {panel.status === "findings" ? panel.groups.map((group) => (
        <Box key={group.tier}>
          <Pressable onPress={group.toggle} className={cn(sh.groupToggle, sh.groupToggleText, "w-full")}>
            <Text>{group.title}</Text>
            <Icon node={group.open ? iconChevronUp : iconChevronDown} size={16} tone="muted" />
          </Pressable>
          {group.open ? (
            <Grid cols={{ base: 1, sm: 2 }} gap={12}>
              {group.cards.map((card) => (
                /* Step and badge share a row, the graha sits beside its name, and the button
                   is sized to its label: stacked loose, the badge stretched full width, the
                   graha dot floated on a line of its own and the button text wrapped. */
                <Box key={card.key} className={sh.finding}>
                  <Box className={sh.findingHead}>
                    <Text className={sh.findingStep}>{card.step}</Text>
                    <Box className={cn("self-start", sh.remedyBadge, REMEDY[card.remedy])}>
                      <Text className={cn(sh.remedyBadgeText, REMEDY[card.remedy], "bg-transparent")}>{card.remedyLabel}</Text>
                    </Box>
                  </Box>
                  <Box className={sh.findingGraha}>
                    {renderGraha({ graha: card.graha, size: 28 })}
                    <Text className={sh.findingName}>{card.name}</Text>
                  </Box>
                  <Text className={sh.findingReason}>{card.reason}</Text>
                  <Pressable onPress={() => panel.selectFinding(card.graha)} className={cn("self-start", sh.findingButton)}>
                    <Text className={sh.findingButtonText}>{card.viewLabel}</Text>
                  </Pressable>
                </Box>
              ))}
            </Grid>
          ) : null}
        </Box>
      )) : null}
      {panel.status !== "error" && panel.status !== "findings" ? <Text className={cn(sh.emptyBox, sh.emptyText)}>{copy.empty}</Text> : null}
      <Text className={sh.basisNote}>{copy.basisNote}</Text>
      <Grid cols={{ base: 3, sm: 5, lg: 9 }} gap={8}>
        {panel.selector.map((g) => (
          <Pressable key={g.key} onPress={() => panel.select(g.key)} className={cn(sh.selector, g.active ? cn(sh.selectorActive, sh.selectorTextActive) : cn(sh.selectorIdle, sh.selectorTextIdle))}>
            {renderGraha({ graha: g.key, size: 28 })}
            <Text className={sh.selectorText}>{g.name}</Text>
          </Pressable>
        ))}
      </Grid>
      <View ref={detailRef} className={cn(sh.detail, "scroll-mt-20")}>
        <View className="h-1.5 w-full" style={{ backgroundColor: detail.colorHex }} />
        <Box className={sh.detailHead} webClassName="flex">
          {renderGraha({ graha: detail.key, size: 40 })}
          <Box>
            <Text as="h2" className={sh.detailTitle}>{detail.title}</Text>
            <Text className={sh.detailSubtitle}>{detail.subtitle}</Text>
          </Box>
          {/* Icon and label in a row: an icon nested inside a Text does not lay out on native. */}
          <Box className={sh.pills}>
            <Box className={sh.pill}>
              <Icon node={iconCalendarClock} size={14} tone="secondary" />
              <Text className={sh.pillText}>{detail.vaara}</Text>
            </Box>
            <Box className={sh.pill}>
              <Icon node={iconClock} size={14} tone="secondary" />
              <Text className={sh.pillText}>{detail.samaya}</Text>
            </Box>
            <Box className={sh.pill}>
              <Text className={sh.pillText}>{detail.color}</Text>
            </Box>
          </Box>
        </Box>
        <Box className={sh.detailBody}>
        <Grid cols={{ base: 1, lg: 2 }} gap={16}>
          <Box className={sh.yantraStage}>
            <Text className={sh.yantraLabel}>{copy.yantraHeading}</Text>
            <Box className={sh.yantraFrame}>
              <YantraDrawing frame={detail.ankFrame} label={detail.title} />
            </Box>
          </Box>
          <Box className="flex flex-col gap-4">
            <Box className={sh.mantraBox}>
              <Text className={sh.mantraLabel}>{copy.beejaHeading}</Text>
              <Text className={sh.mantraBig}>{detail.beejMantra}</Text>
              <Text className={sh.japa}><Trans i18nKey={detail.japaLine.i18nKey} values={detail.japaLine.values} components={{ v: <Text className={sh.japaValue} /> }} /></Text>
              <Text className={sh.mantraLabel}>{copy.vedicHeading}</Text>
              <Text className={sh.vedic}>{detail.vedicMantra}</Text>
              <Text className={sh.mantraLabel}>{copy.tantrikHeading}</Text>
              <Text className={sh.mantraBig}>{detail.tantrikMantra}</Text>
            </Box>
            <Box className={sh.stotramBox}>
              <Box className={sh.stotramHead}>
                <Icon node={iconBookOpen} size={16} tone="secondary" />
                <Text className={sh.tileLabel}>{copy.stotramHeading}</Text>
              </Box>
              <Text className={sh.stotram}>{detail.stotram}</Text>
            </Box>
          </Box>
        </Grid>
        {detail.figures.length > 0 ? (
          <Box className="flex flex-col gap-2">
            <Text className={sh.figureHeading}>{copy.relatedYantras}</Text>
            <Grid cols={{ base: 2, sm: 3 }} gap={12}>
              {detail.figures.map((fig) => {
                const picture = (
                  <>
                    <YantraDrawing frame={fig.frame} label={fig.label} />
                    <Text className={sh.figureLabel}>{fig.label}</Text>
                  </>
                );
                return onOpenYantra ? (
                  <Pressable key={fig.id} onPress={() => onOpenYantra(fig.id)} label={fig.label} className={sh.figureCard}>
                    {picture}
                  </Pressable>
                ) : (
                  <Box key={fig.id} className={sh.figureCard}>{picture}</Box>
                );
              })}
            </Grid>
          </Box>
        ) : null}
        <Grid cols={{ base: 1, sm: 2, lg: 3 }} gap={12}>
          {detail.tiles.map((tile) => (
            <Box key={tile.key} className={sh.tile} webClassName="flex">
              <Icon node={TILE[tile.key]} size={16} tone="secondary" />
              <Text className={sh.tileLabel}>{tile.label}</Text>
              <Text className={sh.tileValue}>{tile.value}</Text>
            </Box>
          ))}
        </Grid>
        <Text className={cn(sh.noteBox, sh.noteText)}><Text className={sh.noteLabel}>{copy.gemDetailLabel}</Text> {detail.gemDetail}</Text>
        <Box className="flex-row items-center gap-1.5">
          <Icon node={iconCoins} size={16} tone="secondary" />
          <Text className={sh.donationTitle}>{copy.donationItems}</Text>
        </Box>
        <Box className={sh.donationList}>
          {detail.daan.map((item, idx) => <Text key={`${item}-${idx}`} className={cn(sh.donationChip, sh.donationChipText)}>{item}</Text>)}
        </Box>
        <Text className={cn(sh.noteBox, sh.noteText)}><Text className={sh.noteLabel}>{copy.useLabel}</Text> {detail.remedy}</Text>
        </Box>
      </View>
      <Text as="h3" className={sh.refTitle}>{copy.referenceTitle}</Text>
      <Table
        columns={columns}
        rows={panel.reference.rows}
        rowKey={(row) => row.key}
        renderCell={(row, column) => {
          const values = [row.name, row.vaara, row.beejMantra, row.japa, row.samidha, row.gem, row.metal, row.daan];
          if (column.key === "0") return <Pressable onPress={() => panel.select(row.key)}>{renderGraha({ graha: row.key, size: 22 })}<Text>{row.name}</Text></Pressable>;
          return <Text>{values[Number(column.key)]}</Text>;
        }}
      />
      <Text className={sh.refNote}>{copy.disclaimer}</Text>
    </Box>
  );
}
