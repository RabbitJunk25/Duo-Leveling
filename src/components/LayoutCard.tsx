import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { setMode, useMode } from '../features';
import { canChangeTheme, colors, currentTheme, display, setTheme } from '../theme';
import { SystemWindow } from './ui';

/** A switch between two modes. It names the one that is on. */
function ModeRow({
  name,
  detail,
  label,
  on,
  onChange,
}: {
  name: string;
  detail: string;
  label: string; // what the switch turns on, for screen readers
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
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
  );
}

/** How the app looks and how much of it shows: dark or OLED mode, pro or lite mode. Both choices stay on this phone. */
export function LayoutCard() {
  const [oled, setOled] = useState(() => currentTheme() === 'oled');
  const pro = useMode() === 'pro';
  return (
    <SystemWindow title="Layout">
      {canChangeTheme ? (
        <>
          <ModeRow
            name={oled ? 'OLED mode' : 'Dark mode'}
            detail={oled ? 'Pure black with dark grey cards' : 'Switch on for OLED mode, in pure black'}
            label="OLED mode"
            on={oled}
            onChange={(on) => {
              setTheme(on ? 'oled' : 'dark');
              setOled(on);
            }}
          />
          <View style={s.line} />
        </>
      ) : null}
      <ModeRow
        name={pro ? 'Pro mode' : 'Lite mode'}
        detail={pro ? 'Every feature is showing' : 'Muscle recovery is hidden'}
        label="Pro mode"
        on={pro}
        onChange={(on) => setMode(on ? 'pro' : 'lite')}
      />
    </SystemWindow>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { color: colors.text, fontFamily: display, fontSize: 16, lineHeight: 21 },
  detail: { color: colors.textDim, fontSize: 14, lineHeight: 20 },
  line: { height: 1, backgroundColor: colors.hair, marginVertical: 14 },
});
