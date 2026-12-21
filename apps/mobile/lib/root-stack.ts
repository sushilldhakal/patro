import { useEffect } from "react";
import { BackHandler, Platform } from "react-native";
import { useNavigationContainerRef, useRootNavigationState, useRouter } from "expo-router";

/**
 * The tabs screen has a fixed id (app/_layout.tsx), so a link to a tab page from a pushed page
 * moves that one instance to the top of the root stack. The pages it came from are then under
 * it, unreachable — the tabs never swipe back. Drop them, keeping the tabs' own route (same key,
 * so nothing remounts or animates); otherwise every trip back to a tab would leave pages in memory.
 */
export function useDropPagesBehindTabs() {
  const navigation = useNavigationContainerRef();
  const container = useRootNavigationState();
  useEffect(() => {
    // The container's state holds one `__root` route; the root stack is that route's state. Read at
    // the container level this never matched, so pages piled up under the tabs (2-4 GB in a session).
    const state = rootStackState(container);
    if (!state || state.index === 0) return;
    const top = state.routes[state.index];
    if (top?.name !== "(tabs)") return;
    navigation.dispatch({
      type: "RESET",
      payload: { ...state, index: 0, routes: [top] },
      target: state.key,
    });
  }, [navigation, container]);
}

/**
 * Android's back (the button and the edge swipe) goes back a page. With predictive back on (app.json, and always
 * for apps targeting SDK 36 on Android 16) the press reached the app but the navigator let it through, so the
 * system closed the app from any pushed page. Back goes to the router first (tab history included), then to the
 * root stack; only with nothing behind the page does the system get it (leaving the app).
 */
export function useAndroidBack() {
  const router = useRouter();
  const navigation = useNavigationContainerRef();
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      const state = rootStackState(navigation.getRootState() as NavState | undefined);
      if (!state || state.index === 0) return false;
      navigation.dispatch({ type: "POP", payload: { count: 1 }, target: state.key });
      return true;
    });
    return () => sub.remove();
  }, [router, navigation]);
}

type NavState = { type?: string; key?: string; index?: number; routes: { name: string; key?: string; state?: NavState }[] };

function rootStackState(container: NavState | undefined): (NavState & { key: string; index: number }) | null {
  let state = container;
  while (state && state.routes.length === 1 && state.routes[0]?.name === "__root") state = state.routes[0].state;
  if (!state || state.type !== "stack" || !state.key || state.index == null) return null;
  return state as NavState & { key: string; index: number };
}
