/**
 * The app's touch handlers for the shared Learn 3D scenes: a `PanResponder` on
 * the stage drives the kit's `TouchOrbit` (the website uses OrbitControls on
 * its DOM canvas, which a native GL view does not have).
 */
import { useMemo } from "react";
import { PanResponder, type GestureResponderEvent, type PanResponderGestureState } from "react-native";
import type { MakeSphereControls } from "@vedic-patro/ui/sphere3d/sim/controls";
import { TouchOrbit } from "@vedic-patro/ui/sphere3d/sim/touch-orbit";

const spread = (e: GestureResponderEvent) => {
  const [a, b] = e.nativeEvent.touches;
  return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
};

/**
 * A controls factory for `SphereControlsProvider` and the touch handlers that
 * drive whichever controller the scene made from it.
 */
export function useTouchOrbit(height: number, busy: () => boolean = () => false) {
  return useMemo(() => {
    let live: TouchOrbit | null = null;
    let last = { dx: 0, dy: 0, spread: 0 };
    const factory: MakeSphereControls = (camera) => {
      live = new TouchOrbit(camera);
      return live;
    };
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      // Leave the touch with the canvas while the scene holds it (dragging the marker).
      onMoveShouldSetPanResponder: (_e, g) => !busy() && Math.hypot(g.dx, g.dy) > 2,
      onPanResponderGrant: (e) => {
        last = { dx: 0, dy: 0, spread: spread(e) };
        live?.begin();
      },
      onPanResponderMove: (e, g: PanResponderGestureState) => {
        const s = spread(e);
        if (s > 0) {
          // Two fingers: zoom by how far apart they moved since the last move.
          if (last.spread > 0) live?.zoom(last.spread / s);
          last = { dx: g.dx, dy: g.dy, spread: s };
          return;
        }
        live?.turn(g.dx - last.dx, g.dy - last.dy, height);
        last = { dx: g.dx, dy: g.dy, spread: 0 };
      },
      onPanResponderTerminationRequest: () => true,
    });
    return { factory, handlers: responder.panHandlers };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- busy reads a ref; a new closure each render must not rebuild the responder
  }, [height]);
}
