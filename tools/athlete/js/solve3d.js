// Turns the flat poses in poses.js into poses for a real-sized body, in metres: x is the way he faces when standing, y is up, z is his right.
// The flat figure has cartoon proportions, so joint positions can't be copied. Angles are kept, and whatever touches the floor,
// a bar, a wall or a box is made to touch it again, at the same spot at both ends of the movement.
import { POSES, FLOOR } from './poses.js';
import { EXTRA } from './moves3d.js';
export const TORSO = .468, ARM3 = .545, LEG3 = .905;
const AS = ARM3 / 40, LS = LEG3 / 52, US = .0165;
export const WRIST = { flat: .045, grip: 0, wall: .045, forearm: .045 }, ANKLE = { flat: .078, toe: .160, point: .062, heel: .080 };
const len = (x, y) => Math.hypot(x, y);
function lm(f, x) { // small dense Levenberg-Marquardt
  let r = f(x), e = r.reduce((n, v) => n + v * v, 0), mu = 1e-3; const n = x.length;
  for (let it = 0; it < 60; it++) {
    const J = x.map((_, i) => { const y = [...x], h = 1e-5; y[i] += h; const q = f(y); return q.map((v, k) => (v - r[k]) / h); });
    const A = J.map(a => J.map(b => a.reduce((s, v, k) => s + v * b[k], 0))), g = J.map(a => a.reduce((s, v, k) => s + v * r[k], 0));
    let ok = false;
    for (let tr = 0; tr < 8 && !ok; tr++) {
      const M = A.map((row, i) => [...row.map((v, j) => (i === j ? v + mu * (v + 1e-6) : v)), -g[i]]);
      for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < n; j++) if (j !== i && M[i][i]) { const k = M[j][i] / M[i][i]; if (k) for (let c = i; c <= n; c++) M[j][c] -= k * M[i][c]; } }
      const y = x.map((v, i) => v + (M[i][i] ? M[i][n] / M[i][i] : 0)), q = f(y), e2 = q.reduce((s, v) => s + v * v, 0);
      if (e2 < e) { const d = e - e2; x = y; r = q; e = e2; mu *= .4; ok = true; if (d < 1e-9) return x; } else mu *= 5;
    }
    if (!ok) break;
  }
  return x;
}
const cache = {};
export function solve(id) {
  if (cache[id]) return cache[id];
  const X = EXTRA[id] || {}, [A, B, prop, , M] = POSES[id], raw = M ? [A, M, B] : [A, B], pick = k => raw.find(o => o[k] !== undefined)?.[k], fr = A.fr ?? 1;
  const rects = [...prop.matchAll(/<rect class="prop"[^>]* x="(\d+)" y="(-?\d+)" width="(\d+)"/g)].map(m => m.slice(1).map(Number));
  const has = { bar: /steel/.test(prop), table: prop.includes('M30 56'), towel: prop.includes('towel'), wall: rects.find(r => r[1] < 0), boxes: rects.filter(r => r[1] > 0) };
  const info = { id, fr, has, eb: B.eb ?? A.eb ?? -1, kb: A.kb ?? -1, arc: A.arc, link: A.link, X, props: X.props || [] }; info.eb2 = A.eb2 ?? info.eb;
  if (X.keys) return cache[id] = { ...info, native: true, solid: X.wallX ? [{ t: 'wall', x: X.wallX }] : [], keys: X.keys.map(k => ({ ...X.base, ...k })) };
  const keys = raw.map(o => { const r = { bow: 0, ...o }; r.head ??= pick('head'); r.point ??= pick('point'); r.hand2 ??= pick('hand2') || r.hand; r.foot2 ??= pick('foot2') || r.foot; return r; });
  if (X.even) keys.forEach(o => { const m = (o.hand[0] + o.hand2[0]) / 2; o.hand = o.hand2 = [m, (o.hand[1] + o.hand2[1]) / 2]; });
  // --- what each hand and foot is doing
  const under = q => Math.min(FLOOR + 1, ...has.boxes.filter(r => q[0] >= r[0] - 3 && q[0] <= r[0] + r[2] + 3 && q[1] <= r[1] + 2).map(r => r[1]));
  const mode = (o, k) => {
    const q = o[k]; if (X[k]) { const m = X[k]; return Array.isArray(m) ? m[keys.indexOf(o)] : m; }
    if (k.startsWith('hand')) {
      if (has.bar && Math.abs(q[1]) < 18) return 'grip'; if (has.table && Math.abs(q[1] - 65) < 3) return 'grip'; if (id === 'towel-row') return 'grip';
      if (has.wall && Math.abs(q[0] - has.wall[0]) < 5) return 'wall'; if (under(q) - q[1] < 6 && under(q) > q[1] - 3) return 'flat'; return A.fist ? 'fist' : 'free';
    }
    const top = under(q), near = top - q[1] < 9, ux = q[0] - o.h[0], uy = q[1] - o.h[1], face = ((o.s[0] - o.h[0]) * 0 + 1) * fr;
    if (!near) return o.toe && top - q[1] < 16 ? 'toe' : 'free'; if (o.point) return 'point'; if (o.toe) return 'toe';
    const u = [(o.s[0] - o.h[0]), -(o.s[1] - o.h[1])], f = [u[1] * fr, -u[0] * fr]; // which way his front points, y up
    if (f[1] < -.75 * len(...u)) return Math.abs(ux) < 26 ? 'flat' : 'toe';
    if (f[1] > .55 * len(...u)) return o.h[1] > 95 && ux * (o.h[0] - o.s[0]) > 0 && Math.abs(ux) > 40 ? 'heel' : 'flat';
    return ux * f[0] < -14 ? 'toe' : Math.abs(ux) > 40 && uy < 14 ? 'heel' : 'flat';
  };
  const limbs = ['hand', 'hand2', 'foot', 'foot2'], modes = keys.map(o => Object.fromEntries(limbs.map(k => [k, mode(o, k)])));
  // --- unknowns: hip, lean and the four ends in every pose, plus the places they share
  const vars = [], add = v => vars.push(v) - 1, spots = {}, ys = {}, K = keys.map((o, i) => {
    const w = q => [(q[0] - 100) * US, (FLOOR + .5 - q[1]) * US], th = Math.atan2(-(o.s[1] - o.h[1]), o.s[0] - o.h[0]), H = w(o.h), S = [H[0] + Math.cos(th) * TORSO, H[1] + Math.sin(th) * TORSO], v = { th0: th, H: [add(H[0]), add(H[1])], th: add(th) };
    for (const k of limbs) { const arm = k[0] === 'h', b = arm ? o.s : o.h, P = arm ? S : H, c = arm ? AS : LS; let q = [(o[k][0] - b[0]) * c, -(o[k][1] - b[1]) * c]; const m = arm ? ARM3 : LEG3, l = len(...q); if (l > m * .992) q = q.map(n => n * m * .992 / l); v[k] = { q, at: [add(P[0] + q[0]), add(P[1] + q[1])] }; }
    return v;
  });
  const holds = [];
  for (const k of limbs) keys.forEach((o, i) => {
    const m = modes[i][k], q = o[k], prev = i && keys[i - 1][k], same = i && Math.abs(prev[0] - q[0]) <= 10 && Math.abs(prev[1] - q[1]) < 5 && m !== 'free' && m !== 'fist' && modes[i - 1][k] !== 'free' && modes[i - 1][k] !== 'fist';
    if (m === 'free' || m === 'fist') return; const lift = (k[0] === 'h' ? WRIST : ANKLE)[m] ?? 0;
    const sx = same ? spots[k] : spots[k] = add(vars[K[i][k].at[0]]); let y;
    const floor = under(q) > FLOOR - 1 && m !== 'grip' && m !== 'wall';
    if (floor) y = { v: lift }; else { const key = m === 'grip' ? 'grip' : m === 'wall' ? 'wall' : 'b' + under(q), prior = has.bar && m === 'grip' ? 2.2 : (FLOOR + 1 - (m === 'grip' || m === 'wall' ? q[1] : under(q))) * US; ys[key] ??= { i: add(prior), prior, free: m === 'wall' || has.bar }; y = { i: ys[key].i, lift: m === 'wall' ? 0 : lift, d: has.bar ? (q[1] - 0) * -US : 0 }; }
    holds.push({ v: K[i][k].at, sx, y, m });
  });
  keys.forEach((o, i) => { // a back, front or seat resting on the floor
    if (o.h[1] >= 113 && !X.offFloor) holds.push({ v: [K[i].H[0], K[i].H[1]], y: { v: X.sit ?? .115 } });
    if (o.s[1] >= 112) holds.push({ S: i, y: { v: X.lie ?? .125 } });
  });
  const bodies = X.straight ? 14 : 7;
  const f = x => {
    const r = [];
    K.forEach((k, i) => {
      const H = [x[k.H[0]], x[k.H[1]]], th = x[k.th], S = [H[0] + Math.cos(th) * TORSO, H[1] + Math.sin(th) * TORSO], d = th - k.th0, c = Math.cos(d), s = Math.sin(d);
      r.push(d * .8);
      for (const n of limbs) { const arm = n[0] === 'h', B = arm ? S : H, v = [x[k[n].at[0]] - B[0], x[k[n].at[1]] - B[1]], q = k[n].q, m = arm ? ARM3 : LEG3, l = len(...v), w = arm ? 2.2 : bodies, w2 = arm ? 2 : 1; r.push((v[0] - (q[0] * c - q[1] * s)) * w, (v[1] - (q[0] * s + q[1] * c)) * w, (v[0] - q[0]) * w2, (v[1] - q[1]) * w2, (l - len(...q)) * 7, Math.max(0, l - m * .994) * 200); }
      if (i) r.push((x[k.H[0]] - x[K[i - 1].H[0]] - (keys[i].h[0] - keys[i - 1].h[0]) * US) * .4);
    });
    for (const h of holds) { const y = h.y.i !== undefined ? x[h.y.i] + h.y.lift + h.y.d : h.y.v; if (h.S !== undefined) { const k = K[h.S]; r.push((x[k.H[1]] + Math.sin(x[k.th]) * TORSO - y) * 60); } else { r.push((x[h.v[1]] - y) * 150); if (h.sx !== undefined) r.push((x[h.v[0]] - x[h.sx]) * 150); } }
    for (const y of Object.values(ys)) r.push((x[y.i] - y.prior) * (y.free ? .15 : 1.2));
    r.push(x[K[0].H[0]] * .01); return r;
  };
  const x = lm(f, [...vars]);
  const out = K.map((k, i) => { const o = keys[i], H = [x[k.H[0]], x[k.H[1]], 0], th = x[k.th], g = { h: H, s: [H[0] + Math.cos(th) * TORSO, H[1] + Math.sin(th) * TORSO, 0], bow: o.bow, modes: modes[i], toe: o.toe, src: o };
    const hd = o.head; if (hd) { const a = Math.atan2(-hd[1], hd[0]) + (th - k.th0); g.head = [Math.cos(a), Math.sin(a), 0]; }
    for (const n of limbs) { const w = X[n[0] === 'h' ? 'hz' : 'fz'], z = Array.isArray(w) ? w[n.endsWith('2') ? 1 : 0] : w, m = modes[i][n]; g[n] = [x[k[n].at[0]], x[k[n].at[1]], (n.endsWith('2') ? -1 : 1) * (z ?? (n[0] === 'h' ? (m === 'flat' || m === 'grip' || m === 'wall' ? .27 : .235) : .115))]; }
    return { ...g, ...(X.patch?.[i] || {}) }; });
  // where the equipment is, now that the body is the right size
  const at = (k, i = 0) => ({ x: out[i][k][0], y: out[i][k][1], x2: keys[i][k][0], y2: keys[i][k][1] });
  const ref = rects.length ? limbs.flatMap(k => keys.map((o, i) => (modes[i][k] !== 'free' ? at(k, i) : null))).filter(Boolean) : [];
  const near = xx => ref.reduce((b, r) => (!b || Math.abs(r.x2 - xx) < Math.abs(b.x2 - xx) ? r : b), null) || { x: 0, x2: 100 };
  info.solid = has.boxes.map(b => { const mid = b[0] + b[2] / 2, on = ys['b' + b[1]], n = near(mid); return { t: 'box', x: n.x + (mid - n.x2) * US, w: b[2] * US, h: on ? x[on.i] : (FLOOR + 1 - b[1]) * US }; });
  if (has.wall) { const w = has.wall, n = near(w[0]); info.solid.push({ t: 'wall', x: X.wall ?? (modes[0].hand === 'wall' ? out[0].hand[0] + .045 : n.x + (w[0] - n.x2) * US) }); }
  if (has.bar) info.solid.push({ t: 'bar', x: out[0].hand[0], y: x[ys.grip.i] });
  if (has.table) info.solid.push({ t: 'table', x: out[0].hand[0], y: x[ys.grip.i] });
  for (const k of out) if (k.s[1] < .2 && (k.s[0] - k.h[0]) * fr < 0) { // flat on his back
    k.head = [-fr, .05, 0]; for (const [n, z] of [['hand', 1], ['hand2', -1]]) if (k.modes[n] === 'flat') k[n] = [k.s[0] + fr * .50, .045, z * .315]; }
  X.fix?.(out);
  const w = info.solid.find(o => o.t === 'wall'); if (w && X.wallAt === 'foot') w.x = Math.max(...out.map(k => k.foot[0])) + .09; if (w && X.wallAt === 'back') { w.x = Math.min(...out.map(k => Math.min(k.s[0], k.h[0]))) - .15; w.side = -1; }
  if (X.post) { info.solid = [{ t: 'post', x: out[0].hand[0] - .04, z: .36 }]; }
  if (X.hold) info.solid[0].x = out[0].hand[0] - info.solid[0].w / 2 + .04;
  if (X.seat) info.solid[0].h = Math.min(...out.map(k => k.h[1])) - .15;
  if (fr < 0) for (const k of out) for (const n of limbs) k[n][2] *= -1;
  return cache[id] = { ...info, keys: out };
}
