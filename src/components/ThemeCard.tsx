import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { canChangeTheme, colors, currentTheme, display, setTheme } from '../theme';
import { SystemWindow } from './ui';

/** Switches between dark mode and OLED mode. The choice stays on this phone. */
export function ThemeCard() {
  const [oled, setOled] = useState(() => currentTheme() === 'oled');
  if (!canChangeTheme) return null;
  const change = (on: boolean) => {
    setTheme(on ? 'oled' : 'dark');
    setOled(on);
  };
  return (
    <SystemWindow title="Theme">
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{oled ? 'OLED mode' : 'Dark mode'}</Text>
          <Text style={s.detail}>
            {oled ? 'Pure black with neon blue outlines' : 'Switch on for OLED mode, in pure black'}
          </Text>
        </View>
        <Switch
          value={oled}
          onValueChange={change}
          accessibilityLabel="OLED mode"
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
