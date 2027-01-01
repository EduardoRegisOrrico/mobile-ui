import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

/** What went wrong, inside a form or a sheet, where a toast would be behind it. */
export function ErrorNotice({
  text,
  // A name of the app's own, which the package's list doesn't have.
  icon = 'alert' as string as IconName,
}: {
  text: string;
  /** From the app's icons: `alert` when left out. */
  icon?: IconName;
}) {
  const { danger, dangerBg, leading, radius } = useTheme();
  const { fontScale } = useWindowDimensions();
  const shape = { borderRadius: radius.input, borderCurve: 'continuous' } as const;
  return (
    <View accessibilityRole="alert" style={[shape, { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: dangerBg, paddingHorizontal: 14, paddingVertical: 10 }]}>
      {/* A theme with no `dangerBg`: `danger` thinned to a wash. */}
      {!dangerBg && <View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, { backgroundColor: danger, opacity: 0.12 }]} />}
      {/* As tall as a line of the text, also when the phone's text is larger, so the icon stands on the first one. */}
      <View style={{ height: leading.small * fontScale, justifyContent: 'center' }}>
        <Icon name={icon} size={15} color={danger} />
      </View>
      <Txt selectable style={{ color: danger, flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}
