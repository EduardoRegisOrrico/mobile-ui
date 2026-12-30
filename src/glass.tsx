import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useLook } from './look';
import { useTheme } from './theme';

// The floating header controls are glass. On an iPhone with Liquid Glass (iOS 26+) it is the system's own material; on an older
// iPhone a light blur; on Android (and an iPhone previewing it, `useLook`) the floating `surface`
// circle the app had before (hairline and soft shadow), so the layout is the same.

const LIQUID_GLASS = process.env.EXPO_OS === 'ios' && isLiquidGlassAvailable();
const BLUR = process.env.EXPO_OS === 'ios';

const MorphGlass = Animated.createAnimatedComponent(GlassView);
const MorphBlur = Animated.createAnimatedComponent(BlurView);

/** A `radius` that changes gets there in about the time the keyboard takes, instead of jumping. At once with Reduce Motion. */
export function useMorphRadius() {
  const still = useReducedMotion();
  return { transitionProperty: 'borderRadius', transitionDuration: still ? 0 : 250, transitionTimingFunction: 'ease-out' } as const;
}

export function Glass({
  radius,
  morph = false,
  tint,
  interactive = true,
  style,
  children,
}: {
  radius: number;
  /** For a shape whose `radius` changes while it is on screen: it moves to the new one (`useMorphRadius`). */
  morph?: boolean;
  /** Tints the glass (the header's main action, in `brand`); the fallbacks fill with it. */
  tint?: string;
  /** Liquid Glass reacts to the finger on its own (the system's press glow). */
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const { colors: c, scheme = 'light' } = useTheme();
  const ios = useLook() === 'ios';
  const shape: ViewStyle = { borderRadius: radius, borderCurve: 'continuous' };
  const moves = useMorphRadius();

  if (ios && LIQUID_GLASS) {
    const glass = { glassEffectStyle: 'regular', colorScheme: scheme, isInteractive: interactive, tintColor: tint } as const;
    return morph ? (
      <MorphGlass {...glass} style={[shape, moves, style]}>
        {children}
      </MorphGlass>
    ) : (
      <GlassView {...glass} style={[shape, style]}>
        {children}
      </GlassView>
    );
  }

  if (ios && BLUR) {
    const blur = { intensity: 60, tint: scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight' } as const;
    const inside = (
      <>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: tint ?? (scheme === 'dark' ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.35)') }]} />
        {children}
      </>
    );
    return morph ? (
      <MorphBlur {...blur} style={[shape, { overflow: 'hidden' }, moves, style]}>
        {inside}
      </MorphBlur>
    ) : (
      <BlurView {...blur} style={[shape, { overflow: 'hidden' }, style]}>
        {inside}
      </BlurView>
    );
  }

  return (
    <View
      style={[
        shape,
        tint
          ? { backgroundColor: tint }
          : { backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line, boxShadow: c.shadow },
        style,
      ]}
    >
      {children}
    </View>
  );
}
