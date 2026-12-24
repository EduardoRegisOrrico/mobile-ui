import { requireOptionalNativeModule } from 'expo';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { JellyTabBarHeadless, type TabBarColors, type TabsItem } from 'react-native-jelly-tabs';
import { TAB_BAR_HEIGHT, TAB_BAR_SIDE, TAB_BAR_TRACK, tabBarWidth, useKeyboardShown, useTabBarBottom } from './floating';
import { PillTabBar, tabColors } from './pill-tab-bar';
import { useTheme } from './theme';

/** Our icon size inside the library's track. */
const ICON = 22;

/**
 * Jelly tabs draw natively on Android (a Kotlin view, so a development or store build) and with
 * Reanimated on iOS. Expo Go on Android has no such view, so there the app keeps its own pill
 * bar (`PillTabBar`) instead of crashing.
 */
const jellyAvailable = process.env.EXPO_OS !== 'android' || requireOptionalNativeModule('ReactNativeJellyTabs') !== null;

/**
 * Our tab bar, on Android and on an iPhone previewing Android (`AppTabs` picks it; a normal iPhone gets Apple's):
 * react-native-jelly-tabs' pill that stretches and snaps to the tapped tab,
 * in our colours, floating over the screen above the home indicator: no strip behind it, the
 * content scrolls under it (`FloatingTabBar`; lists leave `useTabBarSpace()` free). Taps go
 * through Expo Router's own `emitter` and `navigateToTab`: the library's `JellyTabBar` expects
 * React Navigation's `navigation` object, which Expo Router 58's tabs no longer pass, so the
 * headless bar is wired here.
 */
export function TabBar(props: BottomTabBarProps) {
  const keyboard = useKeyboardShown();
  // The jelly pill runs its own frame loop, which ignores Reduce Motion; our pill bar jumps instead.
  const reduceMotion = useReducedMotion();
  // Android resizes the window for the keyboard, which would lift the bar above it; iOS draws
  // the keyboard over the bar.
  if (keyboard && process.env.EXPO_OS === 'android') return null;
  return (
    <FloatingTabBar count={props.state.routes.length}>
      {jellyAvailable && !reduceMotion ? <JellyBar {...props} /> : <PillTabBar {...props} />}
    </FloatingTabBar>
  );
}

/**
 * Lifts the bar out of the layout and pins it to the bottom of the screen, so the tabs' screens
 * run to the edge and their content scrolls under it. Sized like Apple's bar: as wide as its
 * `count` tabs (`tabBarWidth`) and centred, never wider than the screen less `TAB_BAR_SIDE`; without
 * `count`, the full width. Only the bar takes touches, so a tap beside it reaches the row underneath.
 */
export function FloatingTabBar({ children, count }: { children: ReactNode; count?: number }) {
  const bottom = useTabBarBottom();
  return (
    <View style={{ position: 'absolute', left: TAB_BAR_SIDE, right: TAB_BAR_SIDE, bottom, height: TAB_BAR_HEIGHT, alignItems: 'center', pointerEvents: 'box-none' }}>
      <View style={{ width: count ? tabBarWidth(count) : '100%', maxWidth: '100%', height: TAB_BAR_HEIGHT }}>{children}</View>
    </View>
  );
}

function JellyBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const { colors: c, font, size } = theme;

  // The chosen tab in the theme's style (`tabColors`). The library draws one content colour for icon and label.
  const colors = useMemo<TabBarColors>(() => {
    const tab = tabColors(theme);
    return { surface: c.surface, selectedSurface: tab.pill, activeContent: tab.icon, inactiveContent: tab.off };
  }, [theme, c.surface]);

  // Each tab's label and icon come from `(tabs)/_layout.tsx`: the filled icon inside the pill,
  // the outline one on the track.
  const items = useMemo<TabsItem[]>(
    () =>
      state.routes.map((route) => {
        const { options } = descriptors[route.key];
        const label = options.title ?? route.name;
        const icon = options.tabBarIcon;
        return {
          key: route.key,
          label,
          accessibilityLabel: label,
          // Five tabs leave a long label no room at `micro` with the library's 4pt label padding:
          // `tiny` (10, the iOS tab bar's own size) and the full width of the item.
          labelStyle: { fontFamily: font.medium, fontSize: size.tiny, paddingHorizontal: 0 },
          activeIcon: ({ color, size: s }) => icon?.({ focused: true, color, size: s }) ?? null,
          inactiveIcon: ({ color, size: s }) => icon?.({ focused: false, color, size: s }) ?? null,
        };
      }),
    [state.routes, descriptors, font.medium, size.tiny],
  );

  const onTabPress = ({ index }: { index: number }) => {
    const route = state.routes[index];
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (event.defaultPrevented) return false;
    if (index !== state.index) navigateToTab(route.key);
    return true;
  };

  return (
    // Our hairline and shadow around the library's track (1px each side, so the radii meet).
    <View
      style={{
        height: TAB_BAR_HEIGHT,
        borderRadius: TAB_BAR_TRACK / 2 + 1,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.surface,
        boxShadow: c.shadowFloat,
      }}
    >
      <JellyTabBarHeadless
        items={items}
        selectedIndex={state.index}
        onTabPress={onTabPress}
        onTabLongPress={({ index }) => emitter.emit({ type: 'tabLongPress', target: state.routes[index].key })}
        colors={colors}
        config={{ layout: { iconSize: ICON, trackHeight: TAB_BAR_TRACK } }}
        maxWidth="100%"
        // Android: no glow under the finger. The library leaves its 300 dp circle, unseen, where the bar was last
        // touched, and React Native counts it as part of the bar: every tap on the page up to 300 dp above was lost.
        touchFeedbackScale={process.env.EXPO_OS === 'android' ? 0 : undefined}
      />
    </View>
  );
}
