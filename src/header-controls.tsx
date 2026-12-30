import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Glass } from './glass';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

// The floating controls of a header: a round button and a title on glass (`Glass`), each on its own over the content.

/** How high they are, and how wide the round one is. */
export const HEADER_BUTTON_SIZE = 44;

/** A round icon button on the header's glass: its icon in `ink`, scaling to 97% under the finger. */
export function HeaderButton({
  icon,
  turn = 0,
  label,
  onPress,
  disabled,
  dot,
}: {
  icon: IconName;
  /** Degrees to turn the icon by: every chevron is the one that points right. */
  turn?: number;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Shows a small dot while something there waits. */
  dot?: boolean;
}) {
  const { colors: c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({ opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      <Glass radius={HEADER_BUTTON_SIZE / 2} style={{ width: HEADER_BUTTON_SIZE, height: HEADER_BUTTON_SIZE }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${turn}deg` }] }}>
          <Icon name={icon} size={22} color={c.ink} />
        </View>
      </Glass>
      {dot && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: 8, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: c.brand, borderWidth: 1.5, borderColor: c.surface }}
        />
      )}
    </Pressable>
  );
}

/** What a screen is about in a glass pill: a face, a name and a line under it. Tapped when it has somewhere to go. */
export function HeaderTitle({
  face,
  title,
  subtitle,
  end,
  onPress,
  label,
}: {
  face?: ReactNode;
  title: string;
  /** The line under the name: text, or a row. */
  subtitle?: ReactNode;
  /** After the name: a chevron, when the pill opens something. */
  end?: ReactNode;
  onPress?: () => void;
  label?: string;
}) {
  const { font, size } = useTheme();
  const pill = (
    <Glass radius={HEADER_BUTTON_SIZE / 2} style={{ height: HEADER_BUTTON_SIZE, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: face ? 7 : 16, paddingRight: 16, maxWidth: '100%' }}>
      {face}
      <View style={{ flexShrink: 1, minWidth: 0 }}>
        <Txt numberOfLines={1} style={{ fontFamily: font.medium, fontSize: size.body, lineHeight: 20 }}>
          {title}
        </Txt>
        {typeof subtitle === 'string' ? (
          <Txt variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: -1 }}>
            {subtitle}
          </Txt>
        ) : (
          subtitle
        )}
      </View>
      {end}
    </Glass>
  );
  if (!onPress) return <View style={{ maxWidth: '100%' }}>{pill}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      onPress={onPress}
      style={({ pressed }) => ({ maxWidth: '100%', transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      {pill}
    </Pressable>
  );
}
