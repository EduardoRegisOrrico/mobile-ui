import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type KeyboardEvent } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useLook } from './look';
import { MENU_LIQUID_GLASS, MenuMaterial } from './menu-material';
import { spring } from './physics';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

// The attachment menu that the chat box's `+` button turns into: it starts as the button, where the button is, and opens
// over that corner of the box. The `+` slides away under it and comes back when the menu is a button again. On an iPhone
// it is glass (`MenuMaterial`). On Android (and an iPhone previewing it, `useLook`) it is the same menu in the app's own
// floating material: `surface`, a `line` hairline and `shadow`.

export type AttachmentMenuItem = {
  key: string;
  icon: IconName;
  label: string;
  disabled?: boolean;
  onPress: () => void;
};

const BUTTON_SIZE = 34;
const MENU_WIDTH = 280;
const ITEM_HEIGHT = 66;
const MENU_PAD_Y = 12;
/** The theme's `radius.menu` when left out. */
const MENU_RADIUS = 46;
/** The theme's `size.menu` when left out. */
const LABEL_SIZE = 19;
const ICON_WELL = 42;
const ICON_SIZE = 28;
const ICON_INSET = 24;
const LABEL_GAP = 18;
/** The least it keeps from the edges of the screen. */
const GUTTER = 16;
/** Its middle is this far under the button's. */
const CENTER_OFFSET = 7;

const SPRING_IN = { duration: 400, dampingRatio: 0.8 } as const;
/** In seconds. Sooner than the menu is open, or its words would lie on the chat box's own for a moment. */
const GLASS_IN = 0.08;
const SPRING_OUT = { duration: 400, dampingRatio: 1 } as const;
/** After a choice: what was chosen waits for the menu to be gone. */
const SPRING_CHOSEN = { duration: 240, dampingRatio: 1 } as const;
/** The `+` starts to leave this long before the menu grows, and to come back this long after it shrinks. */
const PLUS_LEAD = 30;
/** How far the `+` slides as it goes. */
const PLUS_SLIDE = 16;
/** This small it is the button again. The end of a spring is long and nobody sees it. */
const SHUT = 0.01;
const BLUR_OUT = { duration: 160, easing: Easing.out(Easing.quad) } as const;
const BLUR_IN = { duration: 400, easing: Easing.out(Easing.quad) } as const;

function mix(t: number, a: number, b: number) {
  'worklet';
  return a + (b - a) * t;
}

export function AttachMenuButton({
  items,
  disabled = false,
  label = 'Anexar',
}: {
  items: AttachmentMenuItem[];
  disabled?: boolean;
  label?: string;
}) {
  const { colors: c, font, radius, scheme = 'light', size } = useTheme();
  const glass = useLook() === 'ios' && process.env.EXPO_OS === 'ios';
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const window = useWindowDimensions();
  // The modal's own size: on Android the window's may leave out the system bars it draws under.
  const [stage, setStage] = useState<{ width: number; height: number } | null>(null);
  const screenW = stage?.width ?? window.width;
  const screenH = stage?.height ?? window.height;

  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const pendingAction = useRef<(() => void) | null>(null);
  const pressedAt = useRef(0);

  const [mounted, setMounted] = useState(false);
  /** The modal is on the screen. Before, the menu may still be drawn where it was first laid out, not on the button. */
  const [shown, setShown] = useState(false);
  const [closing, setClosing] = useState<typeof SPRING_OUT | typeof SPRING_CHOSEN | null>(null);
  /** Where the button is on the screen. */
  const buttonX = useSharedValue(GUTTER);
  const buttonY = useSharedValue(window.height - 120);

  const progress = useSharedValue(0);
  const plusOut = useSharedValue(0);
  const blur = useSharedValue(0);
  const leaving = useSharedValue(false);

  const minTop = Math.max(insets.top, GUTTER);
  const bottomClearance = Math.max(insets.bottom, GUTTER);
  const contentHeight = items.length * ITEM_HEIGHT + MENU_PAD_Y * 2;
  // More of them than the screen is high: they scroll.
  const menuHeight = Math.min(contentHeight, screenH - minTop - bottomClearance);
  const menuRadius = radius.menu ?? MENU_RADIUS;
  const maxTop = screenH - menuHeight - bottomClearance;

  const findButton = useCallback(
    (found: (x: number, y: number) => void) => {
      const missing = () => found(GUTTER, window.height - 120);
      if (!triggerRef.current) return missing();
      // `measureInWindow` leaves Android's status bar out, which the Modal has.
      triggerRef.current.measure((_x, _y, w, h, x, y) => {
        if (w > 0 && h > 0) found(x + (w - BUTTON_SIZE) / 2, y + (h - BUTTON_SIZE) / 2);
        else missing();
      });
    },
    [window.height],
  );

  const openMenu = () => {
    if (disabled) return;
    if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    pressedAt.current = Date.now();
    leaving.set(false);
    progress.set(0);
    blur.set(1);
    plusOut.set(withSpring(1, SPRING_IN));
    setClosing(null);
    setShown(false);
    findButton((x, y) => {
      buttonX.set(x);
      buttonY.set(y);
      setMounted(true);
    });
  };

  // Not before the modal is there, or the start of the move, where it is still the button, would go unseen.
  const grow = () => {
    if (leaving.get()) return;
    const lead = reduced ? 0 : Math.max(0, PLUS_LEAD - (Date.now() - pressedAt.current));
    setShown(true);
    progress.set(withDelay(lead, withSpring(1, SPRING_IN)));
    blur.set(withDelay(lead, withTiming(0, BLUR_OUT)));
  };

  // The Modal sends the keyboard away, and the chat box comes down with it: the menu goes along, or it would stay where
  // the button was over the keyboard.
  useEffect(() => {
    if (!mounted) return;
    let frame = 0;
    const follow = ({ duration }: KeyboardEvent) => {
      const move = spring(duration || 250);
      // Over a Modal an iPhone may take the keyboard away in one frame, and the box with it.
      const jumps = process.env.EXPO_OS === 'ios' && !duration;
      const go = () =>
        findButton((x, y) => {
          buttonX.set(jumps ? x : withSpring(x, move));
          buttonY.set(jumps ? y : withSpring(y, move));
        });
      // Measured once the screen is laid out without the keyboard, which is its place at the end of the move, not on the way.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(go);
      });
    };
    // Android has only the second. On an iPhone it corrects the first, if the box took longer to settle.
    const going = Keyboard.addListener('keyboardWillHide', follow);
    const gone = Keyboard.addListener('keyboardDidHide', follow);
    return () => {
      cancelAnimationFrame(frame);
      going.remove();
      gone.remove();
    };
  }, [mounted, findButton, buttonX, buttonY]);

  // Run the picked option only after the Modal has fully dismissed (prevents iOS UIKit
  // presentation collisions with ImagePicker, DocumentPicker, and Expo Router sheets).
  const flushPending = useCallback(() => {
    const fn = pendingAction.current;
    pendingAction.current = null;
    fn?.();
  }, []);

  const finishClose = useCallback(() => {
    setMounted(false);
    // An iPhone tells when the Modal is gone (`onDismiss`).
    if (process.env.EXPO_OS !== 'ios') requestAnimationFrame(flushPending);
  }, [flushPending]);

  useAnimatedReaction(
    () => leaving.get() && progress.get() <= SHUT,
    (shut, was) => {
      if (shut && !was) scheduleOnRN(finishClose);
    },
  );

  const shut = (move: typeof SPRING_OUT | typeof SPRING_CHOSEN) => {
    if (leaving.get()) return;
    setClosing(move);
    leaving.set(true);
    blur.set(withTiming(1, BLUR_IN));
    progress.set(withSpring(0, move));
    plusOut.set(withDelay(reduced ? 0 : PLUS_LEAD, withSpring(0, move)));
  };
  const dismiss = () => shut(SPRING_OUT);

  const selectItem = (item: AttachmentMenuItem) => {
    if (item.disabled || leaving.get()) return;
    if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    pendingAction.current = item.onPress;
    shut(SPRING_CHOSEN);
  };

  // Safety fallback if the component unmounts before onDismiss fires.
  useEffect(() => () => {
    pendingAction.current = null;
  }, []);

  const rect = useDerivedValue(() => {
    const p = progress.get();
    const x = buttonX.get();
    const y = buttonY.get();
    // Open, its icons start where the button did, or as near as the edge of the screen lets them.
    const openX = Math.max(GUTTER, Math.min(x - ICON_INSET, screenW - MENU_WIDTH - GUTTER));
    const middle = y + BUTTON_SIZE / 2 + CENTER_OFFSET;
    const openY = Math.max(minTop, Math.min(middle - menuHeight / 2, maxTop));
    const h = mix(p, BUTTON_SIZE, menuHeight);
    return {
      x: mix(p, x, openX),
      y: mix(p, y, openY),
      w: mix(p, BUTTON_SIZE, MENU_WIDTH),
      h,
      r: Math.min(mix(p, BUTTON_SIZE / 2, menuRadius), h / 2),
    };
  });

  // Liquid Glass comes and goes by itself, and is not drawn inside a view that fades.
  const fades = !(glass && MENU_LIQUID_GLASS);
  const panelStyle = useAnimatedStyle(() => {
    const { x, y, w, h, r } = rect.get();
    return {
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: r,
      opacity: fades ? interpolate(progress.get(), [0, 0.15], [0, 1], Extrapolation.CLAMP) : 1,
    };
  });

  /** Inside the hairline, where there is one. */
  const line = glass ? 0 : StyleSheet.hairlineWidth;
  const shapeStyle = useAnimatedStyle(() => ({
    borderRadius: Math.max(0, rect.get().r - line),
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.12, 0.6], [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: rect.get().w / MENU_WIDTH }],
  }));

  const blurStyle = useAnimatedStyle(() => ({
    opacity: blur.get() * 0.85 * interpolate(progress.get(), [0.12, 0.6], [0, 1], Extrapolation.CLAMP),
  }));

  const plusStyle = useAnimatedStyle(() => ({
    opacity: interpolate(plusOut.get(), [0, 0.75], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateX: plusOut.get() * PLUS_SLIDE }],
  }));

  return (
    <>
      <View ref={triggerRef} collapsable={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled, expanded: mounted }}
          disabled={disabled}
          // Pressed again before the menu covers it, it goes back.
          onPress={mounted ? dismiss : openMenu}
          hitSlop={4}
          style={({ pressed }) => ({
            width: BUTTON_SIZE,
            height: BUTTON_SIZE,
            borderRadius: BUTTON_SIZE / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? c.tint : 'transparent',
            opacity: disabled ? 0.35 : 1,
          })}
        >
          {({ pressed }) => (
            <Animated.View style={plusStyle}>
              <Icon name="plus" size={20} color={pressed ? c.ink : c.inkSoft} />
            </Animated.View>
          )}
        </Pressable>
      </View>

      <Modal
        visible={mounted}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="none"
        onShow={grow}
        onRequestClose={dismiss}
        onDismiss={flushPending}
      >
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none" onLayout={(e) => setStage(e.nativeEvent.layout)}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar opções de anexo"
            onPress={dismiss}
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, fades && !shown && { opacity: 0 }]}>
            <Animated.View
              pointerEvents={closing ? 'none' : 'box-none'}
              style={[
                styles.panel,
                !glass && {
                  backgroundColor: c.surface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: c.line,
                  boxShadow: c.shadow,
                },
                panelStyle,
              ]}
            >
              {glass && <MenuMaterial shown={shown && !closing} duration={closing ? closing.duration / 1000 : GLASS_IN} style={shapeStyle} />}
              <Animated.View pointerEvents="box-none" style={[styles.clip, shapeStyle]}>
                <Animated.View style={[styles.content, { width: MENU_WIDTH, height: menuHeight }, contentStyle]}>
                  <ScrollView
                    scrollEnabled={contentHeight > menuHeight}
                    showsVerticalScrollIndicator={false}
                    contentInsetAdjustmentBehavior="never"
                    contentContainerStyle={{ paddingVertical: MENU_PAD_Y }}
                  >
                    {items.map((item) => (
                      <Pressable
                        key={item.key}
                        accessibilityRole="button"
                        accessibilityLabel={item.label}
                        accessibilityState={{ disabled: item.disabled }}
                        disabled={item.disabled}
                        onPress={() => selectItem(item)}
                        style={({ pressed }) => [
                          styles.row,
                          {
                            // A filled row would hide the glass: there it gives under the finger, as the header's buttons do.
                            backgroundColor: pressed && !glass ? c.tint : 'transparent',
                            opacity: item.disabled ? 0.4 : 1,
                            transform: [{ scale: pressed && glass ? 0.97 : 1 }],
                          },
                        ]}
                      >
                        <View style={styles.iconWell}>
                          <Icon name={item.icon} size={ICON_SIZE} color={c.ink} />
                        </View>
                        <Txt numberOfLines={1} style={{ flex: 1, fontFamily: font.regular, fontSize: size.menu ?? LABEL_SIZE, lineHeight: undefined, letterSpacing: -0.2, color: c.ink }}>
                          {item.label}
                        </Txt>
                      </Pressable>
                    ))}
                  </ScrollView>
                </Animated.View>
                {glass && (
                  <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, blurStyle]}>
                    <BlurView intensity={20} tint={scheme} style={StyleSheet.absoluteFill} />
                  </Animated.View>
                )}
              </Animated.View>
            </Animated.View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    borderCurve: 'continuous',
  },
  clip: {
    flex: 1,
    overflow: 'hidden',
    borderCurve: 'continuous',
  },
  content: {
    position: 'absolute',
    left: 0,
    top: 0,
    transformOrigin: 'top left',
  },
  row: {
    height: ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ICON_INSET,
    gap: LABEL_GAP,
  },
  iconWell: {
    width: ICON_WELL,
    height: ICON_WELL,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
