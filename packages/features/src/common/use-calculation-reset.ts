import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCalculationSystem } from "@vedic-patro/i18n/react";

/**
 * Drik, the Surya Siddhanta and drik's ayanamsha give different days, so on a switch every cached
 * response is dropped and the screens on show fetch again in the new calculation.
 */
export function useCalculationQueryReset(): void {
  const { key } = useCalculationSystem();
  const queryClient = useQueryClient();
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    void queryClient.resetQueries();
  }, [key, queryClient]);
}
