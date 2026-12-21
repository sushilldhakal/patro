/**
 * The date + time picker and the year picker. They reuse the parts of
 * `calendarHeaderClasses` (badge, title, icon buttons, panel, month chips, year
 * box) and add what only they draw: the day grid, the month / year crumbs, the
 * year grid with its Gregorian years, and the time steppers. `web*` keys are
 * the website's grid and popover layout; the app stacks rows in code.
 */
export const calendarPickerClasses = {
  dateButton: "flex h-9.5 min-w-0 flex-1 flex-row items-center gap-2.5 rounded-xl border bg-card pl-3.5 pr-3",
  dateButtonText: "shrink text-base font-semibold text-foreground",
  dateButtonTime: "border-l border-border pl-2.5 text-base font-bold text-secondary",
  /** Phone widths: tighter padding and a step smaller text so "Kartik 6 | 12:54" fits beside the swap button. */
  nativeDenseDate: "gap-1.5 pl-2.5 pr-2",
  nativeDenseDateText: "text-sm",
  nativeDenseDateTime: "pl-1.5 text-sm",
  yearButton: "flex h-9.5 min-w-28 flex-row items-center justify-between gap-2.5 rounded-xl border bg-card pl-3.5 pr-3",
  yearButtonText: "text-lg font-bold text-foreground",

  crumbRow: "mb-2.5 flex flex-row items-center gap-2",
  crumbs: "flex min-w-0 flex-1 flex-row justify-center gap-1.5",
  crumb: "flex h-10 flex-row items-center rounded-lg border border-border bg-card px-3",
  crumbActive: "border-secondary bg-muted",
  crumbLabel: "text-lg font-bold text-secondary",

  weekRow: "mb-1 flex flex-row",
  weekHead: "flex w-1/7 items-center py-1",
  weekHeadText: "text-xs font-bold text-muted-foreground",
  weekHeadSaturday: "text-destructive",
  // Ruled like a wall calendar: each cell draws its right and bottom line, the grid the top and left.
  dayGrid: "flex flex-row flex-wrap overflow-hidden rounded-xl border-l border-t border-border",
  dayCell: "flex w-1/7 border-b border-r border-border p-0.5",
  dayCellEmpty: "bg-muted/40",
  // The app lays the weeks out as rows of seven, so a wrapped sixth/seventh cell can never drop to the next line.
  dayRows: "flex flex-col overflow-hidden rounded-xl border-l border-t border-border",
  dayRow: "flex flex-row",
  dayCellFill: "flex min-w-0 flex-1 border-b border-r border-border p-0.5",
  dayButton: "flex h-11 flex-1 items-center justify-center rounded-lg border border-transparent",
  dayButtonToday: "border-secondary",
  dayButtonSelected: "border-secondary bg-secondary",
  dayLabel: "text-base font-semibold text-foreground",
  dayLabelSaturday: "text-destructive",
  dayLabelToday: "text-secondary",
  dayLabelSelected: "text-secondary-foreground",

  monthChipCurrent: "border-secondary",
  yearChip: "flex min-h-12 basis-[31%] grow items-center justify-center rounded-xl border",
  yearChipLabel: "text-base font-semibold",
  yearChipSub: "text-xs text-muted-foreground",
  yearChipSubSelected: "text-secondary-foreground",

  jumpLabel: "mb-2 text-xs font-bold text-muted-foreground",
  jumpRow: "mb-3 flex flex-row gap-2",
  yearPageRow: "mb-2.5 mt-1 flex flex-row items-center justify-between gap-2",
  yearPageText: "text-base font-bold text-secondary",
  ghostButton: "flex h-11 flex-1 items-center justify-center rounded-xl border border-secondary",
  ghostLabel: "text-sm font-bold text-secondary",

  timeRow: "mt-3 flex flex-row items-center gap-2.5 border-t border-border pt-3",
  timeLabel: "text-sm font-bold text-muted-foreground",
  stepper: "flex flex-col items-center gap-1",
  stepButton: "flex h-8 w-11 items-center justify-center rounded-lg border border-border bg-card",
  stepValue: "flex size-11 items-center justify-center rounded-xl border border-border bg-background",
  stepValueText: "text-xl font-bold text-secondary",
  timeColon: "text-2xl font-bold text-secondary",
  timeSpacer: "flex-1",
  footer: "mt-3 flex flex-row gap-2",
  okButton: "flex h-11 flex-1 items-center justify-center rounded-xl bg-secondary",

  nativeTitle: "min-w-0 flex-1 flex-row items-center gap-3",
  nativeNav: "min-w-0 flex-1 flex-row items-center gap-2",

  webNavRow: "flex w-full flex-col gap-3 md:flex-row md:items-start md:justify-between",
  webNavExtras: "flex shrink-0 flex-row flex-wrap items-center justify-end gap-2",
  webNavToolbar: "flex flex-wrap items-center gap-2 md:hidden",
  webNavDesktopOnly: "hidden items-center gap-2 md:flex",
  webLocationCompact: "h-9.5 min-w-0 w-auto max-w-[12.5rem] rounded-xl",
  webNavAside: "hidden shrink-0 flex-col items-end gap-2 md:flex",
  webStack: "relative flex w-full flex-col gap-3",
  // Day + time page header: 2 rows from phone to desktop (title / date picker left, tabs / location right).
  webDtGrid: "group/dt relative grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3",
  webDtTitle: "col-start-1 row-start-1",
  // With no tabs/swap beside it, the date picker takes the whole row on phones (location only fills the row above).
  webDtSolo: "dt-solo",
  webDtNav: "col-start-1 row-start-2 group-[.dt-solo]/dt:max-md:col-span-2",
  webDtTabs: "col-start-2 row-start-2 justify-self-end max-md:hidden md:row-start-1",
  webDtSwap: "col-start-2 row-start-2 justify-self-end md:hidden",
  // Phones show month + day only; the year is already in the page title above.
  webDateFull: "truncate max-sm:hidden",
  webDateShort: "truncate sm:hidden max-xs:text-sm",
  // Below xs the date button's padding and the time beside the date tighten a step.
  webDateDense: "max-xs:gap-1.5 max-xs:pl-2.5 max-xs:pr-2",
  webDateTimeDense: "max-xs:pl-1.5 max-xs:text-sm",
  // The time always shows: on a phone the button is just "month day · time".
  webDateTimeHide: "",
  webDateIconHide: "max-xs:hidden",
  webDtLocationSolo: "col-start-2 row-start-1 justify-self-end",
  webDtLocation: "col-start-2 row-start-1 justify-self-end md:row-start-2",
  webBar: "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-3 max-sm:grid-cols-1",
  webNav: "relative flex flex-row items-center gap-2 max-sm:static",
  /** Drops under its button; on a phone it rises from the bottom as a sheet, as in the app. */
  webDatePanel: "absolute left-0 top-full z-30 mt-2 shadow-lg md:w-93 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:z-[70] max-md:mt-0 max-md:max-h-[85dvh] max-md:overflow-y-auto max-md:rounded-b-none max-md:rounded-t-3xl max-md:p-5 max-md:pb-8 max-md:shadow-2xl",
  webYearPanel: "absolute right-0 top-full z-30 mt-2 shadow-lg md:w-85 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:z-[70] max-md:mt-0 max-md:max-h-[85dvh] max-md:overflow-y-auto max-md:rounded-b-none max-md:rounded-t-3xl max-md:p-5 max-md:pb-8 max-md:shadow-2xl",
  webScrim: "fixed inset-0 z-20 cursor-default max-md:z-[60] max-md:bg-black/40",
  webTitle: "flex min-w-0 flex-row items-center gap-3",
  /** The date line as the picker's button (the app's header: tap the line, ▾). */
  webTitleButton: "flex min-w-0 flex-col items-start rounded-lg hover:opacity-80",
  webTitleChevron: "flex min-w-0 max-w-full flex-row items-center gap-1",
  /** Phones: no stepper row, as in the app; the line above opens the picker. The panel still shows. */
  webPhoneHidden: "max-md:hidden",
  webPhoneContents: "max-md:contents",
  webBadgeHover: "flex flex-col transition-shadow hover:ring-3 hover:ring-secondary/20 active:scale-95",
} as const;
