import * as Haptics from 'expo-haptics';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { project, rubber, spring } from './physics';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

export type SwipeAction = {
  icon: IconName;
  label: string;
  /** The action's colour and what is written on it, from the app's own theme. */
  fill: string;
  ink: string;
  /** `false`: it didn't happen, or it was undone, and a row swiped away comes back. */
  onPress: () => void | Promise<boolean | void>;
};

/** One action's width with the row open, and the space around them. */
const STEP = 76;
const GAP = 8;
const EDGE = 16;
const MOVE_MS = 360;
/** Swiped past this much of its width, letting go does the last action. */
const LONG = 0.55;

/** One row shows its actions at a time, as in the phone's own lists. */
let shutOther: (() => void) | null = null;

const tick = () => {
  if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

/**
 * A list row with its actions behind it, on the right: a short swipe shows them, a long one does the last, which must
 * be one that takes the row off the list (a deletion only if it can be undone). The same actions have to be reachable without the gesture (the row's own
 * buttons once open, `accessibilityActions` on what VoiceOver reads): a swipe is a shortcut, never the only way.
 */
export function SwipeRow({ actions, enabled = true, children }: { actions: SwipeAction[]; enabled?: boolean; children: ReactNode }) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  const [shown, setShown] = useState(false);
  const x = useSharedValue(0);
  const from = useSharedValue(0);
  const width = useSharedValue(1);
  /** 0: letting go shows the actions. 1: letting go does the last one. */
  const armed = useSharedValue(0);
  const room = STEP * actions.length + EDGE - GAP;

  const go = (to: number, velocity = 0) => {
    'worklet';
    x.set(still ? withTiming(to, { duration: 1 }) : withSpring(to, spring(MOVE_MS, velocity)));
  };
  const shut = () => {
    setShown(false);
    go(0);
  };
  const rest = (on: boolean) => setShown(on);
  const doLast = async () => {
    setShown(false);
    if ((await actions[actions.length - 1].onPress()) === false) go(0);
  };

  useEffect(() => {
    if (!shown) return;
    const mine = () => {
      setShown(false);
      x.set(still ? withTiming(0, { duration: 1 }) : withSpring(0, spring(MOVE_MS)));
    };
    if (!enabled) return mine();
    shutOther?.();
    shutOther = mine;
    return () => {
      if (shutOther === mine) shutOther = null;
    };
  }, [shown, enabled, still, x]);

  useAnimatedReaction(
    () => -x.get() > width.get() * LONG,
    (now, before) => {
      if (before === null || now === before) return;
      armed.set(withSpring(now ? 1 : 0, spring(260)));
      if (now) scheduleOnRN(tick);
    },
  );

  const pan = Gesture.Pan()
    .enabled(enabled && actions.length > 0)
    // Sideways only: up and down stays with the list.
    .activeOffsetX([-10, 10])
    .failOffsetY([-8, 8])
    .onStart(() => from.set(x.get()))
    .onUpdate((e) => {
      const next = from.get() + e.translationX;
      x.set(next > 0 ? rubber(next, width.get()) : next);
    })
    .onEnd((e) => {
      if (-x.get() > width.get() * LONG) {
        go(-width.get(), e.velocityX);
        scheduleOnRN(doLast);
        return;
      }
      const show = -(x.get() + project(e.velocityX, 0.995)) > room / 2;
      go(show ? -room : 0, e.velocityX);
      scheduleOnRN(rest, show);
    });

  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const cover = useAnimatedStyle(() => ({ opacity: interpolate(-x.get(), [0, 12], [0, 1], 'clamp') }));
  return (
    <GestureDetector gesture={pan}>
      <View onLayout={(e) => width.set(e.nativeEvent.layout.width)}>
        <View style={StyleSheet.absoluteFill} accessibilityElementsHidden={!shown} importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}>
          {actions.map((action, i) => (
            <Behind key={action.label} action={action} place={actions.length - 1 - i} count={actions.length} x={x} armed={armed} onPress={() => { shut(); void action.onPress(); }} />
          ))}
        </View>
        <Animated.View style={row}>
          {/* Moving, the row covers what the list draws behind it (a line that joins the rows). */}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.canvas }, cover]} />
          {children}
          {/* With the actions out, a tap on the row only puts it back. */}
          {shown && <Pressable accessibilityRole="button" accessibilityLabel="Fechar as opções" onPress={shut} style={StyleSheet.absoluteFill} />}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** `place` counts from the right: 0 is the one a long swipe does, and armed it takes the others' room. */
function Behind({ action, place, count, x, armed, onPress }: { action: SwipeAction; place: number; count: number; x: SharedValue<number>; armed: SharedValue<number>; onPress: () => void }) {
  const { font, size, radius } = useTheme();
  const box = useAnimatedStyle(() => {
    const space = Math.max(0, -x.get() - EDGE);
    // Each gets its share while the row opens; past its place they stretch together.
    const each = space / count;
    const alone = armed.get();
    const w = place === 0 ? each + (space - each) * alone : each * (1 - alone);
    return {
      width: Math.max(0, w - GAP),
      right: EDGE + (place === 0 ? 0 : place * each + (space - place * each) * alone),
      opacity: interpolate(each, [16, 48], [0, 1], 'clamp') * (place === 0 ? 1 : 1 - alone),
    };
  });
  const mark = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(-x.get() / count, [24, STEP], [0.6, 1], 'clamp') * (place === 0 ? 1 + armed.get() * 0.12 : 1) }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top: 6, bottom: 6, borderRadius: radius.input, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: action.fill }, box]}>
      <Pressable accessibilityRole="button" accessibilityLabel={action.label} onPress={onPress} style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
        <Animated.View style={[{ alignItems: 'center', gap: 3, width: STEP }, mark]}>
          <Icon name={action.icon} size={20} color={action.ink} />
          <Txt numberOfLines={1} style={{ fontFamily: font.medium, fontSize: size.micro, lineHeight: 14, color: action.ink }}>
            {action.label}
          </Txt>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
