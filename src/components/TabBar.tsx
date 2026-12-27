import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { themed } from '../theme';
import { BAR_LENS } from '../flow/useSwipe';
import { Icon, IconName } from './icons';

const WEB = Platform.OS === 'web';
const wants = (query: string) => WEB && typeof matchMedia === 'function' && matchMedia(query).matches;

/** Styles that only a browser knows, such as the blur behind the glass. */
const web = (style: object) => (WEB ? (style as ViewStyle) : null);

const HEIGHT = 64;
// Apple's dark mode: neutral greys, white labels, and the brighter system blue, which still reads over the app's blue buttons.
const LIT = '#409CFF';
const LABEL = '#FFFFFF';
const GREY = '#1C1C1E';
const HOME = 'env(safe-area-inset-bottom, 0px)'; // the strip with an iPhone's home indicator
/** How much room a page leaves at its end, so its last card can be scrolled clear of the bar. */
export const TAB_BAR_ROOM = (WEB ? `calc(${HEIGHT + 44}px + ${HOME})` : HEIGHT + 44) as number;
/** The tabs run on behind the home indicator, below the padding of the page (see public/index.html). */
export const bleed = web({ marginBottom: `calc(-1 * ${HOME})` });

/** The tabs in a bar of glass that floats over the page: what scrolls behind it shines through. */
export function TabBar<T extends IconName>({
  tabs,
  value,
  lit = value,
  onChange,
}: {
  tabs: readonly { key: T; label: string }[];
  value: T;
  lit?: T; // the one in colour, which during a swipe can already be the next
  onChange: (key: T) => void;
}) {
  const solid = !WEB || wants('(prefers-reduced-transparency: reduce)');
  const still = wants('(prefers-reduced-motion: reduce)');
  const at = tabs.findIndex((t) => t.key === value);
  return (
    <View style={[s.float, web({ bottom: `max(14px, calc(${HOME} - 8px))` })]} pointerEvents="box-none">
      <View style={[s.bar, shade]} accessibilityRole="tablist">
        {/* A blur fades out along its own edges, so it reaches past the bar and is cut to its shape. */}
        <View style={s.cut} pointerEvents="none">
          <View id="bar-blur" style={[s.blur, blur]} />
          <View style={[StyleSheet.absoluteFill, s.tint, solid && s.solid, shine]} />
        </View>
        <View
          id={BAR_LENS}
          pointerEvents="none"
          style={[
            s.drop,
            web({ willChange: 'transform' }),
            { width: `${100 / tabs.length}%`, transform: [{ translateX: `${at * 100}%` }] },
            !still && web({ transition: 'transform 420ms cubic-bezier(0.3, 1.35, 0.5, 1)' }),
          ]}
        >
          <View style={[s.lens, lens]} />
        </View>
        {tabs.map((t) => {
          const active = t.key === lit;
          return (
            <Pressable
              key={t.key}
              style={({ pressed }) => [
                s.tab,
                !still && web({ transition: 'transform 180ms ease-out' }),
                pressed && { transform: [{ scale: 0.92 }] },
              ]}
              onPress={() => onChange(t.key)}
              accessibilityRole="tab"
              aria-selected={t.key === value}
            >
              <Icon name={t.key} size={24} color={active ? LIT : LABEL} />
              <Text style={[s.label, active && { color: LIT }]} numberOfLines={1}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Light falls on glass from above: bright along the top edge, a faint one below, and a soft shine across.
const BLUR = 'blur(14px) saturate(170%)';
const blur = web({ backdropFilter: BLUR, WebkitBackdropFilter: BLUR });
const shine = web({
  backgroundImage:
    'var(--bar-shine, linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 38%, rgba(255,255,255,0.02) 70%, rgba(255,255,255,0.08) 100%))',
  borderRadius: HEIGHT / 2,
  boxShadow: [
    'inset 0 1px 0.5px rgba(255,255,255,0.5)',
    'inset 0 -1px 0.5px rgba(255,255,255,0.18)',
    'inset 1px 0 0.5px rgba(255,255,255,0.14)',
    'inset -1px 0 0.5px rgba(255,255,255,0.14)',
    'inset 0 0 14px rgba(255,255,255,0.05)',
  ].join(', '),
});
const shade = web({ boxShadow: '0 10px 30px rgba(0,0,0,0.42), 0 2px 8px rgba(0,0,0,0.3)' });
const lens = web({
  backgroundImage: 'var(--lens-shine, linear-gradient(180deg, rgba(255,255,255,0.12), rgba(255,255,255,0.03)))',
  boxShadow: [
    'inset 0 1px 0.5px rgba(255,255,255,0.42)',
    'inset 0 -1px 0.5px rgba(255,255,255,0.14)',
    '0 2px 10px rgba(0,0,0,0.18)',
  ].join(', '),
});

const s = StyleSheet.create({
  float: { position: 'absolute', left: 16, right: 16, bottom: 14, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 440,
    height: HEIGHT,
    paddingVertical: 5,
    borderRadius: HEIGHT / 2,
  },
  cut: { ...StyleSheet.absoluteFill, borderRadius: HEIGHT / 2, overflow: 'hidden' },
  blur: { position: 'absolute', top: -48, right: -48, bottom: -48, left: -48 },
  tint: { backgroundColor: themed('bar-tint', 'rgba(28, 28, 30, 0.62)') },
  // Without the blur, letters behind the bar would run through its own.
  solid: { backgroundColor: GREY },
  drop: { position: 'absolute', top: 5, bottom: 5, left: 0, paddingHorizontal: 5 },
  lens: { flex: 1, borderRadius: HEIGHT / 2, backgroundColor: themed('lens-tint', 'rgba(58, 58, 60, 0.6)') },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  label: {
    color: LABEL,
    fontFamily: WEB ? '-apple-system, BlinkMacSystemFont, system-ui, sans-serif' : undefined,
    fontSize: 11,
    fontWeight: '600',
  },
});
