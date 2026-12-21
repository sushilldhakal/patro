import { locateDevice } from "@/components/panchanga/locate-device";
import { PatroCalendarHeader as View, type PatroCalendarHeaderProps } from "@vedic-patro/ui/kit/shell";

export type { PatroCalendarHeaderProps };

/** Supplies the browser geolocation. The drawing is `@vedic-patro/ui/kit/shell`. */
export function PatroCalendarHeader(props: Omit<PatroCalendarHeaderProps, "locate">) {
  return <View {...props} locate={locateDevice} />;
}
