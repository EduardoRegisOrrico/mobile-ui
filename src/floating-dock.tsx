import { useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';

/**
 * Where a chat screen's composer floats: pinned to
 * the bottom of the area it is placed in, over the messages, which scroll under it. Nothing
 * paints behind it, so what it holds draws its own surface (the composer box, a notice).
 * `useDock` measures it so the list can pad its end by the room it takes.
 */
export function FloatingDock({ bottom, side, onHeight, children }: { bottom: number; side: number; onHeight: (height: number) => void; children: ReactNode }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  // When the screen swaps what the dock holds (a placeholder for the composer, the composer for
  // a notice), read its height in the same commit: the new architecture lays out synchronously,
  // so the list pads by the right amount in the first frame instead of jumping a frame later.
  // onLayout still follows what changes inside (a reply growing to several lines).
  useLayoutEffect(() => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) onHeight(Math.ceil(rect.height));
  });
  return (
    <View ref={ref} onLayout={(e) => onHeight(Math.ceil(e.nativeEvent.layout.height))} style={{ position: 'absolute', left: side, right: side, bottom, gap: 6 }}>
      {children}
    </View>
  );
}

/** The dock's measured height, and what the list under it leaves free at its end: the dock, its offset and a gap. */
export function useDock(bottom: number, gap: number) {
  const [height, setHeight] = useState(0);
  return { onHeight: setHeight, listEnd: bottom + height + gap };
}
