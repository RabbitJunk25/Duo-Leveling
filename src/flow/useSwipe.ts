import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export interface Swipe {
  at: number; // the tab that is open
  count: number;
  onNeed: (tab: number) => void; // this tab is about to slide in, so it has to be there
  onAim: (tab: number | null) => void; // where the swipe is heading, before the page has landed; null: nowhere
  onChange: (tab: number) => void;
}

/** Swiping between the tabs works on the web version only (see useSwipe.web.ts). */
export function useSwipe(_track: RefObject<ComponentRef<typeof View> | null>, _swipe: Swipe) {}

/** Where a page lies: 0 for the open one, -1 and 1 for the ones beside it. */
export const pageStyle = (side: number) => (side ? ({ display: 'none' } as const) : null);
export const trackStyle = null;
export const BAR_LENS = 'tab-lens';
