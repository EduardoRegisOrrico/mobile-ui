import { createContext, use, useEffect, useState } from 'react';
import { Keyboard, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The tab bar and the chat composers float over the screen: nothing paints a strip behind
// them, the content runs to the bottom of the screen and scrolls under them. Every scroll view under them pads its end with the room they take, so
// its last row can still scroll clear. On iPhone the bar is Apple's (`AppTabs`), which floats the same way.

/** The bar's track, its 1px hairline on each side, and its inset from the sides of the screen. */
export const TAB_BAR_TRACK = 64;
export const TAB_BAR_HEIGHT = TAB_BAR_TRACK + 2;
export const TAB_BAR_SIDE = 20;

/**
 * One tab's width in our bar, Apple's floating bar's own (about 90 with its pill): the bar is only as wide as its tabs,
 * centred, so two or three tabs make a short bar in the middle, and four or more fill the width less `TAB_BAR_SIDE`.
 */
export const TAB_BAR_ITEM = 90;

/** The bar's width for `count` tabs, before the screen caps it: the tabs, the track's 4pt inset each side and the hairline. */
export function tabBarWidth(count: number): number {
  return count * TAB_BAR_ITEM + 2 * 4 + 2;
}

/** The space between two floating pieces (a chat box and the tab bar) and between a box and the keyboard. */
export const FLOAT_GAP = 8;

/**
 * How far our bar dips into an iPhone's home-indicator inset, so its middle sits where Apple's floating bar's does
 * (iOS 26: 62 high, 21 above the bottom edge on a 34 inset, its middle 52 up; ours is 66 high, so 19 up).
 */
const IPHONE_DIP = 15;

/**
 * Where the bar's bottom edge sits. iPhone: at the height of Apple's own bar, partly over the home indicator's inset
 * (`IPHONE_DIP`). Android: above the navigation bar, whose buttons or gesture handle fill its whole inset. Either way at
 * least 12 from the edge.
 */
export function useTabBarBottom(): number {
  const inset = useSafeAreaInsets().bottom;
  return Math.max(process.env.EXPO_OS === 'ios' ? inset - IPHONE_DIP : inset, 12);
}

/** The radius of an iPhone's screen corners by its width in points, from Apple's own device profiles. No API tells it. */
const SCREEN_CORNER: Record<number, number> = { 375: 39, 390: 47, 393: 55, 402: 62, 414: 41, 420: 62, 428: 53, 430: 55, 440: 62 };
/** A size not listed is a newer iPhone. */
const NEWEST_CORNER = 62;

/**
 * The radius of the phone's own screen corners, 0 on an iPhone with square ones and on Android. What floats `gap` from
 * the edges follows them with a radius of this less `gap`: the two curves then run side by side.
 */
export function useScreenCorner(): number {
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets().bottom;
  // Only an iPhone with a home button has no inset under it, and that one's corners are square.
  if (process.env.EXPO_OS !== 'ios' || inset === 0) return 0;
  return SCREEN_CORNER[Math.round(Math.min(width, height))] ?? NEWEST_CORNER;
}

/** Set by `AppTabs` around its screens while the bar is the iPhone's own. */
export const NativeTabBarContext = createContext(false);

/** Whether this screen sits in Apple's tab bar (iPhone) rather than ours (Android, and an iPhone previewing it). */
export function useNativeTabBar(): boolean {
  return use(NativeTabBarContext);
}

/** From the bottom of the screen to the top of the tab bar: what a list in a tab leaves free at its end. */
export function useTabBarSpace(): number {
  const ours = useTabBarBottom() + TAB_BAR_HEIGHT;
  // Apple's bar can't be measured, but each of its tabs has its own safe area, whose bottom is the bar's top.
  const safeBottom = useSafeAreaInsets().bottom;
  return useNativeTabBar() ? safeBottom : ours;
}

/**
 * Whether the keyboard is up: from the moment it starts to rise on iOS (so a floating box moves
 * with it), once it is up on Android (which has no "will" events).
 */
export function useKeyboardShown(): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const ios = process.env.EXPO_OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}
