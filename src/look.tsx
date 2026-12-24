import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

// Which phone's look the app draws. Android's controls are all our own (the glass's surface disc, the tab-bar-style
// switch and segmented control), so an iPhone can draw them too: a switch in the app's settings reviews the Android look
// without an Android phone. Only the logins the app allows see that switch (`allowed`, which
// each app decides); for everyone else the app draws its own look whatever this phone saved. Only the look changes; behaviour
// (keyboard, haptics, date pickers) always follows the real phone.

export type Look = 'ios' | 'android';

const NATIVE: Look = process.env.EXPO_OS === 'android' ? 'android' : 'ios';
/** Only an iPhone can draw the other look: the iPhone's controls are Apple's own. */
const PHONE_CAN_PREVIEW = NATIVE === 'ios';

type LookState = { look: Look; allowed: boolean; setLook: (next: Look) => void };

const LookContext = createContext<LookState>({ look: NATIVE, allowed: false, setLook: () => {} });

/**
 * `mayPreview`: this login may preview the other look. `storageKey`: where the phone keeps the choice (SecureStore), one
 * per app. A UI preference, nothing private.
 */
export function LookProvider({ mayPreview, storageKey: KEY, children }: { mayPreview: boolean; storageKey: string; children: ReactNode }) {
  const allowed = PHONE_CAN_PREVIEW && mayPreview;
  const [saved, setSaved] = useState<Look>(NATIVE);

  useEffect(() => {
    if (!PHONE_CAN_PREVIEW) return;
    SecureStore.getItemAsync(KEY)
      .then((value) => {
        if (value === 'android') setSaved('android');
      })
      .catch(() => {});
  }, [KEY]);

  const setLook = useCallback(
    (next: Look) => {
      if (!allowed) return;
      setSaved(next);
      const save = next === NATIVE ? SecureStore.deleteItemAsync(KEY) : SecureStore.setItemAsync(KEY, next);
      save.catch(() => {});
    },
    [allowed, KEY],
  );

  const look = allowed ? saved : NATIVE;
  const value = useMemo(() => ({ look, allowed, setLook }), [look, allowed, setLook]);
  return <LookContext value={value}>{children}</LookContext>;
}

/** The look to draw: the phone's own, or Android's while an iPhone previews it. */
export function useLook(): Look {
  return use(LookContext).look;
}

export function useSetLook(): (next: Look) => void {
  return use(LookContext).setLook;
}

/** Whether to show the switch for it: an iPhone, and a login that may preview. */
export function useLookPreviewAllowed(): boolean {
  return use(LookContext).allowed;
}
