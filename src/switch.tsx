import { useEffect } from 'react';
import { Pressable, Switch as SystemSwitch } from 'react-native';
import Animated, { Easing, interpolateColor, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useLook } from './look';
import { useColors } from './theme';
import { JELLY_LEAD, JELLY_TRAIL } from './jelly';

type Props = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/**
 * A yes/no switch. On iPhone it is Apple's own (UISwitch, Liquid Glass
 * included); on Android it is ours, moving like the tab bar's pill: React Native's
 * Android switch is AppCompat's 2014 SwitchCompat, a thin see-through bar with the knob in the
 * theme's default teal, which our colours can't reach.
 */
export function Switch({ value, onValueChange, disabled, accessibilityLabel }: Props) {
  const c = useColors();
  // `useLook`: an iPhone previewing the Android app draws Android's switch.
  const ios = useLook() === 'ios';
  if (ios) {
    return <SystemSwitch value={value} onValueChange={onValueChange} disabled={disabled} trackColor={{ true: c.brand, false: c.line }} accessibilityLabel={accessibilityLabel} />;
  }
  return <TabBarSwitch value={value} onValueChange={onValueChange} disabled={disabled} accessibilityLabel={accessibilityLabel} />;
}

const WIDTH = 52;
const HEIGHT = 32;
const KNOB = 24;
/** The knob's gap to the track's edge. */
const INSET = 4;
const OFF_X = INSET;
const ON_X = WIDTH - INSET - KNOB;

/** The colours' pace. */
const FADE = { duration: 200, easing: Easing.bezier(0.22, 1, 0.36, 1), reduceMotion: ReduceMotion.System };

/**
 * Coloured like Apple's switch on the same screen: off, a `line` grey track
 * (the iPhone switch's `trackColor.false`) with a `surface` knob; on, the track fills `brand` and
 * the knob turns `brandContrast`. No shadow and no hairline. Controlled: it moves when `value`
 * does. Radii are half the height, not radius.pill: Android squares a 9999 radius. The knob's
 * edges move with the tab bar's stretch (`jelly.ts`).
 */
function TabBarSwitch({ value, onValueChange, disabled, accessibilityLabel }: Props) {
  const c = useColors();
  const lead = useSharedValue(value ? ON_X : OFF_X);
  const trail = useSharedValue(value ? ON_X : OFF_X);
  const on = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    const x = value ? ON_X : OFF_X;
    lead.set(withSpring(x, JELLY_LEAD));
    trail.set(withSpring(x, JELLY_TRAIL));
    on.set(withTiming(value ? 1 : 0, FADE));
  }, [value, lead, trail, on]);

  const { surface, line, brand, brandContrast } = c;
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [line, brand]),
  }));
  const knob = useAnimatedStyle(() => {
    const a = lead.get();
    const b = trail.get();
    return {
      left: Math.min(a, b),
      width: Math.abs(a - b) + KNOB,
      backgroundColor: interpolateColor(on.get(), [0, 1], [surface, brandContrast]),
    };
  });

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Animated.View style={[{ width: WIDTH, height: HEIGHT, borderRadius: HEIGHT / 2 }, track]}>
        <Animated.View style={[{ position: 'absolute', top: INSET, height: KNOB, borderRadius: KNOB / 2 }, knob]} />
      </Animated.View>
    </Pressable>
  );
}
