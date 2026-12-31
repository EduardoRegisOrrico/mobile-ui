import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated, { type AnimatedProps } from 'react-native-reanimated';
import { useTheme } from './theme';

// The glass under the attach menu, on an iPhone only: Liquid Glass (iOS 26+), or a blur on an older one. Not `Glass`,
// whose shape is still: this one grows out of a button, and appears and goes as glass does. Not exported.

export const MENU_LIQUID_GLASS = process.env.EXPO_OS === 'ios' && isLiquidGlassAvailable();
/** How much of the theme's `surface` is over the blur, so the words on it can be read. */
const VEIL = 0.42;

const MovingGlass = Animated.createAnimatedComponent(GlassView);

/** It lies under what is written on the menu, never around it: glass is not drawn at all inside something that fades. */
export function MenuMaterial({ shown, duration, style }: { shown: boolean; /** In seconds. */ duration: number; style: AnimatedProps<ViewProps>['style'] }) {
  const { colors: c, scheme = 'light' } = useTheme();
  // Glass only appears when it changes from none, so it is none for its first frame.
  const [there, setThere] = useState(false);
  useEffect(() => setThere(shown), [shown]);

  if (MENU_LIQUID_GLASS) {
    return (
      <MovingGlass
        glassEffectStyle={{ style: there ? 'regular' : 'none', animate: true, animationDuration: duration }}
        colorScheme={scheme}
        isInteractive
        style={[StyleSheet.absoluteFill, { borderCurve: 'continuous' }, style]}
      />
    );
  }
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderCurve: 'continuous' }, style]}>
      <BlurView intensity={70} tint={scheme === 'dark' ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'} style={StyleSheet.absoluteFill}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.surface, opacity: VEIL }]} />
      </BlurView>
    </Animated.View>
  );
}
