import { createContext, use, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Appearance, Platform } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
// One file per icon: the package's index would put all of them in the app.
import AlertCircle from 'lucide-react-native/icons/circle-alert';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import Archive from 'lucide-react-native/icons/archive';
import Bell from 'lucide-react-native/icons/bell';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Clock from 'lucide-react-native/icons/clock';
import Compass from 'lucide-react-native/icons/compass';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import File from 'lucide-react-native/icons/file';
import History from 'lucide-react-native/icons/history';
import Image from 'lucide-react-native/icons/image';
import Inbox from 'lucide-react-native/icons/inbox';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Mic from 'lucide-react-native/icons/mic';
import Plus from 'lucide-react-native/icons/plus';
import Settings from 'lucide-react-native/icons/settings';
import Square from 'lucide-react-native/icons/square';
import SquarePen from 'lucide-react-native/icons/square-pen';
import Trash2 from 'lucide-react-native/icons/trash-2';
import X from 'lucide-react-native/icons/x';
import { UIThemeProvider, type IconProps, type Theme } from '@eduardoregisorrico/mobile-ui';

// Five invented looks for the same components. An app would have one.

const ICONS = {
  // The seven the package draws itself.
  check: Check, chevronRight: ChevronRight, close: X, plus: Plus, send: ArrowUp, mic: Mic, stop: Square,
  // This app's own.
  alert: AlertCircle, archive: Archive, bell: Bell, camera: Camera, clock: Clock, compass: Compass, compose: SquarePen, eye: Eye, eyeSlash: EyeOff, file: File, grid: LayoutGrid, history: History, image: Image, inbox: Inbox, settings: Settings, trash: Trash2,
} satisfies Record<string, LucideIcon>;

type Name = keyof typeof ICONS;
declare module '@eduardoregisorrico/mobile-ui' {
  interface IconNames extends Record<Name, true> {}
}

function LineIcon({ name, size = 20, color, strokeWidth = 1.8, filled }: IconProps) {
  const Shape = ICONS[name as Name];
  const solid = name === 'stop' || filled;
  return <Shape size={size} color={color as string} strokeWidth={strokeWidth} fill={solid ? (color as string) : 'none'} fillOpacity={name === 'stop' ? 1 : 0.2} />;
}

type Face = { light: string; regular: string; medium: string; semibold: string };
const INTER: Face = { light: 'Inter_300Light', regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold' };
const NUNITO: Face = { light: 'Nunito_400Regular', regular: 'Nunito_500Medium', medium: 'Nunito_700Bold', semibold: 'Nunito_800ExtraBold' };

type Choices = Pick<Theme, 'colors' | 'steel' | 'danger' | 'dangerBg' | 'dangerLine' | 'radius' | 'tabBar' | 'segmented' | 'scheme' | 'button'> & { font: Face };

function look({ font, ...rest }: Choices): Theme {
  return {
    font,
    Icon: LineIcon,
    onDark: '#ffffff',
    photo: { stage: '#0c0b0e', paper: '#ffffff' },
    size: { body: 16, label: 15, compact: 14, caption: 13, micro: 12, tiny: 10 },
    leading: { body: 23, input: 22, small: 20, caption: 18 },
    type: {
      display: { fontFamily: font.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
      sectionTitle: { fontFamily: font.semibold, fontSize: 19, lineHeight: 25, letterSpacing: -0.2 },
      body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23 },
      label: { fontFamily: font.medium, fontSize: 15, lineHeight: 20 },
      small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
      caption: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
      micro: { fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
    },
    ...rest,
  };
}

/** A tighter type scale than the other looks', for the two whose fields and buttons are set in it. */
const compact = (base: Theme): Theme => ({
  ...base,
  size: { body: 16, label: 14, compact: 13, caption: 12, micro: 11, tiny: 10 },
  leading: { body: 23, input: 21, small: 20, caption: 17 },
  type: {
    ...base.type,
    label: { ...base.type.label, fontSize: 14 },
    caption: { ...base.type.caption, fontSize: 12, lineHeight: 17 },
    micro: { ...base.type.micro, fontSize: 11 },
  },
});

export const LOOKS = {
  plum: look({
    font: INTER,
    tabBar: 'solid',
    colors: {
      canvas: '#f6f4f7', surface: '#ffffff', tint: '#f0ecf2', line: '#e6e0e9', fog: '#f0ecf2',
      ink: '#1f1724', inkSoft: '#5d5264', inkMuted: '#7d7284',
      brand: '#5b2a86', brandContrast: '#ffffff', navActive: '#ece3f4', bone: '#e9e4ec',
      shadow: '0 1px 2px rgba(31, 23, 36, 0.05)', shadowFloat: '0 8px 24px rgba(31, 23, 36, 0.12)',
      shadowSheet: '0 -1px 0 rgba(31, 23, 36, 0.05), 0 -8px 32px rgba(31, 23, 36, 0.14)',
    },
    steel: '#978c9d',
    danger: '#b3261e',
    radius: { card: 24, cardTight: 18, input: 14, inner: 8, pill: 999, composer: 24, sheet: 24 },
  }),
  moss: look({
    font: NUNITO,
    tabBar: 'tint',
    colors: {
      canvas: '#f4f5ee', surface: '#fffffb', tint: '#eceee2', line: '#dfe3d2', fog: '#eceee2',
      ink: '#1d2417', inkSoft: '#525c48', inkMuted: '#6e7863',
      brand: '#3d6b2e', brandContrast: '#fffffb', navActive: '#dfebd4', bone: '#e2e6d6',
      shadow: '0 1px 2px rgba(29, 36, 23, 0.06)', shadowFloat: '0 8px 24px rgba(29, 36, 23, 0.12)',
      shadowSheet: '0 -1px 0 rgba(29, 36, 23, 0.05), 0 -8px 32px rgba(29, 36, 23, 0.14)',
    },
    steel: '#8c957f',
    danger: '#a93a1c',
    radius: { card: 32, cardTight: 26, input: 20, inner: 12, pill: 999, composer: 30, sheet: 32 },
  }),
  night: look({
    font: INTER,
    scheme: 'dark',
    tabBar: 'tint',
    colors: {
      canvas: '#121214', surface: '#1d1d21', tint: '#28282d', line: '#33333a', fog: '#28282d',
      ink: '#f3f2f0', inkSoft: '#b9b7b4', inkMuted: '#95938f',
      brand: '#ffa45c', brandContrast: '#231306', navActive: '#40301f', bone: '#2c2c32',
      shadow: '0 1px 2px rgba(0, 0, 0, 0.3)', shadowFloat: '0 8px 24px rgba(0, 0, 0, 0.45)',
      shadowSheet: '0 -1px 0 rgba(255, 255, 255, 0.08), 0 -8px 32px rgba(0, 0, 0, 0.5)',
    },
    steel: '#7c7a77',
    danger: '#ff8a7a',
    radius: { card: 16, cardTight: 12, input: 10, inner: 6, pill: 999, composer: 16, sheet: 20 },
  }),
  // Square buttons, as its fields are, and a red that is set in ink.
  cobalt: compact(look({
    font: INTER,
    tabBar: 'solid',
    segmented: 'solid',
    colors: {
      canvas: '#f7f7f8', surface: '#ffffff', tint: '#f4f4f6', line: '#ececee', fog: '#ececee',
      ink: '#111217', inkSoft: '#63676e', inkMuted: '#63676e',
      brand: '#2145d4', brandContrast: '#ffffff', navActive: '#eff2fc', bone: '#ececee',
      shadow: '0 1px 2px rgba(0, 0, 0, 0.04)', shadowFloat: '0 8px 24px rgba(17, 18, 23, 0.12)',
      shadowSheet: '0 -1px 0 rgba(17, 18, 23, 0.05), 0 -8px 32px rgba(17, 18, 23, 0.14)',
    },
    steel: '#9ca3af',
    danger: '#903237',
    dangerBg: '#fce9ea',
    dangerLine: '#f9d3d4',
    radius: { card: 16, cardTight: 16, input: 10, inner: 8, pill: 9999, composer: 16, sheet: 24 },
  })),
  // Black on white, with pills for buttons.
  chalk: compact(look({
    font: INTER,
    tabBar: 'tint',
    colors: {
      canvas: '#f8f8f8', surface: '#ffffff', tint: '#f2f2f2', line: '#e7e7e7', fog: '#ebebeb',
      ink: '#000000', inkSoft: '#5c5c5c', inkMuted: '#5c5c5c',
      brand: '#000000', brandContrast: '#ffffff', navActive: '#f2f2f2', bone: '#f2f2f2',
      shadow: '0 0 8px rgba(0, 0, 0, 0.08)', shadowFloat: '0 8px 24px rgba(0, 0, 0, 0.12)',
      shadowSheet: '0 -1px 0 rgba(0, 0, 0, 0.05), 0 -8px 32px rgba(0, 0, 0, 0.14)',
    },
    steel: '#aeaeae',
    danger: '#7b2719',
    dangerBg: '#ffebe7',
    dangerLine: '#ffc9bd',
    radius: { card: 30, cardTight: 24, input: 16, inner: 12, pill: 9999, composer: 16, sheet: 24, button: 9999 },
    button: { md: { paddingHorizontal: 22 }, sm: { height: 34, paddingHorizontal: 14, gap: 8 }, pressed: '#ffffff', pebble: '#d9d9d9' },
  })),
} satisfies Record<string, Theme>;

export type LookName = keyof typeof LOOKS;
export const LOOK_NAMES = Object.keys(LOOKS) as LookName[];

const Choice = createContext<{ name: LookName; choose: (name: LookName) => void } | null>(null);

const watchDevice = (listener: () => void) => {
  const watch = Appearance.addChangeListener(listener);
  return () => watch.remove();
};
const web = Platform.OS === 'web';
// The website is light whatever the reader's setting.
const useDevice = () => useSyncExternalStore(watchDevice, () => (web ? 'light' : Appearance.getColorScheme()), () => 'light');

/** On a phone, follows the device's light or dark setting until a look is chosen. */
export function LooksProvider({ children }: { children: ReactNode }) {
  const device = useDevice();
  const [chosen, choose] = useState<LookName>();
  const name = chosen ?? (device === 'light' ? 'plum' : 'night');
  // Apple's own controls take light or dark from the app, not from the theme.
  useEffect(() => {
    if (chosen && !web) Appearance.setColorScheme(chosen === 'night' ? 'dark' : 'light');
  }, [chosen]);
  const value = useMemo(() => ({ name, choose }), [name]);
  return (
    <Choice value={value}>
      <UIThemeProvider theme={LOOKS[name]}>{children}</UIThemeProvider>
    </Choice>
  );
}

export function useLookChoice() {
  const choice = use(Choice);
  if (!choice) throw new Error('LooksProvider is missing.');
  return choice;
}
