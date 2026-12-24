import { View, type ViewProps } from 'react-native';
import { useTheme } from './theme';

/** A surface on the canvas with one soft shadow. */
export function Card({ style, tight = true, ...props }: ViewProps & { tight?: boolean }) {
  const { colors: c, radius } = useTheme();
  return (
    <View
      {...props}
      style={[
        { backgroundColor: c.surface, borderRadius: tight ? radius.cardTight : radius.card, borderCurve: 'continuous', boxShadow: c.shadow, overflow: 'hidden' },
        style,
      ]}
    />
  );
}
