/**
 * Documents (scripture library): list page, document page, chapter page, verse
 * card and the playback bar. The website and the app both read these strings.
 * Hover, focus, transitions, `ring-*`, `backdrop-*` and CSS-only helpers stay
 * in the website component; React Native layout (explicit `flex-row`, absolute
 * positioning) stays in the app.
 */
export const documentsClasses = {
  // ── Page states ───────────────────────────────────────────────────────────
  errorText: "text-sm text-destructive",
  mutedText: "text-sm text-muted-foreground",
  edgeNote: "py-3 text-center text-sm text-muted-foreground",
  notFound: "mt-4 text-sm text-muted-foreground",
  backLink: "items-center gap-1.5 text-sm",
  backLinkText: "text-sm",

  // ── Category tabs ─────────────────────────────────────────────────────────
  tabsBar: "flex flex-row flex-wrap gap-1 rounded-xl border border-border/70 bg-muted/20 p-1",
  tab: "rounded-lg px-3 py-1.5",
  tabLabel: "text-sm font-semibold",
  tabSelected: "bg-card shadow-sm",
  tabLabelSelected: "text-foreground",
  tabLabelIdle: "text-muted-foreground",
  tabCount: "ml-1.5 text-xs font-medium tabular-nums text-muted-foreground",

  // ── Library toolbar (search + view toggle) ────────────────────────────────
  toolbar: "flex flex-row flex-wrap items-center gap-2 sm:flex-nowrap",
  searchBox: "relative min-w-0 flex-1",
  searchIcon: "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground",
  searchInput: "h-10 w-full rounded-xl border border-border bg-card pl-9 pr-9 text-sm text-foreground",
  searchClear: "absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground",
  viewToggle: "inline-flex shrink-0 rounded-xl border border-border/70 bg-muted/20 p-1",
  viewBtn: "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
  viewBtnActive: "bg-card text-foreground shadow-sm",
  viewBtnIdle: "text-muted-foreground",
  totals: "text-xs font-semibold tabular-nums text-muted-foreground",

  // ── Breadcrumb ────────────────────────────────────────────────────────────
  crumbs: "flex min-w-0 flex-row flex-wrap items-center gap-1 text-sm text-muted-foreground",
  crumbLink: "rounded-md px-1 py-0.5 font-medium",
  crumbCurrent: "min-w-0 truncate px-1 font-semibold text-foreground",

  // ── Category switcher (one scrolling row of chips) ────────────────────────
  chipStrip: "-mx-1 flex flex-row gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]",
  chip: "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold",
  chipActive: "border-secondary bg-secondary text-secondary-foreground",
  chipIdle: "border-border bg-card text-muted-foreground",
  chipCount: "text-xs font-medium tabular-nums opacity-70",

  // ── Category hub cards (grid on "all") ────────────────────────────────────
  hubHead: "flex flex-row flex-wrap items-end justify-between gap-2",
  hubGrid: "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4",
  hubCard: "group flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 text-left",
  hubCardTop: "flex flex-row items-center gap-3.5",
  hubEmoji: "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary/10 text-2xl",
  /** The app: the emoji's tile is a View and the glyph a Text inside it (on a Text, RN leaves it top-left). */
  hubEmojiBox: "size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary/10",
  hubEmojiGlyph: "text-center text-2xl leading-8",
  hubTitle: "text-lg font-bold leading-snug",
  hubBlurb: "text-sm leading-relaxed text-muted-foreground",
  hubCount: "text-xs font-semibold tabular-nums text-muted-foreground",
  hubPreview: "flex flex-col gap-1.5 border-t border-border/60 pt-3",
  hubPreviewItem: "flex min-w-0 flex-row items-center gap-2 text-sm text-foreground/85",
  hubPreviewDot: "size-1.5 shrink-0 rounded-full bg-secondary/60",
  hubMore: "pl-3.5 text-xs font-medium text-muted-foreground",
  hubMeta: "mt-auto flex flex-row items-center justify-between gap-2 pt-1 text-xs font-semibold tabular-nums text-muted-foreground",
  hubOpen: "inline-flex items-center gap-1 text-sm font-semibold text-secondary",

  // ── Category hero (inside one group) ──────────────────────────────────────
  categoryHero: "flex flex-row items-start gap-4 rounded-2xl border border-border bg-gradient-to-br from-secondary/10 via-card to-card p-5 sm:p-6",
  categoryHeroEmoji: "flex size-14 shrink-0 items-center justify-center rounded-2xl bg-card text-3xl shadow-sm",
  categoryHeroTitle: "text-2xl font-bold leading-tight",
  categoryHeroBlurb: "mt-1 text-sm leading-relaxed text-muted-foreground",
  categoryHeroCount: "mt-2 text-xs font-semibold tabular-nums text-secondary",

  // ── Topic tiles (inside one group) ────────────────────────────────────────
  topicPanel: "flex flex-col gap-5 rounded-2xl border border-border bg-card p-4 sm:p-5",
  topicSetHead: "flex flex-row items-center justify-between gap-3",
  /** A canonical list (the eighteen Mahapuranas): numbered tiles, filed or not. */
  topicGrid: "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6",
  topicTile: "flex min-w-0 flex-col gap-1 rounded-xl border px-3 py-2.5 text-left",
  topicTileActive: "border-secondary bg-secondary/10",
  topicTileIdle: "border-border bg-background",
  topicTileEmpty: "border-dashed border-border/80 bg-muted/20 opacity-70",
  topicNum: "flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-xs font-bold tabular-nums text-secondary",
  topicName: "text-sm font-semibold leading-snug text-foreground",
  topicCount: "text-xs tabular-nums text-muted-foreground",
  topicChips: "flex flex-row flex-wrap gap-1.5",
  topicChipEmpty: "border-dashed border-border/80 text-muted-foreground/70",
  topicReset: "inline-flex items-center gap-1 text-xs font-semibold text-secondary",

  // ── Accordion list view ───────────────────────────────────────────────────
  listShell: "overflow-hidden rounded-2xl border border-border bg-card",
  listItem: "border-b border-border last:border-b-0",
  listTrigger: "flex w-full flex-row items-center gap-3 rounded-none px-4 py-3.5 text-left",
  listTriggerEmoji: "flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-lg",
  listTriggerTitle: "min-w-0 flex-1 text-base font-semibold",
  listTriggerMeta: "shrink-0 text-xs font-semibold tabular-nums text-muted-foreground",
  listBody: "flex flex-col gap-0.5 border-t border-border/60 bg-muted/20 p-1.5",
  listDocRow: "flex w-full flex-row items-center gap-3 rounded-xl px-3 py-2.5 text-left",
  listDocIcon: "flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-secondary",
  listDocText: "min-w-0 flex-1",
  listDocTitle: "text-sm font-semibold text-foreground",
  listDocSub: "truncate text-xs text-muted-foreground",
  listDocMeta: "shrink-0 text-xs tabular-nums text-muted-foreground",
  rowChevron: "size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5",
  listChapters: "ml-7 grid grid-cols-1 gap-0.5 border-l border-border/70 py-1 pl-3 sm:grid-cols-2",
  listChapterRow: "flex min-w-0 flex-row items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground",
  listChapterNum: "w-6 shrink-0 text-right text-xs font-semibold tabular-nums text-muted-foreground/70",
  listOpenRow: "ml-7 inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-secondary",
  /** The app's list rows: full-width rows in one card, divided by hairlines. */
  listDocRowApp: "rounded-none px-4 py-3 active:bg-muted/30",
  listDocRowDivider: "border-b border-border/60",
  listDocMetaApp: "mt-0.5 text-xs font-semibold tabular-nums text-muted-foreground/80",
  listCategoryTag: "shrink-0 rounded-full bg-secondary/10 px-2 py-0.5 text-xs font-semibold text-secondary",

  // ── Category section ──────────────────────────────────────────────────────
  sectionHeader: "flex flex-row items-end justify-between gap-3 border-b border-border/70 pb-2",
  sectionTitle: "text-lg font-bold",
  sectionIndex: "tabular-nums text-muted-foreground",
  sectionCount: "shrink-0 text-xs font-semibold tabular-nums text-muted-foreground",

  // ── Document reader chrome ────────────────────────────────────────────────
  readerHero: "relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-secondary/10 via-card to-card p-5 sm:p-7",
  /** A plain ॐ glyph (not the emoji, which iOS draws as a purple tile) as a faint watermark. */
  readerHeroMark: "pointer-events-none absolute -bottom-8 right-2 select-none text-[8rem] font-bold leading-none text-secondary/[0.07] sm:-bottom-10 sm:right-6 sm:text-[11rem]",
  readerHeroBody: "relative flex max-w-3xl flex-col gap-2",
  readerFacts: "flex flex-row flex-wrap items-center gap-1.5 pt-2",
  readerFact: "inline-flex items-center gap-1 rounded-full border border-border/70 bg-card/80 px-2.5 py-1 text-xs font-semibold text-muted-foreground",
  readerFactLink: "inline-flex items-center gap-1 rounded-full border border-secondary/40 bg-secondary/10 px-2.5 py-1 text-xs font-semibold text-secondary",
  /** Find-a-verse tools sit in a quiet panel under the hero (not sticky: it is tall on phones). */
  jumpPanel: "rounded-xl border border-border/80 bg-muted/20 p-3",
  /** Chapter pills stay pinned under the site header while reading a long page. */
  pillsSticky: "sticky top-14 z-20 -mx-1 flex flex-row gap-1.5 overflow-x-auto bg-background/95 px-1 py-2 [scrollbar-width:none] supports-[backdrop-filter]:bg-background/80 supports-[backdrop-filter]:backdrop-blur",
  sectionLabel: "text-xs font-bold uppercase tracking-wider text-muted-foreground",
  moreGrid: "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2",
  moreCard: "flex flex-row items-center gap-3 rounded-xl border border-border bg-card px-4 py-3",

  // ── Document card ─────────────────────────────────────────────────────────
  card: "flex flex-col gap-2 rounded-2xl border border-border bg-card p-3.5",
  cardTop: "flex flex-row items-center justify-between gap-2",
  cardTitleRow: "flex min-w-0 flex-1 flex-row items-center gap-2.5",
  cardTitleBlock: "min-w-0 flex-1",
  cardIcon: "flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary/10",
  cardTitle: "text-lg font-semibold",
  cardSubtitle: "mt-0.5 text-sm text-muted-foreground",
  cardDescription: "text-sm text-muted-foreground",
  cardMeta: "flex flex-row items-center gap-3 pt-1",
  cardMetaText: "text-xs font-semibold text-muted-foreground",

  // ── Document / chapter header ─────────────────────────────────────────────
  header: "gap-1.5",
  headerSanskrit: "text-sm font-medium text-secondary",
  headerTitle: "text-2xl font-bold sm:text-3xl",
  headerSubtitle: "text-sm text-muted-foreground",
  headerDescription: "max-w-2xl text-sm text-muted-foreground",
  headerSource: "text-xs text-muted-foreground",
  statsRow: "flex flex-row items-center gap-3",
  statsText: "text-xs font-semibold text-muted-foreground",

  // ── Chapter number bubble / chapter pills ─────────────────────────────────
  chapterBubble: "flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary/10",
  chapterBubbleText: "text-base font-bold tabular-nums text-secondary",
  chapterPill: "flex size-9 shrink-0 items-center justify-center rounded-full border border-border",
  chapterPillText: "text-sm font-bold tabular-nums text-muted-foreground",
  chapterHeading: "text-lg font-bold sm:text-xl",
  chapterHeadingSub: "text-sm text-muted-foreground",

  // ── Chapter card (row in a chapter picker) ────────────────────────────────
  chapterRow: "flex flex-row items-center gap-3.5 rounded-xl border border-border bg-card px-4 py-3.5",
  chapterRowNumber: "flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary/10",
  chapterRowNumberText: "text-sm font-bold tabular-nums text-secondary",
  chapterRowTitle: "text-sm font-semibold",
  chapterRowSub: "text-sm text-muted-foreground",
  chapterRowCount: "mt-0.5 text-xs text-muted-foreground/80",

  // ── Section title cards (multi-column picker) ─────────────────────────────
  sectionColumns: "grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4",
  sectionCard: "flex w-full flex-col gap-1 rounded-xl border border-border bg-card px-3.5 py-3 text-left sm:px-4 sm:py-3.5",
  sectionCardTop: "mb-1 flex flex-row items-center justify-between gap-2",
  sectionCardNumber: "flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-sm font-bold tabular-nums text-secondary",
  sectionCardTitle: "text-sm font-semibold leading-snug text-foreground",
  sectionCardCount: "text-xs text-muted-foreground/80",

  // ── Compact reader bar: back on the left, title in the middle ─────────────
  readerBar: "flex flex-row items-center gap-2",
  /** Website only, phone width: like the app's top bar, back key alone + title, the count on its own line. */
  readerBarWebPhone: "max-sm:flex-wrap max-sm:gap-y-1",
  readerBarBackSlotWebPhone: "max-sm:flex-none",
  readerBarBackLabelWeb: "truncate max-sm:sr-only",
  readerBarTitleWebPhone: "max-sm:max-w-none max-sm:flex-1 max-sm:pr-6",
  readerBarSideWebPhone: "max-sm:flex-none max-sm:basis-full",
  readerBarSlot: "min-w-0 flex-1 overflow-hidden",
  readerBarBack: "inline-flex min-w-0 items-center gap-1 text-sm text-foreground",
  readerBarHeading: "flex min-w-0 max-w-[52%] shrink flex-col items-center px-1",
  readerBarTitle: "max-w-[46%] shrink truncate px-1 text-center text-lg font-bold leading-tight text-foreground",
  readerBarName: "w-full truncate text-center text-lg font-bold leading-tight text-foreground",
  readerBarChapter: "w-full truncate text-center text-sm font-semibold text-secondary",
  readerBarSide: "truncate text-right text-xs font-semibold text-muted-foreground",

  // ── Chapter page ──────────────────────────────────────────────────────────
  chapterTitleRow: "flex flex-row items-center justify-between gap-3",
  chapterProgress: "text-xs font-semibold text-muted-foreground",
  chapterTitle: "min-w-0 text-2xl font-bold sm:text-3xl",
  chapterTitleSub: "mt-0.5 text-base font-semibold text-muted-foreground sm:text-lg",
  suktaLabel: "text-sm font-bold text-secondary",
  suktaMeta: "mt-0.5 text-xs text-muted-foreground",
  /* A sukta / kanda heading that plays its whole recording: button, heading and a small note on one row. */
  groupHead: "flex flex-row items-center gap-2",
  groupHeadChapter: "text-base font-bold text-secondary",
  groupPlayNote: "text-xs text-muted-foreground",
  pager: "flex flex-row items-center justify-between gap-3 border-t border-border pt-4",
  pagerButton: "flex flex-row items-center gap-1.5 rounded-full border border-border px-3 py-1.5",
  pagerButtonText: "text-sm font-semibold",

  // ── Jump form ─────────────────────────────────────────────────────────────
  jumpForm: "flex flex-row flex-wrap items-end gap-2",
  /** Website only, phone width: the document picker takes the free width so field + Go stay on one row. */
  jumpSectionFieldWebPhone: "max-sm:w-auto max-sm:min-w-0 max-sm:flex-1",
  jumpSectionSelectWebPhone: "max-sm:w-full",
  jumpVerseFieldWebPhone: "max-sm:w-20",
  jumpField: "flex flex-col gap-1",
  jumpLabel: "text-xs font-semibold text-muted-foreground",
  /** Text input box on the app; the website renders its ui/Input with the same box. */
  jumpInput: "h-9 rounded-lg border border-border px-3 py-2 text-sm text-foreground",
  jumpChapterInput: "w-20",
  /** Grantha picker stays a short control beside the shloka field. */
  jumpSectionSelect: "h-9 w-40 rounded-lg border border-border bg-card px-2.5 text-sm text-foreground",
  jumpSectionField: "w-40 shrink-0",
  /** Closed grantha control on the app: same width as the website select. */
  /** "Daily verse on Lock Screen" under a document's title (iOS). */
  lockVerse: "min-h-11 flex-row items-center gap-1.5 self-start rounded-full bg-muted px-3.5 active:opacity-70",
  jumpSelectTrigger: "h-9 w-40 flex-row items-center justify-between gap-1 rounded-lg border border-border bg-card px-2.5",
  jumpSelectLabel: "min-w-0 flex-1 text-sm text-foreground",
  jumpMenuHost: "relative flex-1 justify-start px-4 pt-12",
  jumpMenuBackdrop: "absolute inset-0 bg-foreground/40",
  jumpMenuSheet: "overflow-hidden rounded-xl border border-border bg-card",
  jumpMenuList: "max-h-96",
  jumpMenuRow: "border-b border-border px-4 py-3",
  jumpMenuRowOn: "bg-secondary/10",
  jumpVerseField: "w-28 shrink-0",
  jumpVerseInputWeb: "h-9 w-full bg-card",
  jumpVerseInput: "w-28",
  jumpError: "text-xs text-destructive",

  // ── Verse card ────────────────────────────────────────────────────────────
  verse: "mb-2 rounded-lg border px-3 py-2",
  verseActive: "border-secondary/60 bg-secondary/5",
  verseIdle: "border-border bg-card",
  verseClosing: "border-secondary/35 bg-secondary/5",
  verseNote: "border-dashed bg-muted/30",
  verseRow: "flex flex-row items-start gap-2.5",
  /* Verse number and देवता / ऋषि / छन्द / स्वर on one wrapping line. */
  verseDetails: "mb-1 flex flex-row flex-wrap items-baseline gap-x-2.5 gap-y-0.5",
  verseDetailItem: "flex flex-row items-baseline gap-1",
  verseNumberPlain: "text-base font-semibold tabular-nums text-foreground",
  verseDetailLabel: "text-sm text-muted-foreground",
  verseDetailValue: "text-sm font-semibold text-secondary",
  versePlay: "flex size-8 shrink-0 items-center justify-center rounded-full border",
  /* Same solid teal button as the home page's mantra card, playing or not; the playing
     verse is told apart by its highlighted card. */
  versePlayActive: "border-secondary bg-secondary",
  versePlayIdle: "border-secondary bg-secondary",
  verseLabelSlot: "mt-0.5 flex size-9 shrink-0 items-center justify-center",
  verseLabelSlotText: "text-xs font-semibold tabular-nums text-muted-foreground/50",
  verseBody: "min-w-0 flex-1",
  verseMetaRow: "flex flex-row items-start justify-between gap-3",
  verseBadge: "rounded-md bg-muted px-1.5 py-0.5",
  verseBadgeText: "text-xs font-semibold tabular-nums text-muted-foreground",
  verseCite: "text-sm font-medium text-muted-foreground",
  /* Keep Devanagari intact — avoid mid-akshara wraps from overflow-wrap:anywhere. */
  verseText: "font-vedic break-normal [overflow-wrap:normal] [word-break:normal] text-2xl leading-snug text-foreground",
  verseTextNote: "mt-1 whitespace-pre-line break-normal [overflow-wrap:normal] leading-relaxed text-base text-foreground/85 sm:text-lg",
  /* Web verse card: dense, for lists of thousands of verses. */
  verseCard: "rounded-lg border px-3 py-2.5 sm:px-4 sm:py-3",
  verseHead: "flex flex-row items-start gap-3",
  verseCardBody: "min-w-0 flex-1",
  verseMetaLine: "flex flex-row flex-wrap items-center gap-x-2 gap-y-1.5 text-sm",
  verseNumber: "rounded bg-muted px-2 py-0.5 text-sm font-semibold tabular-nums text-muted-foreground",
  verseCiteWeb: "text-sm text-muted-foreground",
  versePlayWeb: "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border",
  verseTextWeb: "font-vedic mt-0.5 break-normal [overflow-wrap:normal] [word-break:normal] text-2xl leading-relaxed text-foreground sm:text-3xl sm:leading-relaxed",
  verseChip: "inline-flex flex-row items-baseline gap-1.5 rounded-md bg-secondary/10 px-2 py-0.5 text-sm transition-colors sm:text-base",
  verseChipLabel: "text-muted-foreground",
  verseChipValue: "font-semibold text-secondary",
  verseMeaningText: "mt-1 text-lg leading-relaxed text-foreground sm:text-xl",
  chapterImages: "grid gap-3 sm:grid-cols-2",
  chapterImage: "w-full rounded-xl border border-border bg-card object-contain",
  verseWord: "rounded bg-yellow-300/70 px-0.5 dark:bg-yellow-400/30",
  verseTranslit: "mt-1.5 text-sm italic text-muted-foreground",
  verseProgress: "mt-1.5 h-0.5 w-full overflow-hidden rounded-full bg-border",
  verseProgressFill: "h-full bg-secondary",
  verseMeaningWrap: "mt-1 w-full",
  frame: "px-4 py-8 sm:px-6",
  verseMeaningToggle: "gap-1 py-0.5",
  verseMeaningToggleText: "text-base font-semibold text-secondary",
  verseMeaning: "text-lg leading-relaxed text-foreground",
  /** A Surya Siddhanta diagram between the verse cards. */
  figure: "my-4 w-full rounded-xl border border-border bg-card p-3 sm:p-4",
  figureTitle: "mb-2 text-base font-semibold text-foreground",
  figureReadout: "mt-2 min-h-[2.75rem] font-mono text-sm leading-snug text-foreground",
  figureControls: "mt-2 w-full flex-row items-center gap-3",
  figureCaption: "mt-2 text-sm leading-relaxed text-muted-foreground",
  /** The key under a drawing: a coloured mark, its initial and what it stands for. */
  figureKey: "mt-2 w-full flex-row flex-wrap gap-x-4 gap-y-1.5",
  figureKeyItem: "flex-row items-center gap-1.5",
  figureKeyMark: "text-sm font-semibold",
  figureKeyText: "text-sm leading-snug text-foreground",
  /** The worked arithmetic under a figure: numbered steps, each a sentence and an equation. */
  figureMath: "mt-3 w-full rounded-lg border border-border bg-muted/40 px-3 py-2",
  figureMathTitle: "text-sm font-semibold text-secondary",
  figureMathStep: "mt-2 w-full flex-row gap-2",
  figureMathNumber: "w-5 shrink-0 text-sm font-semibold text-secondary",
  figureMathBody: "min-w-0 flex-1",
  figureMathSay: "text-sm leading-snug text-muted-foreground",
  figureMathEq: "mt-0.5 flex-row flex-wrap items-center font-serif text-base leading-relaxed text-foreground",
  figureFrac: "mx-1 items-center",
  figureFracWeb: "mx-1 inline-flex flex-col items-center align-middle text-sm leading-tight",
  figureFracNum: "px-1 text-sm text-foreground",
  figureFracDen: "border-t border-foreground px-1 text-sm text-foreground",
  /** A reference table: full table on wide screens, one accordion row per line on phones. */
  table: "my-4 w-full rounded-xl border border-border bg-card p-3 sm:p-4",
  tableNote: "mt-1 text-sm leading-relaxed text-muted-foreground",
  tableScroll: "mt-3 w-full overflow-x-auto",
  tableGrid: "w-full border-collapse text-sm",
  tableHead: "border-b border-border px-2 py-1.5 text-left font-semibold text-secondary",
  tableCell: "border-b border-border/60 px-2 py-1.5 align-top text-foreground",
  tableRowMark: "bg-secondary/10",
  tableAccordion: "mt-3 w-full gap-1.5",
  tableItem: "w-full rounded-lg border border-border",
  tableItemMark: "border-secondary bg-secondary/10",
  tableItemHead: "w-full flex-row items-center justify-between gap-2 px-3 py-2",
  tableItemTitle: "flex-1 text-base font-semibold text-foreground",
  tableItemPeek: "text-sm text-muted-foreground",
  tableItemBody: "w-full gap-1 border-t border-border/60 px-3 py-2",
  tableItemRow: "w-full flex-row justify-between gap-3",
  tableItemLabel: "flex-1 text-sm text-muted-foreground",
  tableItemValue: "flex-1 text-right text-sm text-foreground",
  tableMore: "mt-2 self-start rounded-full border border-border px-3 py-1 text-sm font-medium text-foreground",
  figurePlayWeb: "rounded-full border border-border px-3 py-1 text-sm font-medium text-foreground hover:bg-muted",
  /** One book's commentary (or the worked sum) under the meaning. */
  verseSection: "mt-3 w-full border-l-2 border-secondary/40 pl-3",
  verseSectionTitle: "text-sm font-semibold uppercase tracking-wide text-secondary",
  verseSectionBody: "mt-1 text-base leading-relaxed text-foreground",
  verseSectionWorking: "mt-1 font-mono text-sm leading-relaxed text-foreground",
  /** A verse's worked example (BPHS), always open under the verse like a Surya Siddhanta figure. */
  example: "mt-3 w-full rounded-xl border border-secondary/30 bg-secondary/10 p-3",
  exampleTitle: "mb-1 text-sm font-semibold uppercase tracking-wide text-secondary",
  /** The birth chart it describes: tap a graha for its drishti, a house for its detail. */
  exampleChart: "mt-1 w-full max-w-[320px] self-center mx-auto",
  exampleLines: "mt-2 w-full gap-0.5",
  exampleLine: "text-sm leading-snug text-muted-foreground",
  exampleLineActive: "text-sm font-semibold leading-snug text-foreground",
  examplePlay: "mt-2 self-start rounded-full border border-border bg-card px-3 py-1",
  examplePlayText: "text-sm font-medium text-foreground",
  exampleBody: "mt-2 text-base leading-relaxed text-foreground",

  // ── Playback bar ──────────────────────────────────────────────────────────
  // A flat, full-width deep brand-teal band in both themes: small outlined prev / next buttons
  // around a saffron play button; beside them the title on top and a seek slider with the times
  // under it; an X on the right.
  barShell: "relative w-full border-t border-ill-brand-off-white/15 bg-ill-brand-blue-pressed shadow-lg",
  barInner: "mx-auto w-full max-w-5xl px-3 py-2.5",
  barRow: "flex flex-row items-center gap-2",
  barPlay: "flex size-9 shrink-0 items-center justify-center rounded-md bg-ill-brand-saffron",
  barSkip: "flex size-9 shrink-0 items-center justify-center rounded-md border border-ill-brand-off-white/30",
  barSkipHover: "transition-colors hover:bg-ill-brand-off-white/10",
  fill: "min-w-0 flex-1 pl-1.5",
  barHead: "flex flex-row items-baseline gap-2",
  barTitle: "min-w-0 shrink text-base font-semibold leading-snug text-ill-brand-off-white",
  barKicker: "shrink-0 text-xs font-semibold uppercase tracking-wide text-ill-brand-gold",
  barScrubRow: "mt-0.5 flex flex-row items-center gap-2",
  barTime: "shrink-0 text-diagram-xs tabular-nums text-ill-brand-off-white/75",
  barTrack: "h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-ill-brand-off-white/25",
  barTrackFill: "h-full bg-ill-brand-saffron",
} as const;
