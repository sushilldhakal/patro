import { locateDevice } from "@/components/panchanga/locate-device";
import { requestLocationPicker, type PlacePick } from "@/lib/menu-request";
import type { PanchangaLocation } from "@/lib/use-panchanga-location";
import { PatroHeaderLocation as View, type PatroHeaderLocationProps } from "@vedic-patro/ui/kit/shell";

export type { PatroHeaderLocationProps };

/**
 * Supplies the device geolocation. The drawing is `@vedic-patro/ui/kit/shell`. Every place button opens
 * the app's one place picker (saved places, search, AppOverlays) and hands the pick back, unless the
 * caller drives it itself.
 */
export function PatroHeaderLocation(props: Omit<PatroHeaderLocationProps, "locate">) {
  if (props.onOpenChange || props.buttonless) return <View {...props} locate={locateDevice} />;
  return (
    <View
      {...props}
      locate={locateDevice}
      open={false}
      onOpenChange={(next) => {
        if (next) requestLocationPicker(((loc) => props.onLocationChange(loc as PanchangaLocation)) satisfies PlacePick);
      }}
    />
  );
}
