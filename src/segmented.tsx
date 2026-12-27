import NativeSegmentedControl from '@react-native-segmented-control/segmented-control';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Pressable, View, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useLook } from './look';
import { useTheme } from './theme';
import { JELLY_LEAD, JELLY_TRAIL } from './jelly';
import { Txt } from './text';

// The package's types are a class written for older React types, which React 19's JSX refuses;
// this is the part of its props the app uses.
type NativeProps = {
  values: string[];
  selectedIndex: number;
  onChange: (event: { nativeEvent: { selectedSegmentIndex: number } }) => void;
  fontStyle?: TextStyle;
  activeFontStyle?: TextStyle;
  /** The chosen segment's fill. */
  tintColor?: string;
  style?: ViewStyle;
};
const SegmentedControl = NativeSegmentedControl as unknown as ComponentType<NativeProps>;

type Props = { values: string[]; index: number; onChange: (index: number) => void };

/**
 * Switching between two or three views of one screen (People | Vehicles, Chats | Tasks).
 * On iPhone it is Apple's segmented control (Liquid Glass included); on Android it is ours, drawn
 * like the tab bar: Android has no such control, and the package's stand-in there is a JS copy of the iPhone's from
 * before iOS 26. The theme's `segmented` colours the chosen view on both: `solid` is `brand` with `brandContrast` text,
 * `tint` leaves Apple's own colours on iPhone and is the `navActive` tint on Android.
 */
export function Segmented({ values, index, onChange }: Props) {
  // `useLook`: an iPhone previewing the Android app draws Android's control.
  const ios = useLook() === 'ios';
  const { colors: c, font, size, segmented } = useTheme();
  const solid = segmented === 'solid';
  if (ios) {
    return (
      <SegmentedControl
        values={values}
        selectedIndex={index}
        onChange={(e) => onChange(e.nativeEvent.selectedSegmentIndex)}
        fontStyle={{ fontFamily: font.regular, fontSize: size.compact }}
        // With a colour, no `fontFamily`: iOS doesn't know the name an app loads its font under, and then drops the whole
        // style, colour included. The label is Apple's bold.
        activeFontStyle={solid ? { fontSize: size.compact, color: c.brandContrast } : { fontFamily: font.medium, fontSize: size.compact }}
        tintColor={solid ? c.brand : undefined}
        style={{ height: 34 }}
      />
    );
  }
  return <TabBarSegmented values={values} index={index} onChange={onChange} />;
}

const HEIGHT = 36;
/** The pill's gap to the track, inside the 1px hairline. */
const INSET = 3;
const PILL = HEIGHT - 2 - 2 * INSET;

/**
 * The tab bar's shell (`surface`, a `line` hairline, `shadow`) with its active pill under the chosen view: `brand` with
 * a `brandContrast` label (`solid`), or `navActive` with a `brand` one. The chosen label is medium, the others `inkSoft`.
 * The pill's edges move with the tab bar's stretch (`jelly.ts`), the leading one toward the tapped
 * view. Radii are half the height, not radius.pill: Android squares a 9999 radius.
 */
function TabBarSegmented({ values, index, onChange }: Props) {
  const { colors: c, font, size, segmented } = useTheme();
  const solid = segmented === 'solid';
  // The track's width inside the hairline, known after the first layout.
  const [inner, setInner] = useState(0);
  const left = useSharedValue(0);
  const right = useSharedValue(0);
  const placed = useRef<number | null>(null);

  useEffect(() => {
    if (!inner || !values.length) return;
    const each = (inner - 2 * INSET) / values.length;
    const l = INSET + index * each;
    const r = l + each;
    const from = placed.current;
    placed.current = index;
    // The first layout, or a new width for the same view: land without moving.
    if (from === null || from === index) {
      left.set(l);
      right.set(r);
    } else if (index > from) {
      right.set(withSpring(r, JELLY_LEAD));
      left.set(withSpring(l, JELLY_TRAIL));
    } else {
      left.set(withSpring(l, JELLY_LEAD));
      right.set(withSpring(r, JELLY_TRAIL));
    }
  }, [inner, index, values.length, left, right]);

  const pill = useAnimatedStyle(() => ({ left: left.get(), width: right.get() - left.get() }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setInner(e.nativeEvent.layout.width - 2)}
      style={{
        height: HEIGHT,
        flexDirection: 'row',
        padding: INSET,
        borderRadius: HEIGHT / 2,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.surface,
        boxShadow: c.shadow,
      }}
    >
      {inner > 0 && <Animated.View style={[{ position: 'absolute', top: INSET, height: PILL, borderRadius: PILL / 2, backgroundColor: solid ? c.brand : c.navActive }, pill]} />}
      {values.map((value, i) => {
        const selected = i === index;
        return (
          <Pressable
            key={i}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={value}
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => i !== index && onChange(i)}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}
          >
            <Txt numberOfLines={1} style={{ fontFamily: selected ? font.medium : font.regular, fontSize: size.compact, color: !selected ? c.inkSoft : solid ? c.brandContrast : c.brand }}>
              {value}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
