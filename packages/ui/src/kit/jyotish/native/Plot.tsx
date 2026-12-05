import { useWindowDimensions } from "react-native";
import { Box, Text } from "@vedic-patro/ui";
import type { CardinalWall } from "@vedic-patro/domain/vastu/vastu";
import { VASTU_INK } from "@vedic-patro/domain/vastu/vastu";
import { CX, CY } from "@vedic-patro/drawing/vastu/vastu-purusha-wheel";
import { VASTU_STATUS_MARK, usePlotPlanner } from "@vedic-patro/features/vastu";
import { cn } from "@vedic-patro/design-tokens/cn";
import { vastuClasses } from "@vedic-patro/design-tokens/classes/vastu-classes";
import type { PlotPlannerProps } from "../contract";
import { HouseSketch } from "./HouseSketch";
import { Field, FormSection } from "./Forms";
import { useLocale } from "@vedic-patro/i18n/react";
import { MeasureInput, Segmented } from "./FormControls";
import { iconCompass, iconScrollText, iconSparkles } from "../icons";


const center = { cx: CX, cy: CY };
const marks = { good: VASTU_STATUS_MARK.good, bad: VASTU_STATUS_MARK.bad };

export function PlotPlanner({ storage, offline, renderOwner, renderRequirements, sketchSize }: PlotPlannerProps) {
  const { t } = useLocale();
  const { width } = useWindowDimensions();
  const edge = sketchSize ?? Math.round(Math.min(900, Math.max(240, width - 56)));
  const v = usePlotPlanner({ storage, offline });
  const { copy, plot, errors } = v;
  return (
    // Step by step, in the profile form's cards: the plot, what the house needs, then the layout and
    // its checks, and last the owner's auspicious date.
    <Box className="gap-4">
      <FormSection icon={iconCompass} title={copy.heading} blurb={copy.blurb}>
        <Box nativeClassName="flex-row" className="gap-3">
          <Box className="min-w-0 flex-1">
            <Field label={copy.lengthLabel}>
              <MeasureInput label={copy.lengthLabel} unit={t("vastu.plot.unit_m")} value={plot.length} invalid={errors.length} onChange={(length) => v.update({ length })} />
            </Field>
          </Box>
          <Box className="min-w-0 flex-1">
            <Field label={copy.breadthLabel}>
              <MeasureInput label={copy.breadthLabel} unit={t("vastu.plot.unit_m")} value={plot.breadth} invalid={errors.breadth} onChange={(breadth) => v.update({ breadth })} />
            </Field>
          </Box>
        </Box>
        <Field label={copy.facingLabel}>
          <Segmented
            label={copy.facingLabel}
            value={plot.facing}
            options={v.facingOptions.map((option) => ({ id: option.value, label: option.label }))}
            onChange={(facing) => v.update({ facing: facing as CardinalWall })}
          />
        </Field>
        {copy.rangeError ? <Text className={vastuClasses.destructiveText}>{copy.rangeError}</Text> : null}
      </FormSection>
      {renderRequirements({ plan: v.house, onChange: v.updateHouse })}
      <FormSection icon={iconSparkles} title={copy.layoutHeading} blurb={copy.layoutBlurb}>
        {copy.sketchStatus ? <Text className={vastuClasses.layoutStatus}>{copy.sketchStatus}</Text> : null}
        {v.cannotFit ? (
          <Box className={vastuClasses.cannotFit}>
            <Text className={vastuClasses.cannotFitHeading}>{v.cannotFit.heading}</Text>
            <Text className={vastuClasses.cannotFitBlurb}>{v.cannotFit.blurb}</Text>
            <Box className={vastuClasses.cannotFitList}>
              {v.cannotFit.items.map((item) => (
                <Box key={item.id} className={vastuClasses.cannotFitItem}>
                  <Text className={vastuClasses.cannotFitItemText}>{item.name}</Text>
                </Box>
              ))}
            </Box>
          </Box>
        ) : null}
        <Box className={vastuClasses.storeyList}>
          {v.storeys.map((s) => (
            <Box key={s.storey} className="min-w-0">
              {s.title ? <Text className={vastuClasses.storeyTitle}>{s.title}</Text> : null}
              <HouseSketch size={edge} plot={v.footprint} facing={plot.facing} assignments={s.assignments} ink={VASTU_INK} center={center} marks={marks} />
            </Box>
          ))}
        </Box>
        <Text className={vastuClasses.mutedNoteTop}>{copy.disclaimer}</Text>
        <Text className={vastuClasses.mutedNoteTop}>{copy.bufferNote}</Text>
        <Text className={vastuClasses.mutedNote}>{copy.marmaNote}</Text>
      </FormSection>
      {v.ayadiCard && v.entranceCard ? (
        <>
          <FormSection icon={iconScrollText} title={v.ayadiCard.heading}>
            {v.ayadiCard.rows.map((row) => (
              <Box key={row.key} className={vastuClasses.infoRow}>
                <Text className={vastuClasses.infoLabel}>{row.label}</Text>
                <Text className={cn("text-right text-foreground", row.strong && "font-semibold")}>{row.value}</Text>
              </Box>
            ))}
            <Text className={cn("text-base font-bold", v.ayadiCard.auspicious ? vastuClasses.ayadiGood : vastuClasses.ayadiBad)}>{v.ayadiCard.verdict}</Text>
            {v.ayadiCard.suggestion ? <Text className="text-base text-foreground">{v.ayadiCard.suggestion}</Text> : null}
            <Text className="text-sm text-muted-foreground">{v.ayadiCard.disclaimer}</Text>
          </FormSection>
          <FormSection icon={iconCompass} title={v.entranceCard.heading}>
            <Text className="text-base text-foreground">{v.entranceCard.note}</Text>
            <Text className="text-sm text-muted-foreground">{v.entranceCard.disclaimer}</Text>
          </FormSection>
        </>
      ) : null}
      {renderOwner()}
    </Box>
  );
}
