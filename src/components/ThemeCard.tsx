import React, { useState } from 'react';
import { canChangeTheme, currentTheme, setTheme } from '../theme';
import { ModeCard } from './ModeCard';

/** Switches between dark mode and OLED mode. The choice stays on this phone. */
export function ThemeCard() {
  const [oled, setOled] = useState(() => currentTheme() === 'oled');
  if (!canChangeTheme) return null;
  return (
    <ModeCard
      title="Theme"
      name={oled ? 'OLED mode' : 'Dark mode'}
      detail={oled ? 'Pure black with dark grey cards' : 'Switch on for OLED mode, in pure black'}
      label="OLED mode"
      on={oled}
      onChange={(on) => {
        setTheme(on ? 'oled' : 'dark');
        setOled(on);
      }}
    />
  );
}
