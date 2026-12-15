import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { cn } from "@vedic-patro/design-tokens/cn";
import { kitIcons, sheetClass } from "../classes";
import type { SheetProps } from "../contract";
import { Icon } from "./Icon";

/**
 * A panel over the page: rises from the bottom on phones, centred from `sm` up.
 * Escape and a tap on the backdrop close it.
 */
/* Opening motion, as in the app: the backdrop fades while only the panel moves (up from the bottom
   on a phone, a small zoom when centred). Reduced motion keeps the fade only. */
const SHEET_BACKDROP_IN = "animate-in fade-in-0 duration-200";
const SHEET_BOTTOM_IN = "animate-in slide-in-from-bottom duration-300 ease-out sm:slide-in-from-bottom-0 sm:fade-in-0 sm:zoom-in-95 sm:duration-200 motion-reduce:slide-in-from-bottom-0";
const SHEET_CENTER_IN = "animate-in fade-in-0 zoom-in-95 duration-200 ease-out motion-reduce:zoom-in-100";
const SHEET_TOP_IN = "animate-in slide-in-from-top duration-300 ease-out sm:slide-in-from-top-0 sm:fade-in-0 sm:zoom-in-95 motion-reduce:slide-in-from-top-0";

export function Sheet({ open, onClose, title, closeLabel, maxHeightPercent, onSave, saveLabel, saveDisabled, saveError, placement, children, className, webClassName, testID }: SheetProps) {
  const titleId = useId();
  const top = placement === "top";
  const center = placement === "center";
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  /* Drawn into <body>: a sticky header with backdrop-filter, or any transformed ancestor,
     would otherwise become the containing block of `fixed` and pin the sheet to its top. */
  return createPortal(
    <div className={cn("fixed inset-0 z-50 flex justify-center", top ? "items-start" : center ? "items-center px-4" : "items-end sm:items-center")} data-testid={testID}>
      <div className={cn("absolute inset-0", sheetClass.backdrop, SHEET_BACKDROP_IN)} onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        style={{ maxHeight: `${maxHeightPercent ?? 85}dvh` }}
        className={cn(
          "relative w-full overflow-y-auto sm:max-w-lg sm:rounded-2xl",
          top ? cn(sheetClass.panelTop, "sm:mt-16") : center ? sheetClass.panelCenter : sheetClass.panel,
          top ? SHEET_TOP_IN : center ? SHEET_CENTER_IN : SHEET_BOTTOM_IN,
          className,
          webClassName,
        )}
      >
        {top || center ? null : <div className={cn(sheetClass.handle, "sm:hidden")} />}
        {title || closeLabel ? (
          <div className={cn("flex", sheetClass.header, onSave && "sticky -top-3 z-10 bg-card py-2")}>
            {title ? (
              <h2 id={titleId} className={sheetClass.title}>
                {title}
              </h2>
            ) : (
              <span />
            )}
            {onSave ? (
              <button type="button" onClick={onSave} disabled={saveDisabled} className="ml-auto min-h-11 rounded-full bg-secondary px-5 text-sm font-semibold text-secondary-foreground hover:bg-secondary/90 disabled:opacity-50">
                {saveLabel}
              </button>
            ) : null}
            {closeLabel ? (
              <button type="button" aria-label={closeLabel} onClick={onClose} className="rounded-md p-1 hover:bg-muted">
                <Icon node={kitIcons.x} size="md" tone="muted" />
              </button>
            ) : null}
          </div>
        ) : null}
        {saveError ? (
          <p role="alert" className="pb-2 text-sm font-medium text-destructive">
            {saveError}
          </p>
        ) : null}
        {children}
      </div>
    </div>,
    document.body,
  );
}
