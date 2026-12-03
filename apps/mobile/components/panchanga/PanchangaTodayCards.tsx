import type { ReactNode } from "react";
import { View } from "react-native";
import type { PanchangaDay } from "@vedic-patro/api-client";
import { illustration, withAlpha } from "@vedic-patro/design-tokens";
import {
  usePadaSection,
  usePanchangCoreSection,
  useRituSection,
  useSunMoonSamvatSection,
  type AngaValue,
  type DualValue,
} from "@vedic-patro/features/panchanga";
import { FactIcon, MoonPhaseIcon } from "@vedic-patro/ui/kit/weather";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useTheme, useThemeColors } from "@/lib/theme-context";

/** The strip's colour for each anga, so a tile and its band in the strip read as one thing. */
const ANGA_COLOR = {
  tithi: illustration.amber40,
  nakshatra: illustration.teal36,
  yoga: illustration.orange36,
  karana: illustration.sky31,
} as const;
type AngaKey = keyof typeof ANGA_COLOR;

function useTint() {
  const { isDark } = useTheme();
  return (color: string) => withAlpha(color, isDark ? 0.24 : 0.13);
}

/** A rounded tile: a small label (with its icon) above the value. */
function Tile({ label, icon, color, children }: { label: string; icon?: ReactNode; color?: string; children: ReactNode }) {
  const colors = useThemeColors();
  const tint = useTint();
  return (
    <View className="min-w-0 flex-1 gap-1 rounded-xl px-3 py-2.5" style={{ backgroundColor: tint(color ?? colors.mutedForeground) }}>
      <View className="flex-row items-center gap-1.5">
        {icon ?? (color ? <View className="size-2 rounded-full" style={{ backgroundColor: color }} /> : null)}
        <Text className="text-xs font-semibold text-muted-foreground" style={nepaliTextStyle()} numberOfLines={1}>
          {label}
        </Text>
      </View>
      {children}
    </View>
  );
}

/** Two tiles side by side. */
function TileRow({ children }: { children: ReactNode }) {
  return <View className="flex-row gap-2">{children}</View>;
}

/** A heading over loose content: no box round it. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="px-1 text-base font-bold text-foreground" style={nepaliTextStyle()}>
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Facts as tiles, two to a row (a lone last one keeps half the width). */
function FactTiles({ rows, color }: { rows: { key: string; label: string; value: string; note?: string }[]; color?: string }) {
  const pairs: (typeof rows)[] = [];
  for (let i = 0; i < rows.length; i += 2) pairs.push(rows.slice(i, i + 2));
  return (
    <View className="gap-2">
      {pairs.map((pair) => (
        <TileRow key={pair[0]!.key}>
          {pair.map((r) => (
            <Tile key={r.key} label={r.label} color={color}>
              <BigValue>{r.value}</BigValue>
              {r.note ? <SmallNote>{r.note}</SmallNote> : null}
            </Tile>
          ))}
          {pair.length === 1 ? <View className="flex-1" /> : null}
        </TileRow>
      ))}
    </View>
  );
}

/** Label on the left, value on the right, a hairline between rows. */
function FactRows({ rows }: { rows: { key: string; label: string; value: string }[] }) {
  return (
    <View className="px-2">
      {rows.map((r, i) => (
        <View key={r.key} className={i ? "flex-row items-center justify-between gap-3 border-t border-border py-2.5" : "flex-row items-center justify-between gap-3 py-2.5"}>
          <Text className="shrink text-sm text-muted-foreground" style={nepaliTextStyle()}>
            {r.label}
          </Text>
          <Text className="shrink text-right text-sm font-semibold text-foreground" style={nepaliTextStyle()}>
            {r.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

function BigValue({ children }: { children: ReactNode }) {
  return (
    <Text className="text-lg font-bold text-foreground" style={nepaliTextStyle()} numberOfLines={2}>
      {children}
    </Text>
  );
}

function SmallNote({ children }: { children: ReactNode }) {
  return (
    <Text className="text-xs text-muted-foreground" style={nepaliTextStyle()}>
      {children}
    </Text>
  );
}

/** One anga: its name now and until when, then the one after it (on a kshaya day, the skipped one). */
function AngaTile({ kind, label, anga, icon }: { kind: AngaKey; label: string; anga: AngaValue | null; icon?: ReactNode }) {
  const { t } = useLocale();
  const colors = useThemeColors();
  return (
    <Tile label={label} color={ANGA_COLOR[kind]} icon={icon}>
      <BigValue>{anga?.name ?? "—"}</BigValue>
      {anga?.endTime ? <SmallNote>{t("now_hero.until", { time: anga.endTime })}</SmallNote> : null}
      {anga?.next ? (
        <View className="mt-1 flex-row items-start gap-1 border-t pt-1.5" style={{ borderColor: withAlpha(colors.foreground, 0.1) }}>
          <Ionicons name="arrow-forward" size={12} color={colors.mutedForeground} style={{ marginTop: 3 /* design-ok */ }} />
          <View className="min-w-0 flex-1">
            <Text className="text-sm font-semibold text-foreground" style={nepaliTextStyle()} numberOfLines={1}>
              {anga.next.name}
            </Text>
            {anga.next.endTime ? <SmallNote>{t("now_hero.until", { time: anga.next.endTime })}</SmallNote> : null}
          </View>
        </View>
      ) : null}
    </Tile>
  );
}

/** तिथि, नक्षत्र, योग, करण as coloured tiles, then वार and पक्ष. */
export function AngaCard({ p }: { p: PanchangaDay }) {
  const { t } = useLocale();
  const s = usePanchangCoreSection(p);
  return (
    <Section title={t("sections.panchang_core")}>
      <View className="gap-2">
        <TileRow>
          <AngaTile kind="tithi" label={t("tithi")} anga={s.tithi} icon={<MoonPhaseIcon tithiIndex={s.tithiIndex} size={16} />} />
          <AngaTile kind="nakshatra" label={t("nakshatra")} anga={s.nakshatra} />
        </TileRow>
        <TileRow>
          <AngaTile kind="yoga" label={t("sections.yoga")} anga={s.yoga} />
          <AngaTile kind="karana" label={t("sections.karana")} anga={s.karana} />
        </TileRow>
        <TileRow>
          <Tile label={t("sections.weekday")}>
            <BigValue>{s.weekday}</BigValue>
          </Tile>
          <Tile label={t("sections.paksha")} icon={<MoonPhaseIcon tithiIndex={s.tithiIndex} size={16} />}>
            <BigValue>{s.paksha}</BigValue>
          </Tile>
        </TileRow>
      </View>
    </Section>
  );
}

/** Sunrise, sunset, moonrise, moonset as tiles with their Meteocons, then the samvats. */
export function SunMoonCard({ p }: { p: PanchangaDay }) {
  const { t } = useLocale();
  const s = useSunMoonSamvatSection(p);
  const sky = (label: string, value: string, icon: ReactNode, color: string) => (
    <Tile label={label} icon={icon} color={color}>
      <BigValue>{value}</BigValue>
    </Tile>
  );
  const sunIcon = (name: "sunrise" | "sunset") => <FactIcon icon={{ kind: "icon", name }} size={18} />;
  const rows = [
    { key: "vikram", label: t("sections.vikram"), value: s.vikram },
    { key: "samvatsara", label: t("sections.samvatsara"), value: s.samvatsara },
    { key: "shaka", label: t("sections.shaka"), value: s.shaka },
    { key: "nepal", label: t("sections.nepal_sambat"), value: s.nepalSambat },
    ...(s.belaantar ? [{ key: "eot", label: t("sections.equation_of_time"), value: s.belaantar }] : []),
    ...(s.deshaantar ? [{ key: "lon", label: t("sections.longitude_correction"), value: s.deshaantar }] : []),
  ];
  return (
    <Section title={t("sections.sun_moon_samvat")}>
      <View className="gap-2">
        <TileRow>
          {sky(t("sections.sunrise"), s.sunrise, sunIcon("sunrise"), illustration.amber40)}
          {sky(t("sections.sunset"), s.sunset, sunIcon("sunset"), illustration.orange36)}
        </TileRow>
        <TileRow>
          {sky(t("sections.moonrise"), s.moonrise, <MoonPhaseIcon tithiIndex={s.tithiIndex} size={18} />, illustration.sky31)}
          {sky(t("sections.moonset"), s.moonset, <MoonPhaseIcon tithiIndex={s.tithiIndex} size={18} />, illustration.sky31)}
        </TileRow>
      </View>
      <FactTiles rows={rows} />
      {s.note ? (
        <View className="px-1">
          <SmallNote>{s.note}</SmallNote>
        </View>
      ) : null}
    </Section>
  );
}

function DualTile({ label, value }: { label: string; value: DualValue | null }) {
  return (
    <Tile label={label} color={illustration.green40}>
      <BigValue>{value?.value ?? "—"}</BigValue>
      {value?.note ? <SmallNote>{value.note}</SmallNote> : null}
    </Tile>
  );
}

/** ऋतु and अयन as tiles, then the day's and night's length and midday as tiles too. */
export function RituCard({ p }: { p: PanchangaDay }) {
  const { t } = useLocale();
  const s = useRituSection(p);
  return (
    <Section title={t("sections.ritu_ayana")}>
      <TileRow>
        <DualTile label={t("sections.ritu")} value={s.ritu} />
        <DualTile label={t("sections.ayana")} value={s.ayana} />
      </TileRow>
      <FactTiles
        rows={[
          { key: "din", label: t("sections.dinamana"), value: s.dinamana },
          { key: "ratri", label: t("sections.ratrimana"), value: s.ratrimana },
          { key: "madhya", label: t("sections.madhyahna"), value: s.madhyahna },
        ]}
      />
    </Section>
  );
}

/** The nakshatra's padas through the day: a tile each (nakshatra, pada, until when). */
export function PadaCard({ p }: { p: PanchangaDay }) {
  const { t } = useLocale();
  const rows = usePadaSection(p);
  if (!rows) return null;
  const tiles = rows.map((r) => {
    const [name, pada] = r.label.split(" — ");
    return { key: r.key, label: pada ? name! : r.label, value: `${pada ?? r.label}${r.letter ? ` · ${r.letter}` : ""}`, note: r.value };
  });
  return (
    <Section title={t("sections.pada_detail")}>
      <FactTiles rows={tiles} color={ANGA_COLOR.nakshatra} />
    </Section>
  );
}
