import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

// The attachment menu that grows out of the chat box's `+` button, in the
// app's floating material: `surface`, a 1px `line` hairline, `shadow`, `radius.card`, like the tab bar.

export type AttachmentMenuItem = {
  key: string;
  icon: IconName;
  label: string;
  disabled?: boolean;
  onPress: () => void;
};

const BUTTON_SIZE = 34;
const MENU_WIDTH = 228;
const ITEM_HEIGHT = 52;
const MENU_PAD_Y = 8;
const GUTTER = 16;
const GAP_ABOVE_BUTTON = 52;

const SPRING_IN = { duration: 360, dampingRatio: 0.82 } as const;
const SPRING_OUT = { duration: 260, dampingRatio: 1 } as const;

function mix(t: number, a: number, b: number) {
  'worklet';
  return a + (b - a) * t;
}

type Anchor = { x: number; y: number; w: number; h: number };

export function AttachMenuButton({
  items,
  disabled = false,
  label = 'Anexar',
}: {
  items: AttachmentMenuItem[];
  disabled?: boolean;
  label?: string;
}) {
  const { colors: c, font, radius, size } = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { width: screenW, height: screenH } = useWindowDimensions();

  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const pendingAction = useRef<(() => void) | null>(null);

  const [mounted, setMounted] = useState(false);
  const [anchor, setAnchor] = useState<Anchor>({ x: GUTTER, y: screenH - 120, w: BUTTON_SIZE, h: BUTTON_SIZE });

  const progress = useSharedValue(0);
  const menuHeight = items.length * ITEM_HEIGHT + MENU_PAD_Y * 2;
  const bottomClearance = Math.max(insets.bottom, GUTTER);

  // Target menu rect: sits cleanly above the composer box, aligned with its left edge.
  const targetX = Math.max(12, Math.min(anchor.x - 6, screenW - MENU_WIDTH - GUTTER));
  const preferredTop = anchor.y - menuHeight - GAP_ABOVE_BUTTON;
  const minTop = insets.top + GUTTER;
  const maxTop = screenH - menuHeight - bottomClearance;
  const targetY = Math.max(minTop, Math.min(preferredTop, maxTop));

  const startX = anchor.x + (anchor.w - BUTTON_SIZE) / 2;
  const startY = anchor.y + (anchor.h - BUTTON_SIZE) / 2;

  const finishClose = useCallback(() => {
    setMounted(false);
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const openAt = (rect: Anchor) => {
      setAnchor(rect);
      setMounted(true);
      progress.set(reduced ? 1 : withSpring(1, SPRING_IN));
    };
    if (triggerRef.current) {
      triggerRef.current.measureInWindow((x, y, w, h) => {
        if (w > 0 && h > 0) openAt({ x, y, w, h });
        else openAt({ x: GUTTER, y: screenH - 120, w: BUTTON_SIZE, h: BUTTON_SIZE });
      });
    } else {
      openAt({ x: GUTTER, y: screenH - 120, w: BUTTON_SIZE, h: BUTTON_SIZE });
    }
  }, [disabled, progress, reduced, screenH]);

  const dismiss = useCallback(() => {
    if (reduced) {
      progress.set(0);
      setMounted(false);
      return;
    }
    progress.set(
      withSpring(0, SPRING_OUT, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(finishClose);
      }),
    );
  }, [finishClose, progress, reduced]);

  // Run the picked option only after the Modal has fully dismissed (prevents iOS UIKit
  // presentation collisions with ImagePicker, DocumentPicker, and Expo Router sheets).
  const flushPending = useCallback(() => {
    const fn = pendingAction.current;
    pendingAction.current = null;
    fn?.();
  }, []);

  const selectItem = useCallback(
    (item: AttachmentMenuItem) => {
      if (item.disabled) return;
      if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      pendingAction.current = item.onPress;
      progress.set(0);
      setMounted(false);
      if (process.env.EXPO_OS !== 'ios') {
        requestAnimationFrame(flushPending);
      }
    },
    [flushPending, progress],
  );

  // Safety fallback if the component unmounts before onDismiss fires.
  useEffect(() => () => {
    pendingAction.current = null;
  }, []);

  const rect = useDerivedValue(() => {
    const p = progress.get();
    return {
      x: mix(p, startX, targetX),
      y: mix(p, startY, targetY),
      w: mix(p, BUTTON_SIZE, MENU_WIDTH),
      h: mix(p, BUTTON_SIZE, menuHeight),
      r: mix(p, BUTTON_SIZE / 2, radius.card),
    };
  }, [startX, startY, targetX, targetY, menuHeight, radius.card]);

  const panelStyle = useAnimatedStyle(() => {
    const { x, y, w, h, r } = rect.get();
    return {
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: r,
      opacity: interpolate(progress.get(), [0, 0.25], [0, 1], Extrapolation.CLAMP),
    };
  });

  const shapeStyle = useAnimatedStyle(() => ({
    borderRadius: Math.max(0, rect.get().r - 1),
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.22, 0.72], [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: rect.get().w / MENU_WIDTH }],
  }));

  const triggerIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.55], [1, 0], Extrapolation.CLAMP),
    transform: [{ rotate: `${interpolate(progress.get(), [0, 1], [0, 45])}deg` }],
  }));

  return (
    <>
      <View ref={triggerRef} collapsable={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled, expanded: mounted }}
          disabled={disabled}
          onPress={openMenu}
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
            <Animated.View style={triggerIconStyle}>
              <Icon name="plus" size={20} color={pressed ? c.ink : c.inkSoft} />
            </Animated.View>
          )}
        </Pressable>
      </View>

      <Modal
        visible={mounted}
        transparent
        statusBarTranslucent
        animationType="none"
        onRequestClose={dismiss}
        onDismiss={flushPending}
      >
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar opções de anexo"
            onPress={dismiss}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            style={[
              styles.panel,
              {
                backgroundColor: c.surface,
                borderColor: c.line,
                boxShadow: c.shadow,
              },
              panelStyle,
            ]}
          >
            <Animated.View style={[styles.clip, shapeStyle]}>
              <Animated.View style={[styles.content, { width: MENU_WIDTH, height: menuHeight }, contentStyle]}>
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
                        backgroundColor: pressed ? c.tint : 'transparent',
                        opacity: item.disabled ? 0.4 : 1,
                      },
                    ]}
                  >
                    <View style={styles.iconWell}>
                      <Icon name={item.icon} size={22} color={c.ink} />
                    </View>
                    <Txt style={{ fontFamily: font.regular, fontSize: size.body, color: c.ink }}>
                      {item.label}
                    </Txt>
                  </Pressable>
                ))}
              </Animated.View>
            </Animated.View>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    borderWidth: 1,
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
    paddingVertical: MENU_PAD_Y,
    transformOrigin: 'top left',
  },
  row: {
    height: ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 14,
  },
  iconWell: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
