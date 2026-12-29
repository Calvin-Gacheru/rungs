import test from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, createHmac, createDecipheriv, verify, createPublicKey, randomBytes } from 'node:crypto';
import * as M from '../js/remind.js';
import { cleanHabit } from '../js/habits.js';
import * as P from '../supabase/functions/reminders/push.js';

const sun = new Date(2026, 11, 27, 18).getTime(), mon = new Date(2026, 11, 28, 18).getTime(), h = (id, name, log = {}) => ({ id, name, icon: 'check', goal: 1, per: 7, log, at: {} });
test('the training reminder keeps quiet on Sundays and after the main workout, not after the morning one', () => {
  assert.equal(M.train({}, [], sun), null); assert.equal(M.train({}, [], mon).title, 'Time to train'); assert.equal(M.train({}, [{ start: mon - 36e5, src: 'day:0' }], mon), null);
  assert.ok(M.train({}, [{ start: mon - 36e5, src: 'c:m-abs:1:1' }], mon));
  assert.equal(M.train({ skips: [{ d: '2026-12-28', why: 'ill' }] }, [], mon), null); assert.ok(M.train({ skips: [{ d: '2026-12-28', why: 'busy' }] }, [], mon)); assert.ok(M.train({ skips: 'x' }, [], mon)); assert.ok(M.train(null, [], mon));
  assert.ok(M.train({}, [{ start: mon - 36e5, src: 'morning' }], mon)); assert.ok(M.train({}, [{ start: mon - 864e5, src: 'day:5' }], mon));
});
test('the habit reminder names what’s left, and says nothing when all is done', () => {
  const k = '2026-12-27';
  assert.equal(M.habits({ habits: [h(1, 'Water', { [k]: 1 })] }, [], sun), null); assert.equal(M.habits(null, [], sun), null);
  assert.deepEqual([M.habits({ habits: [h(1, 'Water'), h(2, 'Read', { [k]: 1 })] }, [], sun)].map(m => [m.title, m.body])[0], ['One habit left today', 'Water.']);
  assert.equal(M.habits({ habits: ['A', 'B', 'C'].map((n, i) => h(i + 1, n)) }, [], sun).body, 'A, B and C.');
  assert.equal(M.habits({ habits: ['A', 'B', 'C', 'D', 'E', 'F'].map((n, i) => h(i + 1, n)) }, [], sun).body, 'A, B, C, D and 2 more.');
});
test('a habit with its own time is named, unless it’s done', () => {
  const k = '2026-12-27', d = { habits: [{ ...h(1, 'Read'), rem: '18:00' }, { ...h(2, 'Water', { [k]: 3 }), goal: 8, rem: '18:00' }, h(3, 'Walk')] };
  assert.equal(M.habit(d, [], sun, [1]).title, 'Read'); assert.equal(M.habit(d, [], sun, [2]).body, '3 of 8 so far today.'); assert.equal(M.habit(d, [], sun, [1, 2]).body, 'Read and Water.');
  assert.equal(M.habit({ habits: [h(1, 'Read', { [k]: 1 })] }, [], sun, [1]), null); assert.equal(M.habit(d, [], sun, []), null); assert.equal(M.habit(d, [], sun, null), null);
  assert.equal(cleanHabit(d.habits[0]).rem, '18:00'); assert.equal('rem' in cleanHabit({ ...h(1, 'A'), rem: '25:00' }), false);
});
test('a phone can read the message, and check who sent it', async () => {
  const ua = createECDH('prime256v1'); ua.generateKeys(); const auth = randomBytes(16), u = b => b.toString('base64url');
  const box = Buffer.from(await P.seal('{"title":"Hé"}', u(ua.getPublicKey()), u(auth))), mac = (k, d) => createHmac('sha256', k).update(d).digest();
  const salt = box.subarray(0, 16), pub = box.subarray(21, 86); assert.equal(box.readUInt32BE(16), 4096); assert.equal(box[20], 65);
  const ikm = mac(mac(auth, ua.computeSecret(pub)), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), pub, Buffer.from([1])])), prk = mac(salt, ikm);
  const key = mac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), iv = mac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12), c = box.subarray(86), d = createDecipheriv('aes-128-gcm', key, iv); d.setAuthTag(c.subarray(-16));
  assert.equal(Buffer.concat([d.update(c.subarray(0, -16)), d.final()]).toString(), '{"title":"Hé"}\x02');
  const keys = await P.newKeys(), v = await P.vapid('https://web.push.apple.com/abc', keys, 'https://x/', 1e12), [, t, k] = /^vapid t=(.+), k=(.+)$/.exec(v), [a, b, s] = t.split('.'), { d: _, ...open } = keys.jwk;
  assert.equal(k, keys.pub); assert.equal(JSON.parse(Buffer.from(b, 'base64url')).aud, 'https://web.push.apple.com');
  assert.ok(verify('sha256', Buffer.from(`${a}.${b}`), { key: createPublicKey({ key: { kty: open.kty, crv: open.crv, x: open.x, y: open.y }, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
});
test('the reminder function’s bundled copy matches the app', async () => {
  const B = await import('../supabase/functions/reminders/lib.js'), d = { habits: [h(1, 'Water'), h(2, 'Read')] };
  assert.deepEqual(B.habits(d, [], sun), M.habits(d, [], sun)); assert.deepEqual(B.train(d, [], mon), M.train(d, [], mon)); assert.deepEqual(B.habit(d, [], sun, [1]), M.habit(d, [], sun, [1])); assert.equal(typeof B.wallTime(sun, 'Africa/Nairobi'), 'number');
});

test('a push carries no Topic, which Apple can reject', async () => {
  const e = createECDH('prime256v1'); e.generateKeys(); const real = globalThis.fetch; let got; globalThis.fetch = async (u, o) => { got = o.headers; return { ok: true, status: 201 }; };
  try { assert.equal(await P.push({ endpoint: 'https://web.push.apple.com/x', p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') }, { title: 'a', body: 'b', tag: 'timer-1-0', ttl: '60' }, await P.newKeys(), 'https://example.com'), 201); } finally { globalThis.fetch = real; }
  assert.ok(!('Topic' in got)); assert.equal(got.TTL, '60'); assert.equal(got.Urgency, 'high');
});
