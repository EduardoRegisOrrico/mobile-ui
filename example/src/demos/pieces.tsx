import { Image } from 'expo-image';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';
import { AttachMenuButton, ComposerBox, DictationStatus, MicMeter, PhotoButton, SwipeRow, Txt, useTheme } from '@eduardoregisorrico/mobile-ui';

// Pieces the demos and the app's own screens share.

export const HILLS = require('../../assets/hills.jpg');

export type Message = { id: string; from: string; text: string; time: string };

export const MESSAGES: Message[] = [
  { id: 'ana', from: 'Ana Prado', text: 'The photos from the trail are up', time: '9:41' },
  { id: 'theo', from: 'Theo Lima', text: 'Can we move it to Thursday?', time: '9:12' },
  { id: 'iris', from: 'Iris Moura', text: 'Found the keys, they were in the van', time: '8:50' },
  { id: 'joao', from: 'João Reis', text: 'I will bring the tent and the stove', time: 'Yesterday' },
  { id: 'lia', from: 'Lia Campos', text: 'Thanks! See you there', time: 'Yesterday' },
];

export function MessageRow({ message, onArchive, onDelete }: { message: Message; onArchive: () => void; onDelete: () => void }) {
  const { colors: c, danger } = useTheme();
  return (
    <SwipeRow
      actions={[
        { icon: 'archive', label: 'Archive', fill: c.navActive, ink: c.brand, onPress: onArchive },
        { icon: 'trash', label: 'Delete', fill: danger, ink: c.surface, onPress: onDelete },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, height: 72 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.navActive, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="label" style={{ color: c.brand }}>{message.from[0]}</Txt>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="label" numberOfLines={1}>{message.from}</Txt>
          <Txt tone="soft" numberOfLines={1}>{message.text}</Txt>
        </View>
        <Txt variant="caption" tone="muted">{message.time}</Txt>
      </View>
    </SwipeRow>
  );
}

/** Rows that leave when swiped away, and come back once all are gone. */
export function useMessages(count: number) {
  const [messages, setMessages] = useState(() => MESSAGES.slice(0, count));
  const remove = (id: string) =>
    setMessages((now) => {
      const left = now.filter((message) => message.id !== id);
      return left.length ? left : MESSAGES.slice(0, count);
    });
  return { messages, remove };
}

export function Bubble({ mine, children }: { mine?: boolean; children: ReactNode }) {
  const { colors: c, radius } = useTheme();
  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.cardTight, borderCurve: 'continuous', backgroundColor: mine ? c.brand : c.surface }}>
      <Txt variant="body" style={{ color: mine ? c.brandContrast : c.ink }}>{children}</Txt>
    </View>
  );
}

export function PhotoThumb({ width = 220 }: { width?: number }) {
  const { radius } = useTheme();
  const height = width * 0.75;
  return (
    <PhotoButton source={HILLS} label="Hills at dusk" accessibilityLabel="Open the photo of hills at dusk" corner={radius.cardTight} style={{ width, height }}>
      <Image source={HILLS} contentFit="cover" style={{ width, height, borderRadius: radius.cardTight }} />
    </PhotoButton>
  );
}

/** A voice nobody spoke: a reading every 90 ms. */
export function useInventedVoice(on: boolean) {
  const [level, setLevel] = useState({ value: 0 });
  useEffect(() => {
    if (!on) return;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setLevel({ value: Math.max(0, Math.sin(i / 6)) * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7))) });
    }, 90);
    return () => clearInterval(timer);
  }, [on]);
  return level;
}

export function Composer({ placeholder = 'Message', edge, attachments, attachmentVariant, onSend }: { placeholder?: string; edge?: number; attachments?: ReactNode; attachmentVariant?: ComponentProps<typeof ComposerBox>['attachmentVariant']; onSend?: (text: string) => void }) {
  const [text, setText] = useState('');
  const [dictation, setDictation] = useState<'recording' | 'transcribing' | null>(null);
  const level = useInventedVoice(dictation === 'recording');
  const [busy, setBusy] = useState(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  const nothing = () => {};
  const cancel = () => {
    clearTimeout(wait.current);
    setDictation(null);
  };
  const stop = () => {
    if (dictation === 'transcribing') return cancel();
    setDictation('transcribing');
    wait.current = setTimeout(() => {
      setDictation(null);
      setText((now) => `${now} See you at the trailhead`.trim());
    }, 1500);
  };
  const send = () => {
    const sent = text.trim();
    setText('');
    setBusy(true);
    wait.current = setTimeout(() => {
      setBusy(false);
      onSend?.(sent);
    }, 700);
  };
  return (
    <ComposerBox
      value={text}
      onChangeText={setText}
      placeholder={placeholder}
      label={placeholder}
      edge={edge}
      attachments={attachments}
      attachmentVariant={attachmentVariant}
      canSend={!busy && !dictation && text.trim().length > 0}
      busy={busy}
      sendLabel="Send"
      busyLabel="Sending"
      onSend={send}
      mic={{ listening: dictation !== null, onStart: () => setDictation('recording'), onStop: stop }}
      meter={
        dictation === 'recording' ? (
          <MicMeter level={level} accessibilityLabel="Listening" />
        ) : (
          <DictationStatus phase="transcribing" message="Writing it down…" onCancel={cancel} cancelLabel="Cancel" />
        )
      }
      tools={
        <AttachMenuButton
          label="Attach"
          items={[
            { key: 'camera', icon: 'camera', label: 'Take a photo', onPress: nothing },
            { key: 'image', icon: 'image', label: 'Choose a photo', onPress: nothing },
            { key: 'file', icon: 'file', label: 'Choose a file', onPress: nothing },
          ]}
        />
      }
    />
  );
}
