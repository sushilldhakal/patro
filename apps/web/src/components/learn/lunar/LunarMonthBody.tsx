/**
 * /learn/lunar-month: the six sections (tithi into paksha into month, what the
 * Moon decides, the limit of a pure lunar calendar, the synodic month, thirty
 * tithis that are not thirty days, the month names) taught in the shared
 * Sun-centred scene of the sankranti pages (../sankranti/SankrantiBody
 * SankPage), with the Moon, the Sun–Moon angle and the tithi and nakshatra
 * dials riding with the Earth (./LunarParts). Every number comes from
 * @vedic-patro/domain/learn/lunar-lab.
 */
import { useMemo, type ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DAY, lunations, namedMonths, nextKeyTithis, prevNewMoon, siderealReturn, sunTravel, synodicReturn, tithiAt, tithisOfMonth, type TithiNow } from "@vedic-patro/domain/learn/lunar-lab";
import { LUNAR_INTRO, LUNAR_LOOK, LUNAR_MONTH_NAMES, LUNAR_STAGE_TITLES, LUNAR_UI as L, SCENE_LOOK } from "@vedic-patro/domain/learn/lunar-lab-copy";
import { NAKSHATRA_NAMES, NAKSHATRA_NAMES_NE, TITHI_NAMES, TITHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { Read } from "../celestial-sphere/CelestialSphereBody";
import type { SphereBook } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { usePoll } from "../celestial-sphere/use-sphere";
import type { LabelFn } from "../celestial-sphere/SphereViewport";
import { fmtNpt, safe } from "@vedic-patro/ui/sphere3d/sim/sank-format";
import { WhenControls } from "../sankranti/SankWidgets";
import { SankPage, type LessonKit, type SankLesson } from "../sankranti/SankrantiBody";
import { LunarParts } from "@vedic-patro/ui/sphere3d/LunarParts";
import { LUNAR_COLORS as LC, anglesAt } from "@vedic-patro/ui/sphere3d/sim/lunar-sim";

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const HOUR = 3600000;
const SOLAR_YEAR_DAYS = 365.2422;

const LUNAR_BOOK: SphereBook = {
  stagesOf: {
    ySun: ALL,
    yOrbit: ALL,
    lOrbit: ALL,
    lRays: ALL,
    lTithi: [1, 2, 3, 5, 7, 8, 9],
    lArc: [1, 2, 3, 5, 7, 8, 9],
    lNak: [4, 6, 10, 11, 12, 13],
  },
  poses: Object.fromEntries(ALL.map((k) => [k, [0, 26, 20]])) as Record<number, [number, number, number]>,
  // Riding beside the Earth: close over the dials, a little wider for the year and the nakshatra dial.
  spacePoses: { 1: [0, 9, 8.5], 2: [0, 9, 8.5], 3: [0, 17, 15], 4: [0, 11.5, 10], 5: [0, 9, 8.5], 6: [0, 11.5, 10], 7: [0, 17, 15], 8: [0, 17, 15], 9: [0, 17, 15], 10: [0, 11.5, 10], 11: [0, 11.5, 10], 12: [0, 11.5, 10], 13: [0, 11.5, 10] },
};

const LESSON: SankLesson = {
  book: LUNAR_BOOK,
  stageRashi: {},
  stageOffsets: {},
  both: [],
  intro: LUNAR_INTRO,
  titles: LUNAR_STAGE_TITLES,
  look: LUNAR_LOOK,
  lookAll: SCENE_LOOK.lunar,
  sectionOf: () => 1,
  Controls: LunarControls,
  ride: ALL,
  noScales: true,
  Space: LunarParts,
  Labels: LunarLabels,
  Hud: LunarHud,
  Top: TithiStrip,
};

export function LunarMonthBody({ page }: { page: MergedPage }) {
  return <SankPage page={page} lesson={LESSON} />;
}

/* ── Shared bits ───────────────────────────────────────────────────── */

const useMinute = (k: LessonKit) => usePoll(() => Math.floor(k.simRef.current.timeMs / 60000) * 60000);
const tithiName = (t: { index: number }, pick: (v: Bi) => string, ne: boolean) =>
  t.index === 29 ? pick(L.amavasya) : (ne ? TITHI_NAMES_NE : TITHI_NAMES)[t.index % 15]!;
const pakshaName = (index: number, pick: (v: Bi) => string) => pick(index < 15 ? L.shukla : L.krishna);
const nakName = (k: number, ne: boolean) => (ne ? NAKSHATRA_NAMES_NE : NAKSHATRA_NAMES)[k]!;
const hoursText = (ms: number, k: LessonKit) => `${k.base.digits((ms / HOUR).toFixed(1))} ${k.base.pick(L.hours)}`;
const daysText = (ms: number, k: LessonKit, dp = 2) => `${k.base.digits((ms / DAY).toFixed(dp))} ${k.base.pick(L.days)}`;
/** Move the clock into the middle of a span, so the scene shows it plainly. */
const jumpMid = (k: LessonKit, from: number, to: number) => k.jumpTo((from + to) / 2);

function useTithi(k: LessonKit): TithiNow | null {
  const ms = useMinute(k);
  return useMemo(() => safe(() => tithiAt(ms)), [ms]);
}

/** The month (new moon to new moon) the clock is in, its tithis solved once per month. */
function useMonth(k: LessonKit) {
  const ms = useMinute(k);
  const hour = Math.floor(ms / HOUR);
  const nm = useMemo(() => safe(() => prevNewMoon(hour * HOUR)), [hour]);
  const tithis = useMemo(() => (nm === null ? null : safe(() => tithisOfMonth(nm))), [nm]);
  return { ms, nm, tithis };
}

function Bar({ label, value, frac, color, onClick }: { label: string; value: string; frac: number; color: string; onClick?: () => void }) {
  const body = (
    <>
      <span>{label}</span>
      <span className={S.barTrack}>
        <span className={cn(S.barFill, "block")} style={{ width: `${Math.max(2, Math.min(100, frac * 100))}%`, background: color }} />
      </span>
      <span className="font-num">{value}</span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(S.barRow, "w-full text-left")}>
      {body}
    </button>
  ) : (
    <div className={S.barRow}>{body}</div>
  );
}

/* ── Above the lessons: this month's thirty tithis ─────────────────── */

export function TithiStrip({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const { ms, nm, tithis } = useMonth(k);
  if (!tithis || nm === null) return null;
  const now = tithis.findIndex((t) => ms >= t.startMs && ms < t.endMs);
  const half = (from: number) => (
    <div className="grid grid-cols-8 gap-1 sm:grid-cols-15">
      {tithis.slice(from, from + 15).map((t) => (
        <button
          key={t.index}
          type="button"
          title={`${pakshaName(t.index, pick)} ${tithiName(t, pick, ne)} · ${fmtNpt(t.startMs, ne, digits)}`}
          aria-label={`${pakshaName(t.index, pick)} ${tithiName(t, pick, ne)}`}
          aria-pressed={t.index === now}
          onClick={() => jumpMid(k, t.startMs, t.endMs)}
          className={cn(S.chip, "px-0 font-num", t.index === now ? S.chipOn : S.chipOff)}
        >
          {digits((t.index % 15) + 1)}
        </button>
      ))}
    </div>
  );
  return (
    <div className={cn(S.card, "mt-4 space-y-2")}>
      <div className={S.cardTitle}>{pick(L.thisMonth)}</div>
      <div className={S.readLabel}>
        {pick(L.shukla)} · {fmtNpt(nm, ne, digits)}
      </div>
      {half(0)}
      <div className={S.readLabel}>{pick(L.krishna)}</div>
      {half(15)}
      <div className={cn(S.chips, "items-center")}>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => k.jumpTo(nm - 15 * DAY)}>
          ← {pick(L.prevMonth)}
        </button>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => k.jumpTo(tithis[29]!.endMs + 2 * DAY)}>
          {pick(L.nextMonth)} →
        </button>
        <span className={S.readLabel}>{pick(L.tapToJump)}</span>
      </div>
    </div>
  );
}

/* ── The lesson cards ──────────────────────────────────────────────── */

function LunarControls({ stage, k }: { stage: number; k: LessonKit }) {
  const when = <WhenControls simRef={k.simRef} playing={k.playing} onPlay={() => k.setPlaying(!k.simRef.current.playing)} onChange={k.refresh} {...k.base} />;
  const cards: Record<number, ReactNode> = {
    1: (
      <>
        {when}
        <TithiNowCard k={k} />
      </>
    ),
    2: (
      <>
        {when}
        <KeyTithis k={k} />
      </>
    ),
    3: when,
    4: (
      <>
        <Returns k={k} />
        <MonthLengths k={k} />
      </>
    ),
    5: <TithiLengths k={k} />,
    6: <MonthNames k={k} />,
    // The solar–lunar gap and the adhik and kshaya months (chapters 3–4).
    7: <Drift k={k} />,
    8: when,
    9: when,
    10: <MonthNames k={k} />,
    11: when,
    12: when,
    13: when,
  };
  return cards[stage] ?? null;
}

/** Lesson 1: the tithi running now, its paksha, start, end and length. */
export function TithiNowCard({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const t = useTithi(k);
  if (!t) return null;
  return (
    <div className={S.readGrid}>
      <Read label={pick(L.sunMoonAngle)} value={`${digits(t.elongation.toFixed(1))}°`} />
      <Read label={pick(L.tithi)} value={`${digits(t.index + 1)} · ${tithiName(t, pick, ne)}`} />
      <Read label={pick(L.paksha)} value={pakshaName(t.index, pick)} />
      <Read label={pick(L.started)} value={fmtNpt(t.startMs, ne, digits)} />
      <Read label={pick(L.ends)} value={fmtNpt(t.endMs, ne, digits)} />
      <Read label={pick(L.lasts)} value={hoursText(t.endMs - t.startMs, k)} />
    </div>
  );
}

const KEY_LABEL = { chaturthi: L.chaturthi, ekadashiShukla: L.ekadashiShukla, purnima: L.purnima, ekadashiKrishna: L.ekadashiKrishna, amavasya: L.amavasyaKey } as const;

/** Lesson 2: the next tithis fasts and festivals are set by; each jumps the scene to it. */
export function KeyTithis({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const ms = useMinute(k);
  const hour = Math.floor(ms / HOUR);
  const list = useMemo(() => safe(() => nextKeyTithis(hour * HOUR)), [hour]);
  if (!list) return null;
  return (
    <div className="space-y-2">
      <div className={S.readLabel}>{pick(L.keyTitle)}</div>
      <table className={S.table}>
        <tbody>
          {list.map((t) => (
            <tr key={t.key} className={S.row} onClick={() => jumpMid(k, t.startMs, t.endMs)}>
              <td>{pick(KEY_LABEL[t.key])}</td>
              <td className="font-num">{fmtNpt(t.startMs, ne, digits)}</td>
              <td className="font-num">{hoursText(t.endMs - t.startMs, k)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Lesson 3: twelve lunations against the solar year, and the slide a festival would make with no adhik month. */
function Drift({ k }: { k: LessonKit }) {
  const { pick, digits } = k.base;
  const ms = useMinute(k);
  const day = Math.floor(ms / DAY);
  const ls = useMemo(() => safe(() => lunations(day * DAY, 12)), [day]);
  if (!ls) return null;
  const twelve = (ls[11]!.endMs - ls[0]!.newMs) / DAY;
  const gap = SOLAR_YEAR_DAYS - twelve;
  return (
    <div className="space-y-3">
      <div className={S.readLabel}>{pick(L.driftTitle)}</div>
      <Bar label={pick(L.twelveMonths)} value={digits(twelve.toFixed(1))} frac={twelve / SOLAR_YEAR_DAYS} color={LC.moon} />
      <Bar label={pick(L.solarYear)} value={digits(SOLAR_YEAR_DAYS.toFixed(1))} frac={1} color={LC.sun} />
      <div className={S.readGrid}>
        <Read label={pick(L.shortBy)} value={`${digits(gap.toFixed(1))} ${pick(L.days)}`} />
        {[1, 3, 10, 33].map((y) => (
          <Read key={y} label={`${digits(y)} ${pick(L.yearsLater)} · ${pick(L.slide)}`} value={`${digits((gap * y).toFixed(0))} ${pick(L.days)}`} />
        ))}
      </div>
      <p className={S.note}>{pick(L.driftNote)}</p>
      <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => k.jumpTo(ls[11]!.endMs)}>
        {pick(L.twelveMonths)} →
      </button>
    </div>
  );
}

/** Lesson 4: from now, when the Moon is back at the same stars and back at the same angle to the Sun. */
function Returns({ k }: { k: LessonKit }) {
  const { pick, digits } = k.base;
  const hour = Math.floor(useMinute(k) / HOUR);
  const ms = hour * HOUR;
  const r = useMemo(() => safe(() => ({ sid: siderealReturn(hour * HOUR), syn: synodicReturn(hour * HOUR) })), [hour]);
  if (!r) return null;
  return (
    <div className="space-y-3">
      <div className={S.readLabel}>{pick(L.returnTitle)}</div>
      <div className={S.readGrid}>
        <Read label={pick(L.sidereal)} value={daysText(r.sid - ms, k)} />
        <Read label={pick(L.synodic)} value={daysText(r.syn - ms, k)} />
        <Read label={pick(L.sunMoved)} value={`${digits(sunTravel(ms, r.syn).toFixed(1))}°`} />
      </div>
      <div className={S.chips}>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => k.jumpTo(r.sid)}>
          {pick(L.showSidereal)} →
        </button>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => k.jumpTo(r.syn)}>
          {pick(L.showSynodic)} →
        </button>
      </div>
    </div>
  );
}

/** Lesson 4: the next thirteen lunations' lengths — none is exactly the mean. */
function MonthLengths({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const ms = useMinute(k);
  const day = Math.floor(ms / DAY);
  const ls = useMemo(() => safe(() => lunations(day * DAY, 13)), [day]);
  if (!ls) return null;
  const days = ls.map((l) => (l.endMs - l.newMs) / DAY);
  const lo = Math.min(...days);
  const hi = Math.max(...days);
  return (
    <div className="space-y-2">
      <div className={S.readLabel}>{pick(L.lengthsTitle)}</div>
      {ls.map((l, i) => (
        <Bar key={l.newMs} label={fmtNpt(l.newMs, ne, digits).split(" · ")[0]!} value={digits(days[i]!.toFixed(2))} frac={(days[i]! - 29) / 1} color={days[i] === lo || days[i] === hi ? LC.arc : LC.moon} onClick={() => k.jumpTo(l.newMs)} />
      ))}
      <div className={S.readGrid}>
        <Read label={pick(L.mean)} value={`${digits((days.reduce((a, b) => a + b) / days.length).toFixed(2))} ${pick(L.days)}`} />
        <Read label={pick(L.shortest)} value={`${digits(lo.toFixed(2))} ${pick(L.days)}`} />
        <Read label={pick(L.longest)} value={`${digits(hi.toFixed(2))} ${pick(L.days)}`} />
      </div>
    </div>
  );
}

/** Lesson 5: how long each of this month's thirty tithis lasts. */
export function TithiLengths({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const { ms, tithis } = useMonth(k);
  if (!tithis) return null;
  const hours = tithis.map((t) => (t.endMs - t.startMs) / HOUR);
  const lo = Math.min(...hours);
  const hi = Math.max(...hours);
  return (
    <div className="space-y-1.5">
      <div className={S.readLabel}>{pick(L.tithiLengths)}</div>
      {tithis.map((t, i) => (
        <Bar
          key={t.index}
          label={`${pakshaName(t.index, pick).slice(0, ne ? 2 : 1)} ${digits((t.index % 15) + 1)}`}
          value={digits(hours[i]!.toFixed(1))}
          frac={(hours[i]! - 18) / 9}
          color={ms >= t.startMs && ms < t.endMs ? LC.sun : hours[i] === lo || hours[i] === hi ? LC.arc : LC.tithi}
          onClick={() => jumpMid(k, t.startMs, t.endMs)}
        />
      ))}
      <div className={S.readGrid}>
        <Read label={pick(L.shortest)} value={`${digits(lo.toFixed(1))} ${pick(L.hours)}`} />
        <Read label={pick(L.longest)} value={`${digits(hi.toFixed(1))} ${pick(L.hours)}`} />
      </div>
    </div>
  );
}

/** Lesson 6: the next thirteen months — full-moon nakshatra, the name it gives, the patro's name, adhik. */
export function MonthNames({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const ms = useMinute(k);
  const day = Math.floor(ms / DAY);
  const rows = useMemo(() => safe(() => namedMonths(day * DAY - 30 * DAY, 13)), [day]);
  if (!rows) return null;
  return (
    <div className="space-y-2">
      <div className={S.readLabel}>{pick(L.namesTitle)}</div>
      <div className="overflow-x-auto">
        <table className={cn(S.table, S.wideTable)}>
          <thead>
            <tr>
              <th>{pick(L.fullMoon)}</th>
              <th>{pick(L.nakshatra)}</th>
              <th>{pick(L.byNakshatra)}</th>
              <th>{pick(L.byRule)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.newMs} className={cn(S.row, ms >= m.newMs && ms < m.endMs && S.rowOn)} onClick={() => k.jumpTo(m.fullMs)}>
                <td className="font-num">{fmtNpt(m.fullMs, ne, digits)}</td>
                <td>{nakName(m.nakshatra, ne)}</td>
                <td>{pick(LUNAR_MONTH_NAMES[m.nakshatraMonth]!)}</td>
                <td>
                  {m.adhik ? `${pick(L.adhik)} ` : ""}
                  {pick(LUNAR_MONTH_NAMES[m.month]!)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={S.note}>{pick(L.namesNote)}</p>
      <p className={S.readLabel}>{pick(L.modelNote)}</p>
    </div>
  );
}

/* ── Over the canvas ───────────────────────────────────────────────── */

export function LunarHud({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const t = useTithi(k);
  const ms = useMinute(k);
  if (!t) return null;
  const a = anglesAt(ms);
  const nk = Math.floor((((a.moon - a.zero) % 360) + 360) % 360 / (360 / 27));
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudTitle}>{fmtNpt(ms, ne, digits)}</div>
      <div className={S.hudRow}>
        <div>
          <div className={S.hudLabel} style={{ color: LC.arc }}>
            {pick(L.sunMoonAngle)}
          </div>
          <div className={S.hudValue}>{digits(t.elongation.toFixed(1))}°</div>
        </div>
        <div>
          <div className={S.hudLabel} style={{ color: LC.tithi }}>
            {pakshaName(t.index, pick)}
          </div>
          <div className={S.hudValue}>{tithiName(t, pick, ne)}</div>
        </div>
        <div>
          <div className={S.hudLabel} style={{ color: LC.nak }}>
            {pick(L.nakshatra)}
          </div>
          <div className={S.hudValue}>{nakName(nk, ne)}</div>
        </div>
      </div>
    </div>
  );
}

export function LunarLabels({ label, k }: { label: LabelFn; k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const t = useTithi(k);
  const o = { dim: false } as const;
  return (
    <>
      {t ? label("l-moon", `${pick(L.moon)} · ${tithiName(t, pick, ne)}`, LC.moon, { strong: true, ...o }) : null}
      {t ? label("l-angle", `${digits(t.elongation.toFixed(1))}°`, LC.arc, { strong: true, ...o }) : null}
      {label("l-full", `${pick(L.fullMoon)} · ${digits(180)}°`, LC.tithi, o)}
      {label("l-new", `${pick(L.newMoon)} · ${digits(0)}° · ${pick(L.toSun)}`, LC.sun, o)}
      {Array.from({ length: 27 }, (_, i) => label(`l-nak-${i}`, nakName(i, ne), LC.nak, { layer: "zodiacBelt" }))}
    </>
  );
}
