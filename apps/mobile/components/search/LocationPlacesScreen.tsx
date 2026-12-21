import { useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, Modal } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ThemeScope } from "@/lib/theme-context";
import { router } from "expo-router";
import { SidebarDrawer } from "@/components/AppHeader";
import { isLargeScreenSize } from "@/lib/responsive";
import { samePlace, useWeatherPage, type WeatherPage } from "@vedic-patro/features/weather";
import { useLocale } from "@vedic-patro/i18n/react";
import { haptics } from "@vedic-patro/ui/motion";
import { locateDevice } from "@/components/panchanga/locate-device";
import { PlacesScreen, placesStorage } from "@/components/weather/WeatherPlacesScreen";
import { usePanchangaLocation, type PanchangaLocation } from "@/lib/use-panchanga-location";
import type { PlacePick } from "@/lib/menu-request";

/**
 * The header's place picker: the weather page's places screen itself (same cards, मुख्य default, ⋯ edit
 * list and units, search at the foot), over the same saved list. Here a place is chosen for the whole app:
 * tapping a card, making one primary, or adding one from search sets the app's place.
 * Mounted only while open, so the list and GPS are read fresh each time.
 */
let pendingPick: PlacePick | undefined;

let openPanel: ((request: { onPick?: PlacePick }) => void) | null = null;

/**
 * Opens the picker: a sidebar from the left edge on a big screen (isLargeScreenSize) (the side menu's size,
 * LocationPlacesPanelHost), otherwise a stack page (app/places) that slides in and swipes back.
 */
export function openLocationPlaces(onPick?: PlacePick) {
  const { width, height } = Dimensions.get("window");
  if (openPanel && isLargeScreenSize(width, height)) {
    openPanel({ onPick });
    return;
  }
  pendingPick = onPick;
  router.push("/places");
}

/** Wide screens: the same picker (cards, search at the foot) in the side menu's sidebar. Mounted once at the root. */
export function LocationPlacesPanelHost() {
  const [request, setRequest] = useState<{ onPick?: PlacePick } | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    openPanel = (next) => {
      setRequest(next);
      setVisible(true);
    };
    return () => {
      openPanel = null;
    };
  }, []);
  const close = useCallback(() => setVisible(false), []);
  const dismissed = useCallback(() => setRequest(null), []);
  return (
    <SidebarDrawer visible={visible} onClose={close} onDismissed={dismissed}>
      {request ? <Picker onClose={close} onPick={request.onPick} /> : null}
    </SidebarDrawer>
  );
}

/**
 * The same picker in its own full-screen modal, for a caller that is itself in a sheet (the profile form): a sheet is
 * a native modal, and a pushed page (app/places) or the sidebar would open underneath it.
 */
export function LocationPlacesModal({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: PlacePick }) {
  /* Mounted only while open: a hidden Modal left inside the sheet's own Modal stops that sheet from
     dismissing on iOS, and an invisible window then covers the page (nothing scrolls or opens). */
  if (!open) return null;
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemeScope style={{ flex: 1 }}>
          <Picker onClose={onClose} onPick={onPick} />
        </ThemeScope>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** The app/places route. */
export function LocationPlacesPage() {
  const [onPick] = useState(() => pendingPick);
  useEffect(() => () => { pendingPick = undefined; }, []);
  return <Picker onClose={() => router.canGoBack() && router.back()} onPick={onPick} />;
}

function Picker({ onClose, onPick }: { onClose: () => void; onPick?: PlacePick }) {
  const { t } = useLocale();
  const { location, setLocation: setAppLocation } = usePanchangaLocation();
  // Pick mode (a birth place): the choice goes back to the caller; the app's place stays.
  const setLocation = (next: PanchangaLocation) => (onPick ? onPick(next) : setAppLocation(next));
  const page = useWeatherPage({ location, locate: locateDevice, storage: placesStorage });
  const { places } = page;

  const { setListOpen, listOpen } = places;
  const shown = useRef(false);
  useEffect(() => {
    if (!shown.current) {
      shown.current = true;
      setListOpen(true);
    } else if (!listOpen) onClose(); // the back arrow / Android back
  }, [listOpen, setListOpen, onClose]);

  const choose = (p: WeatherPage["places"]["pages"][number] | undefined) => {
    if (!p) return;
    haptics.tick();
    setLocation({ label: p.location.label || p.name, params: p.location.params });
    onClose();
  };
  /* "Here" is left out when it is a second copy: without GPS it only repeats the app's place (a second
     Kathmandu), and with GPS the same city may already be saved (the saved one stays). */
  const repeatsSaved = (h: (typeof places.pages)[number]) =>
    places.pages.some((p) => !p.here && (samePlace(p.location.params, h.location.params) || p.name === h.name));
  const listed = places.pages.filter((p) => !p.here || (places.gpsOn && !repeatsSaved(p)));
  // The city picked in search, kept until "make it primary?" is answered.
  const picked = useRef<PanchangaLocation | null>(null);

  const pickerPage: WeatherPage = {
    ...page,
    places: {
      ...places,
      /* The bordered card is the place the app is using now (for a birth place: none); मुख्य stays the
         weather page's default, so the two are never confused. */
      pages: listed,
      index: onPick ? -1 : listed.findIndex((p) => samePlace(p.location.params, location.params)),
      makePrimary: (id) => {
        places.makePrimary(id);
        haptics.tick();
        const p = places.pages.find((x) => x.id === id);
        if (p && !onPick) setLocation({ label: p.location.label || p.name, params: p.location.params });
      },
      pick: (next) => {
        // Already in the list: choose that one; no "make it primary?" and no second copy.
        const saved = places.pages.find((p) => samePlace(p.location.params, next.params));
        if (saved) {
          places.setAddOpen(false);
          return choose(saved);
        }
        picked.current = next;
        places.pick(next);
      },
      confirm: (primary) => {
        places.confirm(primary);
        if (picked.current) setLocation(picked.current);
        onClose();
      },
    },
  };

  // The search and "make it primary?" sheets are drawn inside PlacesScreen, over the list.
  return <PlacesScreen asPage page={pickerPage} title={t("location.label")} onChoose={(i) => choose(listed[i])} />;
}
