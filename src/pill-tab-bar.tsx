import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View, type LayoutRectangle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { TAB_BAR_HEIGHT } from './floating';
import { Txt } from './text';
import { useTheme, type Theme } from './theme';

/** The bar's height (the jelly bar's, hairline included), the gap between its edge and the active item, and the item's height. */
const BAR = TAB_BAR_HEIGHT;
const GAP = 5;
const ITEM = BAR - 2 * GAP - 2; // inside the 1px hairline

/** The active pill slides to the tapped tab: 300ms, off with Reduce Motion. */
const SLIDE = { duration: 300, easing: Easing.bezier(0.22, 1, 0.36, 1), reduceMotion: ReduceMotion.System };

/**
 * The chosen tab's colours, in the theme's `tabBar` style: `solid` is a `brand` pill with `brandContrast` icon and label;
 * `tint` the `navActive` pill with a `brand` icon and an `ink` label. Both bars draw with these.
 */
export function tabColors({ colors: c, tabBar }: Theme) {
  const solid = tabBar === 'solid';
  return {
    pill: solid ? c.brand : c.navActive,
    icon: solid ? c.brandContrast : c.brand,
    label: solid ? c.brandContrast : c.ink,
    off: c.inkSoft,
  };
}

/**
 * The fallback tab bar (see `TabBar`): with Reduce Motion on, and in Expo Go on Android, where
 * the jelly bar's native view doesn't exist. Our own drawing of the same idea: a pill that floats
 * over the screen above the home indicator (placed by `FloatingTabBar`), one item per area. The active item is a pill
 * inside it in the chosen tab's colours (`tabColors`) that slides from tab to tab, or jumps with Reduce Motion. Each screen's `title` and
 * `tabBarIcon` come from the layout.
 * Radii are half the height, not radius.pill: Android squares a 9999 radius on these views.
 */
export function PillTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const { colors: c, font, size } = theme;
  const tab = tabColors(theme);
  const pill = useSlidingPill(state.index);
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        height: BAR,
        padding: GAP,
        borderRadius: BAR / 2,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.surface,
        boxShadow: c.shadowFloat,
      }}
    >
      {pill.frame && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              top: pill.frame.y,
              width: pill.frame.width,
              height: pill.frame.height,
              borderRadius: pill.frame.height / 2,
              borderCurve: 'continuous',
              backgroundColor: tab.pill,
              pointerEvents: 'none',
            },
            pill.style,
          ]}
        />
      )}
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const label = options.title ?? route.name;
        const color = focused ? tab.icon : tab.off;
        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (focused || event.defaultPrevented) return;
          // Slide on the press, not when the new screen has rendered, so the bar answers at once.
          pill.slideTo(index);
          navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={onPress}
            onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            onLayout={index === 0 ? pill.measure : undefined}
            style={({ pressed }) => ({
              flex: 1,
              height: ITEM,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              transform: [{ scale: pressed ? 0.96 : 1 }],
            })}
          >
            {options.tabBarIcon?.({ focused, color, size: 22 })}
            <Txt numberOfLines={1} style={{ fontFamily: focused ? font.medium : font.regular, fontSize: size.tiny, color: focused ? tab.label : tab.off }}>
              {label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * The active pill: one view under the items, moved to the active tab. The tabs share the width
 * equally, so the first one's frame places every other (x + index × width). It lands without
 * moving on the first layout, then slides: from the press, or when the route changes otherwise.
 */
function useSlidingPill(index: number) {
  const [frame, setFrame] = useState<LayoutRectangle | null>(null);
  const x = useSharedValue(0);
  const target = useRef<number | null>(null);

  const slideTo = useCallback(
    (i: number) => {
      if (!frame) return;
      const next = frame.x + i * frame.width;
      if (target.current === next) return;
      x.set(target.current === null ? next : withTiming(next, SLIDE));
      target.current = next;
    },
    [frame, x],
  );

  // Also follows a change that didn't come from a tap (a deep link, a notification).
  useEffect(() => slideTo(index), [slideTo, index]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const measure = ({ nativeEvent: { layout } }: { nativeEvent: { layout: LayoutRectangle } }) =>
    setFrame((prev) => (prev && prev.x === layout.x && prev.y === layout.y && prev.width === layout.width && prev.height === layout.height ? prev : layout));
  return { frame, style, measure, slideTo };
}
