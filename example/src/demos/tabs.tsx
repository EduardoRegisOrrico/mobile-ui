import { useEffect, useState, type ComponentProps } from 'react';
import { View } from 'react-native';
import { Icon, TabBar, TAB_BAR_HEIGHT, type IconName } from '@eduardoregisorrico/mobile-ui';

const TABS: { key: string; title: string; icon: IconName }[] = [
  { key: 'inbox', title: 'Inbox', icon: 'inbox' },
  { key: 'components', title: 'Components', icon: 'grid' },
  { key: 'settings', title: 'Settings', icon: 'settings' },
];

/**
 * The bar on its own, outside a navigator: it gets the few fields of Expo Router's props that it reads. The round button
 * sends the bar away, as an app does while what it opened is in the bar's place, and here it comes back by itself.
 */
export function TabsDemo() {
  const [index, setIndex] = useState(0);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!hidden) return;
    const back = setTimeout(() => setHidden(false), 1200);
    return () => clearTimeout(back);
  }, [hidden]);
  const props = {
    state: { index, routes: TABS.map(({ key }) => ({ key, name: key })) },
    descriptors: Object.fromEntries(
      TABS.map(({ key, title, icon }) => [
        key,
        { options: { title, tabBarIcon: ({ focused, color, size }: { focused: boolean; color: string; size: number }) => <Icon name={icon} filled={focused} color={color} size={size} /> } },
      ]),
    ),
    emitter: { emit: () => ({ defaultPrevented: false }) },
    navigateToTab: (key: string) => setIndex(TABS.findIndex((tab) => tab.key === key)),
  } as unknown as ComponentProps<typeof TabBar>;
  return (
    // Clips the bar on its way out, 24 below its place so the shadow is whole.
    <View style={{ height: TAB_BAR_HEIGHT + 48, marginBottom: -24, marginHorizontal: -20, overflow: 'hidden' }}>
      <View style={{ height: TAB_BAR_HEIGHT + 24 }}>
        <TabBar {...props} hidden={hidden} action={{ title: 'New', icon: ({ color, size }) => <Icon name="plus" color={color} size={size} />, onPress: () => setHidden(true) }} />
      </View>
    </View>
  );
}
