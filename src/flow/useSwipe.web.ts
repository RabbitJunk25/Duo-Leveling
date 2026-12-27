import { ComponentRef, RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import type { View, ViewStyle } from 'react-native';
import { rest as drawings } from '../fx/rest';
import type { Swipe } from './useSwipe';

// To stay smooth, a swipe only moves whole layers: the row of cards, the cards and the highlight in the bar. That needs no
// new layout, styles or painting. So nothing here may use CSS variables on a parent or change a size on every frame.

// px at the sides of the screen, where iPhones have their own swipe to go back. Android keeps its own edges to itself.
const EDGE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 24 : 0;
const GAP = 14; // px between two cards
const SHRINK = 0.04;
const ROUND = '28px';
const STEPS = 14; // of the last bit, after the finger has let go

export const BAR_LENS = 'tab-lens'; // the id of the highlight in the bar

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whether something under the finger needs the sideways movement itself, such as a row that scrolls. */
function taken(from: EventTarget | null, page: HTMLElement) {
  for (let e = from as HTMLElement | null; e && e !== page; e = e.parentElement) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.getAttribute('role') === 'slider') return true;
    // The cheap question first: asking for the width can make the browser lay out the page.
    if (/auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1) return true;
  }
  return false;
}

const css = (style: object) => style as unknown as ViewStyle;
/** Where a page lies: 0 for the open one, -1 and 1 for the ones beside it. */
export const cardStyle = (side: number) =>
  css({ translate: `calc(${side} * (100% + ${GAP}px))`, willChange: 'transform', contain: 'strict', transition: 'border-radius 140ms' });
export const trackStyle = css({ willChange: 'transform' });

/** Swipe left or right anywhere on the page: it slides out as a card, and the tab beside it slides in. */
export function useSwipe(ref: RefObject<ComponentRef<typeof View> | null>, swipe: Swipe) {
  const now = useRef(swipe);
  now.current = swipe;
  const landed = useRef(() => {});

  // The card that slid in is now the open tab, and lies where the old one was: nothing seems to move.
  useLayoutEffect(() => landed.current(), [swipe.at]);

  useEffect(() => {
    const track = ref.current as unknown as HTMLElement | null;
    if (!track) return;
    let start: { x: number; y: number; t: number; from: number } | null = null;
    let swiping = false;
    let moving = false; // the cards are loose: from the first bit of a swipe until they lie still
    let step = 0; // px from one tab to the next
    let dx = 0;
    let last = { x: 0, t: 0 };
    let speed = 0; // px a millisecond
    let running: Animation[] = [];
    let finish: (() => void) | null = null; // set while the cards slide on by themselves
    let cards: HTMLElement[] = [];
    let lens: HTMLElement | null = null;

    const scaleAt = (x: number) => 1 - SHRINK * Math.min(1, Math.min(Math.abs(x), Math.abs(step - Math.abs(x))) / (step * 0.16));
    const trackAt = (x: number) => `translate3d(${x}px, 0, 0)`;
    const lensAt = (x: number) => `${(-x / step) * 100}% 0`;

    const loosen = () => {
      moving = true;
      drawings.sliding = true;
      step = track.clientWidth + GAP;
      lens = document.getElementById(BAR_LENS);
    };
    const draw = (x: number) => {
      dx = x;
      // The cards can change on the way: the next one may only just have been drawn.
      if (cards.length !== track.children.length) {
        cards = [...track.children] as HTMLElement[];
        for (const c of cards) c.style.borderRadius = ROUND;
      }
      track.style.transform = trackAt(x);
      const scale = scaleAt(x);
      for (const c of cards) c.style.transform = `scale(${scale})`;
      if (lens) lens.style.translate = lensAt(x);
    };
    const halt = () => {
      for (const a of running) a.cancel();
      running = [];
      finish = null;
    };
    const rest = () => {
      halt();
      if (swiping) start = null; // but a touch that has just begun may still become the next swipe
      swiping = false;
      dx = 0;
      if (!moving) return;
      moving = false;
      drawings.sliding = false;
      track.style.transform = '';
      for (const c of [...track.children] as HTMLElement[]) {
        c.style.transform = '';
        c.style.borderRadius = '';
      }
      cards = [];
      if (lens) {
        // The bar has marked the new tab by now. The highlight is there already, so it must not travel again.
        const { transition } = lens.style;
        lens.style.transition = 'none';
        lens.style.translate = '';
        void lens.offsetWidth;
        lens.style.transition = transition;
      }
    };
    landed.current = rest;

    /** Lets the cards slide on from where the finger left them, at the speed it had. The browser moves them by itself. */
    const slide = (to: number, done: () => void) => {
      const from = dx;
      const ms = Math.max(140, Math.min(260, (Math.abs(to - from) / Math.max(Math.abs(speed), 1.1)) * 1.2));
      const path = Array.from({ length: STEPS + 1 }, (_, i) => from + (to - from) * (1 - (1 - i / STEPS) ** 3));
      const run = (el: HTMLElement | null, frames: Keyframe[]) => {
        if (el) running.push(el.animate(frames, { duration: ms, fill: 'forwards' }));
      };
      run(track, path.map((x) => ({ transform: trackAt(x) })));
      for (const c of cards) run(c, path.map((x) => ({ transform: `scale(${scaleAt(x)})` })));
      run(lens, path.map((x) => ({ translate: lensAt(x) })));
      finish = () => {
        finish = null;
        done();
      };
      running[0].onfinish = () => finish?.();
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
        if (!reducedMotion()) loosen();
      }
      if (e.cancelable) e.preventDefault();
      if (e.timeStamp > last.t) speed = speed * 0.4 + ((at - last.x) / (e.timeStamp - last.t)) * 0.6;
      last = { x: at, t: e.timeStamp };
      const moved = at - start.x;
      if (!moving) {
        dx = moved;
        return;
      }
      const to = now.current.at + (moved < 0 ? 1 : -1);
      const there = to >= 0 && to < now.current.count;
      if (there) now.current.onNeed(to);
      draw(there ? Math.max(-step, Math.min(step, moved)) : moved * 0.2); // nothing on that side: give way only a little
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
      const go =
        there &&
        e.type !== 'touchcancel' &&
        onwards > -0.15 &&
        (Math.abs(dx) > track.clientWidth * 0.25 || onwards > 0.3 || flick);
      if (!moving) {
        dx = 0;
        if (go) now.current.onChange(to);
      } else if (go) slide(-side * step, () => now.current.onChange(to));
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
