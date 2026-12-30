import { AppTabs, Icon, useSheetStage, type AppTab, type IconName, type TabIconProps } from '@eduardoregisorrico/mobile-ui';
import { ASSISTANT, assistant } from '../../assistant';

const icon = (name: IconName) => ({ focused, color, size }: TabIconProps) => <Icon name={name} filled={focused} color={color} size={size} />;

const TABS: AppTab[] = [
  { name: 'index', title: 'Inbox', icon: icon('inbox'), ios: { sf: 'tray', sfSelected: 'tray.fill' } },
  { name: 'components', title: 'Components', icon: icon('grid'), ios: { sf: 'square.grid.2x2', sfSelected: 'square.grid.2x2.fill' } },
  { name: 'settings', title: 'Settings', icon: icon('settings'), ios: { sf: 'gearshape', sfSelected: 'gearshape.fill' } },
];

export default function Tabs() {
  return <AppTabs tabs={TABS} action={ASSISTANT} hidden={useSheetStage(assistant) !== 'closed'} />;
}
