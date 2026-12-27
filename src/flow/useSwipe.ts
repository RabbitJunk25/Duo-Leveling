import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export interface Swipe {
  at: number; // the tab that is open
  count: number;
  onPeek: (tab: number | null) => void; // draw this tab as well: it is about to slide in
  onChange: (tab: number) => void;
}

/** Swiping between the tabs works on the web version only (see useSwipe.web.ts). */
export function useSwipe(_track: RefObject<ComponentRef<typeof View> | null>, _swipe: Swipe) {}

/** Where a page lies: 0 for the open one, -1 and 1 for the ones beside it. */
export const cardStyle = (_side: number) => null;
