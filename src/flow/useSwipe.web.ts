import { ComponentRef, RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import type { View } from 'react-native';

const EDGE = 24; // px at the sides of the screen, where iPhones have their own swipe to go back
const OUT_MS = 130;
const IN_MS = 260;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whether something under the finger needs the sideways movement itself, such as a row that scrolls. */
function taken(from: EventTarget | null, page: HTMLElement) {
  for (let e = from as HTMLElement | null; e && e !== page; e = e.parentElement) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.getAttribute('role') === 'slider') return true;
    if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
  }
  return false;
}

/** Moves the highlight in the tab bar along with the finger, in tabs. */
function lead(tabs: number, dragging: boolean) {
  const root = document.documentElement.style;
  root.setProperty('--swipe', `${tabs * 100}%`);
  if (dragging) root.setProperty('--swipe-time', '0ms');
  else root.removeProperty('--swipe-time');
}

/** Swipe left or right anywhere on the page to go to the tab beside it. The page follows the finger. */
export function useSwipe(ref: RefObject<ComponentRef<typeof View> | null>, at: number, count: number, onChange: (to: number) => void) {
  const now = useRef({ at, count, onChange });
  now.current = { at, count, onChange };
  const coming = useRef(0); // 1: the new tab enters from the right, -1: from the left
  const busy = useRef(false);

  // The new tab has just been drawn: let it slide in.
  useLayoutEffect(() => {
    const page = ref.current as unknown as HTMLElement | null;
    const side = coming.current;
    coming.current = 0;
    busy.current = false;
    lead(0, false);
    if (!page) return;
    page.style.transform = '';
    page.style.opacity = '';
    page.getAnimations().forEach((a) => a.cancel());
    if (side && !reducedMotion())
      page.animate(
        [
          { transform: `translateX(${side * 45}%)`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: IN_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
  }, [at, ref]);

  useEffect(() => {
    const page = ref.current as unknown as HTMLElement | null;
    if (!page) return;
    let start: { x: number; y: number; t: number } | null = null;
    let swiping = false;
    let dx = 0;

    const home = () => {
      if (!reducedMotion()) page.animate([{ transform: page.style.transform || 'none' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
      page.style.transform = '';
      lead(0, false);
    };
    const down = (e: TouchEvent) => {
      if (swiping) home(); // a second finger
      swiping = false;
      start = null;
      const { clientX: x, clientY: y } = e.touches[0];
      if (busy.current || e.touches.length > 1 || x < EDGE || x > window.innerWidth - EDGE || taken(e.target, page)) return;
      start = { x, y, t: e.timeStamp };
      dx = 0;
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      const x = e.touches[0].clientX - start.x;
      const y = e.touches[0].clientY - start.y;
      if (!swiping) {
        if (Math.abs(x) < 10 && Math.abs(y) < 10) return;
        // Up or down belongs to the page, which scrolls.
        if (Math.abs(x) < Math.abs(y) * 1.4) {
          start = null;
          return;
        }
        swiping = true;
      }
      if (e.cancelable) e.preventDefault();
      const { at: i, count: n } = now.current;
      const end = x > 0 ? i === 0 : i === n - 1;
      dx = end ? x * 0.2 : x; // nothing on that side: give way only a little
      if (!reducedMotion()) page.style.transform = `translateX(${dx}px)`;
      lead(-dx / page.clientWidth, true);
    };
    const up = (e: TouchEvent) => {
      if (!start || !swiping) {
        start = null;
        return;
      }
      if (e.cancelable) e.preventDefault(); // the end of a swipe is not a tap
      const speed = Math.abs(dx) / Math.max(1, e.timeStamp - start.t);
      start = null;
      swiping = false;
      const side = dx < 0 ? 1 : -1;
      const to = now.current.at + side;
      const far = Math.abs(dx) > page.clientWidth * 0.28 || (Math.abs(dx) > 36 && speed > 0.35);
      if (e.type === 'touchcancel' || !far || to < 0 || to >= now.current.count) return home();
      busy.current = true;
      lead(side, false);
      const change = () => {
        if (!busy.current) return; // another tab was opened meanwhile
        coming.current = side;
        now.current.onChange(to);
      };
      if (reducedMotion()) return change();
      const leave = page.animate(
        [{ transform: page.style.transform, opacity: 1 }, { transform: `translateX(${-side * 60}%)`, opacity: 0 }],
        { duration: OUT_MS, easing: 'ease-in', fill: 'forwards' },
      );
      leave.onfinish = change;
    };

    page.addEventListener('touchstart', down, { passive: true });
    page.addEventListener('touchmove', move, { passive: false });
    page.addEventListener('touchend', up);
    page.addEventListener('touchcancel', up);
    return () => {
      page.removeEventListener('touchstart', down);
      page.removeEventListener('touchmove', move);
      page.removeEventListener('touchend', up);
      page.removeEventListener('touchcancel', up);
    };
  }, [ref]);
}
