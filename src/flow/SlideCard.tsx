import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export interface SlideCardProps {
  leaving: boolean; // it was closed, and is on its way out
  onGone: () => void;
  children: ReactNode;
}

/** Only the web version has pages that slide in from the right (see SlideCard.web.tsx). */
export const SLIDES = false;

export function SlideCard({ children }: SlideCardProps) {
  return <View style={StyleSheet.absoluteFill}>{children}</View>;
}
