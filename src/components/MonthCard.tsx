import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFlow } from '../flow/context';
import { parseDay, totalsByDay } from '../logic';
import { DOW, monthGrid, monthOf, MONTHS } from '../month';
import { clearedDaysOf, countBetween } from '../season';
import { colors, display } from '../theme';
import type { AppModel } from '../useApp';
import { Icon } from './icons';
import { Card, Section } from './kit';

const longDate = (day: string) =>
  parseDay(day).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

/** This month, with a tick on every day the daily quest was cleared. Lite mode shows it on Plan in place of the week. */
export function MonthCard({ app }: { app: AppModel }) {
  const { open } = useFlow();
  const { today, logs } = app;
  const id = app.profile!.id;
  const cleared = useMemo(() => clearedDaysOf(totalsByDay(logs, id)), [logs, id]);
  const month = monthOf(today);
  const { first, last, length, cells } = useMemo(() => monthGrid(month), [month]);
  return (
    <>
      <Section
        title={MONTHS[Number(month.slice(5)) - 1]}
        action="Full calendar"
        onAction={() => open({ kind: 'calendar' })}
      />
      <Card>
        <Text style={s.count}>
          Quest complete on {countBetween(cleared, first, last)} of {length} days
        </Text>
        <View style={s.grid}>
          {DOW.map((d, i) => (
            <View key={`h${i}`} style={s.cell}>
              <Text style={s.dow}>{d}</Text>
            </View>
          ))}
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={s.cell} />;
            const done = cleared.has(d);
            return (
              <View
                key={i}
                accessible
                accessibilityLabel={`${longDate(d)}${done ? ', quest complete' : d < today ? ', not complete' : ''}`}
                style={[s.cell, d > today && { opacity: 0.4 }]}
              >
                <View style={[s.day, d === today && s.today, done && s.done]}>
                  {done ? (
                    <Icon name="ok" size={18} color={colors.ink} />
                  ) : (
                    <Text style={[s.number, d === today && { color: colors.glow }]}>{Number(d.slice(8))}</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </Card>
    </>
  );
}

const s = StyleSheet.create({
  count: { color: colors.textDim, fontSize: 14, lineHeight: 20, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4 },
  dow: { color: colors.textDim, fontFamily: display, fontSize: 12 },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 2, borderColor: colors.glow },
  done: { backgroundColor: colors.success, borderColor: colors.success },
  number: { color: colors.text, fontSize: 14 },
});
