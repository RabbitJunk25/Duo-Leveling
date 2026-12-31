import React, { ReactNode } from 'react';
import { View } from 'react-native';

/** A ring that fills from the top. Each half is a half ring that turns out from behind its own edge. */
export function ProgressRing({
  share,
  size,
  line,
  color,
  children,
}: {
  share: number;
  size: number;
  line: number;
  color: string;
  children?: ReactNode;
}) {
  const p = Math.max(0, Math.min(1, share));
  const ring = {
    position: 'absolute',
    top: 0,
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: line,
    borderColor: 'transparent',
  } as const;
  const half = (side: 'left' | 'right', degrees: number) => {
    // The right window holds a ring whose left half is drawn, so nothing shows until it turns.
    const hidden = side === 'right' ? { borderLeftColor: color, borderBottomColor: color } : { borderRightColor: color, borderTopColor: color };
    const at = side === 'right' ? { right: 0 } : { left: 0 };
    return (
      <View style={[{ position: 'absolute', top: 0, width: size / 2, height: size, overflow: 'hidden' }, at]}>
        {/* The two coloured borders make a half ring that is turned by 45 degrees. */}
        <View style={[ring, at, hidden, { transform: [{ rotate: `${degrees + 45}deg` }] }]} />
      </View>
    );
  };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[ring, { left: 0, borderColor: 'rgba(255, 255, 255, 0.09)' }]} />
      {p > 0 ? half('right', Math.min(p, 0.5) * 360) : null}
      {p > 0.5 ? half('left', (p - 0.5) * 360) : null}
      {children}
    </View>
  );
}
