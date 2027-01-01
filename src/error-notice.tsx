import { StyleSheet, View } from 'react-native';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

const ICON = 15;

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
  const { danger, dangerBg, radius } = useTheme();
  const shape = { borderRadius: radius.input, borderCurve: 'continuous' } as const;
  return (
    <View accessibilityRole="alert" style={[shape, { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: dangerBg, paddingHorizontal: 14, paddingVertical: 10 }]}>
      {/* A theme with no `dangerBg`: `danger` thinned to a wash. */}
      {!dangerBg && <View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, { backgroundColor: danger, opacity: 0.12 }]} />}
      {/*
        The icon is centred on the first line of the text. An empty line of the same `Txt` makes the box as tall as that
        line is drawn, whatever the theme's font and line height (or none) and the phone's text size.
      */}
      <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: ICON }}>
        <Txt>{'\u00a0'}</Txt>
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Icon name={icon} size={ICON} color={danger} />
        </View>
      </View>
      <Txt selectable style={{ color: danger, flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}
