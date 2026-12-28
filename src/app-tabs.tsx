import { Tabs } from 'expo-router/js-tabs';
import { NativeTabs, type SFSymbolIcon } from 'expo-router/native-tabs';
import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import { NativeTabBarContext } from './floating';
import { useLook } from './look';
import { TabBar } from './tab-bar';
import { useTheme } from './theme';

/** An SF Symbol's name, as Expo Router types it. */
export type SFSymbol = Extract<NonNullable<SFSymbolIcon['sf']>, string>;

export type TabIconProps = { focused: boolean; color: ColorValue; size: number };

/** One tab of the app's bar. */
export type AppTab = {
  /** The route under `(tabs)`. */
  name: string;
  title: string;
  /** The app's own icon, drawn by the jelly bar (Android, and an iPhone previewing Android). */
  icon: (props: TabIconProps) => ReactNode;
  /**
   * The iPhone's bar is Apple's, so it takes Apple's icons: an SF Symbol, and `sfSelected` for the chosen tab (often
   * the `.fill` one). Only symbols, no pictures: on iOS 26 a picture arrives a moment after the bar is drawn, and that
   * leaves the other tabs' names cut short ("Cale…") until each is tapped (react-native-screens #4749).
   */
  ios: { sf: SFSymbol; sfSelected?: SFSymbol };
};

/**
 * A round button beside the tabs, on a surface of its own. It is not a tab: it opens something over the screen that is
 * there (an assistant, a new record), which stays where it was, and no tab is chosen by it. Its `name` is a route under
 * `(tabs)` all the same, since Apple's bar holds nothing else; the button never goes there.
 */
export type AppTabAction = AppTab & { onPress: () => void };

/**
 * The app's tabs layout, for `(tabs)/_layout.tsx`. On iPhone the bar is Apple's own (UITabBar, Liquid Glass on iOS 26),
 * like the switch and the segmented control: SF Symbols, the system's font, the chosen tab in `brand`. On Android, and
 * on an iPhone previewing Android, it is ours: the jelly bar (`TabBar`) floating over the screen.
 *
 * `tabs` is the login's tabs, in order. `off` names the routes under `(tabs)` this login never opens: nothing navigates
 * to them. Keep both the same for the whole session: the iPhone's bar can't add or drop a tab without starting the tabs
 * over.
 *
 * `action` is the round button beside them. On an iPhone it is Apple's prominent tab, a surface of its own from iOS 27; an
 * older one shows it as the last item of the bar, which does the same. `hidden` slides the bar away while something else
 * takes its place (what the button opened), and the tabs under it stay as they are.
 *
 * Both bars float over the screens, which run to the bottom edge: a list in a tab leaves `useTabBarSpace()` free at its
 * end, and a box floating over a tab (a chat box) sits that high.
 */
export function AppTabs({ tabs, action, off = [], hidden = false }: { tabs: AppTab[]; action?: AppTabAction; off?: string[]; hidden?: boolean }) {
  // `useLook`: an iPhone previewing the Android app draws Android's bar. Switching starts the tabs over.
  const ios = useLook() === 'ios' && process.env.EXPO_OS === 'ios';
  return ios ? <IosTabs tabs={tabs} action={action} hidden={hidden} /> : <JellyTabs tabs={tabs} action={action} off={off} hidden={hidden} />;
}

/** Apple's bar. It shows only the routes given a trigger and sends any other back to the first tab, so `off` needs nothing here. */
function IosTabs({ tabs, action, hidden }: { tabs: AppTab[]; action?: AppTabAction; hidden: boolean }) {
  const { colors: c } = useTheme();
  return (
    // Inside the bar's screens the safe area's bottom is the bar's top (each tab has its own `SafeAreaProvider`), which
    // `useTabBarSpace` reads.
    <NativeTabBarContext value>
      <NativeTabs tintColor={c.brand} hidden={hidden}>
        {tabs.map((tab) => (
          <NativeTabs.Trigger
            key={tab.name}
            name={tab.name}
            // The screens pad themselves (`useTabBarSpace`, their own top), as under the jelly bar: no inset added by the system.
            disableAutomaticContentInsets
            contentStyle={{ backgroundColor: c.canvas }}
          >
            <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf={{ default: tab.ios.sf, selected: tab.ios.sfSelected ?? tab.ios.sf }} />
          </NativeTabs.Trigger>
        ))}
        {action && (
          // `disabled` only keeps the bar from going to its route: the press still arrives.
          <NativeTabs.Trigger name={action.name} prominent disabled listeners={{ tabPress: action.onPress }}>
            <NativeTabs.Trigger.Label>{action.title}</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf={action.ios.sf} />
          </NativeTabs.Trigger>
        )}
      </NativeTabs>
    </NativeTabBarContext>
  );
}

/** Our bar. Here every route under `(tabs)` would be a tab, so the ones this login never opens stay behind a guard. */
function JellyTabs({ tabs, action, off, hidden }: { tabs: AppTab[]; action?: AppTabAction; off: string[]; hidden: boolean }) {
  const { colors: c } = useTheme();
  const unopened = action ? [...off, action.name] : off;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} action={action} hidden={hidden} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.canvas } }}>
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title, tabBarIcon: tab.icon }} />
      ))}
      <Tabs.Protected guard={false}>
        {unopened.map((name) => (
          <Tabs.Screen key={name} name={name} />
        ))}
      </Tabs.Protected>
    </Tabs>
  );
}
