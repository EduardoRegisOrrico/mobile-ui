// How what a finger moves should answer: it follows without a delay, gives a little past its edge, and once let go
// carries on at the speed it was thrown with (`photo-viewer.tsx`, `swipe-row.tsx`). Exported, so an app's own gestures
// (sheets, notices) answer the same way. Reanimated's springs already follow "reduce motion".

/** Settles without passing its place. `ms` is how long it feels. */
export function spring(ms: number, velocity = 0) {
  'worklet';
  return { duration: ms, dampingRatio: 1, velocity };
}

/**
 * How much further a finger's speed (points a second) would carry what it lets go of. 0.998 glides like a list; 0.995
 * stops sooner, for something small that is either shut or open (a row, a sheet).
 */
export function project(velocity: number, rate = 0.998): number {
  'worklet';
  return (velocity / 1000) * (-1 / Math.log(rate));
}

/** Past the edge it follows less and less, and never further than `size`. */
export function rubber(over: number, size: number): number {
  'worklet';
  const give = 1 - 1 / ((Math.abs(over) * 0.55) / size + 1);
  return Math.sign(over) * give * size;
}

/** Inside [min, max] as it is; outside, rubber. */
export function soft(value: number, min: number, max: number, size: number): number {
  'worklet';
  if (value < min) return min + rubber(value - min, size);
  if (value > max) return max + rubber(value - max, size);
  return value;
}
