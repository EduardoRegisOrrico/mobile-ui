import { createContext } from 'react';

/** From the attach button up to the top of the row it is in, which its menu opens over. Null where the box has text over the button. Not exported: `ComposerBox` tells `AttachMenuButton`. */
export const AttachRoomContext = createContext<number | null>(null);
