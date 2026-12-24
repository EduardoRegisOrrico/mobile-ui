import { Image, type ImageSource } from 'expo-image';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Modal, Pressable, StatusBar, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { project, soft, spring } from './physics';
import { Spinner } from './spinner';
import { Txt } from './text';
import { Icon, useTheme } from './theme';

type Thumb = ComponentRef<typeof View>;
type Box = { x: number; y: number; width: number; height: number };

const MAX_ZOOM = 4;
const TAP_ZOOM = 2.5;
const MOVE_MS = 420;
/** Dragged (or thrown) this far, letting go sends it back. */
const DISMISS = 110;
/** A photo that isn't here yet after this long shows the spinner. */
const PATIENCE_MS = 250;

/**
 * A photo's thumbnail (in a conversation, in a list). A tap opens the photo out of it, and it
 * stays empty until the photo is back: the photo is in one place at a time. `children` is the picture as the screen
 * draws it, `corner` its radius, `source` the whole photo.
 */
export function PhotoButton({ source, label, accessibilityLabel, corner, hitSlop, style, children }: { source: ImageSource; label: string; accessibilityLabel: string; corner: number; hitSlop?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const thumb = useRef<Thumb>(null);
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false);
  return (
    <>
      <Pressable
        ref={thumb}
        accessibilityRole="imagebutton"
        accessibilityLabel={accessibilityLabel}
        hitSlop={hitSlop}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [style, { opacity: away ? 0 : pressed ? 0.85 : 1 }]}
      >
        {children}
      </Pressable>
      {open && (
        <OpenPhoto
          source={source}
          label={label}
          thumb={thumb}
          corner={corner}
          onAway={setAway}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

/** The same photo full screen where there is no thumbnail to open from (a row that only names the file): it rises in place. */
export function PhotoViewer({ source, label, onClose }: { source: ImageSource | null; label: string; onClose: () => void }) {
  // Mounted only while open, so every photo starts unzoomed.
  return source ? <OpenPhoto source={source} label={label} corner={0} onClose={onClose} /> : null;
}

/**
 * Full screen on black, in every theme. It grows out of its thumbnail, zooms with two fingers or a double tap right
 * where they are, and goes back to its place: dragged away, with the × or with the system back. Kept in memory only,
 * like every image in the apps: nothing is saved to the phone.
 */
function OpenPhoto({ source, label, thumb, corner, onAway, onClose }: { source: ImageSource; label: string; thumb?: RefObject<Thumb | null>; corner: number; onAway?: (away: boolean) => void; onClose: () => void }) {
  const { onDark, photo } = useTheme();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const window = useWindowDimensions();
  // The modal's own size: on Android the window's leaves out the system bars it draws under.
  const [stage, setStage] = useState<{ width: number; height: number }>(window);
  const W = stage.width;
  const H = stage.height;

  /** Width over height, once the photo is here. */
  const [ratio, setRatio] = useState<number | null>(null);
  const [measured, setMeasured] = useState(!thumb);
  const [note, setNote] = useState<'waiting' | 'failed' | null>(null);
  const ready = ratio !== null && measured;
  /** The phone's clock is light only while the black is up. Asked for once the modal shows: before, iOS ignores it. */
  const [lightClock, setLightClock] = useState(false);

  const w = Math.min(W, H * (ratio ?? 1));
  const h = w / (ratio ?? 1);
  const full: Box = { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h };

  /** Its place in the thread; none, or one scrolled out of the window, and it rises in place. */
  const home = useSharedValue<Box | null>(null);
  const open = useSharedValue(0);
  const dim = useSharedValue(0);
  const leaving = useSharedValue(false);
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const start = useSharedValue({ zoom: 1, x: 0, y: 0, dragX: 0, dragY: 0 });

  const height = useRef(window.height);
  const measure = useCallback(() => {
    // Not `measureInWindow`: on Android that one may leave out the status bar, which the modal draws under.
    thumb?.current?.measure((_x, _y, width, tall, left, top) => {
      const seen = width > 0 && tall > 0 && top < height.current && top + tall > 0;
      home.set(seen ? { x: left, y: top, width, height: tall } : null);
      setMeasured(true);
    });
  }, [thumb, home]);
  useEffect(measure, [measure]);

  useEffect(() => {
    dim.set(withTiming(1, { duration: still ? 150 : 260 }));
    const wait = setTimeout(() => setNote((n) => n ?? 'waiting'), PATIENCE_MS);
    return () => clearTimeout(wait);
  }, [dim, still]);

  useEffect(() => {
    if (!ready) return;
    open.set(still ? withTiming(1, { duration: 150 }) : withSpring(1, spring(MOVE_MS)));
    if (!still) onAway?.(true);
  }, [ready, still, open, onAway]);

  /** Its thumbnail is back under it before the modal goes: on Android the page repaints after the modal is gone. */
  const landed = () => {
    if (!onAway) return onClose();
    onAway(false);
    requestAnimationFrame(() => requestAnimationFrame(onClose));
  };

  const close = (vx = 0, vy = 0) => {
    'worklet';
    if (leaving.get()) return;
    leaving.set(true);
    // The thread may have moved under it (a new message): it goes to where its place is now.
    scheduleOnRN(measure);
    scheduleOnRN(setLightClock, false);
    zoom.set(withSpring(1, spring(MOVE_MS)));
    x.set(withSpring(0, spring(MOVE_MS)));
    y.set(withSpring(0, spring(MOVE_MS)));
    dragX.set(withSpring(0, spring(MOVE_MS, vx)));
    dragY.set(withSpring(0, spring(MOVE_MS, vy)));
    dim.set(withTiming(0, { duration: still ? 120 : 300 }));
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(landed);
    };
    // Nothing arrived to send back: only the black goes.
    if (open.get() === 0) open.set(withTiming(0, { duration: 160 }, done));
    else open.set(still ? withTiming(0, { duration: 120 }, done) : withSpring(0, { ...spring(MOVE_MS), overshootClamping: true }, done));
  };

  /** How far the photo may go to each side at a zoom before its edge comes in. */
  const reach = (z: number) => {
    'worklet';
    return { x: Math.max(0, (w * z - W) / 2), y: Math.max(0, (h * z - H) / 2) };
  };
  const settle = (z: number, toX: number, toY: number, vx = 0, vy = 0) => {
    'worklet';
    const r = reach(z);
    zoom.set(withSpring(z, spring(360)));
    x.set(withSpring(Math.min(r.x, Math.max(-r.x, toX)), spring(MOVE_MS, vx)));
    y.set(withSpring(Math.min(r.y, Math.max(-r.y, toY)), spring(MOVE_MS, vy)));
  };
  const hold = () => {
    'worklet';
    start.set({ zoom: zoom.get(), x: x.get(), y: y.get(), dragX: dragX.get(), dragY: dragY.get() });
  };

  const pinch = Gesture.Pinch()
    .onStart(hold)
    .onUpdate((e) => {
      if (leaving.get()) return;
      const s = start.get();
      const z = soft(s.zoom * e.scale, 1, MAX_ZOOM, 1.5);
      // The point between the fingers stays between the fingers.
      const fx = e.focalX - W / 2;
      const fy = e.focalY - H / 2;
      zoom.set(z);
      x.set(fx - ((fx - s.x) * z) / s.zoom);
      y.set(fy - ((fy - s.y) * z) / s.zoom);
    })
    .onEnd(() => {
      if (leaving.get()) return;
      const z = Math.min(MAX_ZOOM, Math.max(1, zoom.get()));
      settle(z, z === 1 ? 0 : x.get(), z === 1 ? 0 : y.get());
    });

  const pan = Gesture.Pan()
    .maxPointers(1)
    .onStart(hold)
    .onUpdate((e) => {
      if (leaving.get()) return;
      const s = start.get();
      if (s.zoom > 1.01) {
        const r = reach(s.zoom);
        x.set(soft(s.x + e.translationX, -r.x, r.x, W));
        y.set(soft(s.y + e.translationY, -r.y, r.y, H));
        return;
      }
      dragX.set(s.dragX + e.translationX);
      dragY.set(s.dragY + e.translationY);
    })
    .onEnd((e) => {
      if (leaving.get()) return;
      const s = start.get();
      if (s.zoom > 1.01) return settle(s.zoom, x.get() + project(e.velocityX), y.get() + project(e.velocityY), e.velocityX, e.velocityY);
      if (Math.abs(dragY.get() + project(e.velocityY)) > DISMISS) return close(e.velocityX, e.velocityY);
      dragX.set(withSpring(0, spring(MOVE_MS, e.velocityX)));
      dragY.set(withSpring(0, spring(MOVE_MS, e.velocityY)));
    });

  const double = Gesture.Tap()
    .numberOfTaps(2)
    // A finger that moves is dragging: without this the drag waits for the second tap that never comes.
    .maxDistance(10)
    .onEnd((e) => {
      if (leaving.get()) return;
      if (zoom.get() > 1.01) return settle(1, 0, 0);
      settle(TAP_ZOOM, (W / 2 - e.x) * (TAP_ZOOM - 1), (H / 2 - e.y) * (TAP_ZOOM - 1));
    });

  const frame = useAnimatedStyle(() => {
    const place = still ? null : home.get();
    const from = place ?? full;
    const p = place ? open.get() : 1;
    const at = (a: number, b: number) => a + (b - a) * p;
    const away = Math.min(1, Math.abs(dragY.get()) / H);
    const rise = place || still ? 1 : interpolate(open.get(), [0, 1], [0.94, 1]);
    return {
      left: at(from.x, full.x),
      top: at(from.y, full.y),
      width: at(from.width, full.width),
      height: at(from.height, full.height),
      borderRadius: place ? at(corner, Math.min(1, away * 6) * corner) : 0,
      opacity: ready ? (place ? 1 : Math.min(1, Math.max(0, open.get()))) : 0,
      transform: [{ translateX: x.get() + dragX.get() }, { translateY: y.get() + dragY.get() }, { scale: zoom.get() * rise * (1 - away * 0.35) }],
    };
  });
  const dark = useAnimatedStyle(() => ({ opacity: dim.get() * interpolate(Math.abs(dragY.get()), [0, H * 0.4], [1, 0.25], 'clamp') }));
  const chrome = useAnimatedStyle(() => ({ opacity: dim.get() * interpolate(Math.abs(dragY.get()), [0, 60], [1, 0], 'clamp') }));

  return (
    <Modal visible transparent animationType="none" presentationStyle="overFullScreen" statusBarTranslucent navigationBarTranslucent onShow={() => setLightClock(true)} onRequestClose={() => close()}>
      {lightClock && <StatusBar barStyle="light-content" animated />}
      <GestureHandlerRootView style={{ flex: 1 }} onLayout={(e) => setStage(e.nativeEvent.layout)} onAccessibilityEscape={() => close()}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: photo.stage }, dark]} />
        <GestureDetector gesture={Gesture.Simultaneous(pinch, Gesture.Exclusive(double, pan))}>
          <Animated.View style={StyleSheet.absoluteFill}>
            <Animated.View style={[{ position: 'absolute', overflow: 'hidden', borderCurve: 'continuous', backgroundColor: photo.paper }, frame]}>
              <Image
                source={source}
                style={{ flex: 1 }}
                contentFit="cover"
                cachePolicy="memory"
                // Whole, not at the thumbnail's size: it is about to be zoomed into.
                allowDownscaling={false}
                accessibilityLabel={label}
                onLoad={(e) => {
                  setRatio(e.source.width / e.source.height || 1);
                  setNote(null);
                }}
                onError={() => setNote('failed')}
              />
            </Animated.View>
          </Animated.View>
        </GestureDetector>
        {!ready && note && (
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, chrome]}>
            {note === 'waiting' ? <Spinner size="large" color={onDark} accessibilityLabel="Abrindo a foto" /> : <Txt accessibilityRole="alert" style={{ color: onDark }}>Não foi possível abrir a foto.</Txt>}
          </Animated.View>
        )}
        <Animated.View style={[{ position: 'absolute', top: insets.top + 8, right: 12 }, chrome]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar a foto"
            onPress={() => close()}
            hitSlop={8}
            style={({ pressed }) => ({ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
          >
            {/* Its own dark circle: zoomed in, the photo under it may be white paper. */}
            <View style={[StyleSheet.absoluteFill, { borderRadius: 20, backgroundColor: photo.stage, opacity: 0.5 }]} />
            <Icon name="close" size={22} color={onDark} />
          </Pressable>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
