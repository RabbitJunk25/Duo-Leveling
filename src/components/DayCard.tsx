import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { needsRest, swapFor } from '../coach/injury';
import { ABS_GOAL, PUSHUP_GOAL, WARMUP_FIRST } from '../config';
import { useFlow } from '../flow/context';
import { addDays, isCleared, parseDay, totalsByDay } from '../logic';
import { clearedDaysOf, countBetween, daysBetween, seasonFor } from '../season';
import { colors, display, displayBold } from '../theme';
import type { AppModel } from '../useApp';
import { Card, Cta } from './kit';
import { ProgressRing } from './ProgressRing';

function dateText(day: string) {
  const d = parseDay(day);
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', o);
  return `${part({ weekday: 'long' })}, ${part({ day: 'numeric', month: 'long' })}`;
}

/** The days completed so far, and one button for the whole daily quest. Lite mode shows it in place of the quest card. */
export function DayCard({ app }: { app: AppModel }) {
  const { me, celebrate, open } = useFlow();
  const { today, logs } = app;
  const profile = app.profile!;
  const season = seasonFor(today);
  const days = useMemo(() => clearedDaysOf(totalsByDay(logs, profile.id)), [logs, profile.id]);

  const [from, to] = season.warmup ? [WARMUP_FIRST, addDays(season.first, -1)] : [season.first, season.last];
  const length = daysBetween(from, to) + 1;
  const count = countBetween(days, from, to);
  const day = daysBetween(from, today) + 1;
  const left = length - day;
  const [name, rest] = season.warmup
    ? ['Warm-up', `challenge starts in ${left + 1} day${left ? 's' : ''}`]
    : ['Challenge', `${left} to go`];

  const done = isCleared(me.today);
  const resting = needsRest(app.coach.injury);
  const recovery = swapFor(app.coach.injury, profile.abExercise);
  const [upper, core] = (recovery ?? ['Pushups', profile.abExercise]).map((x) => (x === 'Other' ? 'ab reps' : x.toLowerCase()));

  // One tap logs whatever is left of the quest.
  const complete = () => {
    const r = app.logSet(Math.max(0, PUSHUP_GOAL - me.today.pushups), Math.max(0, ABS_GOAL - me.today.abs));
    if (r) celebrate(r);
  };

  return (
    <Card style={s.card}>
      <ProgressRing share={count / length} size={200} line={15} color={colors.glow}>
        <View accessible accessibilityLabel={`${count} of ${length} ${name.toLowerCase()} days complete`} style={s.middle}>
          <Text style={s.count}>{count}</Text>
          <Text style={s.of}>of {length} {season.warmup ? 'warm-up days' : 'days'}</Text>
        </View>
      </ProgressRing>
      <View style={s.middle}>
        <View style={[s.phase, season.warmup && s.warmup]}>
          <Text style={[s.phaseText, season.warmup && { color: colors.glow }]}>{name.toUpperCase()}</Text>
        </View>
        <Text style={s.date} accessibilityRole="header">
          {dateText(today)}
        </Text>
        <Text style={s.sub}>
          {name} day {day} of {length} · {rest}
        </Text>
        <Text style={[s.note, done && s.noteDone]}>
          {done
            ? `${me.today.pushups} ${upper} and ${me.today.abs} ${core} done`
            : resting
              ? 'No training on a bad injury. Your streak is paused, so you lose nothing.'
              : `${recovery ? 'Recovery quest' : 'Quest'}: ${PUSHUP_GOAL} ${upper} and ${ABS_GOAL} ${core}`}
        </Text>
      </View>
      {done ? (
        <View style={{ alignItems: 'center' }}>
          <Cta icon="ok" label="Quest complete" quiet big disabled color={colors.glow} onPress={() => {}} style={s.done} />
          <Pressable onPress={() => app.undoLast()} style={s.undo} accessibilityRole="button">
            <Text style={s.undoText}>Undo</Text>
          </Pressable>
        </View>
      ) : resting ? (
        <Cta label="Open the injury guide" big onPress={() => open({ kind: 'coach', page: 'Injury' })} style={s.button} />
      ) : (
        <Cta icon="plus" label="Quest complete" big onPress={complete} style={s.button} />
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  card: { alignItems: 'center', gap: 20, paddingTop: 26, paddingBottom: 20 },
  middle: { alignItems: 'center' },
  count: { color: colors.text, fontFamily: displayBold, fontSize: 56, lineHeight: 60 },
  of: { color: colors.textDim, fontSize: 13, letterSpacing: 0.4, marginTop: 4 },
  phase: { backgroundColor: colors.glow, borderWidth: 1, borderColor: colors.glow, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 },
  warmup: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  phaseText: { color: colors.ink, fontFamily: display, fontSize: 11, letterSpacing: 1 },
  date: { color: colors.text, fontFamily: display, fontSize: 20, marginTop: 8, textAlign: 'center' },
  sub: { color: colors.textDim, fontSize: 14, lineHeight: 20, marginTop: 3, textAlign: 'center' },
  note: { color: colors.text, fontSize: 14, lineHeight: 20, marginTop: 10, textAlign: 'center' },
  noteDone: { color: colors.success, fontFamily: display },
  button: { marginTop: 0, minWidth: 230, paddingHorizontal: 24 },
  done: { marginTop: 0, minWidth: 230, paddingHorizontal: 24, opacity: 1, borderWidth: 1, borderColor: colors.edge },
  undo: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, marginTop: 4, marginBottom: -12 },
  undoText: { color: colors.glow, fontFamily: display, fontSize: 15 },
});
