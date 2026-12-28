import React from 'react';
import { setMode, useMode } from '../features';
import { ModeCard } from './ModeCard';

/** Switches between pro mode and lite mode. The choice stays on this phone. */
export function FeaturesCard() {
  const pro = useMode() === 'pro';
  return (
    <ModeCard
      title="Features"
      name={pro ? 'Pro mode' : 'Lite mode'}
      detail={pro ? 'Every feature is showing' : 'Muscle recovery is hidden'}
      label="Pro mode"
      on={pro}
      onChange={(on) => setMode(on ? 'pro' : 'lite')}
    />
  );
}
