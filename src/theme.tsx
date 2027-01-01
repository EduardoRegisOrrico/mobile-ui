import { createContext, use, type ComponentType, type ReactNode } from 'react';
import type { ColorValue, TextStyle } from 'react-native';

// The components here hold the shape and the
// motion; each app hands in its own look through `UIThemeProvider`: colours, fonts, the type scale, radii and its own
// line icons. A component reads them with `useTheme()`, never from an app's tokens file, so a fix made here lands in
// all of them. What only one app needs stays in that app.

/**
 * Icon names the package itself draws (a check, a chevron, close, plus, the send arrow, the mic and its stop square).
 * Every app's icon set must have these. An app adds its own names so a prop like `ListRow`'s `icon` takes them:
 *
 *   declare module '@eduardoregisorrico/mobile-ui' { interface IconNames extends Record<AppIconName, true> {} }
 */
export interface IconNames {
  check: true;
  chevronRight: true;
  close: true;
  plus: true;
  send: true;
  mic: true;
  stop: true;
}
export type IconName = keyof IconNames;

export type IconProps = {
  name: IconName;
  size?: number;
  color: ColorValue;
  /** The app's own default when left out. The send arrow passes a thicker one so it reads on the small round button. */
  strokeWidth?: number;
  /** The shape washed in its own colour, for the tab in use (an app may ignore it). */
  filled?: boolean;
};

/** Text variants every app has. An app adds its own the same way as icons (`interface TypeVariants { heading: true }`). */
export interface TypeVariants {
  display: true;
  sectionTitle: true;
  body: true;
  label: true;
  small: true;
  caption: true;
  micro: true;
}
export type TypeVariant = keyof TypeVariants;

/** Surfaces and text, and the accent. */
export type Colors = {
  canvas: string;
  surface: string;
  /** A pressed row, a well inside a card. */
  tint: string;
  line: string;
  fog: string;
  ink: string;
  inkSoft: string;
  inkMuted: string;
  /** The main action, the active tab, links. */
  brand: string;
  brandContrast: string;
  /** A chosen option: the segmented control's pill and the tab bar's, in their `tint` style. */
  navActive: string;
  /** One soft shadow (a card). */
  shadow: string;
  /** What floats over the content: the tab bar, the chat box. */
  shadowFloat: string;
  /** What rises from the bottom over a page of its own colour, which is not dimmed (`AssistantSheet`): it falls up. */
  shadowSheet: string;
  /** A loading placeholder's fill (`Bone`, `SkeletonText`). */
  bone: string;
};

/** One size of `Button`. What is left out keeps the value named beside it. */
export type ButtonShape = { height?: number; paddingHorizontal?: number; /** Between the icon and the label. */ gap?: number; fontSize?: number };

export type Theme = {
  colors: Colors;
  /** Which of Apple's materials an iPhone's glass and blur are (`Glass`), whatever the phone is set to: `light` when left out. */
  scheme?: 'light' | 'dark';
  /** Placeholders, a disabled send arrow. */
  steel: string;
  /** What went wrong: a destructive row's ink, a `danger` button's, an error's text and the border of its field. */
  danger: string;
  /** The fill under an error (`ErrorNotice`): `danger` at 12% when left out. */
  dangerBg?: string;
  /** The border of a `danger` button: `danger` when left out. */
  dangerLine?: string;
  /** Text and icons over a photo on black. */
  onDark: string;
  /**
   * A photo open in full. The `stage` behind it is dark in a dark theme too, so it is never `colors.ink`, which turns
   * light there. The `paper` is under the picture itself: a drawing with no background of its own is black lines.
   */
  photo: { stage: string; paper: string };
  /** A team note in the chat box: the box turns this colour so nobody mistakes it for a reply. */
  note?: { bg: string; line: string };
  /** Font family names; `display` is an optional face for the largest titles. */
  font: { light: string; regular: string; medium: string; semibold: string; display?: string };
  /** `menu`: the rows of the attach menu, 19 when left out. */
  size: { body: number; label: number; compact: number; caption: number; micro: number; tiny: number; menu?: number };
  leading: { body: number; input: number; small: number; caption: number };
  type: Record<TypeVariant, TextStyle>;
  /**
   * `sheet`: the top corners of what rises from the bottom (`AssistantSheet`). `menu`: the attach menu, 46 when left out.
   * `preview`: what a chat box holds in the `preview` size, 18 when left out. `input`: fields and notices. `button`:
   * `input` when left out.
   */
  radius: { card: number; cardTight: number; input: number; inner: number; pill: number; composer: number; sheet: number; menu?: number; preview?: number; button?: number };
  /** The chosen tab: a solid `brand` pill with `brandContrast` content, or the `navActive` tint with `brand` content. */
  tabBar: 'solid' | 'tint';
  /**
   * The chosen view of a `Segmented`: a solid `brand` pill with `brandContrast` text, or `tint` (when left out), Apple's
   * own colours on an iPhone and the `navActive` tint with `brand` text on Android.
   */
  segmented?: 'solid' | 'tint';
  /** The chat box on an iPhone: Liquid Glass, as the bar and the header's buttons, or the `surface` box Android has (when left out). */
  composer?: 'glass' | 'solid';
  /** `Button`, for a look whose buttons are not the ones it draws when this is left out. */
  button?: {
    /** 50 high, 18 at the sides, a gap of 8, `size.body`. */
    md?: ButtonShape;
    /** 36 high, 12 at the sides, a gap of 6, `size.compact`. */
    sm?: ButtonShape;
    /** The small one on an iPhone's glass: 44 high, 18 at the sides, a gap of 8, `size.label`. */
    smGlass?: ButtonShape;
    /** An `outline` or `danger` button while pressed: `colors.tint` when left out. */
    pressed?: string;
    /** A `pebble` button at rest: `colors.fog` when left out. */
    pebble?: string;
  };
  Icon: ComponentType<IconProps>;
};

const ThemeContext = createContext<Theme | null>(null);

/** At the root of the app, outside everything that draws. `theme` should be a constant, made once. */
export function UIThemeProvider({ theme, children }: { theme: Theme; children: ReactNode }) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) throw new Error('mobile-ui: UIThemeProvider is missing at the root of the app.');
  return theme;
}

export function useColors(): Colors {
  return useTheme().colors;
}

/** The app's line icon, by name. */
export function Icon(props: IconProps) {
  const { Icon: AppIcon } = useTheme();
  return <AppIcon {...props} />;
}
