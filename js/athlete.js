// Draws the shaded athlete from solved joints. Every part is a smooth outline around a bone,
// filled with a gradient worked out from one fixed light, so shading stays right as limbs turn.
const LIGHT = [.36, -.76, .54]; // x, y (up is negative), towards the viewer
const f1 = n => n.toFixed(1);
export const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1; return [x / d, y / d]; };
const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Outlines: [distance along the bone, half-width at the front, half-width at the back].
const THIGH = [[-.12, 3, 4], [.05, 5.6, 6.6], [.35, 6, 5.8], [.7, 4.6, 4.3], [.95, 4.1, 3.5], [1.1, 2.4, 2]];
const SHIN = [[-.1, 2.3, 2], [.06, 3.9, 3.3], [.3, 3, 4.7], [.6, 2.4, 3.3], [.88, 1.9, 2], [1.04, 1.8, 1.9]];
const SHORT = [[-.24, 3.6, 4.6], [0, 6.6, 7.6], [.5, 6.9, 7], [.97, 6.3, 6.1], [1, 5.6, 5.4]];
const UPPER = [[-.14, 2.2, 2.2], [.06, 3.7, 3.7], [.45, 3.4, 3.2], [.85, 2.5, 2.6], [1.08, 1.5, 1.6]];
const FORE = [[-.08, 1.5, 1.6], [.1, 2.7, 2.7], [.32, 3, 2.7], [.7, 2, 1.9], [1.02, 1.6, 1.6]];
const SLEEVE = [[-.4, 2.4, 2.4], [-.08, 4.4, 4.4], [.5, 4.6, 4.4], [.96, 4.2, 4.1], [1, 3.6, 3.6]];
const TORSO = [[-.1, 5.2, 6], [.02, 6.3, 7.3], [.3, 5.8, 5.2], [.55, 6.4, 5.6], [.78, 7.6, 6.8], [.95, 6, 6.6], [1.08, 2.8, 4]];
const NECK = [[-.2, 3.4, 3.8], [.4, 2.9, 3.1], [1, 3, 3.2]];

const CHEST = [[-.1, 7, 7], [.04, 8.6, 8.6], [.35, 7.4, 7.4], [.6, 8.6, 8.6], [.85, 10.6, 10.6], [.98, 9.6, 9.6], [1.07, 4, 4]];

function outline(a, b, prof, side, bow = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), [ux, uy] = unit(a, b), nx = uy * side, ny = -ux * side;
  const at = (t, w) => { const k = w - bow * 4 * Math.max(0, t * (1 - t)); return [a[0] + ux * L * t + nx * k, a[1] + uy * L * t + ny * k]; };
  const pts = [...prof.map(q => at(q[0], q[1])), ...prof.map(q => at(q[0], -q[2])).reverse()], n = pts.length;
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p, q, r, s] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    d += `C${f1(q[0] + (r[0] - p[0]) / 6)} ${f1(q[1] + (r[1] - p[1]) / 6)} ${f1(r[0] - (s[0] - q[0]) / 6)} ${f1(r[1] - (s[1] - q[1]) / 6)} ${f1(r[0])} ${f1(r[1])}`;
  }
  return d + 'Z';
}

export function painter(uid) {
  let k = 0;
  // Light on a cylinder lying along direction u, centred on c.
  const shade = (c, u, r, mat, far) => {
    const id = `${uid}s${k++}`, n = [-u[1], u[0]];
    const stops = [-1, -.65, -.2, .3, .7, 1].map(q => {
      const lit = Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1]) * q + LIGHT[2] * Math.sqrt(1 - q * q));
      return `<stop offset="${(q + 1) / 2}" style="stop-color:color-mix(in oklab,var(--${mat}-l) ${Math.round((14 + 86 * lit) * (far ? .5 : 1))}%,var(--${mat}-d))"/>`;
    }).join('');
    return [id, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(c[0] - n[0] * r)}" y1="${f1(c[1] - n[1] * r)}" x2="${f1(c[0] + n[0] * r)}" y2="${f1(c[1] + n[1] * r)}">${stops}</linearGradient>`];
  };
  const part = (a, b, prof, side, mat, far, bow) => {
    const [id, def] = shade(along(a, b, .5), unit(a, b), Math.max(...prof.map(q => Math.max(q[1], q[2]))), mat, far);
    return `${def}<path fill="url(#${id})" d="${outline(a, b, prof, side, bow)}"/>`;
  };
  // A drawing in its own frame: x runs along `dir`, y along `down`.
  const local = (o, dir, down, draw) => `<g transform="matrix(${[...dir, ...down].map(n => n.toFixed(3)).join(' ')} ${f1(o[0])} ${f1(o[1])})">${draw(v => [v[0] * dir[0] + v[1] * dir[1], v[0] * down[0] + v[1] * down[1]])}</g>`;
  const lit = (toLocal, c, r, mat, far) => { // gradient running towards the light inside a local frame
    const id = `${uid}s${k++}`, [x, y] = toLocal([LIGHT[0] / .84, LIGHT[1] / .84]), m = far ? .5 : 1;
    return [id, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(c[0] + x * r)}" y1="${f1(c[1] + y * r)}" x2="${f1(c[0] - x * r)}" y2="${f1(c[1] - y * r)}">${[[0, 100], [.45, 74], [1, 12]].map(([o, p]) => `<stop offset="${o}" style="stop-color:color-mix(in oklab,var(--${mat}-l) ${p * m}%,var(--${mat}-d))"/>`).join('')}</linearGradient>`];
  };

  const leg = (h, knee, foot, side, far) => part(knee, foot, SHIN, side, 'skin', far) + part(h, knee, THIGH, side, 'skin', far);
  const shorts = (h, knee, side, far) => part(h, along(h, knee, .56), SHORT, side, 'short', far);
  const shoe = (ankle, dir, side, far) => local(ankle, dir, [-dir[1] * side, dir[0] * side], to => {
    const [id, def] = lit(to, [2, 1], 6, 'shoe', far);
    return `${def}<path fill="var(--sock)"${far ? ' opacity=".6"' : ''} d="M-2.4 -3.4H2.3L2.8 .5H-2.8z"/><path fill="url(#${id})" d="M-3.4 -1.4Q0 -.2 2.5 -1.6Q4.6 .7 7.6 1.1Q9.9 1.6 9.7 3.4H-4.2Q-4.6 .6 -3.4 -1.4z"/><path class="sole" d="M-4.3 3.2H9.8Q9.9 4.7 8.6 4.7H-3.6Q-4.4 4.7 -4.3 3.2z"/><path class="lace" d="M2.6 -.4L1.6 .9M4 .6L3.1 1.8"/>`;
  });
  const arm = (s, el, wrist, side, far) => part(s, el, UPPER, side, 'skin', far) + part(el, wrist, FORE, side, 'skin', far);
  const sleeve = (s, el, side, far) => part(s, along(s, el, .5), SLEEVE, side, 'cloth', far);
  const hand = (w, dir, side, grip, far) => local(w, dir, [-dir[1] * side, dir[0] * side], to => {
    const [id, def] = lit(to, [2.5, 0], 4, 'skin', far);
    return def + (grip
      ? `<path fill="url(#${id})" d="M-1.5 -1.6Q1 -3.3 3.6 -2.7Q5.6 -2 5.3 .4Q5.2 2.9 2.8 3Q0 3.1 -1.5 1.6z"/><path class="crease" d="M2 -.9H5M1.9 .5H5.1M2 1.8H4.6"/>`
      : `<path fill="url(#${id})" d="M-1.5 -1.6Q1.5 -2.4 4 -1.6Q7.6 -.7 8.6 .5Q8.8 1.6 7.2 1.7L3.4 1.8Q2.9 2.8 1.6 2.6Q-.4 2.2 -1.5 1.6z"/><path class="crease" d="M4.2 .5L8 .9"/>`);
  });
  const torso = (h, s, side, bow = 0) => part(h, s, TORSO, -side, 'cloth', 0, bow) + (() => {
    const [ux, uy] = unit(h, s), n = [-uy * side, ux * side], q = (t, w) => `${f1(h[0] + ux * 44 * t + n[0] * w)} ${f1(h[1] + uy * 44 * t + n[1] * w)}`;
    return `<path class="fold" opacity="${Math.max(0, 1 - Math.abs(bow) / 3).toFixed(2)}" d="M${q(.12, 5)}Q${q(.2, 1)} ${q(.14, -3.5)}M${q(.3, 4.6)}Q${q(.32, 1.5)} ${q(.25, -1)}M${q(.72, 6)}Q${q(.62, 4)} ${q(.63, 1)}"/>`;
  })();
  const neck = (s, h, head, side) => { const [ux, uy] = unit(h, s), n = unit(s, head); return part([s[0] + ux * 1.5, s[1] + uy * 1.5], [head[0] + n[1] * side * 1.6, head[1] - n[0] * side * 1.6], NECK, -side, 'skin'); };
  const head = (c, up, side) => local(c, [-up[1] * side, up[0] * side], [-up[0], -up[1]], to => {
    const [a, d1] = lit(to, [0, 0], 9, 'skin'), [b, d2] = lit(to, [-1, -3], 9, 'hair');
    return `${d1}${d2}<path fill="url(#${a})" d="M-6.6 1C-7.6 -5 -4 -8.7 .6 -8.7C4.6 -8.7 6.7 -6 6.6 -3.2Q6.4 -2 6.9 -1.2L8.3 1.4Q8.4 2.1 7.1 2.3L7.2 3.3L7.5 4L6.9 4.7Q7.4 7 5.6 8Q3.8 8.7 1.4 7.2L-1.6 5.2Q-5.6 5.4 -6.6 1z"/>
<path fill="url(#${b})" d="M6.5 -4.4C6.9 -7.8 3.6 -10 -.2 -9.8C-5.6 -9.6 -8.7 -5.6 -7.9 -.6Q-7.5 3 -5.2 4.6L-3.4 4.2Q-3.6 2 -2.6 .6L-1.5 -.8Q-1.4 -3 .2 -3.4Q1.4 -5.4 6.5 -4.4z"/>
<path fill="url(#${a})" d="M-2.5 -.9Q-.4 -1.8 -.3 .3Q-.5 2.2 -1.7 2.6Q-2.7 1.6 -2.5 -.9z"/><path class="crease" d="M-1.7 -.2Q-.9 .2 -1.5 1.4M4.9 4.3L7 4.1M1.6 6.6Q-.6 5.6 -1.4 3.6"/><path class="brow" d="M3.9 -2.6Q5.2 -3.3 6.4 -2.7"/><ellipse class="eye" cx="5.3" cy="-.9" rx=".65" ry=".8"/>`;
  });
  // Front and overhead views.
  const chest = (h, s) => part(h, s, CHEST, 1, 'cloth');
  const toes = (an, k) => local([an[0] + k * .6, an[1]], [k, 0], [0, 1], to => {
    const [id, def] = lit(to, [0, 1], 6, 'shoe');
    return `${def}<path fill="var(--sock)" d="M-2.3 -3.4H2.3L2.7 0H-2.7z"/><path fill="url(#${id})" d="M-2.9 -1.2Q0 -2.4 2.9 -1.2Q4.3 1 4 3.6H-3.4Q-3.8 1 -2.9 -1.2z"/><path class="sole" d="M-3.6 3.3H4.2Q4.4 4.7 3.4 4.7H-2.900Q-3.8 4.7 -3.6 3.300z"/><path class="lace" d="M-1.5 .1H1.6M-1.7 1.500H1.9"/>`;
  });
  const sole = (an, dir) => local(an, dir, [-dir[1], dir[0]], () => '<path class="sole" d="M-2 -2.6Q3 -3.6 7.5 -2.600Q9.5 0 7.5 2.600Q3 3.4 -2 2.400Q-3.4 0 -2 -2.600z"/>');
  const face = (c, up, back) => local(c, [-up[1], up[0]], [-up[0], -up[1]], to => {
    const [a, d1] = lit(to, [0, 0], 9, 'skin'), [b, d2] = lit(to, [0, -3], 9, 'hair');
    if (back) return `${d1}${d2}<path fill="url(#${a})" d="M-3.5 4H3.500V9H-3.500z"/><ellipse fill="url(#${b})" rx="7.4" ry="8.6"/>`;
    return `${d1}${d2}<path fill="url(#${b})" d="M-7.3 1C-8.2 -7 -4.5 -10 0 -10C4.5 -10 8.2 -7 7.3 1z"/><path fill="url(#${a})" d="M-7.6 -.8Q-8.4 1.8 -6.7 2.800M7.6 -.8Q8.4 1.8 6.7 2.800M-6.3 -3.400Q0 -6.6 6.3 -3.400C7 2 6 5.2 3 7.600Q0 9.2 -3 7.600C-6 5.2 -7 2 -6.3 -3.400z"/><path class="brow" d="M-4.2 -1.900Q-2.9 -2.6 -1.5 -2M4.2 -1.900Q2.9 -2.6 1.5 -2"/><ellipse class="eye" cx="-2.8" cy="-.2" rx=".7" ry=".75"/><ellipse class="eye" cx="2.8" cy="-.2" rx=".7" ry=".75"/><path class="crease" d="M-.8 2.500Q0 3 .8 2.500M-2 5Q0 6 2 5"/>`;
  });
  return { chest, toes, sole, face, leg, shorts, shoe, arm, sleeve, hand, torso, neck, head };
}
