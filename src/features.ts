import { useSyncExternalStore } from 'react';

/** Pro mode shows everything. Lite mode leaves some of it out, but the app goes on keeping track of it. */
export type Mode = 'pro' | 'lite';

/** What lite mode hides. */
const HIDDEN = {
  celebrations: true, // the full-screen animations once the quest is done: cleared, level, streak and trophies
  fighter: true, // the character with the streak, at the top of the Today tab
  habits: true, // the card on the Today tab
  muscleRecovery: true, // the card on the Progress tab
  questCard: true, // the daily quest on the Today tab, which makes way for the day's card with one button
  weekPlan: true, // "This week" on the Plan tab, which makes way for the month
};
export type Feature = keyof typeof HIDDEN;

const KEY = 'duo.mode';
const stored = typeof localStorage !== 'undefined'; // the web version only
const listeners = new Set<() => void>();

function read(): Mode {
  try {
    return stored && localStorage.getItem(KEY) === 'lite' ? 'lite' : 'pro';
  } catch {
    return 'pro';
  }
}
let mode = read();

export function setMode(to: Mode) {
  mode = to;
  try {
    if (stored) localStorage.setItem(KEY, to);
  } catch {
    // Without storage the choice lasts until the app is closed.
  }
  listeners.forEach((tell) => tell());
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

export const useMode = () => useSyncExternalStore(subscribe, () => mode, () => mode);
/** Whether this part of the app is shown in the mode that is on. */
export const useFeature = (name: Feature) => useMode() === 'pro' || !HIDDEN[name];
