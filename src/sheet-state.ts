import { useSyncExternalStore } from 'react';
import { Keyboard } from 'react-native';
import { useTabBarSpace } from './floating';

// Where an `AssistantSheet` stands over the screens. Kept outside React and outside the conversation it holds, whose
// value changes with every word of an answer: a page reads only this, and anything can open the sheet.

/** `bar`: only its box, in the tab bar's place. `half` and `full`: the conversation over it, with the page still in sight at half. */
export type SheetStage = 'closed' | 'bar' | 'half' | 'full';

export type Sheet = {
  stage: () => SheetStage;
  show: (stage: SheetStage) => void;
  /** Something was asked from it: the conversation opens to answer, and the keyboard goes so the page shows too. Nearly the whole screen stays as it is. */
  answer: () => void;
  /** Something opened in the page under it, which has to be seen: it comes down from nearly the whole screen. */
  uncover: () => void;
  /** Another login on this phone: nothing of the last one's is open. */
  reset: () => void;
  /** From the bottom of the screen to the top of what it draws there. `AssistantSheet` says it, with `setRoom`. */
  room: () => number;
  setRoom: (room: number) => void;
  subscribe: (listener: () => void) => () => void;
};

/** Made once for each assistant the app has, outside every component. */
export function createSheet(): Sheet {
  let now: { stage: SheetStage; room: number } = { stage: 'closed', room: 0 };
  const listeners = new Set<() => void>();
  const change = (stage: SheetStage, room: number) => {
    if (stage === now.stage && room === now.room) return;
    now = { stage, room };
    for (const listener of listeners) listener();
  };
  const show = (stage: SheetStage) => change(stage, now.room);
  return {
    stage: () => now.stage,
    show,
    answer: () => {
      if (now.stage === 'full') return;
      Keyboard.dismiss();
      show('half');
    },
    uncover: () => {
      if (now.stage === 'full') show('half');
    },
    reset: () => change('closed', 0),
    room: () => now.room,
    setRoom: (room) => change(now.stage, room),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const useSheetStage = (sheet: Sheet) => useSyncExternalStore(sheet.subscribe, sheet.stage, sheet.stage);
/** What a page with no tab bar leaves free at its end. */
export const useSheetRoom = (sheet: Sheet) => useSyncExternalStore(sheet.subscribe, sheet.room, sheet.room);
/** What a list in a tab leaves free at its end: the tab bar, or the sheet in its place. */
export const useSheetTabEnd = (sheet: Sheet) => Math.max(useTabBarSpace(), useSheetRoom(sheet));
