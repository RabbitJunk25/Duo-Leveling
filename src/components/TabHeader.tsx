import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LONG_DAYS, weekday } from '../fit/week';
import { useFlow } from '../flow/context';
import type { Tab } from '../flow/context';
import { colors, display } from '../theme';
import type { AppModel } from '../useApp';
import { IconButton } from './kit';

/** The title of the open tab. It stays in place while the pages below it scroll and slide. Settings is always on the right. */
export function TabHeader({ app, tab }: { app: AppModel; tab: Tab }) {
  const { me, open } = useFlow();
  const day = weekday(app.today);
  const daysLeft = 7 - day;
  const [title, sub] = {
    today: [LONG_DAYS[day], `${me.streak} day streak, level ${me.level}`],
    plan: ['Plan', 'Built around your own goals'],
    party: ['Party', `Weekly raid, ${daysLeft === 1 ? 'last day' : `${daysLeft} days left`}`],
    progress: ['Progress', 'Only you can see this page'],
  }[tab];
  return (
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        <Text style={s.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        <Text style={s.sub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      {tab === 'plan' && app.fit.goals.length ? (
        <IconButton name="plus" label="New goal" onPress={() => open({ kind: 'wizard' })} />
      ) : null}
      <View style={s.menu}>
        <IconButton name="menu" label="Settings" plain size={28} color={colors.text} onPress={() => open({ kind: 'settings' })} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderColor: colors.hair,
  },
  menu: { marginRight: -11 }, // its lines end where the cards below do
  title: { color: colors.text, fontFamily: display, fontSize: 26, lineHeight: 32 },
  sub: { color: colors.textDim, fontSize: 14, lineHeight: 20 },
});
