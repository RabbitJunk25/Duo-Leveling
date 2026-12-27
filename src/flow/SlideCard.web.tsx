import { ComponentRef, useLayoutEffect, useRef } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { rest as drawings } from '../fx/rest';
import { colors } from '../theme';
import type { SlideCardProps } from './SlideCard';

export const SLIDES = true;

const IN = { duration: 340, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }; // the curve of an iPhone's own pages
const OUT = { duration: 260, easing: 'cubic-bezier(0.4, 0, 0.7, 0.6)' };
const css = (style: object) => style as unknown as ViewStyle;

/** A page on a card. It slides in from the right over the tabs, which grow dim, and away to the right when it is closed. */
export function SlideCard({ leaving, onGone, children }: SlideCardProps) {
  const card = useRef<ComponentRef<typeof View>>(null);
  const shade = useRef<ComponentRef<typeof View>>(null);
  const gone = useRef(onGone);
  gone.current = onGone;

  useLayoutEffect(() => {
    const el = card.current as unknown as HTMLElement;
    const dim = shade.current as unknown as HTMLElement;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (leaving) gone.current();
      return;
    }
    // Closed while it was still coming in: it turns around where it is.
    const at = leaving ? getComputedStyle(el).transform : 'translateX(100%)';
    const light = leaving ? getComputedStyle(dim).opacity : '0';
    for (const x of [el, dim]) x.getAnimations().forEach((a) => a.cancel());
    const how: KeyframeAnimationOptions = { ...(leaving ? OUT : IN), fill: leaving ? 'forwards' : 'none' };
    drawings.sliding = true;
    const move = el.animate([{ transform: at }, { transform: leaving ? 'translateX(100%)' : 'none' }], how);
    dim.animate([{ opacity: light }, { opacity: leaving ? 0 : 1 }], how);
    const end = () => {
      drawings.sliding = false;
    };
    move.onfinish = () => {
      end();
      if (leaving) gone.current();
    };
    return () => {
      move.onfinish = null;
      end();
    };
  }, [leaving]);

  return (
    <View style={[StyleSheet.absoluteFill, s.frame]} pointerEvents={leaving ? 'none' : 'auto'}>
      <View ref={shade} style={[StyleSheet.absoluteFill, s.shade]} />
      <View ref={card} style={[StyleSheet.absoluteFill, s.card]}>
        <View style={s.page}>{children}</View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // It covers the strip with the home indicator too, as the tabs behind it do.
  frame: { overflow: 'hidden', ...css({ bottom: 'calc(-1 * env(safe-area-inset-bottom, 0px))' }) },
  shade: { backgroundColor: 'rgba(0, 0, 0, 0.5)', ...css({ willChange: 'opacity' }) },
  card: {
    backgroundColor: colors.bg,
    ...css({
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      willChange: 'transform',
      boxShadow: '-12px 0 36px rgba(0, 0, 0, 0.45), inset 1px 0 0 rgba(255, 255, 255, 0.08)',
    }),
    borderTopLeftRadius: 28,
    borderBottomLeftRadius: 28,
  },
  page: { flex: 1, overflow: 'hidden', borderTopLeftRadius: 28 },
});
