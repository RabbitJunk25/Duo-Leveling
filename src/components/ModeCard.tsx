import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors, display } from '../theme';
import { SystemWindow } from './ui';

/** A card in Settings that switches the app between two modes, and names the one that is on. */
export function ModeCard({
  title,
  name,
  detail,
  label,
  on,
  onChange,
}: {
  title: string;
  name: string;
  detail: string;
  label: string; // what the switch turns on, for screen readers
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <SystemWindow title={title}>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{name}</Text>
          <Text style={s.detail}>{detail}</Text>
        </View>
        <Switch
          value={on}
          onValueChange={onChange}
          accessibilityLabel={label}
          trackColor={{ true: colors.glow, false: 'rgba(127,147,181,0.35)' }}
          thumbColor="#fff"
          {...{ activeThumbColor: '#fff' }}
        />
      </View>
    </SystemWindow>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { color: colors.text, fontFamily: display, fontSize: 16, lineHeight: 21 },
  detail: { color: colors.textDim, fontSize: 14, lineHeight: 20 },
});
