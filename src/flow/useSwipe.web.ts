import { ComponentRef, RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import type { View, ViewStyle } from 'react-native';
import type { Swipe } from './useSwipe';

// px at the sides of the screen, where iPhones have their own swipe to go back. Android keeps its own edges to itself.
const EDGE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 24 : 0;
const GAP = 14; // px between two cards

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whether something under the finger needs the sideways movement itself, such as a row that scrolls. */
function taken(from: EventTarget | null, page: HTMLElement) {
  for (let e = from as HTMLElement | null; e && e !== page; e = e.parentElement) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.getAttribute('role') === 'slider') return true;
    if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
  }
  return false;
}

/** Where a page lies: 0 for the open one, -1 and 1 for the ones beside it. `--lift` goes from 0 (at rest) to 1 (a loose card). */
export const cardStyle = (side: number) =>
  ({
    transform: `translateX(calc(${side} * (100% + ${GAP}px))) scale(calc(1 - 0.045 * var(--lift, 0)))`,
    borderRadius: 'calc(34px * var(--lift, 0))',
  }) as unknown as ViewStyle;

/** Swipe left or right anywhere on the page: it slides out as a card, and the tab beside it slides in. */
export function useSwipe(ref: RefObject<ComponentRef<typeof View> | null>, swipe: Swipe) {
  const now = useRef(swipe);
  now.current = swipe;
  const reset = useRef(() => {});

  // The card that slid in is now the open tab, and lies where the old one was: nothing seems to move.
  useLayoutEffect(() => reset.current(), [swipe.at]);

  useEffect(() => {
    const track = ref.current as unknown as HTMLElement | null;
    if (!track) return;
    const root = document.documentElement.style;
    let start: { x: number; y: number; t: number; from: number } | null = null;
    let swiping = false;
    let peek: number | null = null;
    let dx = 0;
    let last = { x: 0, t: 0 };
    let speed = 0; // px a millisecond
    let frame = 0;
    let finish: (() => void) | null = null; // set while the cards slide on by themselves

    const step = () => track.clientWidth + GAP;
    const show = (tab: number | null) => {
      if (tab === peek) return;
      peek = tab;
      now.current.onPeek(tab);
    };
    const draw = (x: number) => {
      dx = x;
      const away = Math.min(Math.abs(x), Math.abs(step() - Math.abs(x)));
      track.style.transform = `translateX(${x}px)`;
      track.style.setProperty('--lift', String(Math.min(1, away / (step() * 0.16))));
      // The highlight in the tab bar moves along.
      root.setProperty('--swipe', `${(-x / step()) * 100}%`);
      root.setProperty('--swipe-time', '0ms');
    };
    const rest = () => {
      cancelAnimationFrame(frame);
      finish = null;
      if (swiping) start = null; // but a touch that has just begun may still become the next swipe
      swiping = false;
      dx = 0;
      track.style.transform = '';
      track.style.willChange = '';
      track.style.removeProperty('--lift');
      root.removeProperty('--swipe');
      root.removeProperty('--swipe-time');
      show(null);
    };
    reset.current = rest;

    /** Lets the cards slide on from where the finger left them, at the speed it had. */
    const slide = (to: number, done: () => void) => {
      const from = dx;
      const ms = Math.max(170, Math.min(340, Math.abs(to - from) / Math.max(Math.abs(speed), 0.9)));
      const began = performance.now();
      finish = () => {
        cancelAnimationFrame(frame);
        finish = null;
        done();
      };
      const tick = (t: number) => {
        const p = Math.min(1, Math.max(0, (t - began) / ms));
        draw(from + (to - from) * (1 - (1 - p) ** 3));
        if (p < 1) frame = requestAnimationFrame(tick);
        else finish?.();
      };
      frame = requestAnimationFrame(tick);
    };

    // A touch keeps reporting to the element it began on, even when that page has made way for the next one.
    let held: HTMLElement | null = null;
    const follow = (el: HTMLElement | null) => {
      held?.removeEventListener('touchmove', move);
      held?.removeEventListener('touchend', up);
      held?.removeEventListener('touchcancel', up);
      held = el;
      held?.addEventListener('touchmove', move, { passive: false });
      held?.addEventListener('touchend', up);
      held?.addEventListener('touchcancel', up);
    };
    const down = (e: TouchEvent) => {
      if (swiping) {
        swiping = false; // a second finger
        slide(0, rest);
      }
      start = null;
      if (e.touches.length > 1) return;
      finish?.(); // swiping on before the last card has landed
      const { clientX: x, clientY: y } = e.touches[0];
      if (x < EDGE || x > window.innerWidth - EDGE || taken(e.target, track.parentElement!)) return;
      start = { x, y, t: e.timeStamp, from: x };
      follow(e.target as HTMLElement);
      last = { x, t: e.timeStamp };
      speed = 0;
    };
    let seen: Event | null = null; // one event can arrive twice: at the element and at the frame
    const move = (e: TouchEvent) => {
      if (!start || e === seen) return;
      seen = e;
      const at = e.touches[0].clientX;
      const x = at - start.x;
      const y = e.touches[0].clientY - start.y;
      if (!swiping) {
        if (Math.abs(x) < 10 && Math.abs(y) < 10) return;
        // Up or down belongs to the page, which scrolls.
        if (Math.abs(x) < Math.abs(y) * 1.1) {
          start = null;
          return;
        }
        swiping = true;
        start.x = at - Math.sign(x); // begin under the finger, without a jump
        track.style.willChange = 'transform';
      }
      if (e.cancelable) e.preventDefault();
      if (e.timeStamp > last.t) speed = speed * 0.4 + ((at - last.x) / (e.timeStamp - last.t)) * 0.6;
      last = { x: at, t: e.timeStamp };
      if (reducedMotion()) {
        dx = at - start.x;
        return;
      }
      const moved = at - start.x;
      const to = now.current.at + (moved < 0 ? 1 : -1);
      const there = to >= 0 && to < now.current.count;
      show(there ? to : null);
      draw(there ? Math.max(-step(), Math.min(step(), moved)) : moved * 0.2); // nothing on that side: give way only a little
    };
    const up = (e: TouchEvent) => {
      const was = swiping && start;
      start = null;
      swiping = false;
      if (!was) return;
      if (e.cancelable) e.preventDefault(); // the end of a swipe is not a tap
      if (e.timeStamp - last.t > 90) speed = 0; // the finger had stopped
      const side = dx < 0 ? 1 : -1;
      const to = now.current.at + side;
      const there = to >= 0 && to < now.current.count;
      const onwards = -side * speed; // above 0 in the direction of the swipe
      const whole = Math.abs(last.x - was.from); // with the first bit, before it was clear that this is a swipe
      const flick = whole > 45 && whole / Math.max(1, e.timeStamp - was.t) > 0.25;
      const go = there && e.type !== 'touchcancel' && onwards > -0.15 && (Math.abs(dx) > step() * 0.25 || onwards > 0.3 || flick);
      if (reducedMotion()) {
        rest();
        if (go) now.current.onChange(to);
      } else if (go) slide(-side * step(), () => now.current.onChange(to));
      else slide(0, rest);
    };

    // The frame around the cards stays where it is, so it feels every touch, also while they slide.
    const frameBox = track.parentElement!;
    frameBox.addEventListener('touchstart', down, { passive: true });
    // Chrome looks at the first touch whether anyone may want to stop its own scrolling, so this one is always here.
    frameBox.addEventListener('touchmove', move, { passive: false });
    frameBox.addEventListener('touchend', up);
    frameBox.addEventListener('touchcancel', up);
    return () => {
      rest();
      follow(null);
      frameBox.removeEventListener('touchstart', down);
      frameBox.removeEventListener('touchmove', move);
      frameBox.removeEventListener('touchend', up);
      frameBox.removeEventListener('touchcancel', up);
    };
  }, [ref]);
}
