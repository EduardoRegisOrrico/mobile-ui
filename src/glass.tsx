import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useLook } from './look';
import { useColors } from './theme';

// The floating header controls are glass. On an iPhone with Liquid Glass (iOS 26+) it is the system's own material; on an older
// iPhone a light blur; on Android (and an iPhone previewing it, `useLook`) the floating `surface`
// circle the app had before (hairline and soft shadow), so the layout is the same.

const LIQUID_GLASS = process.env.EXPO_OS === 'ios' && isLiquidGlassAvailable();
const BLUR = process.env.EXPO_OS === 'ios';

export function Glass({
  radius,
  tint,
  interactive = true,
  style,
  children,
}: {
  radius: number;
  /** Tints the glass (the header's main action, in `brand`); the fallbacks fill with it. */
  tint?: string;
  /** Liquid Glass reacts to the finger on its own (the system's press glow). */
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const c = useColors();
  const ios = useLook() === 'ios';
  const shape: ViewStyle = { borderRadius: radius, borderCurve: 'continuous' };

  if (ios && LIQUID_GLASS) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme="light" isInteractive={interactive} tintColor={tint} style={[shape, style]}>
        {children}
      </GlassView>
    );
  }

  if (ios && BLUR) {
    return (
      <BlurView intensity={60} tint="systemChromeMaterialLight" style={[shape, { overflow: 'hidden' }, style]}>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: tint ?? 'rgba(255, 255, 255, 0.35)' }]} />
        {children}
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
