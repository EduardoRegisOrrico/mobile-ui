import { useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListGroup, ListRow, Txt, useLook, useLookPreviewAllowed, useSetLook, useTabBarSpace } from '@eduardoregisorrico/mobile-ui';
import { LOOK_NAMES, useLookChoice } from '../../looks';

export default function Settings() {
  const { top } = useSafeAreaInsets();
  const end = useTabBarSpace();
  const { name, choose } = useLookChoice();
  const phone = useLook();
  const setPhone = useSetLook();
  const mayPreview = useLookPreviewAllowed();
  const [messages, setMessages] = useState(true);
  const [summary, setSummary] = useState(false);
  return (
    <ScrollView contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: end + 16, gap: 24 }}>
      <Txt variant="display" accessibilityRole="header">Settings</Txt>
      <ListGroup title="Notifications" footer="Quiet hours silence everything but calls.">
        <ListRow icon="bell" label="New messages" value={messages} onValueChange={setMessages} />
        <ListRow icon="inbox" label="Daily summary" value={summary} onValueChange={setSummary} />
        <ListRow icon="clock" label="Quiet hours" detail="22:00 to 7:00" onPress={() => {}} chevron />
      </ListGroup>
      <ListGroup title="Theme">
        {LOOK_NAMES.map((look) => (
          <ListRow key={look} label={look[0].toUpperCase() + look.slice(1)} checked={look === name} onPress={() => choose(look)} />
        ))}
      </ListGroup>
      {mayPreview && (
        <ListGroup>
          <ListRow label="Draw the Android look" value={phone === 'android'} onValueChange={(on) => setPhone(on ? 'android' : 'ios')} />
        </ListGroup>
      )}
    </ScrollView>
  );
}
