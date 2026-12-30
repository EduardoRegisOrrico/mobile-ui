import { useState } from 'react';
import { View } from 'react-native';
import { createSheet, useTheme } from '@eduardoregisorrico/mobile-ui';
import { Guide } from '../assistant';
import { MESSAGES, MessageRow } from './pieces';

/** A page with the guide over it, in a frame as high as a small phone. */
export function AssistantDemo() {
  const { colors: c } = useTheme();
  const [sheet] = useState(() => {
    const own = createSheet();
    own.show('half');
    return own;
  });
  const nothing = () => {};
  return (
    <View style={{ height: 600, overflow: 'hidden', backgroundColor: c.canvas }}>
      {MESSAGES.map((message) => (
        <MessageRow key={message.id} message={message} onArchive={nothing} onDelete={nothing} />
      ))}
      <Guide sheet={sheet} button="alone" enabled page="demo" />
    </View>
  );
}
