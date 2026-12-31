import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import type { AppTabAction } from './app-tabs';
import { FLOAT_GAP, TAB_BAR_HEIGHT, useKeyboardShown, useTabBarBottom } from './floating';
import { HEADER_BUTTON_SIZE, HeaderButton, HeaderTitle } from './header-controls';
import { project, rubber, spring } from './physics';
import { useSheetStage, type Sheet, type SheetStage } from './sheet-state';
import { FloatingAction } from './tab-bar';
import { Icon, useTheme, type IconName } from './theme';

// An assistant over the screens. Its button (beside the tabs, or alone on a page over them) puts its box in the tab
// bar's place; the conversation opens from the box's top, up to half of the screen or nearly all of it. It is neither a
// route nor a Modal: the page behind stays the one in sight, takes touches and shows at once what the assistant changed.
// Here are its shape and its motion. What is said in it, and on which pages it opens, is the app's.

/** From its box to the sides of the screen: the `edge` of the `ComposerBox` in it. */
export const SHEET_SIDE = 16;
/** The row of its title and buttons, with the gap to what is under it. */
const HEAD = 8 + HEADER_BUTTON_SIZE + 8;
/** How much of the screen it takes at half. */
const HALF = 0.56;
/** The least conversation worth showing at half. */
const LEAST = 200;
/** How far under the screen its ground goes on, for when it is pulled up past its end. */
const BELOW = 400;
const LEVEL = { closed: 0, bar: 0, half: 1, full: 2 } as const satisfies Record<SheetStage, number>;

/** Named here, so the gesture carries only this and not the whole `Keyboard`, which can't go to its thread. */
const hideKeyboard = () => Keyboard.dismiss();

/** How high the conversation is `at` a stage, or between two of them. */
function tallAt(at: number, half: number, full: number) {
  'worklet';
  return at <= 1 ? at * half : half + (at - 1) * (full - half);
}

type InSheet = {
  /** It is in sight, if only its box. */
  open: boolean;
  /** The conversation is in sight too. */
  shown: boolean;
  /** The keyboard is up for its box. */
  keyboard: boolean;
  /** How much of the conversation's start its title and buttons cover, and of its end its box (with what is left under it). What scrolls in it leaves both free. */
  top: number;
  bottom: number;
};
const InSheetContext = createContext<InSheet>({ open: false, shown: false, keyboard: false, top: 0, bottom: 0 });
/** For what is drawn inside: no route holds it, so `useIsFocused` tells nothing there. */
export const useInSheet = () => use(InSheetContext);

/** One of its header's buttons. */
type HeadButton = { icon: IconName; label: string };

export type AssistantSheetProps = {
  sheet: Sheet;
  /** The round button that opens it, the same one `AppTabs` has. */
  action: AppTabAction;
  /** Where that button is on the page in sight: beside the tabs, which draw it (`tabs`), alone in the bar's place (`alone`), or nowhere (`none`). */
  button: 'tabs' | 'alone' | 'none';
  /** Whether it may be open over the page in sight. Where it may not, it waits out of sight, with its stage and what was being written. */
  enabled: boolean;
  /** One of the system's sheets is over the page and over this (an iPhone's): it stays as it is and leaves the keyboard to that one. */
  covered?: boolean;
  /** Names the page in sight. When another opens under it, that is what was asked for: it comes down from nearly the whole screen. */
  page: string;
  /** The assistant's mark, before its name. */
  face?: ReactNode;
  title: string;
  /** The conversation's name, or what the assistant is doing. */
  subtitle?: string;
  /** What a screen reader calls the title, which opens and lowers the conversation, and the close button. */
  labels: { open: string; lower: string; close: string };
  /** The other conversations, drawn in this one's place: its button's `label`, their `title` under the assistant's name and the `back` to this one. `render` gets what goes back once one is picked. */
  list?: HeadButton & { title: string; back: string; render: (close: () => void) => ReactNode };
  /** Starts another conversation. Left out while there is none to leave. */
  fresh?: (HeadButton & { disabled?: boolean; onPress: () => void }) | null;
  /** Light over the conversation, under the header and the box, as when it listens. Takes no touches. */
  glow?: ReactNode;
  /** Where the person writes: a `ComposerBox`. */
  box: ReactNode;
  /** The conversation. It takes the whole sheet, under the title and buttons and under the box: what scrolls leaves `useInSheet`'s `top` and `bottom` free. Nothing of it, nor of the box, is drawn before the sheet is opened once. */
  children: ReactNode;
};

/**
 * Beside the root's navigator, once, over everything it draws. The pages under it leave `useSheetRoom` free at their
 * end (`useSheetTabEnd` in a tab), and `AppTabs` is `hidden` while its stage is not `closed`.
 */
export function AssistantSheet({ sheet, action, button, enabled, covered = false, page, face, title, subtitle, labels, list, fresh, glow, box, children }: AssistantSheetProps) {
  const { colors: c, radius } = useTheme();
  const { show, setRoom, uncover } = sheet;
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const barBottom = useTabBarBottom();
  const keyboard = useKeyboardShown() && !covered;
  const stage = useSheetStage(sheet);
  const target: SheetStage = enabled ? stage : 'closed';
  const open = target !== 'closed';
  const shown = target === 'half' || target === 'full';

  // Before it is opened once, nothing of it is drawn or asked of a server. After that it keeps what is being written.
  const [used, setUsed] = useState(false);
  if (open && !used) setUsed(true);
  const [listing, setListing] = useState(false);
  if (listing && !shown) setListing(false);

  // The keyboard covers the tab bar's place, so the box sits on the keyboard then.
  const bottom = keyboard ? FLOAT_GAP : barBottom;
  const [space, setSpace] = useState(screen);
  const [boxHeight, setBoxHeight] = useState(0);
  /** Its box, and what is left under it. */
  const end = boxHeight + bottom;
  const base = HEAD + end;
  const here = useMemo(() => ({ open, shown, keyboard, top: HEAD, bottom: end }), [open, shown, keyboard, end]);
  // The conversation's height at each stage.
  const full = Math.max(0, space - insets.top - 8 - base);
  const half = Math.min(full, Math.max(LEAST, screen * HALF - base));

  // What the pages leave free at their end. Nearly the whole screen is no room to leave: it is covered either way.
  const foot = HEAD + boxHeight + barBottom;
  const alone = button === 'alone' ? barBottom + TAB_BAR_HEIGHT : 0;
  const room = !enabled ? 0 : !open ? alone : shown ? Math.max(foot + LEAST, screen * HALF) : foot;
  useEffect(() => {
    setRoom(room);
  }, [setRoom, room]);

  /** 0 its box alone, 1 half, 2 full: between two stages while it moves. */
  const at = useSharedValue(0);
  /** How far off the screen's end it is: 0 in place, 1 gone. */
  const away = useSharedValue(1);
  /** The stage it is going to, also when a finger sent it there. */
  const headed = useSharedValue<SheetStage>('closed');
  const from = useSharedValue(0);
  const gone = base + 40;

  useEffect(() => {
    if (headed.get() === target) return;
    headed.set(target);
    if (target === 'closed') {
      Keyboard.dismiss();
      away.set(
        withSpring(1, spring(380), (finished) => {
          'worklet';
          if (finished) at.set(0);
        }),
      );
    } else {
      away.set(withSpring(0, spring(380)));
      at.set(withSpring(LEVEL[target], spring(420)));
    }
  }, [target, headed, away, at]);

  const seen = useRef(page);
  useEffect(() => {
    if (!enabled || covered || seen.current === page) return;
    seen.current = page;
    uncover();
  }, [enabled, covered, page, uncover]);

  useEffect(() => {
    if (!open || process.env.EXPO_OS !== 'android') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (listing) setListing(false);
      else show(shown ? 'bar' : 'closed');
      return true;
    });
    return () => back.remove();
  }, [open, shown, listing, show]);

  const drag = usePanGesture({
    activeOffsetY: [-8, 8],
    failOffsetX: [-24, 24],
    onActivate: () => {
      'worklet';
      from.set(tallAt(at.get(), half, full) - away.get() * gone);
    },
    onUpdate: (e) => {
      'worklet';
      const tall = from.get() - e.translationY;
      away.set(tall < 0 ? Math.min(1, -tall / gone) : 0);
      if (tall <= 0) at.set(0);
      else if (tall <= half) at.set(tall / half);
      // At the keyboard half and full can be the same height: there is nothing between them to move through.
      else if (full - half < 1 || tall > full) at.set(2 + rubber(tall - full, 80) / Math.max(full, 1));
      else at.set(1 + (tall - half) / (full - half));
    },
    onDeactivate: (e) => {
      'worklet';
      const lands = from.get() - e.translationY - project(e.velocityY, 0.995);
      const stops: [SheetStage, number][] = [
        ['closed', -gone * 0.8],
        ['bar', 0],
        ['half', half],
        ['full', full],
      ];
      let to = stops[1];
      for (const stop of stops) if (Math.abs(stop[1] - lands) < Math.abs(to[1] - lands)) to = stop;
      const next = to[0];
      headed.set(next);
      if (next === 'closed') {
        scheduleOnRN(hideKeyboard);
        away.set(withSpring(1, spring(320, e.velocityY / gone)));
      } else {
        away.set(withSpring(0, spring(380)));
        at.set(withSpring(LEVEL[next], spring(380, -e.velocityY / Math.max(half, 1))));
      }
      scheduleOnRN(show, next);
    },
  });

  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: away.get() * (gone + tallAt(at.get(), half, full)) }] }));
  // The conversation takes the whole sheet, under the header and the box, and is there as far as the ground is.
  const clip = useAnimatedStyle(() => ({
    height: base + Math.max(0, tallAt(at.get(), half, full)),
    opacity: interpolate(at.get(), [0, 0.3], [0, 1], Extrapolation.CLAMP),
  }));
  // Never shorter than half: what is in it is uncovered as it opens, not squeezed.
  const inside = useAnimatedStyle(() => ({ height: Math.max(half, tallAt(at.get(), half, full)) + base }));
  const ground = useAnimatedStyle(() => ({ opacity: interpolate(at.get(), [0, 0.3], [0, 1], Extrapolation.CLAMP) }));

  return (
    <InSheetContext value={here}>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {/* Not over the tab bar: it has the same button in the same place, so this one is there or not at once. It slides only to make way for something. */}
        {button !== 'tabs' && <FloatingAction action={action} hidden={button === 'none' || !enabled || open} />}
        {used && (
          <KeyboardAvoidingView behavior="padding" enabled={open && !covered} pointerEvents="box-none" style={{ flex: 1 }}>
            <View pointerEvents="box-none" onLayout={(e) => setSpace(e.nativeEvent.layout.height)} style={{ flex: 1, justifyContent: 'flex-end' }}>
              <Animated.View pointerEvents={open ? 'box-none' : 'none'} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'} style={slide}>
                <Animated.View
                  pointerEvents={shown ? 'auto' : 'none'}
                  style={[
                    { position: 'absolute', top: 0, left: 0, right: 0, bottom: -BELOW, backgroundColor: c.canvas, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: 'continuous', boxShadow: c.shadowSheet },
                    ground,
                  ]}
                />
                <GestureDetector gesture={drag}>
                  {/* Over the conversation, which scrolls under it, and the glow. */}
                  <View pointerEvents={shown ? 'auto' : 'box-none'} style={{ zIndex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SHEET_SIDE, paddingVertical: 8 }}>
                    <View pointerEvents="box-none" style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
                      <HeaderTitle
                        face={face && <View style={{ paddingLeft: 6 }}>{face}</View>}
                        title={title}
                        subtitle={listing ? list?.title : subtitle}
                        end={
                          <View style={{ transform: [{ rotate: shown ? '90deg' : '-90deg' }] }}>
                            <Icon name="chevronRight" size={18} color={c.inkMuted} />
                          </View>
                        }
                        onPress={() => show(shown ? 'bar' : 'half')}
                        label={shown ? labels.lower : labels.open}
                      />
                    </View>
                    {shown && list && (listing ? <HeaderButton icon="chevronRight" turn={180} label={list.back} onPress={() => setListing(false)} /> : <HeaderButton icon={list.icon} label={list.label} onPress={() => setListing(true)} />)}
                    {shown && fresh && (
                      <HeaderButton
                        icon={fresh.icon}
                        label={fresh.label}
                        disabled={fresh.disabled}
                        onPress={() => {
                          fresh.onPress();
                          setListing(false);
                        }}
                      />
                    )}
                    <HeaderButton icon="close" label={labels.close} onPress={() => show('closed')} />
                  </View>
                </GestureDetector>
                <Animated.View pointerEvents={shown ? 'auto' : 'none'} accessibilityElementsHidden={!shown} importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'} style={[{ overflow: 'hidden', borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: 'continuous', marginTop: -HEAD, marginBottom: -end }, clip]}>
                  <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0 }, inside]}>{listing && list ? list.render(() => setListing(false)) : children}</Animated.View>
                </Animated.View>
                {glow && (
                  <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: half + base }}>
                    {glow}
                  </View>
                )}
                <View pointerEvents="box-none" onLayout={(e) => setBoxHeight(Math.ceil(e.nativeEvent.layout.height))} style={{ marginHorizontal: SHEET_SIDE, marginBottom: bottom }}>
                  {box}
                </View>
              </Animated.View>
            </View>
          </KeyboardAvoidingView>
        )}
      </View>
    </InSheetContext>
  );
}
