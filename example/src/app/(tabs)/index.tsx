import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass, Icon, Segmented, SegmentedList, Txt, useColors, type ListPart } from '@eduardoregisorrico/mobile-ui';
import { MessageRow, useMessages, type Message } from '../../demos/pieces';

export default function Inbox() {
  const c = useColors();
  const { top } = useSafeAreaInsets();
  const [view, setView] = useState(0);
  const { messages, remove } = useMessages(5);
  const part: ListPart<Message> = {
    data: view === 0 ? messages : messages.slice(3),
    keyExtractor: (message) => message.id,
    renderItem: (message) => <MessageRow message={message} onArchive={() => remove(message.id)} onDelete={() => remove(message.id)} />,
    separatorInset: 72,
    controls: null,
    empty: undefined,
    refresh: async () => {},
  };
  return (
    <SegmentedList
      part={part}
      header={
        <View style={{ paddingTop: top + 12, paddingHorizontal: 16, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt variant="display" accessibilityRole="header">Inbox</Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="Open the chat" onPress={() => router.push('/chat')}>
              <Glass radius={22} tint={c.brand} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="plus" color={c.brandContrast} />
              </Glass>
            </Pressable>
          </View>
          <Segmented values={['New', 'Archived']} index={view} onChange={setView} />
        </View>
      }
    />
  );
}
