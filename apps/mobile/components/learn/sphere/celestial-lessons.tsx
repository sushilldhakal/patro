/**
 * /learn/celestial-sphere in the app: six lessons under one 3D celestial
 * sphere, each lesson adding its parts to the same sphere as it is read. The
 * website's counterpart is `CelestialSphereBody`; the copy, the sky maths and
 * the scene are shared.
 */
import { useRef, type MutableRefObject, type ReactNode } from "react";
import { View } from "react-native";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { SPHERE_INTRO, SPHERE_SECTIONS, SPHERE_STARS, SPHERE_UI, SPHERE_WHY, type SphereStage as Stage } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { equatorialVec, formatDms, formatHms, nextSunLongitude, signOf, signRisingHours, skyAt, vecToAltAz, vecToEcliptic } from "@vedic-patro/domain/learn/celestial-sphere";
import { RASHI_NAMES, RASHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { illustration } from "@vedic-patro/design-tokens";
import { HOME, STAGE_SPEED, type SphereFrame, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { localParts, usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { SphereStage } from "./SphereStage";
import { StageScroll, useLessonScroll, useStageHeight } from "./StageScroll";
import { Bar, Card, Chip, Chips, Range, Read, ReadGrid, Row, Small } from "./lesson-ui";
import { LayerChips, SphereLessons, useBase, useSphereSim, type Lesson } from "./SphereLessons";

type SimRef = MutableRefObject<SphereSim>;
type FrameRef = MutableRefObject<SphereFrame>;

const NE = nepaliTextStyle();
const HOUR = 3600000;
const TZ_OPTIONS = [-600, -480, -420, -360, -300, -240, -180, -60, 0, 60, 120, 180, 210, 240, 270, 300, 330, 345, 360, 390, 420, 480, 540, 570, 600, 660, 720, 780];
const tzLabel = (m: number) => `UTC${m < 0 ? "−" : "+"}${Math.floor(Math.abs(m) / 60)}${Math.abs(m) % 60 ? `:${String(Math.abs(m) % 60).padStart(2, "0")}` : ""}`;
const SIGN_TINTS = [illustration.amber70, illustration.teal55];
const viewOf = (stage: number) => (stage === 1 || stage === 6 ? "ground" : "stars");

export function CelestialSphereScreen({ page, header, footer }: { page: MergedPage; header?: ReactNode; footer?: ReactNode }) {
  const { pick, digits, ne } = useBase();
  const height = useStageHeight();
  const { simRef, frame, registry, ui, set } = useSphereSim();
  const titles: Bi[] = SPHERE_SECTIONS.map((s) => page.parts.find((p) => p.slug === s.slug)?.title ?? { ne: s.slug, en: s.slug });
  const lessons: Lesson[] = SPHERE_SECTIONS.map((s, i) => ({ ...s, part: s.slug, title: titles[i]! }));

  /** The clock before the ecliptic lesson's fast year walk, put back when the reader leaves it. */
  const beforeYearWalk = useRef<number | null>(null);
  const enterStage = (n: number) => {
    const stage = n as Stage;
    const s = simRef.current;
    if (s.stage === stage) return;
    if (stage === 3) beforeYearWalk.current = s.timeMs;
    else if (s.stage === 3 && beforeYearWalk.current !== null) {
      s.timeMs = beforeYearWalk.current;
      beforeYearWalk.current = null;
    }
    set({ stage, speed: STAGE_SPEED[stage], playing: !s.reducedMotion, view: viewOf(stage), cameraToken: s.cameraToken + 1 });
  };
  const scroll = useLessonScroll(enterStage);
  const reset = () => {
    const s = simRef.current;
    set({
      timeMs: Date.now(),
      ...HOME,
      speed: STAGE_SPEED[s.stage as Stage],
      playing: !s.reducedMotion,
      view: viewOf(s.stage),
      coord: "equatorial",
      marker: { ra: 330, dec: 22 },
      markerVersion: s.markerVersion + 1,
      cameraToken: s.cameraToken + 1,
    });
  };

  const chips = (keys: Parameters<typeof LayerChips>[0]["keys"]) => <LayerChips keys={keys} ui={ui} set={set} pick={pick} />;
  const controls: Record<number, ReactNode> = {
    2: chips(["earthEquator", "celestialEquator", "axis", "poles", "planes"]),
    3: (
      <>
        {chips(["ecliptic", "celestialEquator", "planes"])}
        <SunJumps simRef={simRef} pick={pick} digits={digits} tzMin={ui.tzMin} onJump={() => set({ playing: false })} />
      </>
    ),
    4: (
      <>
        {chips(["grid", "earthGrid", "starNames"])}
        <MarkerReadout simRef={simRef} frame={frame} pick={pick} digits={digits} mode="equatorial" />
        <StarPicker simRef={simRef} pick={pick} />
      </>
    ),
    5: (
      <>
        <Chips>
          {(["equatorial", "ecliptic"] as const).map((c) => (
            <Chip key={c} label={pick(c === "equatorial" ? SPHERE_UI.equatorial : SPHERE_UI.eclipticSys)} on={ui.coord === c} onPress={() => set({ coord: c })} />
          ))}
        </Chips>
        <MarkerReadout simRef={simRef} frame={frame} pick={pick} digits={digits} mode="both" />
        <StarPicker simRef={simRef} pick={pick} />
      </>
    ),
    6: <LagnaPanel simRef={simRef} ui={ui} set={set} pick={pick} digits={digits} ne={ne} />,
  };

  const stage = (
    <SphereStage
      sim={simRef}
      frame={frame}
      registry={registry}
      ui={ui}
      set={set}
      onReset={reset}
      onStep={(d) => scroll.scrollToStage(ui.stage + d)}
      stageTitles={titles}
      height={height}
    />
  );
  return (
    <StageScroll stage={stage} scroll={scroll}>
      <SphereLessons
        page={page}
        intro={SPHERE_INTRO}
        lessons={lessons}
        stage={ui.stage}
        controls={controls}
        why={SPHERE_WHY}
        whyOf={{ 6: SPHERE_WHY.map((_, k) => k) }}
        scroll={scroll}
        header={header}
        footer={footer}
      />
    </StageScroll>
  );
}

function SunJumps({ simRef, pick, digits, tzMin, onJump }: { simRef: SimRef; pick: Pick; digits: Digits; tzMin: number; onJump: () => void }) {
  // Re-read once per simulated hour; the Sun moves 0.04° in that time.
  const snap = usePoll(
    () => ({ hour: Math.floor(simRef.current.timeMs / HOUR), lat: simRef.current.lat, lon: simRef.current.lon }),
    (a, c) => a.hour === c.hour && a.lat === c.lat && a.lon === c.lon,
  );
  const sky = skyAt(new Date(snap.hour * HOUR), snap.lat, snap.lon);
  const { date } = localParts(snap.hour * HOUR, tzMin);
  const points: [number, Bi][] = [
    [0, SPHERE_UI.vernal],
    [90, SPHERE_UI.summer],
    [180, SPHERE_UI.autumnal],
    [270, SPHERE_UI.winter],
  ];
  return (
    <View className="gap-3">
      <ReadGrid>
        <Read label={pick(SPHERE_UI.date)} value={digits(date)} />
        <Read label={`${pick(SPHERE_UI.sun)} · ${pick(SPHERE_UI.eclLon)}`} value={digits(formatDms(sky.sunLon, false))} />
        <Read label={pick(SPHERE_UI.obliquity)} value={digits(formatDms(sky.eps, false))} />
      </ReadGrid>
      <Chips>
        {points.map(([lon, name]) => (
          <Chip
            key={lon}
            label={`${pick(SPHERE_UI.sun)} → ${pick(name)}`}
            onPress={() => {
              simRef.current.timeMs = nextSunLongitude(new Date(simRef.current.timeMs), lon).getTime();
              onJump();
            }}
          />
        ))}
      </Chips>
    </View>
  );
}

function StarPicker({ simRef, pick }: { simRef: SimRef; pick: Pick }) {
  return (
    <View className="gap-1.5">
      <Small>{pick(SPHERE_UI.pickStar)}</Small>
      <Chips>
        {SPHERE_STARS.map((st) => (
          <Chip
            key={st.key}
            label={pick(st.name)}
            onPress={() => {
              simRef.current.marker = { ra: st.ra, dec: st.dec };
              simRef.current.markerVersion++;
            }}
          />
        ))}
      </Chips>
    </View>
  );
}

function MarkerReadout({ simRef, frame, pick, digits, mode }: { simRef: SimRef; frame: FrameRef; pick: Pick; digits: Digits; mode: "equatorial" | "both" }) {
  const snap = usePoll(
    () => ({ v: simRef.current.markerVersion, ...simRef.current.marker, lat: simRef.current.lat, eps: frame.current.eps, lst: Math.round(frame.current.lst * 10) / 10 }),
    (a, c) => a.v === c.v && a.lat === c.lat && a.lst === c.lst && Math.abs(a.eps - c.eps) < 1e-6,
  );
  const { ra, dec } = snap;
  const v = equatorialVec(ra, dec);
  const ecl = vecToEcliptic(v, snap.eps);
  const hor = vecToAltAz(v, snap.lat, snap.lst);
  return (
    <View className="gap-3">
      <ReadGrid>
        <Read label={pick(SPHERE_UI.ra)} value={digits(formatHms(ra))} />
        <Read label={`${pick(SPHERE_UI.ra)} (°)`} value={digits(`${ra.toFixed(2)}° = ${(ra / 15).toFixed(3)} × 15°`)} />
        <Read label={pick(SPHERE_UI.dec)} value={digits(formatDms(dec))} />
      </ReadGrid>
      {mode === "both" ? (
        <>
          <View>
            <Row head cells={[pick(SPHERE_UI.comparison), "", ""]} />
            <Row cells={[pick(SPHERE_UI.equatorial), digits(formatHms(ra)), digits(formatDms(dec))]} />
            <Row cells={[pick(SPHERE_UI.eclipticSys), `λ ${digits(formatDms(ecl.lon, false))}`, `β ${digits(formatDms(ecl.lat))}`]} />
            <Row cells={[`${pick(SPHERE_UI.alt)} / ${pick(SPHERE_UI.az)}`, digits(formatDms(hor.alt)), digits(formatDms(hor.az, false))]} />
          </View>
          <Small>{pick(SPHERE_UI.horizontalNote)}</Small>
        </>
      ) : (
        <Small>
          {pick(SPHERE_UI.hourIs15)} · {pick(SPHERE_UI.dragHint)}
        </Small>
      )}
    </View>
  );
}

function LagnaPanel({ simRef, ui, set, pick, digits, ne }: { simRef: SimRef; ui: SphereUi; set: (p: Partial<SphereUi>) => void; pick: Pick; digits: Digits; ne: boolean }) {
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const tick = usePoll(() => Math.floor(simRef.current.timeMs / 1000));
  const sky = skyAt(new Date(tick * 1000), ui.lat, ui.lon);
  const local = localParts(tick * 1000, ui.tzMin);
  const asc = ui.zodiac === "sidereal" ? sky.ascSidereal : sky.ascTropical;
  const rising = asc === null ? null : signOf(asc);
  const ayaKey = Math.round(sky.ayanamsha * 10) / 10;
  const hours = signRisingHours(ui.lat, sky.eps, ui.zodiac === "sidereal" ? ayaKey : 0, 1440);
  const maxH = Math.max(...hours, 0.01);
  const hm = (h: number) => `${Math.floor(h)}h ${String(Math.round((h % 1) * 60)).padStart(2, "0")}m`;
  const step = (ms: number) => {
    simRef.current.timeMs += ms;
    set({ playing: false });
  };
  const tzIdx = Math.max(0, TZ_OPTIONS.indexOf(ui.tzMin));
  const tzStep = (d: number) => set({ tzMin: TZ_OPTIONS[Math.min(TZ_OPTIONS.length - 1, Math.max(0, tzIdx + d))]! });

  return (
    <View className="gap-5">
      <View className="gap-2">
        <Range label={`${pick(SPHERE_UI.latitude)}: ${digits(formatDms(ui.lat))}`} value={ui.lat} min={-90} max={90} step={0.1} onChange={(v) => set({ lat: v })} />
        <Range label={`${pick(SPHERE_UI.longitude)}: ${digits(formatDms(ui.lon))}`} value={ui.lon} min={-180} max={180} step={0.1} onChange={(v) => set({ lon: v })} />
      </View>
      <View className="gap-2">
        <Small>
          {pick(SPHERE_UI.date)} · {pick(SPHERE_UI.time)} · {tzLabel(ui.tzMin)}
        </Small>
        <Text className="text-base font-semibold text-foreground" style={NE}>
          {digits(`${local.date} ${local.time}`)}
        </Text>
        <Chips>
          <Chip label={`−${digits(1)}d`} onPress={() => step(-24 * HOUR)} />
          <Chip label={`−${digits(1)}h`} onPress={() => step(-HOUR)} />
          <Chip label={`−${digits(10)}m`} onPress={() => step(-HOUR / 6)} />
          <Chip label={`+${digits(10)}m`} onPress={() => step(HOUR / 6)} />
          <Chip label={`+${digits(1)}h`} onPress={() => step(HOUR)} />
          <Chip label={`+${digits(1)}d`} onPress={() => step(24 * HOUR)} />
        </Chips>
        <Chips>
          <Chip label={`${pick(SPHERE_UI.timezone)} −`} onPress={() => tzStep(-1)} />
          <Chip label={`${pick(SPHERE_UI.timezone)} +`} onPress={() => tzStep(1)} />
          <Chip
            label={pick(SPHERE_UI.now)}
            onPress={() => {
              simRef.current.timeMs = Date.now();
              set({ speed: 1, playing: true });
            }}
          />
          {(["tropical", "sidereal"] as const).map((z) => (
            <Chip key={z} label={pick(z === "tropical" ? SPHERE_UI.tropical : SPHERE_UI.sidereal)} on={ui.zodiac === z} onPress={() => set({ zodiac: z })} />
          ))}
        </Chips>
      </View>

      <Card title={pick(SPHERE_UI.risingSign)}>
        <Text className="text-2xl font-bold text-foreground" style={NE}>
          {rising ? `${rashi[rising.sign]} ${digits(formatDms(rising.deg, false))}` : "—"}
        </Text>
        {asc === null ? <Small className="mt-1">{pick(SPHERE_UI.noAsc)}</Small> : null}
        <View className="mt-4">
          <ReadGrid>
            <Read label={pick(SPHERE_UI.gst)} value={digits(formatHms(sky.gmst))} />
            <Read label={pick(SPHERE_UI.lst)} value={digits(formatHms(sky.lst))} />
            <Read label={pick(SPHERE_UI.meridianRa)} value={digits(`${formatHms(sky.meridianRa)} · ${sky.meridianRa.toFixed(2)}°`)} />
            <Read label={pick(SPHERE_UI.ascTropical)} value={sky.ascTropical === null ? "—" : digits(formatDms(sky.ascTropical, false))} />
            <Read label={pick(SPHERE_UI.ascSidereal)} value={sky.ascSidereal === null ? "—" : digits(formatDms(sky.ascSidereal, false))} />
            <Read label={pick(SPHERE_UI.ayanamsha)} value={digits(formatDms(sky.ayanamsha, false))} />
          </ReadGrid>
        </View>
      </Card>

      <View className="gap-1.5">
        <Small>{pick(SPHERE_UI.risingTimes)}</Small>
        {hours.map((h, k) => (
          <Bar key={k} label={rashi[k]!} value={h > 0 ? digits(hm(h)) : pick(SPHERE_UI.never)} frac={h / maxH} color={rising?.sign === k ? illustration.amber70 : SIGN_TINTS[k % 2]!} />
        ))}
      </View>
    </View>
  );
}
