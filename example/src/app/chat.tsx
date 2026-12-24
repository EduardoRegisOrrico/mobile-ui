import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FLOAT_GAP, FloatingDock, Txt, useDock } from '@eduardoregisorrico/mobile-ui';
import { Bubble, Composer, PhotoThumb } from '../demos/pieces';

export default function Chat() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, FLOAT_GAP);
  const { onHeight, listEnd } = useDock(bottom, 12);
  const [sent, setSent] = useState<string[]>([]);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView keyboardDismissMode="interactive" contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: listEnd, gap: 10 }}>
        <Txt variant="display" accessibilityRole="header" style={{ marginBottom: 8 }}>Ana Prado</Txt>
        <Bubble>We made it to the top before sunset!</Bubble>
        <View style={{ alignSelf: 'flex-start' }}>
          <PhotoThumb width={240} />
        </View>
        <Bubble mine>That view! Which trail is it?</Bubble>
        <Bubble>The long one, past the second river. Want to come on Saturday?</Bubble>
        {sent.map((text, i) => (
          <Bubble key={i} mine>{text}</Bubble>
        ))}
      </ScrollView>
      <FloatingDock bottom={bottom} side={12} onHeight={onHeight}>
        <Composer onSend={(text) => setSent((now) => [...now, text])} />
      </FloatingDock>
    </KeyboardAvoidingView>
  );
}
