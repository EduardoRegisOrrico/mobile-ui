import { useState, type ReactElement, type ReactNode } from 'react';
import { RefreshControl, View } from 'react-native';
import Animated, { type ScrollHandlerProcessed } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarSpace } from './floating';
import { useColors } from './theme';

/** One view of a `SegmentedList`: what it draws while that view is chosen. */
export type ListPart<T> = {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  /** Where the hairline between rows starts: the rows' text column. */
  separatorInset: number;
  /** Under the screen's header: the view's filters, its error and its count. */
  controls: ReactNode;
  /** In place of the rows: a skeleton while they load, else what is missing. */
  empty: ReactElement | undefined;
  refresh: () => Promise<unknown>;
};

/**
 * The list of a tab whose views switch with a `Segmented` in its scrolling header (say,
 * Chats | Tasks). One list for every view, so the header and its control stay mounted while
 * the rows change under them, and Apple's control slides and settles as it does alone. A list
 * per view mounted a new control mid-slide and cut the animation short. Render
 * it in the same place for each view, without a key, so React keeps the one instance.
 */
export function SegmentedList<T>({ part, header, onScroll }: { part: ListPart<T>; header: ReactNode; onScroll?: ScrollHandlerProcessed<Record<string, unknown>> }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const [refreshing, setRefreshing] = useState(false);

  return (
    <Animated.FlatList
      data={part.data}
      keyExtractor={part.keyExtractor}
      renderItem={({ item }) => part.renderItem(item)}
      onScroll={onScroll}
      scrollEventThrottle={16}
      // The search field sits in the scrolling header: a tap on a row works with the keyboard up, a drag hides it.
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={{ backgroundColor: c.canvas }}
      // The tab bar floats over the list's end: its last row scrolls clear of it.
      contentContainerStyle={{ paddingBottom: tabBarSpace + 16 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          progressViewOffset={insets.top + 56}
          onRefresh={async () => {
            setRefreshing(true);
            await part.refresh();
            setRefreshing(false);
          }}
        />
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.line, marginLeft: part.separatorInset }} />}
      ListHeaderComponent={
        <View style={{ gap: 12, paddingBottom: 8 }}>
          {header}
          {part.controls}
        </View>
      }
      ListEmptyComponent={part.empty}
    />
  );
}
