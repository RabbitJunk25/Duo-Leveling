import { normalizeCode } from './ids';
import type { LogEntry, Profile } from './types';

// Everything a player has, as one piece of text: copied in one app and pasted in another. It holds the player's own id
// and the party code, so the party sees the same member and the new app is in the same party straight away.

/** What is saved, as it is saved: storage key and JSON. */
export type Saved = Record<string, string>;
export interface Bundle {
  data: Saved;
  look: Record<string, string>; // theme and mode, which the web version keeps apart
}
export interface Found extends Bundle {
  name: string;
  groupCode: string | null;
  days: number; // days with something logged
}

export const PROFILE_KEY = 'duolvl.profile.v1';
export const LOGS_KEY = 'duolvl.logs.v1';

const START = 'DUO-LEVELING-1:';
const END = ':END';

// Letters and digits only, so notes and chat apps can't change quotes or line breaks along the way.
function encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
const decode = (code: string) => new TextDecoder().decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0)));

export const pack = (b: Bundle) => `${START}${encode(JSON.stringify({ at: new Date().toISOString(), ...b }))}${END}`;

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const texts = (x: unknown): Saved =>
  isObject(x) ? Object.fromEntries(Object.entries(x).filter((e): e is [string, string] => typeof e[1] === 'string')) : {};

/** Reads the text back. Returns what is wrong with it when it can't be used. */
export function unpack(text: string): Found | string {
  const from = text.indexOf(START);
  if (from < 0) return "That isn't your progress. In the old app, tap Copy my progress, then come back and paste.";
  const to = text.indexOf(END, from);
  const broken = 'Part of your progress is missing from what you pasted. Copy it again in the old app.';
  if (to < 0) return broken;
  try {
    const all: unknown = JSON.parse(decode(text.slice(from + START.length, to).replace(/\s/g, '')));
    if (!isObject(all)) return broken;
    const data = texts(all.data);
    for (const value of Object.values(data)) JSON.parse(value);
    const profile = JSON.parse(data[PROFILE_KEY] ?? 'null') as Profile | null;
    const logs = JSON.parse(data[LOGS_KEY] ?? '[]') as LogEntry[];
    if (!isObject(profile) || !Array.isArray(logs)) return broken;
    if (!/^[0-9a-f-]{36}$/.test(String(profile.id)) || typeof profile.name !== 'string' || !profile.name) return broken;
    if (profile.groupCode && normalizeCode(profile.groupCode) !== profile.groupCode) return broken;
    return {
      data,
      look: texts(all.look),
      name: profile.name,
      groupCode: profile.groupCode ?? null,
      days: new Set(logs.map((l) => l.day)).size,
    };
  } catch {
    return broken;
  }
}
