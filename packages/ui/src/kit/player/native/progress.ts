import { Easing, makeMutable } from "react-native-reanimated";

/**
 * How far the full player is pulled up: 0 is the mini bar, 1 the whole screen. The mini bar's drag
 * (kit/jyotish PlaybackBar) and the player's own drag both write it, so the panel follows the finger.
 */
export const playerProgress = makeMutable(0);
/** Where the mini bar's top edge is on screen (0 until it is measured): the player grows up from
 *  there, so it reads as the bar stretching into the whole screen. */
export const playerFrom = makeMutable(0);

/** Up: a spring that settles without overshoot. Down: a short ease. */
export const OPEN_SPRING = { duration: 420, dampingRatio: 1 } as const;
export const CLOSE_TIMING = { duration: 260, easing: Easing.bezier(0.32, 0.72, 0, 1) } as const;
/** A pull past this share of the screen, or a flick, finishes the move. */
export const SNAP_FRACTION = 0.18;
export const SNAP_VELOCITY = 800;
