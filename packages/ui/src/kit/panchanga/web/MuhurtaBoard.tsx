import { useState, type ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import type { MuhurtaBoard as Board, MuhurtaSlot, MuhurtaTone } from "@vedic-patro/features/panchanga-element";

export type MuhurtaBoardProps = {
  board: Board;
  icons: { day: ReactNode; night: ReactNode };
  /** Drawn before a slot's name (the hora planet, a rashi or nakshatra glyph). */
  leading?: (slot: MuhurtaSlot) => ReactNode;
};

const DOT: Record<MuhurtaTone, string> = { good: "bg-success", neutral: "bg-warning", bad: "bg-danger", plain: "bg-primary" };
const INK: Record<MuhurtaTone, string> = { good: "text-success", neutral: "text-foreground", bad: "text-danger", plain: "text-foreground" };
const TINT: Record<MuhurtaTone, string> = { good: "bg-success/10", neutral: "bg-warning/15", bad: "bg-danger/10", plain: "bg-primary/10" };

/** The whole sunrise-to-sunrise day as one bar; the slot the clock is in stands out. */
function DayStrip({ board, marks }: { board: Board; marks: NonNullable<Board["marks"]> }) {
  const slots = board.phases.flatMap((p) => p.slots);
  return (
    <div>
      <div className="flex h-3 gap-px overflow-hidden rounded-full">
        {slots.map((s, i) => (
          <span
            key={s.key}
            className={cn(
              DOT[s.tone],
              s.tone === "plain" && i % 2 === 1 && "opacity-60",
              s.state === "past" && "opacity-35",
              s.state === "now" && "ring-2 ring-foreground ring-inset",
            )}
            style={{ flexGrow: s.share, flexBasis: 0 }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between font-num text-xs tabular-nums text-muted-foreground">
        <span>{marks.sunrise}</span>
        <span>{marks.sunset}</span>
        <span>{marks.nextSunrise}</span>
      </div>
    </div>
  );
}

function Legend({ board }: { board: Board }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm">
      {board.groups.map((g) => (
        <li key={g.tone} className="flex items-center gap-1.5">
          <span className={cn("size-2.5 shrink-0 rounded-full", DOT[g.tone])} />
          <span className="font-semibold text-foreground">{g.title}</span>
          {g.names ? <span className="text-muted-foreground">{g.names}</span> : null}
        </li>
      ))}
    </ul>
  );
}

/** Today: the slot the clock is in (or the next one), how long it has, and what follows. */
function NowCard({ now, leading }: { now: NonNullable<Board["now"]>; leading?: MuhurtaBoardProps["leading"] }) {
  const { slot } = now;
  const on = now.progress != null;
  return (
    <div className={cn("flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:gap-6", TINT[slot.tone])}>
      <div className="min-w-0 flex-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
          <span className={cn("size-2 rounded-full", DOT[slot.tone], on && "animate-pulse")} />
          {now.label}
        </span>
        <p className="m-0 mt-2 flex items-center gap-2">
          {leading?.(slot)}
          <span className={cn("text-2xl font-bold leading-tight", INK[slot.tone])}>{slot.name}</span>
        </p>
        <p className="m-0 mt-0.5 text-sm text-foreground">{slot.quality}</p>
        {on ? (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-card">
            <div className={cn("h-full rounded-full", DOT[slot.tone])} style={{ width: `${(now.progress ?? 0) * 100}%` }} />
          </div>
        ) : null}
        <div className="mt-1.5 flex justify-between gap-2 text-xs text-muted-foreground">
          <span className="font-num tabular-nums">{slot.time}</span>
          <span className="font-semibold">{now.left}</span>
        </div>
      </div>
      {now.next ? (
        <div className="rounded-lg bg-card px-3 py-2.5 sm:w-56">
          <p className="m-0 text-xs font-semibold text-muted-foreground">{now.next.label}</p>
          <p className="m-0 mt-1 flex items-baseline justify-between gap-2">
            <span className={cn("text-base font-bold", INK[now.next.slot.tone])}>{now.next.slot.name}</span>
            <span className="font-num text-sm tabular-nums text-foreground">{now.next.slot.time}</span>
          </p>
        </div>
      ) : null}
    </div>
  );
}

function SlotRow({ slot, nowLabel, leading }: { slot: MuhurtaSlot; nowLabel: string; leading?: MuhurtaBoardProps["leading"] }) {
  const now = slot.state === "now";
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5",
        now ? cn(TINT[slot.tone], "ring-1 ring-foreground/20") : "odd:bg-surface-inset",
        slot.state === "past" && "opacity-55",
      )}
    >
      <span className={cn("h-9 w-1 shrink-0 rounded-full", DOT[slot.tone])} />
      {leading?.(slot)}
      <div className="min-w-0 flex-1">
        <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className={cn("text-base font-bold", INK[slot.tone])}>{slot.name}</span>
          {now ? <span className="rounded-full bg-foreground px-2 py-px text-xs font-bold text-background">{nowLabel}</span> : null}
          {slot.badge ? <span className="rounded-full bg-success/15 px-2 py-px font-num text-xs font-semibold text-success">{slot.badge}</span> : null}
        </p>
        <p className="m-0 truncate text-xs text-muted-foreground">{slot.quality}</p>
      </div>
      <span className="shrink-0 font-num text-sm font-semibold tabular-nums text-foreground">{slot.time}</span>
    </li>
  );
}

type Phase = Board["phases"][number];

/** The phase to open on: the one the clock is in (night after sunset), else the day. */
function startPhase(board: Board): Phase["id"] {
  return board.phases.find((p) => p.slots.some((s) => s.state === "now"))?.id ?? board.phases[0]?.id ?? "day";
}

/** Day | night as a small two-button switch; nothing when the table has one phase only. */
export function PhaseSwitch({ board, icons, value, onChange, labels }: { board: Board; icons: MuhurtaBoardProps["icons"]; value: Phase["id"]; onChange: (id: Phase["id"]) => void; labels?: boolean }) {
  if (board.phases.length < 2) return null;
  return (
    <div role="tablist" className="inline-flex shrink-0 rounded-full bg-muted p-0.5">
      {board.phases.map((p) => (
        <button
          key={p.id}
          type="button"
          role="tab"
          aria-selected={value === p.id}
          aria-label={p.title}
          onClick={() => onChange(p.id)}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold",
            value === p.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
          )}
        >
          <span className={cn("[&>svg]:size-4", value === p.id && p.id === "day" && "text-warning")}>{icons[p.id]}</span>
          {labels ? p.title : null}
        </button>
      ))}
    </div>
  );
}

function PhaseSlots({ phase, board, leading }: { phase: Phase; board: Board; leading?: MuhurtaBoardProps["leading"] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {phase.slots.map((s) => (
        <SlotRow key={s.key} slot={s} nowLabel={board.nowLabel} leading={leading} />
      ))}
    </ul>
  );
}

/** What is on now (or next), in one line: "Now · Labh · 16:30–18:00 · 40 min left". */
function NowLine({ now, leading }: { now: NonNullable<Board["now"]>; leading?: MuhurtaBoardProps["leading"] }) {
  const { slot } = now;
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-px text-xs font-bold text-foreground">
        <span className={cn("size-2 rounded-full", DOT[slot.tone], now.progress != null && "animate-pulse")} />
        {now.label}
      </span>
      {leading?.(slot)}
      <span className={cn("font-bold", INK[slot.tone])}>{slot.name}</span>
      <span className="font-num tabular-nums text-muted-foreground">{slot.time}</span>
      <span className="text-muted-foreground">{now.left}</span>
    </span>
  );
}

/**
 * A heading that shows what is on now in one line and opens to the whole list. `action` (a day | night
 * switch) sits on the heading so it works without opening.
 */
export function NowAccordion({ title, summary, action, defaultOpen = false, children }: { title: string; summary?: ReactNode; action?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-2 p-3">
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-w-0 flex-1 flex-col gap-1 bg-transparent p-0 text-left">
          <span className="text-base font-bold text-foreground">{title}</span>
          {summary}
        </button>
        {action}
        <button type="button" aria-label={title} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="grid size-8 shrink-0 place-items-center rounded-full bg-transparent text-muted-foreground">
          <svg viewBox="0 0 24 24" className={cn("size-5 transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
      {open ? <div className="border-t border-border p-2">{children}</div> : null}
    </section>
  );
}

/** A muhurta table as an accordion: its name, what is on now, a day | night switch, the full list on open. */
export function MuhurtaBoardAccordion({ title, board, icons, leading }: MuhurtaBoardProps & { title: string }) {
  const [id, setId] = useState(() => startPhase(board));
  const phase = board.phases.find((p) => p.id === id) ?? board.phases[0];
  if (!phase) return null;
  return (
    <NowAccordion
      title={title}
      summary={board.now ? <NowLine now={board.now} leading={leading} /> : <span className="text-sm text-muted-foreground">{board.note ?? phase.range}</span>}
      action={<PhaseSwitch board={board} icons={icons} value={phase.id} onChange={setId} />}
    >
      <PhaseSlots phase={phase} board={board} leading={leading} />
    </NowAccordion>
  );
}

/**
 * One day of a muhurta table (choghadiya, hora, lagna, …): what is on now or
 * next (today), a strip of the whole day, then the slots of the day or the
 * night, one table with a switch.
 */
export function MuhurtaBoard({ board, icons, leading }: MuhurtaBoardProps) {
  const top = board.note || board.now || board.marks || board.groups.length > 0;
  const [id, setId] = useState(() => startPhase(board));
  const phase = board.phases.find((p) => p.id === id) ?? board.phases[0];
  return (
    <div className="flex flex-col gap-4">
      {top ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
          {board.note ? <p className="m-0 text-sm font-semibold text-foreground">{board.note}</p> : null}
          {board.now ? <NowCard now={board.now} leading={leading} /> : null}
          {board.marks ? <DayStrip board={board} marks={board.marks} /> : null}
          {board.groups.length ? <Legend board={board} /> : null}
        </div>
      ) : null}
      {phase ? (
        <section className="rounded-2xl border border-border bg-card p-3">
          <header className="mb-2 flex items-center justify-between gap-2 px-1">
            {board.phases.length > 1 ? (
              <PhaseSwitch board={board} icons={icons} value={phase.id} onChange={setId} labels />
            ) : (
              <h2 className="m-0 flex items-center gap-2 text-base font-bold text-foreground">
                <span className={phase.id === "day" ? "text-warning" : "text-muted-foreground"}>{icons[phase.id]}</span>
                {phase.title}
              </h2>
            )}
            <span className="font-num text-xs tabular-nums text-muted-foreground">{phase.range}</span>
          </header>
          <PhaseSlots phase={phase} board={board} leading={leading} />
        </section>
      ) : null}
    </div>
  );
}
