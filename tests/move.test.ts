import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Found, LOGS_KEY, pack, PROFILE_KEY, unpack } from '../src/move';
import { log } from './helpers';

const profile = { id: '0f8fad5b-d9cb-469f-a165-70867728950e', name: 'Zoë 💪', groupCode: 'K7QX2MPA9R', createdAt: '2026-12-16T10:00:00Z' };
const logs = Array.from({ length: 400 }, (_, i) => log(`2027-0${1 + (i % 9)}-1${i % 5}`, 20, 30));
const bundle = {
  data: { [PROFILE_KEY]: JSON.stringify(profile), [LOGS_KEY]: JSON.stringify(logs), 'duolvl.notes.v1': '{"2027-01-01":{"text":"“Hard” day\\n","shared":false}}' },
  look: { 'duo.mode': 'lite' },
};

test('progress comes back the same, also from a note with line breaks and other text', () => {
  const code = pack(bundle);
  for (const pasted of [code, `My backup:\n${code.replace(/(.{70})/g, '$1\n').replace('DUO-LEVELING-1:', 'DUO-LEVELING-1:')}\nthanks`]) {
    const r = unpack(pasted) as Found;
    assert.ok(typeof r !== 'string', String(r));
    assert.deepEqual(r.data, bundle.data);
    assert.deepEqual(r.look, bundle.look);
    assert.deepEqual([r.name, r.groupCode, r.days], ['Zoë 💪', 'K7QX2MPA9R', new Set(logs.map((l) => l.day)).size]);
  }
});

test('text that is something else, cut off or damaged is refused', () => {
  const code = pack(bundle);
  const without = (p: object) => pack({ ...bundle, data: { ...bundle.data, [PROFILE_KEY]: JSON.stringify(p) } });
  for (const x of ['', 'K7QX2-MPA9R', code.slice(0, 900), `${code.slice(0, 900)}:END`, pack({ data: {}, look: {} }), without({ ...profile, id: 'x' }), without({ ...profile, groupCode: '../x' })])
    assert.equal(typeof unpack(x), 'string', x.slice(0, 30));
});
