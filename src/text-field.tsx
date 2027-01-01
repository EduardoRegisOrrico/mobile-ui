import { useState, type Ref } from 'react';
import { Pressable, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

export type TextFieldProps = Omit<TextInputProps, 'secureTextEntry'> & {
  label: string;
  /** A line under the field. `error` takes its place. */
  hint?: string;
  /** What is wrong, under the field, which takes the same colour on its border. */
  error?: string;
  /** Hides the text and adds the eye that shows it. */
  secure?: boolean;
  /** What the eye says to a screen reader. */
  showLabel?: string;
  hideLabel?: string;
  /** The eye, from the app's icons: `eye` and `eyeSlash` when left out. */
  showIcon?: IconName;
  hideIcon?: IconName;
  ref?: Ref<TextInputInstance>;
};

/**
 * A field with its label above: a surface and a hairline, with the theme's `radius.input`. `multiline` grows with its
 * `value`; an iPhone doesn't measure it again while it has none. Every other prop goes to the `TextInput`, `style` included.
 */
export function TextField({
  label,
  hint,
  error,
  secure = false,
  showLabel = 'Show the password',
  hideLabel = 'Hide the password',
  // Names of the app's own, which the package's list doesn't have.
  showIcon = 'eye' as string as IconName,
  hideIcon = 'eyeSlash' as string as IconName,
  multiline,
  ref,
  style,
  ...props
}: TextFieldProps) {
  const { colors: c, danger, font, leading, radius, size, steel } = useTheme();
  const [show, setShow] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          gap: 10,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: error ? danger : c.line,
          borderRadius: radius.input,
          borderCurve: 'continuous',
          paddingHorizontal: 16,
        }}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={steel}
          secureTextEntry={secure && !show}
          multiline={multiline}
          style={[
            {
              flex: 1,
              paddingVertical: multiline ? 12 : 15,
              fontFamily: font.regular,
              fontSize: size.body,
              lineHeight: multiline ? leading.body : undefined,
              color: c.ink,
              minHeight: multiline ? 96 : undefined,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            style,
          ]}
          {...props}
        />
        {secure && (
          <Pressable onPress={() => setShow((now) => !now)} hitSlop={13} accessibilityRole="button" accessibilityLabel={show ? hideLabel : showLabel}>
            <Icon name={show ? hideIcon : showIcon} color={steel} />
          </Pressable>
        )}
      </View>
      {(error || hint) && (
        <Txt variant="caption" tone="muted" style={error ? { color: danger } : undefined}>
          {error || hint}
        </Txt>
      )}
    </View>
  );
}
