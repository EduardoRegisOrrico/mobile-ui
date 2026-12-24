import { useEffect, useMemo } from 'react';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from './theme';

// The one spinner: a ring that fades from almost clear to full colour,
// turning. Every spinner is this one, never React Native's ActivityIndicator, which draws differently on iOS and
// Android. (Pull to refresh keeps the system's own: that one belongs to the scroll view.)

type SpinnerSize = number | 'small' | 'large';

export type SpinnerProps = {
  /** `small` (18, the default: in a button, a row) or `large` (34: a whole screen loading), or a size in points. */
  size?: SpinnerSize;
  /** The theme's `inkMuted` when left out; on a filled button pass the button's ink. */
  color?: ColorValue;
  strokeWidth?: number;
  /** One turn. */
  durationMs?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const SIZES = { small: 18, large: 34 };
/** How many short arcs make the ring; enough that the fade reads as smooth. */
const SEGMENTS = 48;
/** The tail never goes fully clear, so the ring's shape still shows. */
const MIN_OPACITY = 0.06;
/** Above 1 pushes most of the ring into the soft part and keeps the bright head short. */
const GAMMA = 2.4;

export function Spinner({ size = 'small', color, strokeWidth = 3, durationMs = 900, style, accessibilityLabel = 'Carregando' }: SpinnerProps) {
  const { colors: c } = useTheme();
  const px = typeof size === 'number' ? size : SIZES[size];
  const turn = useSharedValue(0);

  useEffect(() => {
    turn.set(0);
    // A spinner that stops reads as "stuck", so it keeps turning with Reduce Motion on (as the system's does).
    turn.set(withRepeat(withTiming(1, { duration: durationMs, easing: Easing.linear, reduceMotion: ReduceMotion.Never }), -1, false, undefined, ReduceMotion.Never));
    return () => cancelAnimation(turn);
  }, [durationMs, turn]);

  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 360}deg` }] }));

  const arcs = useMemo(() => {
    const centre = px / 2;
    const r = (px - strokeWidth) / 2;
    const step = (2 * Math.PI) / SEGMENTS;
    const at = (angle: number) => `${(centre + r * Math.cos(angle)).toFixed(3)} ${(centre + r * Math.sin(angle)).toFixed(3)}`;
    // From the top, clockwise; the last arc (just left of the top) is the brightest, so it leads the turn.
    return Array.from({ length: SEGMENTS }, (_, i) => {
      const from = -Math.PI / 2 + i * step;
      return {
        d: `M ${at(from)} A ${r.toFixed(3)} ${r.toFixed(3)} 0 0 1 ${at(from + step)}`,
        opacity: MIN_OPACITY + (1 - MIN_OPACITY) * Math.pow((i + 1) / SEGMENTS, GAMMA),
      };
    });
  }, [px, strokeWidth]);

  return (
    <Animated.View accessible accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel} style={[{ width: px, height: px }, style, spin]}>
      <Svg width={px} height={px} viewBox={`0 0 ${px} ${px}`}>
        {arcs.map(({ d, opacity }, i) => (
          <Path key={i} d={d} fill="none" stroke={color ?? c.inkMuted} strokeOpacity={opacity} strokeWidth={strokeWidth} strokeLinecap="round" />
        ))}
      </Svg>
    </Animated.View>
  );
}
