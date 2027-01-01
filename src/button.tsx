import { Pressable, Text, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { Glass } from './glass';
import { useLook } from './look';
import { Spinner } from './spinner';
import { Icon, useTheme, type ButtonShape, type IconName, type Theme } from './theme';

export type ButtonKind = 'primary' | 'outline' | 'danger' | 'pebble';
export type ButtonSize = 'sm' | 'md';

export type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  /**
   * `primary` is filled with `brand`, one to an area. `outline` is a surface with a hairline, `danger` the same in the
   * colour of what takes something away, and `pebble` a grey that turns to `brand` while pressed.
   */
  kind?: ButtonKind;
  size?: ButtonSize;
  /** Before the label. The spinner takes its place while `busy`. */
  icon?: IconName;
  /** Shows the spinner and takes no presses. */
  busy?: boolean;
  /**
   * Liquid Glass on an iPhone, tinted with `brand` for `primary` and clear for the others; `danger` keeps its ink.
   * Android draws the button as it is without it.
   */
  glass?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** What a theme leaves out of its `button`. On glass the small one is as high as a finger needs. */
function shapeOf({ button, size: sizes }: Theme, size: ButtonSize, glass: boolean): Required<ButtonShape> {
  const md = { height: 50, paddingHorizontal: 18, gap: 8, fontSize: sizes.body, ...button?.md };
  if (size === 'md') return md;
  if (glass) return { height: 44, paddingHorizontal: 18, gap: 8, fontSize: sizes.label, ...button?.smGlass };
  return { height: 36, paddingHorizontal: 12, gap: 6, fontSize: sizes.compact, ...button?.sm };
}

/** A button with a label. Pressing scales it to 0.98. */
export function Button({ label, kind = 'primary', size = 'md', icon, busy = false, glass = false, disabled, style, ...props }: ButtonProps) {
  const theme = useTheme();
  const { button, colors: c, danger, dangerLine, font, radius } = theme;
  const onGlass = useLook() === 'ios' && glass;
  const off = Boolean(disabled || busy);
  const small = size === 'sm';
  const { height, paddingHorizontal, gap, fontSize } = shapeOf(theme, size, onGlass);
  const corner = radius.button ?? radius.input;

  const content = (ink: string) => (
    <>
      {busy ? <Spinner size={small ? 15 : 18} color={ink} /> : icon && <Icon name={icon} size={small ? 15 : 18} color={ink} />}
      <Text style={{ flexShrink: 1, textAlign: 'center', fontFamily: font.medium, fontSize, color: ink }}>{label}</Text>
    </>
  );
  const common = {
    accessibilityRole: 'button',
    // Said here, or the spinner's own label would be read before it.
    accessibilityLabel: label,
    accessibilityState: { disabled: off, busy },
    disabled: off,
    hitSlop: small && !onGlass ? 6 : 0,
    ...props,
  } as const;
  const row: ViewStyle = { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap, paddingHorizontal, paddingVertical: small ? 6 : 12 };

  if (onGlass) {
    const primary = kind === 'primary';
    return (
      <Pressable {...common} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
        {/* Glass under a parent's opacity stops being drawn, so what is off fades its label and its tint instead. */}
        <Glass radius={Math.min(corner, height / 2)} tint={primary ? (off ? c.inkMuted : c.brand) : undefined} interactive={!off} style={{ minHeight: height, justifyContent: 'center' }}>
          <View style={[row, { opacity: off ? 0.6 : 1 }]}>{content(primary ? c.brandContrast : kind === 'danger' ? danger : c.ink)}</View>
        </Glass>
      </Pressable>
    );
  }

  const filled = (pressed: boolean) => kind === 'primary' || (kind === 'pebble' && pressed);
  const edge = kind === 'outline' || kind === 'danger';
  const fill = (pressed: boolean) => {
    if (filled(pressed)) return c.brand;
    if (kind === 'pebble') return button?.pebble ?? c.fog;
    return pressed ? (button?.pressed ?? c.tint) : c.surface;
  };
  return (
    <Pressable
      {...common}
      style={({ pressed }) => [
        row,
        {
          minHeight: height,
          borderRadius: corner,
          borderCurve: 'continuous',
          backgroundColor: fill(pressed),
          borderWidth: edge ? 1 : 0,
          borderColor: kind === 'danger' ? (dangerLine ?? danger) : c.line,
          opacity: off ? 0.5 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {({ pressed }) => content(filled(pressed) ? c.brandContrast : kind === 'danger' ? danger : c.ink)}
    </Pressable>
  );
}
