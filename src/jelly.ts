import { ReduceMotion } from 'react-native-reanimated';

/**
 * The tab bar's stretch for our own Android controls (`Switch`'s knob, `Segmented`'s pill):
 * the shape's two edges spring at different speeds, the edge on the side it
 * moves to leading and the other catching up, so it stretches toward its goal and snaps there.
 * Clamped, so it never leaves the track; with Reduce Motion it jumps (`ReduceMotion.System`).
 */
export const JELLY_LEAD = { duration: 240, dampingRatio: 0.85, overshootClamping: true, reduceMotion: ReduceMotion.System };
export const JELLY_TRAIL = { duration: 400, dampingRatio: 0.9, overshootClamping: true, reduceMotion: ReduceMotion.System };
