import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** Swiping between the tabs works on the web version only (see useSwipe.web.ts). */
export function useSwipe(_page: RefObject<ComponentRef<typeof View> | null>, _at: number, _count: number, _onChange: (to: number) => void) {}
