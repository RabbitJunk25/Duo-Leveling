/**
 * A colour that the theme can change. On the web it is a CSS variable, so the whole app follows at once without being drawn
 * again. The value here is the one of dark mode. Those of OLED mode are in public/index.html.
 */
const web = typeof document !== 'undefined';
const themed = (name: string, dark: string) => (web ? `var(--${name}, ${dark})` : dark);

export const colors = {
  bg: themed('bg', '#0A1120'),
  bgAlt: themed('bg-alt', '#0C1528'),
  card: themed('card', '#121C33'),
  raised: themed('raised', '#1A2745'),
  inset: themed('inset', '#0B1428'), // inputs, and the track of a choice
  edge: themed('edge', '#2A3C62'),
  picked: themed('picked', '#274070'),
  hair: 'rgba(255, 255, 255, 0.08)',
  panel: themed('panel', 'rgba(12, 24, 48, 0.92)'),
  panelEdge: '#2A7FFF',
  glow: '#4FC3FF',
  glowSoft: 'rgba(79, 195, 255, 0.18)',
  text: '#EFF4FF',
  textDim: '#9FB0CE',
  rival: '#A98BFF',
  rivalSoft: 'rgba(169, 139, 255, 0.18)',
  success: '#4DFFB8',
  danger: '#FF6B86',
  gold: '#FFD166',
  fire: '#FF8A4C',
  line: themed('line', '#2B5A9E'),
  ink: '#04121F', // on a bright colour
  windowTop: themed('window-top', '#17315F'), // the two ends of the shade on a SystemWindow
  windowEnd: themed('window-end', '#0F1C38'),
  windowEdge: themed('window-edge', 'rgba(59, 120, 194, 0.4)'),
  rule: themed('rule', '#1b3560'), // between rows
  tile: themed('tile', '#1A2D54'), // behind a small picture
  button: themed('button', '#0f2547'),
  guideTop: themed('guide-top', '#152848'), // behind the figure that shows an exercise
  guideMid: themed('guide-mid', '#1D3565'),
  bubble: themed('bubble', '#132c56'),
  bar: themed('bar', '#2C4577'), // in a chart, not lit
  tick: themed('tick', '#4B6190'), // around an empty box
  stage: themed('stage', '#050914'), // behind training and celebrations
};

/** OLED mode draws a neon line around every card. Dark mode has none. */
export const cardRing = web ? { boxShadow: 'var(--card-ring, none)' } : null;
export const windowGlow = web ? { boxShadow: 'var(--window-glow, none)' } : null;
/** The coloured brackets at the corners of a SystemWindow, which make way for that line. */
export const brackets = web ? { opacity: 'var(--brackets, 1)' as unknown as number } : null;

export type ThemeName = 'dark' | 'oled';
/** The theme can be changed on the web version only. */
export const canChangeTheme = web;
const KEY = 'duo.theme'; // public/index.html reads it too, before anything is drawn

export const currentTheme = (): ThemeName => (web && document.documentElement.dataset.theme === 'oled' ? 'oled' : 'dark');

export function setTheme(to: ThemeName) {
  if (!web) return;
  if (to === 'oled') document.documentElement.dataset.theme = 'oled';
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', to === 'oled' ? '#000000' : '#0A1120');
  try {
    localStorage.setItem(KEY, to);
  } catch {
    // Without storage the choice lasts until the app is closed.
  }
}

// Loaded in App.tsx. Never add fontWeight to these: Android would fall back to its own font.
export const display = 'ChakraPetch_600SemiBold';
export const displayBold = 'ChakraPetch_700Bold';

export const rankColors: Record<string, string> = {
  E: '#8FA3BF',
  D: '#6EE7B7',
  C: '#4FC3FF',
  B: '#A07BFF',
  A: '#FF7AB6',
  S: '#FFD166',
};
