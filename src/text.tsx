import { Text, type TextProps } from 'react-native';
import { useTheme, type TypeVariant } from './theme';

type Tone = 'ink' | 'soft' | 'muted';

/** The variants every app draws as titles. Text marked as a header counts too, whatever its variant. */
const TITLES: ReadonlySet<TypeVariant> = new Set<TypeVariant>(['display', 'sectionTitle']);

/**
 * Text on the app's type scale and ink colours, set like the web: on iOS no paragraph
 * ends on a word alone (lines are pushed out), and on Android titles keep their lines even. A screen may pass its own
 * strategy.
 */
export function Txt({ variant = 'small', tone = 'ink', style, ...props }: TextProps & { variant?: TypeVariant; tone?: Tone }) {
  const { colors: c, type } = useTheme();
  const color = tone === 'ink' ? c.ink : tone === 'soft' ? c.inkSoft : c.inkMuted;
  const title = TITLES.has(variant) || props.accessibilityRole === 'header' || props.role === 'heading';
  return (
    <Text
      lineBreakStrategyIOS="push-out"
      textBreakStrategy={title ? 'balanced' : 'highQuality'}
      {...props}
      style={[type[variant], { color }, style]}
    />
  );
}
