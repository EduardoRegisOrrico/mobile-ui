import { usePathname, useSegments } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { AssistantSheet, createSheet, Icon, ListGroup, ListRow, SHEET_SIDE, Txt, useColors, useInSheet, type AppTabAction, type Sheet } from '@eduardoregisorrico/mobile-ui';
import { Bubble, Composer } from './demos/pieces';

// An invented trail guide, over the app's screens and in the site's demo.

export const actionOf = (sheet: Sheet): AppTabAction => ({
  name: 'assistant',
  title: 'Guide',
  icon: ({ color, size }) => <Icon name="compass" color={color} size={size} />,
  ios: { sf: 'safari' },
  onPress: () => sheet.show('bar'),
});

export const assistant = createSheet();
export const ASSISTANT = actionOf(assistant);

type Line = { mine?: boolean; text: string };
const TALKS: { title: string; lines: Line[] }[] = [
  {
    title: 'Rain on Saturday',
    lines: [
      { mine: true, text: 'Will it rain on Saturday?' },
      { text: 'Only after four in the afternoon. If the group leaves at 8:30, everyone is back at the van by three.' },
    ],
  },
  {
    title: 'What to pack',
    lines: [
      { mine: true, text: 'What should we pack?' },
      { text: 'The tent, the stove and two litres of water each. João said he is bringing the first two.' },
    ],
  },
];

/** Scrolls under the sheet's title and its box, and starts and ends clear of them. */
function Under({ children }: { children: ReactNode }) {
  const { top, bottom } = useInSheet();
  return (
    <ScrollView keyboardDismissMode="interactive" contentContainerStyle={{ paddingTop: top + 8, paddingBottom: bottom + 12, paddingHorizontal: 16, gap: 10 }}>
      {children}
    </ScrollView>
  );
}

function Talk({ lines }: { lines: Line[] }) {
  return (
    <Under>
      {lines.length === 0 && <Txt variant="body" tone="soft">Ask about the trail, the weather or what to bring.</Txt>}
      {lines.map((line, i) => (
        <Bubble key={i} mine={line.mine}>{line.text}</Bubble>
      ))}
    </Under>
  );
}

/** `button`, `enabled`, `covered` and `page` are what the app knows of the page in sight. */
export function Guide({ sheet, ...place }: { sheet: Sheet } & Pick<Parameters<typeof AssistantSheet>[0], 'button' | 'enabled' | 'covered' | 'page'>) {
  const colors = useColors();
  const [open, setOpen] = useState<number | null>(0);
  const [lines, setLines] = useState(TALKS[0].lines);
  const ask = (text: string) => {
    sheet.answer();
    setLines((now) => [...now, { mine: true, text }, { text: 'The long trail has two river crossings, so take the poles. I can add them to the list.' }]);
  };
  return (
    <AssistantSheet
      sheet={sheet}
      action={actionOf(sheet)}
      {...place}
      face={<Icon name="compass" size={20} color={colors.brand} />}
      title="Guide"
      subtitle={open === null ? undefined : TALKS[open].title}
      labels={{ open: 'Open the conversation', lower: 'Lower the conversation', close: 'Close the guide' }}
      list={{
        icon: 'history',
        label: 'Conversations',
        title: 'Conversations',
        back: 'Back to the conversation',
        render: (close) => (
          <Under>
            <ListGroup>
              {TALKS.map((talk, i) => (
                <ListRow
                  key={talk.title}
                  label={talk.title}
                  checked={i === open}
                  onPress={() => {
                    setOpen(i);
                    setLines(talk.lines);
                    close();
                  }}
                />
              ))}
            </ListGroup>
          </Under>
        ),
      }}
      fresh={
        lines.length > 0
          ? {
              icon: 'compose',
              label: 'New conversation',
              onPress: () => {
                setOpen(null);
                setLines([]);
              },
            }
          : null
      }
      box={<Composer placeholder="Ask the guide" edge={SHEET_SIDE} onSend={ask} />}
    >
      <Talk lines={lines} />
    </AssistantSheet>
  );
}

/** Over every screen but the chat, whose own box is where the button would be. */
export function OverTheApp() {
  const [area] = useSegments();
  const tabs = area === '(tabs)';
  const own = area === 'demo' || area === 'chat';
  return <Guide sheet={assistant} button={tabs ? 'tabs' : own ? 'none' : 'alone'} enabled={!own} page={usePathname()} />;
}
