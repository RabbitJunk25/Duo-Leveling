import AsyncStorage from '@react-native-async-storage/async-storage';
import { CoachData, emptyCoach } from './coach/data';
import { DuelHistory } from './duo';
import { emptyFit, FitData, goalsFromCoach } from './fit/data';
import { readGoal } from './fit/goals';
import { dayKey } from './logic';
import { Bundle, LOGS_KEY, PROFILE_KEY } from './move';
import { ExtraEntry, GroupState, LogEntry, Notes, Profile } from './types';
import { emptyWatch, WatchData } from './watch/data';

const K = {
  profile: PROFILE_KEY,
  logs: LOGS_KEY,
  extras: 'duolvl.extras.v1',
  notes: 'duolvl.notes.v1',
  group: 'duolvl.group.v2',
  meta: 'duolvl.meta.v1',
  duels: 'duolvl.duels.v1',
  seen: 'duolvl.seen.v1',
  training: 'duolvl.training.v1',
  coach: 'duolvl.coach.v1',
  fit: 'duolvl.fit.v1',
  watch: 'duolvl.watch.v1',
};

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const write = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value));

export const loadProfile = () => read<Profile | null>(K.profile, null);
export const saveProfile = (p: Profile) => write(K.profile, p);

export const loadLogs = () => read<LogEntry[]>(K.logs, []);
export const saveLogs = (l: LogEntry[]) => write(K.logs, l);

export const loadExtras = () => read<ExtraEntry[]>(K.extras, []);
export const saveExtras = (e: ExtraEntry[]) => write(K.extras, e);

export const loadNotes = () => read<Notes>(K.notes, {});
export const saveNotes = (n: Notes) => write(K.notes, n);

export const emptyGroup: GroupState = { players: [], lastSync: null };
export const loadGroup = () => read<GroupState>(K.group, emptyGroup);
export const saveGroup = (g: GroupState) => write(K.group, g);

/** Bookkeeping for the relay: what was last published, alerts not yet sent, etc. */
export interface Meta {
  lastPublishedHash?: string;
  pushKey?: string; // the reminder and subscription the relay knows (web version only)
  pendingAlertDay?: string;
  pendingLateDay?: string; // yesterday, cleared late, party not told yet
  leaving?: string; // code of a party that hasn't heard yet that this player left
}
export const loadMeta = () => read<Meta>(K.meta, {});
export const saveMeta = (m: Meta) => write(K.meta, m);

export const loadDuels = () => read<DuelHistory>(K.duels, {});
export const saveDuels = (d: DuelHistory) => write(K.duels, d);

/** Celebrations that were already shown. */
export interface Seen {
  duoDay?: string;
  trophies: string[];
}
export const loadSeen = () => read<Seen>(K.seen, { trophies: [] });
export const saveSeen = (s: Seen) => write(K.seen, s);

/** Choices remembered from the last training: seconds per rep, seconds of rest, and the coach's voice. */
export interface TrainingPrefs {
  pace: number;
  rest: number;
  voice: boolean;
}
export const loadTraining = () => read<TrainingPrefs>(K.training, { pace: 2.5, rest: 120, voice: true });
export const saveTraining = (t: TrainingPrefs) => write(K.training, t);

export const loadCoach = async () => ({ ...emptyCoach, ...(await read<Partial<CoachData>>(K.coach, {})) });
export const saveCoach = (c: CoachData) => write(K.coach, c);

/** Goals used to live with the coach. The first start of this version brings them over. */
export async function loadFit(coach: CoachData): Promise<FitData> {
  const saved = await read<Partial<FitData> | null>(K.fit, null);
  if (saved) return { ...emptyFit, ...saved };
  const goals = goalsFromCoach(coach, dayKey(), readGoal);
  const fit = { ...emptyFit, goals, main: goals[0]?.id ?? null };
  if (goals.length) await saveFit(fit); // they start today, not on every start until something changes
  return fit;
}
export const saveFit = (f: FitData) => write(K.fit, f);

export const loadWatch = async () => ({ ...emptyWatch, ...(await read<Partial<WatchData>>(K.watch, {})) });
export const saveWatch = (w: WatchData) => write(K.watch, w);

// ---- Moving to another app -------------------------------------------------------------

// What this phone and the relay know of each other stays behind: the new app asks for it afresh.
const MOVED = Object.values(K).filter((k) => k !== K.group && k !== K.meta);
const LOOKS: Record<string, string[]> = { 'duo.theme': ['dark', 'oled'], 'duo.mode': ['lite', 'pro'] };

export async function exportSaved(): Promise<Bundle> {
  const pairs = (await AsyncStorage.multiGet(MOVED)).filter((x): x is [string, string] => x[1] !== null);
  const look: Record<string, string> = {};
  for (const key of Object.keys(LOOKS)) {
    const value = typeof localStorage !== 'undefined' && localStorage.getItem(key);
    if (value) look[key] = value;
  }
  return { data: Object.fromEntries(pairs), look };
}

/** Puts it in place of everything that is here. */
export async function importSaved({ data, look }: Bundle) {
  const before = await exportSaved();
  const put = (d: Bundle['data']) => AsyncStorage.multiSet(MOVED.filter((k) => k in d).map((k) => [k, d[k]]));
  await resetAll();
  try {
    await put(data);
  } catch (e) {
    await resetAll();
    await put(before.data);
    throw e;
  }
  if (typeof localStorage === 'undefined') return;
  for (const [key, allowed] of Object.entries(LOOKS)) if (allowed.includes(look[key])) localStorage.setItem(key, look[key]);
}

export async function resetAll() {
  await AsyncStorage.multiRemove(Object.values(K));
}
