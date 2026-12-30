import * as Haptics from 'expo-haptics';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, interpolate, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AttachRoomContext } from './attach-room';
import { COMPOSER_FIELD_MAX, COMPOSER_FIELD_PAD_BOTTOM, COMPOSER_FIELD_PAD_TOP, composerFieldHeight, composerFieldMin } from './composer-height';
import { useKeyboardShown, useScreenCorner } from './floating';
import { Glass, useMorphRadius } from './glass';
import { useLook } from './look';
import { Spinner } from './spinner';
import { Icon, useColors, useTheme, type IconName } from './theme';

/** Dictation in the box: whether it listens, and how to start and stop it. */
export type MicControl = { listening: boolean; onStart: () => void; onStop: () => void };

// The chat box: what is attached on top, the text (it grows from one line up to
// `COMPOSER_FIELD_MAX`, then scrolls), then a toolbar with the attach buttons on the left and the
// round send button on the right, and an optional hint under it. Every chat in an app
// looks the same. It floats over the conversation (`FloatingDock`), so it
// carries the tab bar's shadow, and anything it needs to say lives inside it, never under it.
// On an iPhone it can be glass (the theme's `composer`), with corners that follow the screen's (`edge`). That box is one
// row until the keyboard comes: the attach button, the text, the mic and send. What does not fit on one line keeps it open.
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

/**
 * How far what stands in the box's corners keeps from its edges, as a share of the corner's radius. The curves inside then
 * have the same centre as the box's: at most 28 (62 on the newest iPhones, less 16 around the box, less 18), which is as
 * round as a 56 high attachment can be.
 */
const CORNER_INSET = 0.4;
/** The round buttons in its toolbar. */
const BUTTON = 34;
/** Send and the mic in a box that follows the screen: its corners are wide, and a smaller circle looks lost in them. */
const BUTTON_WIDE = 40;
/** Around them when that one row is all there is: 62 high with it, as Apple's tab bar and the round button beside it. */
const ROW_INSET = 11;
/** Between the text and the buttons beside it. */
const ROW_GAP = 6;
/** From the attachments down to the row. */
const ROW_ABOVE = 8;

const AttachmentCorner = createContext<number | null>(null);

/**
 * The radius for a card or photo in the box's `attachments`: the box's own less the space between them, so the two curves
 * run side by side. It changes with the box's (`useMorphRadius`). `own` where the box does not follow the screen, and
 * outside of one.
 */
export function useAttachmentCorner(own: number): number {
  return use(AttachmentCorner) ?? own;
}

/** The dictation button: round, as big as send; while listening a `brand` disc with a stop square. */
function MicButton({ mic, disabled, side }: { mic: MicControl; disabled: boolean; side: number }) {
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
        width: side,
        height: side,
        borderRadius: side / 2,
        backgroundColor: pressed && !mic.listening ? c.tint : 'transparent',
        opacity: off ? 0.35 : 1,
      })}
    >
      {({ pressed }) => (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: side / 2, backgroundColor: c.brand }, fill]} />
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
        width: BUTTON,
        height: BUTTON,
        borderRadius: BUTTON / 2,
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
  edge,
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
  /** How far the box floats from the sides of the screen. On an iPhone its corners then follow the screen's own, until it sits on the keyboard, and it is one row while there is no keyboard. */
  edge?: number;
}) {
  const { colors: c, composer, font, leading, note: noteTone, radius, size, steel } = useTheme();
  const noted = note && noteTone ? noteTone : null;
  const ios = useLook() === 'ios' && process.env.EXPO_OS === 'ios';
  const screenCorner = useScreenCorner();
  const follows = ios && edge !== undefined && screenCorner - edge > radius.composer;
  const resting = follows ? screenCorner - edge : radius.composer;
  const button = follows ? BUTTON_WIDE : BUTTON;
  const cornerInset = follows ? Math.max(6, Math.round(resting * CORNER_INSET)) : 6;
  const keyboard = useKeyboardShown();
  const moves = useMorphRadius();
  const textInset = Math.max(16, cornerInset + 8);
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
  // Whether the text needs more than the one row has between its buttons, which a hidden copy of that width tells.
  const [long, setLong] = useState(false);
  const [toolsWidth, setToolsWidth] = useState(BUTTON);
  const oneRow = follows && !keyboard && !long && !listening && !footer;
  /** The row and nothing over it: a capsule. */
  const pill = oneRow && !attachments;
  const inset = pill ? ROW_INSET : cornerInset;
  const line = emptyHeight - COMPOSER_FIELD_PAD_TOP - COMPOSER_FIELD_PAD_BOTTOM;
  const row = Math.max(button, line);
  // On the keyboard it is far from the screen's corners, so its own follow the send button inside them instead, as a capsule's
  // do, and so do the attachments'.
  const corner = pill ? row / 2 + inset : follows && keyboard ? Math.min(resting, Math.max(radius.composer, button / 2 + inset)) : resting;
  // In a capsule the attach button's middle is the round end's too.
  const toolsInset = pill ? inset + (button - BUTTON) / 2 : inset;
  const besides = (sides: number, start: number) => ({ left: start + toolsWidth + ROW_GAP, right: sides + (mic ? button + 2 : 0) + button + ROW_GAP });
  const between = besides(inset, toolsInset);
  // The width asked about is the attachments' row, the narrower one, with or without them: adding one must not open the box.
  const narrow = besides(cornerInset, cornerInset);
  // iOS reports the field's current height as its content size, so a constrained box never grows
  // from onContentSizeChange. A hidden copy of the text, wrapping at the same width, gives the height.
  const measured = shown.length ? shown : placeholder;
  const measureText = measured.endsWith('\n') ? `${measured} ` : measured;
  const content = (
    <>
      {attachments ? (
        // Room above and to the right so the × badges aren't clipped by the scroll view.
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          // What scrolls out goes under the box's corners, not past them.
          style={{ borderTopLeftRadius: corner, borderTopRightRadius: corner, borderCurve: 'continuous' }}
          contentContainerStyle={{ gap: 12, paddingLeft: follows ? inset : 12, paddingRight: 18, paddingTop: follows ? inset : 14, alignItems: 'center' }}
        >
          <AttachmentCorner value={follows ? corner - inset : null}>{attachments}</AttachmentCorner>
        </ScrollView>
      ) : null}
      <View>
        {follows && (
          <Text
            accessible={false}
            importantForAccessibility="no"
            pointerEvents="none"
            style={{ position: 'absolute', opacity: 0, ...narrow, fontFamily: font.regular, fontSize: size.body, lineHeight: leading.input }}
            onTextLayout={(e) => setLong(e.nativeEvent.lines.length > 1)}
          >
            {measureText}
          </Text>
        )}
        {/* The field is the same one in both shapes, only its margins change: moved in the tree it would lose its focus. It stays
            mounted under the meter, so the box keeps its height. */}
        <View
          style={
            oneRow
              ? { marginLeft: between.left, marginRight: between.right, marginTop: pill ? inset : ROW_ABOVE, marginBottom: inset }
              : { marginBottom: follows ? button + inset : 0 }
          }
        >
          <Text
            accessible={false}
            importantForAccessibility="no"
            pointerEvents="none"
            style={{
              position: 'absolute',
              opacity: 0,
              left: oneRow ? 0 : textInset,
              right: oneRow ? 0 : textInset,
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
              height: oneRow ? row : fieldHeight,
              paddingHorizontal: oneRow ? 0 : textInset,
              paddingTop: oneRow ? (row - line) / 2 : COMPOSER_FIELD_PAD_TOP,
              paddingBottom: oneRow ? (row - line) / 2 : COMPOSER_FIELD_PAD_BOTTOM,
              fontFamily: font.regular,
              fontSize: size.body,
              lineHeight: leading.input,
              color: c.ink,
              opacity: listening ? 0 : 1,
            }}
          />
          {listening && (
            // catches taps, so the field underneath keeps its focus (and the keyboard) but isn't edited
            <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', paddingHorizontal: textInset, paddingTop: 8 }]}>
              {meter}
            </View>
          )}
        </View>
        <View
          pointerEvents="box-none"
          style={[
            { flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: toolsInset, paddingRight: inset, paddingBottom: inset },
            follows && { position: 'absolute', left: 0, right: 0, bottom: 0, height: (oneRow ? row : button) + inset },
          ]}
        >
          <View onLayout={(e) => setToolsWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <AttachRoomContext value={pill ? inset + (row - BUTTON) / 2 : null}>{tools}</AttachRoomContext>
          </View>
          <View pointerEvents="none" style={{ flex: 1 }} />
          {mic && <MicButton mic={mic} disabled={busy} side={button} />}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={busy ? busyLabel : sendLabel}
            disabled={!canSend}
            onPress={onSend}
            style={({ pressed }) => ({
              width: button,
              height: button,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: canSend ? c.brand : c.tint,
              transform: [{ scale: pressed ? 0.94 : 1 }],
            })}
          >
            {busy ? <Spinner size="small" color={c.inkMuted} /> : <Icon name="send" size={follows ? 18 : 16} strokeWidth={2.5} color={canSend ? c.brandContrast : steel} />}
          </Pressable>
        </View>
      </View>
      {footer ? <View style={{ paddingHorizontal: textInset, paddingBottom: Math.max(10, inset) }}>{footer}</View> : null}
    </>
  );
  if (ios && composer === 'glass') {
    // Not `interactive`: it is a field, and glass that swells under the finger would move the text being tapped.
    return (
      <Glass radius={corner} morph tint={noted?.bg} interactive={false}>
        {content}
      </Glass>
    );
  }
  return (
    <Animated.View
      style={{
        backgroundColor: noted ? noted.bg : c.surface,
        borderWidth: 1,
        borderColor: noted ? noted.line : c.line,
        borderRadius: corner,
        borderCurve: 'continuous',
        boxShadow: c.shadowFloat,
        ...moves,
      }}
    >
      {content}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
});
