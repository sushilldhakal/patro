import { createContext, useContext, useEffect, type RefObject } from "react";

/** Where a form inside a sheet puts its save, so the Save in the sheet's header runs it. */
export const SaveContext = createContext<RefObject<(() => void) | null> | null>(null);

export function useSheetSave(save: () => void): void {
  const slot = useContext(SaveContext);
  useEffect(() => {
    if (!slot) return;
    slot.current = save;
    return () => {
      slot.current = null;
    };
  });
}
