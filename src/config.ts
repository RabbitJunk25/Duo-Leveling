// The challenge rules.
export const PUSHUP_GOAL = 20;
export const ABS_GOAL = 30;
// Seasons are calendar years. Everything before the first one is the warm-up.
export const SEASON_FIRST_YEAR = 2027;
export const WARMUP_FIRST = '2026-12-16';

export const MAX_MEMBERS = 10;

// The party relay, a free Cloudflare Worker. This is the one of the original app (Shadow-Steel/Duo-Leveling), so both
// versions can share a party. Keep what is sent to it (src/relay.ts, PlayerState) the same as in the original.
export const RELAY_URL: string = process.env.EXPO_PUBLIC_RELAY_URL || 'https://duo-relay.duoleveling-party.workers.dev';
// Where the web version lives. The Android app opens it to turn on party alerts.
export const APP_URL: string = process.env.EXPO_PUBLIC_APP_URL || 'https://rabbitjunk25.github.io/Duo-Leveling/';
