import { Platform, View, useWindowDimensions } from "react-native";
import { BarTitle } from "@/components/navigation/BarTitle";
import { TopBarSlot } from "@/components/navigation/TopBarSlot";
import { PatroHeaderLocation } from "@/components/patro-date/PatroHeaderLocation";
import { IS_IPHONE_DUO } from "@/lib/iphone-duo";
import { requestLocationPicker } from "@/lib/menu-request";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";

/** The place button's share of the screen, so a long place name stops before the centred title. */
const PLACE_SHARE = 0.38;

/** A tab page's title in the middle of the app's top bar, on the search key's row; `withPlace` adds the
 *  app's place button on the left (the same as home's) for pages whose content follows the place. */
export function PageTopBarTitle({ title, withPlace }: { title: string; withPlace?: boolean }) {
  const { width } = useWindowDimensions();
  const { location, setLocation } = usePanchangaLocation();
  return (
    <TopBarSlot title={{ title }}>
      <View className="flex-1 flex-row items-center">
        {withPlace ? (
          <View className="flex-row" style={{ maxWidth: width * PLACE_SHARE }}>
            <PatroHeaderLocation
              className="min-w-0 shrink"
              location={location}
              onLocationChange={setLocation}
              open={false}
              onOpenChange={(next) => {
                // No callback: the picker sets the app's place itself, as from home's header.
                if (next) requestLocationPicker();
              }}
            />
          </View>
        ) : null}
        {/* AppHeader draws the title; the Duo's native bar and the web build have only this slot. */}
        {IS_IPHONE_DUO || Platform.OS === "web" ? <BarTitle title={title} /> : null}
      </View>
    </TopBarSlot>
  );
}
