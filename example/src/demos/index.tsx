import { useEffect, useState, type ComponentType } from 'react';
import { View } from 'react-native';
import { AttachmentFile, AttachmentPhoto, Bone, Button, Card, DictationStatus, ErrorNotice, Glass, Icon, InfoRow, ListGroup, ListRow, MicMeter, Segmented, Skeleton, SkeletonText, Spinner, Switch, TextField, Txt, useTheme } from '@eduardoregisorrico/mobile-ui';
import { AssistantDemo } from './assistant';
import { Composer, HILLS, MessageRow, PhotoThumb, useInventedVoice, useMessages } from './pieces';
import { TabsDemo } from './tabs';

export type Demo = {
  id: string;
  title: string;
  /** What the package exports for it. */
  names: string[];
  about: string;
  /** What to try with a finger or a mouse. */
  hint?: string;
  code: string;
  Demo: ComponentType;
  /** The rows run to both edges, as in a list. */
  bleed?: boolean;
};

function ListDemo() {
  const [on, setOn] = useState(true);
  return (
    <View style={{ gap: 20 }}>
      <ListGroup title="Notifications" footer="Quiet hours silence everything but calls.">
        <ListRow icon="bell" label="New messages" value={on} onValueChange={setOn} />
        <ListRow icon="clock" label="Quiet hours" detail="22:00 to 7:00" onPress={() => {}} chevron />
        <ListRow icon="trash" label="Delete everything" onPress={() => {}} destructive />
      </ListGroup>
      <ListGroup>
        <InfoRow label="Next trip" value="Saturday, 8:30" />
      </ListGroup>
    </View>
  );
}

function SwipeDemo() {
  const { messages, remove } = useMessages(3);
  return (
    <View>
      {messages.map((message) => (
        <MessageRow key={message.id} message={message} onArchive={() => remove(message.id)} onDelete={() => remove(message.id)} />
      ))}
    </View>
  );
}

function SwitchDemo() {
  const [first, setFirst] = useState(true);
  const [second, setSecond] = useState(false);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 28 }}>
      <Switch value={first} onValueChange={setFirst} accessibilityLabel="First switch" />
      <Switch value={second} onValueChange={setSecond} accessibilityLabel="Second switch" />
      <Switch value disabled onValueChange={() => {}} accessibilityLabel="Disabled switch" />
    </View>
  );
}

function SegmentedDemo() {
  const [two, setTwo] = useState(0);
  const [three, setThree] = useState(1);
  return (
    <View style={{ gap: 20 }}>
      <Segmented values={['Chats', 'Tasks']} index={two} onChange={setTwo} />
      <Segmented values={['Day', 'Week', 'Month']} index={three} onChange={setThree} />
    </View>
  );
}

function FieldDemo() {
  const [name, setName] = useState('Saturday’s trail');
  const [email, setEmail] = useState('ana@trail');
  const [password, setPassword] = useState('two-rivers');
  const [notes, setNotes] = useState('');
  const wrong = !/@.+\../.test(email);
  return (
    <View style={{ gap: 16 }}>
      <TextField label="Meeting point" placeholder="Where does it start?" />
      <TextField label="Trip" value={name} onChangeText={setName} hint="Everyone who is invited sees this name." />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={wrong ? 'Add the domain, like ana@trail.com' : undefined}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextField label="Password" value={password} onChangeText={setPassword} secure autoCapitalize="none" />
      <TextField label="Notes" value={notes} onChangeText={setNotes} placeholder="What should people bring?" multiline />
    </View>
  );
}

function ButtonDemo() {
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!saving) return;
    const timer = setTimeout(() => setSaving(false), 1500);
    return () => clearTimeout(timer);
  }, [saving]);
  const row = { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 } as const;
  const half = { flex: 1 } as const;
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 10 }}>
        <Button label="Save the trip" busy={saving} onPress={() => setSaving(true)} />
        <View style={row}>
          <Button label="Duplicate" kind="outline" style={half} />
          <Button label="Delete" kind="danger" icon="trash" style={half} />
        </View>
        <Button label="Not now" kind="pebble" />
      </View>
      <View style={row}>
        <Button label="Invite" size="sm" icon="plus" />
        <Button label="Edit" size="sm" kind="outline" />
        <Button label="Leave" size="sm" kind="danger" />
        <Button label="Skip" size="sm" kind="pebble" />
      </View>
      <View style={row}>
        <Button label="Saving" busy style={half} />
        <Button label="Disabled" disabled style={half} />
      </View>
      <View style={{ gap: 10 }}>
        <Txt variant="caption" tone="muted">On glass</Txt>
        <View style={row}>
          <Button glass label="Back" kind="outline" style={half} />
          <Button glass label="Continue" style={half} />
        </View>
        <View style={row}>
          <Button glass label="Sign out" size="sm" kind="outline" />
          <Button glass label="Saving" size="sm" busy />
          <Button glass label="Next" size="sm" disabled />
        </View>
      </View>
    </View>
  );
}

function NoticeDemo() {
  return (
    <View style={{ gap: 12 }}>
      <ErrorNotice text="The trip could not be saved." />
      <ErrorNotice text="The phone is offline, so the trip was not saved. Try again once it is back." />
    </View>
  );
}

const HELD = ['photo', 'route', 'trip'];

function AttachmentsDemo() {
  const { colors: c } = useTheme();
  const [held, setHeld] = useState(HELD);
  const remove = (id: string) =>
    setHeld((now) => {
      const left = now.filter((each) => each !== id);
      return left.length ? left : HELD;
    });
  const drop = (id: string) => ({ onRemove: () => remove(id), removeLabel: `Remove the ${id}` });
  return (
    <View style={{ gap: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end', gap: 8 }}>
        <AttachmentFile name="Packing list.pdf" kindLabel="PDF" sizeBytes={1_468_006} formatSize={(bytes) => `${(bytes / 1_048_576).toFixed(1)} MB`} onPress={() => {}} />
        <AttachmentPhoto source={HILLS} name="Hills at dusk" big opens label="Hills at dusk" openLabel="Open the photo of hills at dusk" />
      </View>
      <Composer
        attachmentVariant="preview"
        attachments={
          <>
            {held.includes('photo') && <AttachmentPhoto source={HILLS} name="Hills at dusk" label="Hills at dusk" {...drop('photo')} />}
            {held.includes('route') && <AttachmentFile name="Route.gpx" kindLabel="Map" sizeBytes={86_016} {...drop('route')} />}
            {held.includes('trip') && <AttachmentFile name="Saturday’s trail" kindLabel="Trip" subtitle="8:30, five people" icon="compass" iconColor={c.inkSoft} iconSize={22} {...drop('trip')} />}
          </>
        }
      />
    </View>
  );
}

function DictationDemo() {
  const level = useInventedVoice(true);
  const nothing = () => {};
  return (
    <Card tight={false} style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 6 }}>
      <View style={{ flexDirection: 'row' }}>
        <MicMeter level={level} accessibilityLabel="Listening" />
      </View>
      <DictationStatus phase="starting" message="Opening the microphone…" onCancel={nothing} cancelLabel="Cancel" />
      <DictationStatus phase="silent" message="We can’t hear anything" onCancel={nothing} cancelLabel="Cancel" />
      <DictationStatus phase="countdown" message="Stops in 10 seconds" onCancel={nothing} cancelLabel="Cancel" />
      <DictationStatus phase="transcribing" message="Writing it down…" onCancel={nothing} cancelLabel="Cancel" />
      <DictationStatus phase="failed" message="Could not write it down" onRetry={nothing} retryLabel="Try again" onDiscard={nothing} discardLabel="Discard the recording" />
    </Card>
  );
}

function PhotoDemo() {
  return (
    <View style={{ alignItems: 'center' }}>
      <PhotoThumb width={260} />
    </View>
  );
}

function LoadingDemo() {
  return (
    <View style={{ gap: 28 }}>
      <Skeleton style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Bone width={44} height={44} radius={22} />
        <View style={{ flex: 1, gap: 2 }}>
          <SkeletonText variant="label" width="45%" />
          <SkeletonText variant="small" width="80%" />
        </View>
      </Skeleton>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
        <Spinner accessibilityLabel="Loading" />
        <Spinner size="large" accessibilityLabel="Loading" />
      </View>
    </View>
  );
}

function SurfacesDemo() {
  const { colors: c } = useTheme();
  return (
    <Card tight={false} style={{ padding: 20, gap: 6 }}>
      <Txt variant="sectionTitle">Saturday’s trail</Txt>
      <Txt variant="body" tone="soft">Twelve kilometres, two rivers and a long lunch.</Txt>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Glass radius={22} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="bell" color={c.ink} />
        </Glass>
        <Glass radius={22} tint={c.brand} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="plus" color={c.brandContrast} />
        </Glass>
      </View>
    </Card>
  );
}

export const DEMOS: Demo[] = [
  {
    id: 'tabs',
    title: 'Tab bar',
    names: ['AppTabs', 'TabBar', 'FloatingAction'],
    about: 'On iPhone, AppTabs shows Apple’s own bar. On Android it draws this one, whose pill stretches toward the tab you pick. The round button beside the tabs opens something over the screen, and the bar leaves its place to it.',
    hint: 'Tap from one end to the other.',
    code: `// app/(tabs)/_layout.tsx
<AppTabs
  tabs={[
    {
      name: 'index',
      title: 'Inbox',
      icon: ({ focused, ...icon }) => <Icon name="inbox" filled={focused} {...icon} />,
      ios: { sf: 'tray', sfSelected: 'tray.fill' },
    },
    // …
  ]}
  action={{ name: 'new', title: 'New', icon: (icon) => <Icon name="plus" {...icon} />, ios: { sf: 'plus' }, onPress: open }}
  hidden={isOpen}
/>`,
    Demo: TabsDemo,
  },
  {
    id: 'list',
    title: 'Grouped list',
    names: ['ListGroup', 'ListRow', 'InfoRow'],
    about: 'Settings-style rows. A row can open a screen, hold a switch, show a check mark or warn in red.',
    code: `<ListGroup title="Notifications" footer="Quiet hours silence everything but calls.">
  <ListRow icon="bell" label="New messages" value={on} onValueChange={setOn} />
  <ListRow icon="clock" label="Quiet hours" detail="22:00 to 7:00" onPress={open} chevron />
  <ListRow icon="trash" label="Delete everything" onPress={remove} destructive />
</ListGroup>`,
    Demo: ListDemo,
  },
  {
    id: 'swipe',
    title: 'Swipe row',
    names: ['SwipeRow'],
    about: 'A short swipe shows the actions. A long one does the last of them, and the row keeps the speed of your finger.',
    hint: 'Drag a row to the left.',
    code: `<SwipeRow
  actions={[
    { icon: 'archive', label: 'Archive', fill: colors.navActive, ink: colors.brand, onPress: archive },
    { icon: 'trash', label: 'Delete', fill: danger, ink: colors.surface, onPress: remove },
  ]}
>
  <MessageRow message={message} />
</SwipeRow>`,
    Demo: SwipeDemo,
    bleed: true,
  },
  {
    id: 'switch',
    title: 'Switch',
    names: ['Switch'],
    about: 'Apple’s on iPhone. On Android, a knob that stretches as it crosses.',
    code: `<Switch value={on} onValueChange={setOn} accessibilityLabel="New messages" />`,
    Demo: SwitchDemo,
  },
  {
    id: 'segmented',
    title: 'Segmented control',
    names: ['Segmented', 'SegmentedList'],
    about: 'Switches between two or three views of one screen. SegmentedList keeps the control mounted while the rows under it change.',
    code: `<Segmented values={['Day', 'Week', 'Month']} index={view} onChange={setView} />`,
    Demo: SegmentedDemo,
  },
  {
    id: 'field',
    title: 'Text field',
    names: ['TextField'],
    about: 'A label, the field and one line under it, for a hint or for what is wrong. A secure field has an eye that shows the text, and a multiline one grows with it.',
    hint: 'Finish the email address, or press the eye.',
    code: `<TextField label="Trip" value={name} onChangeText={setName} hint="Everyone who is invited sees this name." />
<TextField label="Email" value={email} onChangeText={setEmail} error={wrong ? 'Add the domain, like ana@trail.com' : undefined} />
<TextField label="Password" secure showLabel="Show the password" hideLabel="Hide the password" />
<TextField label="Notes" multiline />`,
    Demo: FieldDemo,
  },
  {
    id: 'button',
    title: 'Button',
    names: ['Button'],
    about: 'Four kinds in two sizes, with an icon or a spinner before the label. With glass it is Liquid Glass on an iPhone and the same solid button on Android.',
    hint: 'Hold the grey one, or save the trip.',
    code: `<Button label="Save the trip" busy={saving} onPress={save} />
<Button label="Duplicate" kind="outline" />
<Button label="Delete" kind="danger" icon="trash" />
<Button label="Not now" kind="pebble" />
<Button label="Invite" size="sm" icon="plus" />
<Button label="Continue" glass disabled={!ready} />`,
    Demo: ButtonDemo,
  },
  {
    id: 'notice',
    title: 'Error notice',
    names: ['ErrorNotice'],
    about: 'What went wrong, inside the form or the sheet where it happened. The icon stays on the first line when the text wraps.',
    code: `<ErrorNotice text="The trip could not be saved." />`,
    Demo: NoticeDemo,
  },
  {
    id: 'composer',
    title: 'Chat box',
    names: ['ComposerBox', 'AttachMenuButton', 'ToolButton', 'FloatingDock'],
    about: 'Grows with the text, up to a limit, then scrolls. The attach button turns into its menu, and the mic takes a tap or a hold.',
    hint: 'Type a few lines, or press the plus.',
    code: `<ComposerBox
  value={text}
  onChangeText={setText}
  placeholder="Message"
  label="Message"
  canSend={text.length > 0}
  busy={sending}
  sendLabel="Send"
  busyLabel="Sending"
  onSend={send}
  mic={{ listening, onStart, onStop }}
  tools={<AttachMenuButton label="Attach" items={items} />}
/>`,
    Demo: Composer,
  },
  {
    id: 'attachments',
    title: 'Attachments',
    names: ['AttachmentPhoto', 'AttachmentFile', 'ATTACHMENT_HEIGHT', 'ATTACHMENT_PREVIEW_HEIGHT'],
    about: 'The same photo and card in the chat box, where each has a × on its corner, and in a sent message, where a tap opens them. The box can show them large, as here, or one row high. A card also holds something of the app’s own, with its own icon and line.',
    hint: 'Take one out of the box, or open the photo that was sent.',
    code: `<ComposerBox
  attachmentVariant="preview" // left out: one row high
  attachments={
    <>
      <AttachmentPhoto source={photo} name="Hills at dusk" onRemove={remove} />
      <AttachmentFile name="Route.gpx" kindLabel="Map" sizeBytes={86016} onRemove={remove} />
      <AttachmentFile name="Saturday’s trail" kindLabel="Trip" subtitle="8:30, five people" icon="compass" onRemove={remove} />
    </>
  }
  // …
/>

// In a sent message
<AttachmentPhoto source={photo} name="Hills at dusk" big opens />
<AttachmentFile name="Packing list.pdf" kindLabel="PDF" sizeBytes={1468006} onPress={open} />`,
    Demo: AttachmentsDemo,
  },
  {
    id: 'dictation',
    title: 'Dictation',
    names: ['MicMeter', 'DictationStatus'],
    about: 'What the chat box shows in place of the text while someone dictates: how loud the voice is, then one line for everything else. Both are equally high, so the box never jumps.',
    hint: 'Press the mic in the chat box to see both in place.',
    code: `<ComposerBox
  mic={{ listening: phase !== null, onStart, onStop }}
  meter={
    phase === 'recording' ? (
      <MicMeter level={level} />
    ) : (
      <DictationStatus phase={phase} onCancel={cancel} onRetry={retry} onDiscard={discard} />
    )
  }
  // …
/>`,
    Demo: DictationDemo,
  },
  {
    id: 'assistant',
    title: 'Assistant sheet',
    names: ['AssistantSheet', 'createSheet', 'useSheetStage', 'useSheetRoom', 'HeaderTitle', 'HeaderButton'],
    about: 'An assistant over any screen. Its button puts a chat box where the tab bar was, and the conversation opens from it to half of the screen or nearly all. The page behind stays in use.',
    hint: 'Press the round button, ask something, then drag the sheet by its title.',
    code: `const assistant = createSheet();

// app/_layout.tsx, after the Stack
<AssistantSheet
  sheet={assistant}
  action={{ name: 'assistant', title: 'Assistant', icon, ios: { sf: 'safari' }, onPress: () => assistant.show('bar') }}
  button={inTabs ? 'tabs' : 'alone'}
  enabled={signedIn}
  page={usePathname()}
  title="Guide"
  subtitle={conversation.title}
  labels={{ open: 'Open the conversation', lower: 'Lower the conversation', close: 'Close the guide' }}
  box={<Composer edge={SHEET_SIDE} onSend={ask} />}
>
  <Conversation />
</AssistantSheet>`,
    Demo: AssistantDemo,
    bleed: true,
  },
  {
    id: 'photo',
    title: 'Photo viewer',
    names: ['PhotoButton', 'PhotoViewer'],
    about: 'The photo grows out of its thumbnail and goes back to it. Zoom with two fingers or a double tap, and drag it away to close.',
    hint: 'Open it, then drag it away.',
    code: `<PhotoButton
  source={photo}
  label="Hills at dusk"
  accessibilityLabel="Open the photo"
  corner={18}
>
  <Image source={photo} style={{ width: 260, height: 195, borderRadius: 18 }} />
</PhotoButton>`,
    Demo: PhotoDemo,
  },
  {
    id: 'loading',
    title: 'Loading',
    names: ['Spinner', 'Skeleton', 'SkeletonText', 'Bone'],
    about: 'A skeleton line is exactly as tall as the text it stands for, so nothing moves when the data lands.',
    code: `<Skeleton style={{ flexDirection: 'row', gap: 12 }}>
  <Bone width={44} height={44} radius={22} />
  <SkeletonText variant="label" width="45%" />
</Skeleton>

<Spinner size="large" />`,
    Demo: LoadingDemo,
  },
  {
    id: 'surfaces',
    title: 'Surfaces and text',
    names: ['Card', 'Glass', 'Txt'],
    about: 'Glass is Liquid Glass on an iPhone that has it, a blur on an older one and a plain surface on Android.',
    code: `<Card tight={false} style={{ padding: 20 }}>
  <Txt variant="sectionTitle">Saturday’s trail</Txt>
  <Glass radius={22} tint={colors.brand}>
    <Icon name="plus" color={colors.brandContrast} />
  </Glass>
</Card>`,
    Demo: SurfacesDemo,
  },
];
