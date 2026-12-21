/**
 * Shanti Vidhi page: the birth-details card that wraps the controls and the
 * shared ShantiVidhiPanel (whose own classes live in kundali-detail-classes).
 * Shared by the website and the app.
 */
export const shantiClasses = {
  hero: "flex flex-col items-center gap-4 sm:flex-row sm:items-center",
  heroMark: "w-full max-w-56 shrink-0 sm:w-52",
  heroMarkLabel: "text-center text-xs font-semibold text-muted-foreground",
  heroCopy: "flex min-w-0 flex-1 flex-col gap-1.5",
  heroTitle: "text-2xl font-bold text-foreground",
  heroSubtitle: "text-sm leading-relaxed text-muted-foreground",
  card: "rounded-2xl border border-border",
  header: "flex flex-row items-center gap-1.5 border-b border-border px-4 py-3",
  headerTitle: "text-sm font-semibold text-foreground",
  headerMeta: "ml-auto text-sm",
  body: "flex flex-col gap-4 p-4",
} as const;
