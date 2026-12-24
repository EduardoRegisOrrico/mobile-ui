import type { ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useTheme, type TypeVariant } from './theme';
import { Txt } from './text';

// Loading placeholders. A skeleton is the loaded screen
// without its words: the same boxes, the same text lines, so nothing moves when the data lands.
// Static blocks in the theme's `bone`: nothing else moves.

/** A block of `bone` the size of what is coming: an avatar, a button, a card. */
export function Bone({ width, height, radius, style }: { width?: DimensionValue; height: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const { colors: c, radius: radii } = useTheme();
  return <View style={[{ width, height, borderRadius: radius ?? radii.inner, borderCurve: 'continuous', backgroundColor: c.bone }, style]} />;
}

/**
 * One line of text still loading. An invisible letter in the real text's variant and style
 * makes the line exactly as tall as the real one; the bar inside is as tall as the letters.
 * Hidden with `opacity`: Android draws text of the color `transparent` in black.
 */
export function SkeletonText({
  variant = 'small',
  style,
  width = '100%',
}: {
  variant?: TypeVariant;
  style?: StyleProp<TextStyle>;
  width?: DimensionValue;
}) {
  const { colors: c, radius: radii, type: typeScale } = useTheme();
  const fontSize = StyleSheet.flatten([typeScale[variant], style])?.fontSize ?? 14;
  const bar = Math.round(fontSize * 0.72);
  return (
    <View style={{ width, justifyContent: 'center' }}>
      <Txt variant={variant} style={[style, { opacity: 0 }]} numberOfLines={1} importantForAccessibility="no" accessibilityElementsHidden>
        M
      </Txt>
      <View style={{ position: 'absolute', left: 0, right: 0, height: bar, borderRadius: radii.pill, backgroundColor: c.bone }} />
    </View>
  );
}

/** Wraps a skeleton so screen readers hear "loading" once instead of empty shapes. */
export function Skeleton({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Carregando" style={style}>
      {children}
    </View>
  );
}
