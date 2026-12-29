import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Athlete, poseAt, solids, extra, link, isNative } from './body3d.js';
import { plan } from './motion.js';
function noise(n, cell, seed) { const a = new Float32Array(n * n); let r = seed; const g = Array.from({ length: cell * cell }, () => (r = (r * 16807) % 2147483647) / 2147483647), f = x => x * x * (3 - 2 * x); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * cell, v = y / n * cell, i = u | 0, j = v | 0, s = f(u - i), t = f(v - j), G = (p, q) => g[(q % cell) * cell + p % cell]; a[y * n + x] = (G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t; } return a; }
function tex(n, fn, srgb) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) d.data.set(fn(i, i % n, (i / n) | 0), i * 4); x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
const grey = v => [v * 255, v * 255, v * 255, 255];
function dress(root) {
  const h = noise(256, 64, 7), h2 = noise(256, 24, 11), a = noise(256, 5, 3), b = noise(256, 11, 5), w = noise(256, 128, 9);
  const curls = tex(256, i => [255, 255, 255, Math.min(255, Math.max(0, (h[i] * .65 + h2[i] * .35 - .12) * 330))]), cloth = tex(256, (i, x, y) => { const u = (x + y * .35 + a[i] * 60) / 256; return grey(.5 + .22 * Math.sin(u * 6 * Math.PI) * a[i] + b[i] * .16 + w[i] * .015); }), pore = tex(256, i => grey(w[i] * .7 + h[i] * .3)); pore.repeat.set(14, 14); cloth.repeat.set(2, 2);
  root.traverse(o => { if (!o.isMesh) return; const m = o.material; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; m.side = T.DoubleSide;
    if (m.name === 'hair') { m.map = curls; m.vertexColors = true; m.alphaTest = .42; m.transparent = false; m.color.set('#1b1513'); o.castShadow = false; }
    if (m.name === 'shirt' || m.name === 'shorts') { m.bumpMap = cloth; m.bumpScale = m.name === 'shirt' ? 4 : 3; }
    if (m.name === 'skin') { m.bumpMap = pore; m.bumpScale = .2; m.roughness = .58; } });
}
function equip(id, wood) {
  const G = new T.Group(), X = extra(id), mat = (c, r = .7, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), add = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  const W = new T.MeshStandardMaterial({ map: wood, roughness: .62 }), steel = mat('#c9ced6', .28, .9), dark = mat('#23272f', .5, .6);
  for (const s of [...solids(id), ...(X.solid || [])]) {
    if (s.t === 'box') { const d = s.d || .62; if (X.pair) for (const g of [-1, 1]) add(new T.BoxGeometry(Math.min(s.w, .42), s.h, .24), W, s.x, s.h / 2, g * X.pair); else add(new T.BoxGeometry(s.w, s.h, d), W, s.x, s.h / 2, s.z || 0); }
    if (s.t === 'wall') { const o = add(new T.BoxGeometry(.08, 2.5, 2.2), mat('#dfe4ee', .95), s.x + (s.side ?? 1) * .04, 1.25, 0); o.name = 'wall'; }
    if (s.t === 'bar') { const L = 1.5, along = X.barAlong, c = (r, l, m, x, y, z, up) => { const o = add(new T.CylinderGeometry(r, r, l, 18), m, x, y, z); if (!up) o.rotation[along ? 'z' : 'x'] = Math.PI / 2; return o; }, y = s.y + .083; c(.016, L, steel, s.x, y, 0); for (const g of [-1, 1]) { const px = along ? s.x + g * L / 2 : s.x, pz = along ? 0 : g * L / 2; c(.026, y + .03, dark, px, (y + .03) / 2, pz, true); add(new T.BoxGeometry(along ? .12 : .62, .03, along ? .62 : .12), dark, px, .015, pz); } }
    if (s.t === 'bar' && X.towels) for (const g of [-1, 1]) add(new T.BoxGeometry(.035, .5, .06), mat('#f4f6fb', .95), s.x, s.y - .14, g * .16);
    if (s.t === 'post') { add(new T.BoxGeometry(.09, 2.35, .12), mat('#e9edf5', .8), s.x - .045, 1.175, s.z); add(new T.BoxGeometry(.09, 2.35, .12), mat('#e9edf5', .8), s.x - .045, 1.175, s.z - .95); add(new T.BoxGeometry(.09, .12, 1.07), mat('#e9edf5', .8), s.x - .045, 2.41, s.z - .475); }
    if (s.t === 'table') { const top = s.y + .083, x0 = s.x - 1.18, w = 1.2; add(new T.BoxGeometry(w, .045, 1.3), W, x0 + w / 2 + .01, top, 0); for (const x of [.09, w - .09]) for (const z of [-.58, .58]) add(new T.BoxGeometry(.055, top, .055), W, x0 + x, top / 2, z); }
  }
  if (id === 'towel-row') { const p = poseAt(id, 0).handr.p, w = solids(id).find(o => o.t === 'wall'); add(new T.BoxGeometry(w.x - p.x + .06, .05, .05), mat('#f4f6fb', .95), (w.x + p.x) / 2, p.y, 0); }
  return G;
}
export async function stage(canvas, url, opt = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opt.keep }); r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setPixelRatio(opt.ratio || Math.min(2, devicePixelRatio));
  const s = new T.Scene(), pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .55;
  const key = new T.DirectionalLight('#fff0dc', 2.45); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: .5, far: 8 }); key.shadow.bias = -.0005; key.shadow.normalBias = .012; key.shadow.radius = 5; s.add(key, key.target);
  const rim = new T.DirectionalLight('#a9c6ff', 1.7); s.add(rim, rim.target);
  const wood = tex(256, (i, x, y) => { const v = Math.sin(y * .37 + Math.sin(x * Math.PI / 128) * 1.2) * .012 + Math.sin(y * 1.9 + Math.sin(x * Math.PI / 64) * .6) * .014 + (y % 86 < 1.5 ? -.14 : 0); return [(.80 + v) * 255, (.62 + v) * 255, (.42 + v) * 255, 255]; }, true);
  const shade = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: .38, color: '#06123a' })); shade.rotation.x = -Math.PI / 2; shade.receiveShadow = true; s.add(shade);
  const mat = new T.Mesh(new T.BoxGeometry(2, .012, .8), new T.MeshStandardMaterial({ color: '#123a9c', roughness: .95 })); mat.receiveShadow = true; s.add(mat);
  const gl = await new GLTFLoader().loadAsync(url); dress(gl.scene); if (opt.ink) { r.toneMapping = T.NoToneMapping; key.castShadow = false; key.color.set('#fff'); key.intensity = 1.5; rim.color.set('#fff'); rim.intensity = .5; s.add(new T.AmbientLight('#fff', 1.7)); } s.add(gl.scene); const man = new Athlete(gl.scene), cam = new T.PerspectiveCamera(26, 1, .1, 30), box = new T.Box3(), P = new T.Vector3();
  let id, things, mid = new T.Vector3(), size = 1, yaw = 0, pitch = .16, base = 0;
  // Skipping rope and pull-up band follow his hands and knee.
  let rope, band, stick, cans;
  const tie = (p, ms) => {
    const kind = extra(id).stick ? 'stick' : link(id); if (stick) stick.visible = kind === 'stick'; if (kind === 'stick') { if (!stick) { stick = new T.Mesh(new T.CylinderGeometry(.013, .013, 1.25, 12), new T.MeshStandardMaterial({ color: '#4a4d53', roughness: .6 })); stick.rotation.x = Math.PI / 2; s.add(stick); } const w = man.at('hand_r').add(man.at('hand_l')).multiplyScalar(.5), e = man.at('lowerarm_r').add(man.at('lowerarm_l')).multiplyScalar(.5); stick.position.copy(w).addScaledVector(w.clone().sub(e).normalize(), .08); } if (rope) rope.visible = kind === 'rope'; if (band) band.visible = kind === 'band';
    if (cans) for (const c of cans) c.visible = !!extra(id).bottles; if (extra(id).bottles) { if (!cans) { cans = [0, 1].map(() => { const c = new T.Mesh(new T.CapsuleGeometry(.043, .19, 6, 18), new T.MeshStandardMaterial({ color: '#9db4dc', roughness: .5 })); c.rotation.z = Math.PI / 2; s.add(c); return c; }); } ['r', 'l'].forEach((k, i) => { const h = man.at(`hand_${k}`), e = man.at(`lowerarm_${k}`); cans[i].position.copy(h).addScaledVector(h.clone().sub(e).normalize(), .085); }); }
    if (kind === 'rope') { if (!rope) { const pts = Array.from({ length: 33 }, (_, i) => { const a = Math.PI * i / 32; return new T.Vector3(0, -(Math.max(0, Math.sin(a)) ** .8), Math.cos(a)); }); rope = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, .008, 6), new T.MeshStandardMaterial({ color: opt.ink ? '#4a4d53' : '#f4f6fb', roughness: .6 })); rope.castShadow = true; s.add(rope); } const y = (p.handr.p.y + p.handl.p.y) / 2 - .04; rope.position.set(p.handr.p.x + .04, y, 0); rope.scale.set(1, y, Math.abs(p.handr.p.z - p.handl.p.z) / 2 + .02); rope.rotation.z = -(ms / plan(id).length) * 2 * Math.PI + 2.6; }
    if (kind === 'band') { if (!band) { band = new T.Mesh(new T.CylinderGeometry(.014, .014, 1, 10), new T.MeshStandardMaterial({ color: '#ff5d73', roughness: .6 })); band.castShadow = true; s.add(band); } const bar = solids(id).find(o => o.t === 'bar'), a = new T.Vector3(bar.x, bar.y + .083, 0), k = man.at('calf_r').add(man.at('calf_l')).multiplyScalar(.5); k.y -= .05; band.position.copy(a).add(k).multiplyScalar(.5); band.scale.y = a.distanceTo(k); band.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.sub(k).normalize()); }
  };
  const bones = Object.values(man.b);
  const me = {
    man, r, s, cam, root: gl.scene, get id() { return id; },
    show(n) {
      if (id === n) return; id = n; if (things) s.remove(things); things = equip(id, wood); s.add(things); box.makeEmpty();
      const len = plan(id).length; for (let i = 0; i < 12; i++) { man.pose(poseAt(id, len * i / 12)); gl.scene.updateMatrixWorld(true); for (const b of bones) { box.expandByPoint(b.getWorldPosition(P)); if (b.name === 'head') { P.y += .17; box.expandByPoint(P); P.y -= .17; P.x += .15; box.expandByPoint(P); P.x -= .3; box.expandByPoint(P); } } }
      const eq = solids(id).find(o => o.t === 'bar'); if (eq) { box.expandByPoint(P.set(eq.x, 0, -.8)); box.expandByPoint(P.set(eq.x, eq.y + .12, .8)); } for (const o of solids(id)) if (o.t === 'box') { box.expandByPoint(P.set(o.x - Math.min(o.w, .5) / 2, 0, .3)); box.expandByPoint(P.set(o.x + Math.min(o.w, .5) / 2, o.h, -.3)); } box.expandByScalar(.11); box.min.y = Math.min(box.min.y, 0); box.getCenter(mid); const d = box.getSize(new T.Vector3()); size = Math.max(d.y * 1.02, Math.hypot(d.x, d.z) * .9, 1.0); const low = d.y < 1.05; mat.visible = !opt.ink && low && !solids(id).length; mat.position.set(mid.x, -.006, 0); mat.scale.x = Math.max(1, (d.x + .15) / 2); shade.position.y = -.013;
      base = extra(id).view ?? (isNative(id) ? 1.1 : .55); pitch = extra(id).pitch ?? (low ? .26 : .13);
      key.position.set(mid.x + 1.5, mid.y + 3.4, 2.4); key.target.position.copy(mid); rim.position.set(mid.x - 2.4, 2.6, -2.6); rim.target.position.copy(mid); yaw = 0;
    },
    turn(dx, dy = 0) { yaw += dx; pitch = Math.max(-.05, Math.min(1.35, pitch + dy)); },
    size(w, h) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    draw(ms) {
      const pose = poseAt(id, ms); man.pose(pose); tie(pose, ms); const a = base + yaw, half = Math.tan(cam.fov * Math.PI / 360), D = size / 2 / half / Math.min(1, cam.aspect) * (opt.ink ? 1.07 : 1.08);
      cam.position.set(mid.x + Math.sin(a) * Math.cos(pitch) * D, mid.y + Math.sin(pitch) * D, mid.z + Math.cos(a) * Math.cos(pitch) * D); cam.lookAt(mid); if (opt.focus) { cam.lookAt(man.at(opt.focus)); cam.zoom = opt.zoom; cam.updateProjectionMatrix(); }
      const wall = things.getObjectByName('wall'); if (wall) { const n = cam.position.x > wall.position.x; wall.visible = !me.nowall; wall.material.transparent = n; if (opt.ink) { wall.material.depthWrite = false; wall.material.depthTest = false; wall.renderOrder = -5; wall.material.transparent = false; wall.material.color.set(me.wall || '#f1f2f5'); } wall.material.opacity = n ? .18 : 1; wall.castShadow = false; }
      r.render(s, cam);
    },
  };
  if (opt.ink) { const show = me.show; me.show = n => { const was = id; show(n); if (was === n) return; shade.visible = false; things.traverse(o => { if (o.isMesh) { const d = o.material.color?.getHex() === 0x23272f; o.material = o.name === 'wall' ? new T.MeshBasicMaterial({ color: '#f0f1f4' }) : new T.MeshLambertMaterial({ color: d ? '#dfe1e5' : o.geometry.type === 'CylinderGeometry' ? '#3a3c40' : '#eceef1', transparent: o.name === 'wall', opacity: o.name === 'wall' ? .3 : 1 }); if (o.name !== 'wall') o.add(new T.LineSegments(new T.EdgesGeometry(o.geometry, 30), new T.LineBasicMaterial({ color: '#b9bdc4' }))); } }); }; }
  return me;
}
