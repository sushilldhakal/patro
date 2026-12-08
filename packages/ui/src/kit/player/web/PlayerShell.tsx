import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { PlayerShellProps, PlayerSlots } from "../Player";

const MOVE_MS = 320;

/** Brings the verse sounding now to the top of the scrolling area (which is its offset parent). */
function Focus({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const el = ref.current;
    const box = el?.offsetParent;
    if (!el || !(box instanceof HTMLElement)) return;
    box.scrollTo({ top: Math.max(0, el.offsetTop - 8), behavior: first.current ? "auto" : "smooth" });
    first.current = false;
  }, []);
  return <div ref={ref}>{children}</div>;
}

/**
 * The full player's frame on the website: the whole window, sliding up from the mini bar and back
 * down; a drag down on its top half follows the pointer and closes it past a fifth of the window.
 */
export function PlayerShell({ open, onClose, children }: PlayerShellProps) {
  const [mounted, setMounted] = useState(open);
  const [raised, setRaised] = useState(false);
  const [drag, setDrag] = useState(0);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      // Next frame, so the browser sees the panel below the window before it moves up.
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setRaised(true)));
      return () => cancelAnimationFrame(id);
    }
    setRaised(false);
    setDrag(0);
    const t = window.setTimeout(() => setMounted(false), MOVE_MS);
    return () => window.clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  const slots = useMemo<PlayerSlots>(
    () => ({
      DragArea: ({ children: inner }: { children: ReactNode }) => (
        <div
          className="touch-pan-x"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button,input,a")) return;
            start.current = e.clientY;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (start.current != null) setDrag(Math.max(0, e.clientY - start.current));
          }}
          onPointerUp={(e) => {
            if (start.current == null) return;
            const moved = e.clientY - start.current;
            start.current = null;
            if (moved > window.innerHeight / 5) onClose();
            else setDrag(0);
          }}
        >
          {inner}
        </div>
      ),
      Scroll: ({ children: inner }: { children: ReactNode }) => <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">{inner}</div>,
      Focus,
    }),
    [onClose],
  );

  if (!mounted || typeof document === "undefined") return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col bg-background pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
      style={{
        transform: raised ? `translateY(${drag}px)` : "translateY(100%)",
        transition: start.current != null ? "none" : `transform ${MOVE_MS}ms cubic-bezier(0.32, 0.72, 0, 1)`,
      }}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col">{children(slots)}</div>
    </div>,
    document.body,
  );
}
