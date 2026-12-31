import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Icon, IconName } from './icons';
import { ProgressRing } from './ProgressRing';

/** How far a habit is today, around its icon. */
export function HabitRing({
  share,
  icon,
  color,
  seen,
}: {
  share: number;
  icon: IconName;
  color: string;
  seen?: boolean; // filled by the watch
}) {
  const full = share >= 1;
  return (
    <ProgressRing share={share} size={58} line={5} color={color}>
      <Icon name={full ? 'ok' : icon} size={24} color={full ? color : '#C4D2EC'} />
      {seen ? (
        <View style={s.seen}>
          <Icon name="watch" size={14} color={colors.ink} />
        </View>
      ) : null}
    </ProgressRing>
  );
}

const s = StyleSheet.create({
  seen: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
