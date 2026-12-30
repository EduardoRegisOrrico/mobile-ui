import { requireOptionalNativeModule } from 'expo';
import { Image } from 'expo-image';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useMemo, type ReactNode } from 'react';
import { Pressable, View, type ColorValue } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { JellyTabBarHeadless, type TabBarColors, type TabsItem } from 'react-native-jelly-tabs';
import type { AppTabAction } from './app-tabs';
import { Glass } from './glass';
import { useLook } from './look';
import { FLOAT_GAP, TAB_BAR_HEIGHT, TAB_BAR_SIDE, TAB_BAR_TRACK, tabBarWidth, useKeyboardShown, useTabBarBottom } from './floating';
import { spring } from './physics';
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

/** What the round button beside the bar needs of `AppTabAction`. */
export type TabBarAction = { title: string; icon: (props: { focused: boolean; color: ColorValue; size: number }) => ReactNode; onPress: () => void };

/**
 * Our tab bar, on Android and on an iPhone previewing Android (`AppTabs` picks it; a normal iPhone gets Apple's):
 * react-native-jelly-tabs' pill that stretches and snaps to the tapped tab,
 * in our colours, floating over the screen above the home indicator: no strip behind it, the
 * content scrolls under it (`FloatingTabBar`; lists leave `useTabBarSpace()` free). Taps go
 * through Expo Router's own `emitter` and `navigateToTab`: the library's `JellyTabBar` expects
 * React Navigation's `navigation` object, which Expo Router 58's tabs no longer pass, so the
 * headless bar is wired here.
 */
export function TabBar({ action, hidden = false, ...props }: BottomTabBarProps & { action?: TabBarAction; hidden?: boolean }) {
  const keyboard = useKeyboardShown();
  // The jelly pill runs its own frame loop, which ignores Reduce Motion; our pill bar jumps instead.
  const reduceMotion = useReducedMotion();
  // Android resizes the window for the keyboard, which would lift the bar above it; iOS draws
  // the keyboard over the bar.
  if (keyboard && process.env.EXPO_OS === 'android') return null;
  return (
    <FloatingTabBar count={props.state.routes.length} hidden={hidden} beside={action && <ActionButton {...action} />}>
      {jellyAvailable && !reduceMotion ? <JellyBar {...props} /> : <PillTabBar {...props} />}
    </FloatingTabBar>
  );
}

/**
 * Lifts the bar out of the layout and pins it to the bottom of the screen, so the tabs' screens
 * run to the edge and their content scrolls under it. Sized like Apple's bar: as wide as its
 * `count` tabs (`tabBarWidth`) and centred, never wider than the screen less `TAB_BAR_SIDE`; without
 * `count`, the full width. With something `beside` it the two go to the screen's sides, as Apple's do. `hidden` slides
 * them off the screen. Only what is drawn takes touches, so a tap beside it reaches the row underneath.
 */
export function FloatingTabBar({ children, count, beside, hidden = false }: { children: ReactNode; count?: number; beside?: ReactNode; hidden?: boolean }) {
  const bottom = useTabBarBottom();
  const slide = useSlideAway(hidden, TAB_BAR_HEIGHT + bottom + 24);
  return (
    <Animated.View
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[
        { position: 'absolute', left: TAB_BAR_SIDE, right: TAB_BAR_SIDE, bottom, height: TAB_BAR_HEIGHT, flexDirection: 'row', justifyContent: beside ? 'space-between' : 'center', gap: FLOAT_GAP, pointerEvents: hidden ? 'none' : 'box-none' },
        slide,
      ]}
    >
      {/* `flexShrink` keeps it inside the row. Not `maxWidth: '100%'`: in a row Yoga takes that from the screen's width, counts the
          rest as overflow, and `center` then moves the bar left by half of it. */}
      <View style={{ width: count ? tabBarWidth(count) : '100%', flexShrink: 1, height: TAB_BAR_HEIGHT }}>{children}</View>
      {beside}
    </Animated.View>
  );
}

/** Apple's round button beside its bar: 62 across, 21 from the side and from the bottom (iOS 27). */
const APPLE_ACTION = 62;
const APPLE_EDGE = 21;
const APPLE_ICON = 28;

/**
 * The bar's round button (`AppTabs`' `action`) on a screen with no bar under it, one pushed over the tabs: same place,
 * same size and icon, so it seems to stay where it was. Glass and the SF Symbol on an iPhone, the bar's surface elsewhere. `hidden` slides it off
 * the screen, as the bar goes.
 */
export function FloatingAction({ action, hidden = false }: { action: AppTabAction; hidden?: boolean }) {
  const { colors: c } = useTheme();
  const ios = useLook() === 'ios' && process.env.EXPO_OS === 'ios';
  const keyboard = useKeyboardShown();
  const bottom = useTabBarBottom();
  const slide = useSlideAway(hidden, TAB_BAR_HEIGHT + bottom + 24);
  // As the bar: Android's keyboard would lift it over what is being typed.
  if (keyboard && process.env.EXPO_OS === 'android') return null;
  return (
    <Animated.View
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[{ position: 'absolute', right: ios ? APPLE_EDGE : TAB_BAR_SIDE, bottom: ios ? Math.max(bottom, APPLE_EDGE) : bottom, pointerEvents: hidden ? 'none' : 'box-none' }, slide]}
    >
      {ios ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action.title} onPress={action.onPress} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }] })}>
          <Glass radius={APPLE_ACTION / 2} style={{ width: APPLE_ACTION, height: APPLE_ACTION }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Image source={`sf:${action.ios.sf}`} tintColor={c.ink} style={{ width: APPLE_ICON, height: APPLE_ICON }} />
            </View>
          </Glass>
        </Pressable>
      ) : (
        <ActionButton title={action.title} icon={action.icon} onPress={action.onPress} />
      )}
    </Animated.View>
  );
}

/** Down past the screen's edge and back, with room for the shadow in `distance`. */
function useSlideAway(hidden: boolean, distance: number) {
  const away = useSharedValue(hidden ? 1 : 0);
  useEffect(() => {
    away.set(withSpring(hidden ? 1 : 0, spring(320)));
  }, [hidden, away]);
  return useAnimatedStyle(() => ({ transform: [{ translateY: away.get() * distance }] }));
}

function ActionIcon({ icon }: Pick<TabBarAction, 'icon'>) {
  const { colors: c } = useTheme();
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{icon({ focused: false, color: c.brand, size: ICON + 2 })}</View>;
}

/** The round button beside the tabs: the bar's own surface and height, its icon in `brand`. */
function ActionButton({ title, icon, onPress }: TabBarAction) {
  const { colors: c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TAB_BAR_HEIGHT,
        height: TAB_BAR_HEIGHT,
        borderRadius: TAB_BAR_HEIGHT / 2,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.surface,
        boxShadow: c.shadowFloat,
        transform: [{ scale: pressed ? 0.96 : 1 }],
      })}
    >
      <ActionIcon icon={icon} />
    </Pressable>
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
