import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, interpolate, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { COMPOSER_FIELD_MAX, COMPOSER_FIELD_PAD_BOTTOM, COMPOSER_FIELD_PAD_TOP, composerFieldHeight, composerFieldMin } from './composer-height';
import { Spinner } from './spinner';
import { Icon, useColors, useTheme, type IconName } from './theme';

/** Dictation in the box: whether it listens, and how to start and stop it. */
export type MicControl = { listening: boolean; onStart: () => void; onStop: () => void };

// The chat box: what is attached on top, the text (it grows from one line up to
// `COMPOSER_FIELD_MAX`, then scrolls), then a toolbar with the attach buttons on the left and the
// round send button on the right, and an optional hint under it. Every chat in an app
// looks the same. It floats over the conversation (`FloatingDock`), so it
// carries the tab bar's shadow, and anything it needs to say lives inside it, never under it.
// With `mic`, a microphone sits left of send: tap to dictate and tap again to stop, or hold to
// talk and let go; while it listens the text gives way to the app's live `meter`, and the words
// land in the box when it stops.

// how long a press on the mic takes to become hold-to-talk: iOS's own long-press delay
const HOLD_TO_TALK_MS = 500;
// let go this soon after the hold began and it was a slow tap: keep listening
const SLOW_TAP_MS = 600;
// the mic fills and turns into a stop square: quick ease-out in, a touch faster out
const MIC_IN = { duration: 220, easing: Easing.bezier(0.22, 1, 0.36, 1), reduceMotion: ReduceMotion.System };
const MIC_OUT = { ...MIC_IN, duration: 160 };

/** The dictation button: 34 round like the tools; while listening a `brand` disc with a stop square. */
function MicButton({ mic, disabled }: { mic: MicControl; disabled: boolean }) {
  const c = useColors();
  const on = useSharedValue(mic.listening ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(mic.listening ? 1 : 0, mic.listening ? MIC_IN : MIC_OUT));
  }, [mic.listening, on]);
  const fill = useAnimatedStyle(() => ({ opacity: on.get(), transform: [{ scale: interpolate(on.get(), [0, 1], [0.4, 1]) }] }));
  const micIcon = useAnimatedStyle(() => ({ opacity: 1 - on.get(), transform: [{ scale: interpolate(on.get(), [0, 1], [1, 0.5]) }] }));
  const stopIcon = useAnimatedStyle(() => ({ opacity: on.get(), transform: [{ scale: interpolate(on.get(), [0, 1], [0.5, 1]) }] }));
  // when a long press started the mic, which then stops on release
  const holdStart = useRef<number | null>(null);
  const off = disabled && !mic.listening;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={mic.listening ? 'Parar de ditar' : 'Ditar'}
      accessibilityHint={mic.listening ? undefined : 'Toque para ditar, ou segure para falar e solte'}
      accessibilityState={{ selected: mic.listening, disabled: off }}
      disabled={off}
      hitSlop={4}
      onPress={mic.listening ? mic.onStop : mic.onStart}
      onLongPress={() => {
        if (mic.listening) return;
        holdStart.current = Date.now();
        if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        mic.onStart();
      }}
      onPressOut={() => {
        const since = holdStart.current;
        if (since === null) return;
        holdStart.current = null;
        // A quick release (or the permission prompt cancelling the touch on first use) was one
        // tap: dictation stays on until tapped again.
        if (Date.now() - since < SLOW_TAP_MS) return;
        mic.onStop();
      }}
      delayLongPress={HOLD_TO_TALK_MS}
      style={({ pressed }) => ({
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: pressed && !mic.listening ? c.tint : 'transparent',
        opacity: off ? 0.35 : 1,
      })}
    >
      {({ pressed }) => (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 17, backgroundColor: c.brand }, fill]} />
          <Animated.View style={[styles.center, micIcon]}>
            <Icon name="mic" size={20} color={pressed ? c.ink : c.inkSoft} />
          </Animated.View>
          <Animated.View style={[styles.center, stopIcon]}>
            <Icon name="stop" size={14} color={c.brandContrast} />
          </Animated.View>
        </>
      )}
    </Pressable>
  );
}

/** An attach button in the toolbar: 34 round, a 20 icon in `inkSoft`, a `tint` disc while pressed. */
export function ToolButton({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? c.tint : 'transparent',
        opacity: disabled ? 0.35 : 1,
      })}
    >
      {({ pressed }) => <Icon name={icon} size={20} color={pressed ? c.ink : c.inkSoft} />}
    </Pressable>
  );
}

export function ComposerBox({
  attachments,
  value,
  onChangeText,
  placeholder,
  label,
  maxLength,
  tools,
  canSend,
  busy,
  sendLabel,
  busyLabel,
  onSend,
  footer,
  mic,
  meter,
  note,
}: {
  /** Chips, thumbnails and cards above the text; nothing when empty. */
  attachments?: ReactNode;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  /** What a screen reader calls the field. */
  label: string;
  maxLength?: number;
  /** `ToolButton`s on the left of the toolbar. */
  tools?: ReactNode;
  canSend: boolean;
  busy: boolean;
  sendLabel: string;
  busyLabel: string;
  onSend: () => void;
  /** A hint under the toolbar, inside the box (a line in `micro`): floating text outside it would sit on the messages. */
  footer?: ReactNode;
  /** Dictation; null where this build can't dictate (Expo Go). */
  mic?: MicControl | null;
  /** What the box shows in place of the text while `mic` listens. */
  meter?: ReactNode;
  /** A team note, not a reply: the box turns the theme's `note` colour so nobody mistakes it for a message. */
  note?: boolean;
}) {
  const { colors: c, font, leading, note: noteTone, radius, size, steel } = useTheme();
  const noted = note && noteTone ? noteTone : null;
  // While dictating, the field keeps the text it had under the meter: each interim transcript
  // would add lines and grow the box as the person talks. The words land, and the box grows,
  // once, when dictation stops.
  const listening = mic?.listening ?? false;
  const [held, setHeld] = useState<string | null>(null);
  if (listening && held === null) setHeld(value);
  if (!listening && held !== null) setHeld(null);
  const shown = held ?? value;
  const minHeight = composerFieldMin(leading.input);
  const [fieldHeight, setFieldHeight] = useState(minHeight);
  // The empty box's height as the placeholder measured it: one line at the phone's text size, which
  // a larger system text size makes taller than `minHeight`.
  const [emptyHeight, setEmptyHeight] = useState(minHeight);
  // Empty after a send: back to the placeholder's height even if the last layout event is late.
  if (!shown && fieldHeight !== emptyHeight) setFieldHeight(emptyHeight);
  const fieldFull = fieldHeight >= COMPOSER_FIELD_MAX;
  // iOS reports the field's current height as its content size, so a constrained box never grows
  // from onContentSizeChange. A hidden copy of the text, wrapping at the same width, gives the height.
  const measured = shown.length ? shown : placeholder;
  const measureText = measured.endsWith('\n') ? `${measured} ` : measured;
  return (
    <View
      style={{
        backgroundColor: noted ? noted.bg : c.surface,
        borderWidth: 1,
        borderColor: noted ? noted.line : c.line,
        borderRadius: radius.composer,
        borderCurve: 'continuous',
        boxShadow: c.shadowFloat,
      }}
    >
      {attachments ? (
        // Room above and to the right so the × badges aren't clipped by the scroll view.
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 12, paddingLeft: 12, paddingRight: 18, paddingTop: 14, alignItems: 'center' }}
        >
          {attachments}
        </ScrollView>
      ) : null}
      {/* the field stays mounted under the meter, so the box keeps its height */}
      <View>
        <Text
          accessible={false}
          importantForAccessibility="no"
          pointerEvents="none"
          style={{
            position: 'absolute',
            opacity: 0,
            left: 16,
            right: 16,
            fontFamily: font.regular,
            fontSize: size.body,
            lineHeight: leading.input,
          }}
          // Android: wrap where the TextInput wraps (Text defaults to 'highQuality', TextInput to 'simple').
          textBreakStrategy="simple"
          onLayout={(e) => {
            if (listening) return;
            const height = composerFieldHeight(e.nativeEvent.layout.height + COMPOSER_FIELD_PAD_TOP + COMPOSER_FIELD_PAD_BOTTOM, leading.input);
            if (!shown) setEmptyHeight(height);
            setFieldHeight(height);
          }}
        >
          {measureText}
        </Text>
        <TextInput
          value={shown}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={steel}
          multiline
          maxLength={maxLength}
          accessibilityLabel={label}
          textAlignVertical="top"
          textBreakStrategy="simple"
          scrollEnabled={fieldFull}
          style={{
            height: fieldHeight,
            paddingHorizontal: 16,
            paddingTop: COMPOSER_FIELD_PAD_TOP,
            paddingBottom: COMPOSER_FIELD_PAD_BOTTOM,
            fontFamily: font.regular,
            fontSize: size.body,
            lineHeight: leading.input,
            color: c.ink,
            opacity: listening ? 0 : 1,
          }}
        />
        {listening && (
          // catches taps, so the field underneath keeps its focus (and the keyboard) but isn't edited
          <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', paddingHorizontal: 16, paddingTop: 8 }]}>
            {meter}
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 6, paddingBottom: 6 }}>
        {tools}
        <View style={{ flex: 1 }} />
        {mic && <MicButton mic={mic} disabled={busy} />}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={busy ? busyLabel : sendLabel}
          disabled={!canSend}
          onPress={onSend}
          style={({ pressed }) => ({
            width: 34,
            height: 34,
            borderRadius: radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: canSend ? c.brand : c.tint,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          })}
        >
          {busy ? <Spinner size="small" color={c.inkMuted} /> : <Icon name="send" size={16} strokeWidth={2.5} color={canSend ? c.brandContrast : steel} />}
        </Pressable>
      </View>
      {footer ? <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
});
