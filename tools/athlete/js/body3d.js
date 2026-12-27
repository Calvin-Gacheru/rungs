// Bends the 3D athlete into the pose for one instant of an exercise.
import * as T from 'three';
import { solve, ANKLE } from './solve3d.js';
import { moment, plan } from './motion.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const Y = V(0, 1, 0), lerp = (a, b, t) => a + (b - a) * t;
const vec = a => V(a[0], a[1], a[2] || 0);
// An orientation from two directions: d exactly, n as nearly as it can.
const M = new T.Matrix4();
function frame(d, n) { const a = d.clone().normalize(), c = V().crossVectors(a, n); if (c.lengthSq() < 1e-8) c.set(a.y, -a.x, .01); c.normalize(); const b = V().crossVectors(c, a); return new T.Quaternion().setFromRotationMatrix(M.makeBasis(a, b, c)); }
const turnTo = (rd, rn, d, n) => frame(d, n).multiply(frame(rd, rn).invert());
function swing(u, v, t) { // turn one direction into another, changing length on the way
  const r = lerp(u.length(), v.length(), t), a = u.clone().normalize(), b = v.clone().normalize(), g = Math.acos(clamp(a.dot(b), -1, 1));
  if (g < 1e-4 || g > 3.1) return u.clone().lerp(v, t); return a.multiplyScalar(Math.sin((1 - t) * g)).addScaledVector(b, Math.sin(t * g)).normalize().multiplyScalar(r);
}
export class Athlete {
  constructor(root) {
    this.root = root; this.b = {}; root.traverse(o => { if (o.isBone) this.b[o.name] = o; }); root.updateMatrixWorld(true);
    this.rest = {}; for (const n in this.b) this.rest[n] = this.b[n].getWorldPosition(V()); this.q = {};
    const R = this.rest, dir = (a, b) => R[b].clone().sub(R[a]);
    this.torso = R.upperarm_l.clone().add(R.upperarm_r).multiplyScalar(.5).sub(R.thigh_l.clone().add(R.thigh_r).multiplyScalar(.5));
    this.hipMid = R.thigh_l.clone().add(R.thigh_r).multiplyScalar(.5);
    this.arm = {}; this.leg = {};
    for (const s of ['l', 'r']) {
      const u = dir('upperarm_' + s, 'lowerarm_' + s), f = dir('lowerarm_' + s, 'hand_' + s), h = dir('hand_' + s, 'middle_01_' + s), w = u.clone().add(f), pole = u.clone().addScaledVector(w, -u.dot(w) / w.lengthSq());
      const pn = V().crossVectors(dir('hand_' + s, 'index_01_' + s), dir('hand_' + s, 'pinky_01_' + s)).normalize().multiplyScalar(s === 'l' ? -1 : 1);
      this.arm[s] = { u, f, h, axis: V().crossVectors(pole, w).normalize(), palm: pn, lu: u.length(), lf: f.length(), close: {} };
      const flat = v => v.addScaledVector(pn, -v.dot(pn)).normalize(), md = flat(dir('middle_01_' + s, 'middle_03_' + s)); for (const n of ['index', 'middle', 'ring', 'pinky']) { const d = flat(dir(n + '_01_' + s, n + '_03_' + s)); this.arm[s].close[n] = new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(d, md), .85); }
      const t = dir('thigh_' + s, 'calf_' + s), c = dir('calf_' + s, 'foot_' + s), lw = t.clone().add(c), fp = V(0, 0, 1).addScaledVector(lw, -lw.z / lw.lengthSq());
      this.leg[s] = { t, c, axis: V().crossVectors(fp, lw).normalize(), lt: t.length(), lc: c.length() };
    }
  }
  // Set a bone's direction in the world; children follow until they are set themselves.
  set(n, q) { this.q[n] = q; const p = this.b[n].parent, pq = p?.isBone ? this.q[p.name] : null; this.b[n].quaternion.copy(pq ? pq.clone().invert().multiply(q) : q); }
  at(n) { // where a joint is, from its parents
    const p = this.b[n].parent; if (!p?.isBone) return this.b[n].position.clone(); return this.at(p.name).add(this.b[n].position.clone().applyQuaternion(this.q[p.name]));
  }
  limb(a, to, la, lb, pole) {
    const d = to.clone().sub(a); let L = d.length(); const max = (la + lb) * .9985; if (L > max) { d.multiplyScalar(max / L); L = max; } L = Math.max(L, Math.abs(la - lb) + .03); d.normalize();
    const p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(d.y, -d.x, 0); p.normalize();
    const x = (la * la - lb * lb + L * L) / (2 * L), h = Math.sqrt(Math.max(0, la * la - x * x)), mid = a.clone().addScaledVector(d, x).addScaledVector(p, h);
    return { mid, end: a.clone().addScaledVector(d, L), axis: V().crossVectors(p, d).normalize() };
  }
  pose(P) {
    const { b, rest: R } = this, u = P.s.clone().sub(P.h).normalize(), fwd = P.fwd.clone().addScaledVector(u, -P.fwd.dot(u)).normalize(), rt = V().crossVectors(fwd, u);
    const spun = (q, ang, ax) => new T.Quaternion().setFromAxisAngle(ax, ang).multiply(q);
    const base = turnTo(this.torso, V(0, 0, 1), u, fwd), bow = P.bow || 0; // + rounds the back forward
    const hipQ = spun(spun(base, P.rollH || 0, u), -bow * .5 - (P.tuck || 0), rt), topQ = spun(spun(base, P.rollS ?? 0, u), bow * .5, rt);
    const step = t => hipQ.clone().slerp(topQ, t);
    this.set('pelvis', hipQ); this.set('spine_01', step(.3)); this.set('spine_02', step(.62)); this.set('spine_03', step(1));
    const place = () => { b.pelvis.position.copy(P.h).sub(this.hipMid.clone().sub(R.pelvis).applyQuaternion(hipQ)); };
    place();
    const cf = V(0, 0, 1).applyQuaternion(topQ), cu = V(0, 1, 0).applyQuaternion(topQ), cr = V(-1, 0, 0).applyQuaternion(topQ);
    // breathing
    const br = 1 + (P.breath || 0) * .014; b.spine_03.scale.set(1, 1, 1); this.breath = br;
    const side = { r: 1, l: -1 };
    const clav = () => { for (const s of ['r', 'l']) {
      const H = P['hand' + s], d = H.p.clone().sub(P.s).normalize(), up = d.dot(cu), out = cr.clone().multiplyScalar(side[s]), raise = .50 * sm((up + .15) / 1.1) - .10 * sm((-up - .6) / .4), reach = .22 * clamp(d.dot(cf)) - .16 * clamp(-d.dot(cf));
      this.set('clavicle_' + s, spun(spun(topQ, raise * side[s] , cf), reach * side[s], cu)); void out; } };
    clav();
    // If he is holding or standing on something he can't quite reach, move the body, not the hand.
    for (let i = 0; i < 4; i++) { const m = V(); let n = 0;
      for (const s of ['r', 'l']) { const H = P['hand' + s]; if (H.held) { const a = this.at('upperarm_' + s), d = H.p.clone().sub(a), L = d.length(), max = (this.arm[s].lu + this.arm[s].lf) * .997; if (L > max) m.addScaledVector(d, (L - max) / L); n++; } }
      if (!n) break; m.multiplyScalar(1 / n); if (m.lengthSq() < 1e-8) break; P.h.add(m); P.s.add(m); place(); }
    for (const s of ['r', 'l']) {
      const H = P['hand' + s], A = this.arm[s], a = this.at('upperarm_' + s), q = this.limb(a, H.p, A.lu, A.lf, H.pole);
      this.set('upperarm_' + s, turnTo(A.u, A.axis, q.mid.clone().sub(a), q.axis));
      this.set('uptwist_' + s, new T.Quaternion().setFromUnitVectors(A.u.clone().normalize().applyQuaternion(topQ), q.mid.clone().sub(a).normalize()).multiply(topQ));
      let fq = turnTo(A.f, A.axis, q.end.clone().sub(q.mid), q.axis); const fd = q.end.clone().sub(q.mid).normalize();
      // hand: fingers along `dir`, palm towards `palm`; free hands carry on from the forearm
      const relaxed = fq.clone().multiply(turnTo(A.h, A.palm, A.f, A.palm)); let hq = relaxed;
      if (H.dir) { const dir = H.dir.clone(); hq = turnTo(A.h, A.palm, dir, H.palm); if (H.mix < 1) hq = relaxed.clone().slerp(hq, H.mix); }
      else if (H.lay) hq = turnTo(A.h, A.palm, fd, H.lay);
      if (H.dir && H.lay && H.mix < 1) hq = turnTo(A.h, A.palm, fd, H.lay).slerp(turnTo(A.h, A.palm, H.dir, H.palm), H.mix);
      const rel = hq.clone().multiply(relaxed.clone().invert()), tw = 2 * Math.atan2(rel.x * fd.x + rel.y * fd.y + rel.z * fd.z, rel.w), tws = tw > Math.PI ? tw - 2 * Math.PI : tw < -Math.PI ? tw + 2 * Math.PI : tw;
      fq = spun(fq, tws * .62, fd); this.set('lowerarm_' + s, fq); this.set('hand_' + s, hq);
      const ax = V().crossVectors(A.h, A.palm).normalize(), c = H.curl ?? .28;
      for (const f of ['index', 'middle', 'ring', 'pinky']) for (const k of [1, 2, 3]) { const n = `${f}_0${k}_${s}`; b[n].quaternion.setFromAxisAngle(ax, c * (k === 1 ? .8 : 1.1)); if (k === 1) b[n].quaternion.premultiply(A.close[f]); }
      const tx = A.h.clone().normalize(); for (const k of [1, 2, 3]) b[`thumb_0${k}_${s}`].quaternion.setFromAxisAngle(tx, side[s] * -(H.thumb ?? c * .25) * (k === 1 ? 1 : .8)).multiply(new T.Quaternion().setFromAxisAngle(ax, k > 1 ? c * .35 : 0));
      const F = P['foot' + s], L = this.leg[s], hp = this.at('thigh_' + s), g = this.limb(hp, F.p, L.lt, L.lc, F.pole);
      this.set('thigh_' + s, turnTo(L.t, L.axis, g.mid.clone().sub(hp), g.axis)); this.set('calf_' + s, turnTo(L.c, L.axis, g.end.clone().sub(g.mid), g.axis));
      const fw = F.fwd.clone(), sole = F.up.clone(); const q0 = turnTo(V(0, 0, 1), Y, fw, sole); this.set('foot_' + s, q0); this.set('ball_' + s, F.bend ? turnTo(V(0, 0, 1), Y, F.bend, Y) : q0);
    }
    const hd = P.head ? P.head.clone().normalize() : u.clone(), hf = P.look ? P.look.clone() : cf.clone().addScaledVector(hd, -cf.dot(hd));
    const headQ = turnTo(Y, V(0, 0, 1), hd, hf); this.set('neck_01', topQ.clone().slerp(headQ, .5)); this.set('head', headQ);
  }
}
// ---- from an exercise and a moment to a full pose
const SIDES = [['r', 'hand', 'foot'], ['l', 'hand2', 'foot2']];
function ground(m, F, knee, foot, body, X, sgn, u) { // how a foot sits: which way it points, and its sole
  const shin = foot.clone().sub(knee).normalize(), out = (X.toes ?? .16) * sgn; let ahead = body.clone().setY(0); if (body.y > .3) { const k = sm((body.y - .3) / .3), away = u.clone().setY(0).normalize().multiplyScalar(-1); ahead = ahead.multiplyScalar(1 - k).addScaledVector(away, k); } if (ahead.lengthSq() < .02) ahead = shin.clone().setY(0).multiplyScalar(-1); ahead.normalize(); const side = V().crossVectors(ahead, Y);
  if (m === 'flat') return { fwd: ahead.addScaledVector(side, out).normalize(), up: Y.clone() };
  if (m === 'toe') { const back = body.y < -.5 ? shin.clone().setY(0).normalize().multiplyScalar(-1) : ahead, a = 1.02; void back; const f = body.y < -.5 ? shin.clone().setY(0).normalize().multiplyScalar(.28) : ahead.clone().multiplyScalar(Math.cos(a)); f.y = -Math.sin(a); f.normalize(); const up = V().crossVectors(V().crossVectors(f, body.y < -.5 ? shin.clone().setY(0) : ahead.clone().multiplyScalar(1)), f); if (up.lengthSq() < 1e-6) up.copy(ahead); if (body.y < -.5 ? up.dot(shin) > 0 : up.dot(ahead) < 0) up.multiplyScalar(-1); if (body.y < -.5) { const fl = shin.clone().setY(0).normalize(); return { fwd: V(-fl.x * .30, -.95, -fl.z * .30).normalize(), up: fl.clone().multiplyScalar(-1).add(V(0, .3, 0)).normalize(), bend: fl.clone().multiplyScalar(-1) }; } return { fwd: f, up: up.normalize(), bend: ahead.clone() }; }
  if (m === 'point') return { fwd: shin.clone().addScaledVector(Y, -.12).normalize(), up: body.clone().multiplyScalar(1).negate().negate() };
  if (m === 'heel') { const f = V(0, 1, 0).addScaledVector(shin.clone().setY(0).normalize(), .35).normalize(); return { fwd: f, up: shin.clone().negate() }; }
  const f = F.clone().addScaledVector(shin, -F.dot(shin)).normalize(); return { fwd: f.clone().multiplyScalar(.80).addScaledVector(shin, .60 + (X.pointed || 0)).normalize(), up: f.multiplyScalar(.6).addScaledVector(shin, -.8) };
}
const prepared = {};
function prep(id) {
  if (prepared[id]) return prepared[id];
  const q = solve(id), X = q.X, n = q.keys.length;
  const keys = q.keys.map((k, i) => {
    const h = vec(k.h), s = vec(k.s), u = s.clone().sub(h).normalize(), fwd = k.fwd ? vec(k.fwd).normalize() : q.native ? V(1, 0, 0) : V(u.y * q.fr, -u.x * q.fr, 0), o = { h, s, u, fwd, bow: (k.bow || 0) * .085, rollS: k.rollS || 0, rollH: k.rollH || 0, head: k.head ? vec(k.head) : null, modes: k.modes || {}, look: k.look ? vec(k.look) : null };
    for (const [side, hn, fn] of SIDES) { const flip = q.fr < 0; void flip; o['hand' + side] = vec(k[hn]); o['foot' + side] = vec(k[fn]); o['hm' + side] = (k.modes || {})[hn] || 'free'; o['fm' + side] = (k.modes || {})[fn] || 'flat'; }
    return o;
  });
  return prepared[id] = { q, X, keys, n };
}
const span = (n, t) => { const i = clamp(Math.floor(t * (n - 1)), 0, n - 2); return [i, t * (n - 1) - i]; };
export function poseAt(id, ms, turnOff) {
  const { q, X, keys, n } = prep(id), m = moment(id, ms), how = plan(id), t = m.t, [i, w] = span(n, t), a = keys[i], b = keys[i + 1], leap = how.kind === 'leap', S = .0165;
  const three = k => { if (n < 3) return a[k].clone().lerp(b[k], w); const x = 2 * (t - .5) * (t - 1), y = 4 * t * (1 - t), z = 2 * t * (t - .5); return keys[0][k].clone().multiplyScalar(x).addScaledVector(keys[1][k], y).addScaledVector(keys[2][k], z); };
  const lift = V(0, (m.lift + m.bob) * S, 0), h = (leap ? three('h') : a.h.clone().lerp(b.h, w)).add(lift), s = h.clone().add(swing(a.s.clone().sub(a.h), b.s.clone().sub(b.h), w)), P = { h, s, breath: m.breath };
  const u = s.clone().sub(h).normalize(); P.fwd = q.native ? swing(a.fwd, b.fwd, w) : V(u.y * q.fr, -u.x * q.fr, 0); const F = P.fwd.clone().addScaledVector(u, -P.fwd.dot(u)).normalize(); P.fwd = F.clone();
  for (const k of ['bow', 'rollS', 'rollH']) P[k] = lerp(a[k], b[k], w);
  if (a.head || b.head) P.head = swing(a.head || a.u, b.head || b.u, w); if (a.look || b.look) P.look = (a.look || a.fwd).clone().lerp(b.look || b.fwd, w);
  const jump = how.kind === 'jump' ? (t - how.ground) / (how.air - how.ground) : -1;
  const move = (k, mk, base, from) => {
    const p = a[k], z = b[k], ma = a[mk], mb = b[mk], pinA = ma !== 'free' && ma !== 'fist', pinB = mb !== 'free' && mb !== 'fist';
    if (leap) return three(k); const now = p.clone().lerp(z, w), gap = p.distanceTo(z);
    if (how.kind === 'jump') { const hi = how.air > how.ground, low = hi ? p : z, high = hi ? z : p, lo = hi ? ma : mb; if (jump >= 0 && lo !== 'free' && lo !== 'fist' && high.y > low.y + .05) return low.clone().lerp(high, clamp((jump - .62) / .38)); if (jump < 0 && how.ground !== .5 && lo !== 'free') return low.clone(); }
    if (pinA && pinB) { if (gap > .2 && !X.slide) now.y += Math.min(.13, gap * .2) * Math.sin(Math.PI * clamp(w)); return now; }
    if (gap < .12 || X.linear) return now;
    if (k.startsWith('hand')) {
      const g = k.endsWith('r') ? 1 : -1, axes = K0 => { const K = { ...K0, fwd: K0.fwd.clone().addScaledVector(K0.u, -K0.fwd.dot(K0.u)).normalize() }, R = V().crossVectors(K.fwd, K.u).normalize().applyAxisAngle(K.u, K.rollS); return { R, F: K.fwd.clone().applyAxisAngle(K.u, K.rollS), J: K.s.clone().addScaledVector(R, g * .2) }; };
      const x = axes(a), y = axes(b), va = p.clone().sub(x.J), vb = z.clone().sub(y.J), c = (v, X, K) => [v.dot(K.u), v.dot(X.F), v.dot(X.R) * g], ca = c(va, x, a), cb = c(vb, y, b), J = s.clone().addScaledVector(rr, g * .2); let q3;
      if (Math.abs(ca[2]) < .3 && Math.abs(cb[2]) < .3 && !X.wide) { const an = q => { let t = Math.atan2(q[1], q[0]); return t < -1.6 ? t + 2 * Math.PI : t; }, t0 = an(ca), t1 = an(cb), r0 = Math.hypot(ca[0], ca[1]), r1 = Math.hypot(cb[0], cb[1]), th = lerp(t0, t1, w), rad = lerp(r0, r1, w) + .10 * Math.sin(Math.PI * w) * Math.min(1, Math.abs(t1 - t0) / 2) * (Math.min(r0, r1) > .4 ? 0 : 1); q3 = [Math.cos(th) * rad, Math.sin(th) * rad, lerp(ca[2], cb[2], w)]; }
      else { const m3 = swing(V(...ca), V(...cb), w); q3 = [m3.x, m3.y, m3.z]; }
      const r = J.addScaledVector(u, q3[0]).addScaledVector(ff, q3[1]).addScaledVector(rr, q3[2] * g); r.y = Math.max(r.y, .05); return r;
    }
    const r = base.clone().add(swing(p.clone().sub(a[from]), z.clone().sub(b[from]), w)); r.y = Math.max(r.y, .05); return r;
  };
  const rt = V().crossVectors(F, u), rr = rt.clone().applyAxisAngle(u, P.rollS), ff = F.clone().applyAxisAngle(u, P.rollS), hf = F.clone().applyAxisAngle(u, P.rollH), hr = rt.clone().applyAxisAngle(u, P.rollH);
  for (const [side, hn, fn] of SIDES) {
    const g = side === 'r' ? 1 : -1, arm = side === 'r' ? q.eb : q.eb2, out = rr.clone().multiplyScalar(g);
    let p; if (q.arc && !q.native) { const va = a['hand' + side].clone().sub(a.s), vb = b['hand' + side].clone().sub(b.s), lat = V(0, 0, 1); void lat; const aa = Math.atan2(va.y, va.x), ab = Math.atan2(vb.y, vb.x); let d = ab - aa; if (q.arc < 0 && d < 0) d += 2 * Math.PI; if (q.arc > 0 && d > 0) d -= 2 * Math.PI; const r = lerp(Math.hypot(va.x, va.y), Math.hypot(vb.x, vb.y), w), e = aa + d * w; p = V(s.x + Math.cos(e) * r, s.y + Math.sin(e) * r, lerp(va.z, vb.z, w)); } else p = move('hand' + side, 'hm' + side, s, 's');
    const ma = a['hm' + side], mb = b['hm' + side], pin = m => m !== 'free' && m !== 'fist', md = w < .5 ? ma : mb, on = pin(ma) && pin(mb) ? 1 : pin(ma) ? 1 - sm(w * 2.2) : pin(mb) ? sm(w * 2.2 - 1.2) : 0, held = pin(ma) && pin(mb) && a['hand' + side].distanceTo(b['hand' + side]) < .2 && !(how.kind === 'jump');
    const mm = pin(ma) && !pin(mb) ? ma : pin(mb) && !pin(ma) ? mb : md, H = { p, held, mix: on, curl: .16 };
    if (!on && !(q.arc && !q.native)) { const r = p.clone().sub(s); r.z -= g * .218; const L = r.length(); if (L > .47) p = H.p = p.clone().addScaledVector(r, .11 * sm((L - .47) / .06)); } // straight arms stay straight
    // elbows: back towards the feet and out to the sides when pushing, down when pulling
    const v = p.clone().sub(s), across = V(-v.y, v.x, 0).multiplyScalar(-arm), pole = across.normalize();
    const flare = X.flare ?? (mm === 'grip' ? .55 : mm === 'flat' ? .75 : .35);
    if (mm === 'flat' && F.y < -.3) pole.copy(u).multiplyScalar(-1).addScaledVector(out, flare); else if (mm === 'grip' && p.y > s.y) pole.copy(Y).multiplyScalar(-1).addScaledVector(out, flare).addScaledVector(ff, X.elbowF ?? .1); else pole.addScaledVector(out, flare);
    if (mm === 'free' || mm === 'fist') pole.copy(ff).multiplyScalar(-.8 + 1.7 * sm((v.clone().normalize().dot(u) - .1) / .7)).addScaledVector(u, -.9).addScaledVector(out, .55);
    if ((q.native && !b['hm' + side].match(/fore/)) || X.down) pole.copy(u).multiplyScalar(-1).addScaledVector(out, .4).addScaledVector(ff, -.25);
    if (X.pole) { const o = X.pole; pole.copy(u).multiplyScalar(o[1]).addScaledVector(ff, o[0]).addScaledVector(out, o[2]); } H.pole = pole;
    H.lay = out.clone().multiplyScalar(-.6).addScaledVector(u, -.7).addScaledVector(ff, -.12);
    if (mm === 'wall') pole.copy(u).multiplyScalar(-1).addScaledVector(out, .45);
    if (mm === 'flat' && F.y > .5) pole.copy(out).addScaledVector(Y, .25);
    const ahead = u.clone().setY(0); if (F.y > .5) ahead.multiplyScalar(-1); if (ahead.lengthSq() < .05) ahead.copy(F).setY(0); ahead.normalize();
    if (mm === 'flat') { H.dir = (X.fingers ? vec(X.fingers) : ahead.clone().addScaledVector(V().crossVectors(ahead, Y).multiplyScalar(Math.sign(V().crossVectors(ahead, Y).dot(out)) || 1), .12)).normalize(); if (X.fingersIn) H.dir.addScaledVector(out, -X.fingersIn).setY(0).normalize(); H.palm = V(0, -1, 0); H.curl = lerp(.16, -.05, on); H.thumb = 0; }
    if (mm === 'wall') { H.dir = Y.clone(); H.palm = V(1, 0, 0); H.curl = lerp(.16, -.05, on); H.thumb = 0; }
    if (mm === 'forearm') { H.dir = X.fingers ? vec(X.fingers) : ahead.clone(); if (X.fingers) pole.copy(H.dir).multiplyScalar(-1).addScaledVector(Y, -1); H.palm = V(0, -1, 0); H.curl = .1; }
    if (mm === 'grip') { const bar = q.solid.find(o => o.t === 'bar'), over = bar && s.y > p.y + .1; const sup = (X.under ? -1 : 1); H.dir = bar ? (over ? F.clone().setY(-.2).normalize() : Y.clone()) : v.clone().normalize(); H.palm = bar ? (over ? V(0, -1, 0) : V(sup, 0, 0)) : (X.palm ? vec(X.palm) : F.clone()); if (X.neutral) H.palm = V(0, 0, -g); H.curl = lerp(.16, 1.25, on); H.thumb = .5; }
    if (ma === 'fist' || mb === 'fist') { H.curl = 1.35; H.thumb = .6; }
    if (X.palms) { H.dir = v.clone().normalize(); H.palm = u.clone().multiplyScalar(X.palms[1]).addScaledVector(ff, X.palms[0]).addScaledVector(out, X.palms[2]).normalize(); H.mix = 1; if (X.along) H.dir = ff.clone().multiplyScalar(X.along[0]).addScaledVector(u, X.along[1]).addScaledVector(out, X.along[2]).normalize(); }
    if (X.temple) { const hd = (P.head || u).clone().normalize(); H.p = s.clone().addScaledVector(hd, .235).addScaledVector(ff, .03).addScaledVector(out, .145); H.dir = ff.clone().multiplyScalar(-.75).addScaledVector(out, -.45).addScaledVector(hd, .35).normalize(); H.palm = out.clone().multiplyScalar(-1); H.mix = 1; H.curl = .22; H.held = false; H.pole = out.clone().addScaledVector(ff, .35).addScaledVector(u, -.1); }
    if (X.fist) { H.curl = 1.3; H.thumb = .6; }
    P['hand' + side] = H;
    let fp = leap ? three('foot' + side) : move('foot' + side, 'fm' + side, h, 'h'); fp.y += m.lift * S; if (X.over && side === 'l') fp.y += X.over * Math.sin(Math.PI * clamp(w));
    const fo = hr.clone().multiplyScalar(g), hip = h.clone().addScaledVector(hr, g * .113), d = fp.clone().sub(hip), dn = d.clone().normalize(), kpole = hf.clone().multiplyScalar(-dn.dot(u)).addScaledVector(u, dn.dot(hf)).normalize().addScaledVector(fo, X.knees ?? .18); if (X.kneeOut) kpole.addScaledVector(fo, lerp(...X.kneeOut, w));
    if (X.outR && side === 'r') kpole.addScaledVector(fo, X.outR);
    const FO = { p: fp, pole: kpole };
    // knee position decides how a free foot hangs
    const L = Math.min(d.length(), .9), k = d.clone().normalize(), pp = kpole.clone().addScaledVector(k, -kpole.dot(k)).normalize(), knee = hip.clone().addScaledVector(k, L * .47).addScaledVector(pp, Math.sqrt(Math.max(0, .428 * .428 - (L * .47) ** 2)));
    const fa = ground(a['fm' + side], pp, knee, fp, hf, X, g, u), fb = ground(b['fm' + side], pp, knee, fp, hf, X, g, u), e = how.kind === 'jump' ? clamp((jump - .45) / .4) * (how.air > how.ground ? 1 : -1) + (how.air > how.ground ? 0 : 1) : w, air = ['foot', 0];
    void air; FO.fwd = swing(fa.fwd, fb.fwd, clamp(e)); FO.up = swing(fa.up, fb.up, clamp(e)); if (fa.bend || fb.bend) FO.bend = swing(fa.bend || fa.fwd, fb.bend || fb.fwd, clamp(e));
    P['foot' + side] = FO;
  }
  void turnOff; return P;
}
export const link = id => prep(id).q.link;
export const solids = id => prep(id).q.solid;
export const extra = id => prep(id).X;
export const isNative = id => prep(id).q.native;
export { ANKLE };
