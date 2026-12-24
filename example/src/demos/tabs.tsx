import { useState, type ComponentProps } from 'react';
import { View } from 'react-native';
import { Icon, TabBar, TAB_BAR_HEIGHT, type IconName } from '@eduardoregisorrico/mobile-ui';

const TABS: { key: string; title: string; icon: IconName }[] = [
  { key: 'inbox', title: 'Inbox', icon: 'inbox' },
  { key: 'components', title: 'Components', icon: 'grid' },
  { key: 'settings', title: 'Settings', icon: 'settings' },
];

/** The bar on its own, outside a navigator: it gets the few fields of Expo Router's props that it reads. */
export function TabsDemo() {
  const [index, setIndex] = useState(0);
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
    <View style={{ height: TAB_BAR_HEIGHT + 24, marginHorizontal: -20 }}>
      <TabBar {...props} />
    </View>
  );
}
