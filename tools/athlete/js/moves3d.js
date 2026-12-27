// What the flat drawings couldn't show: how wide hands and feet are, which way the body turns, and moves that go side to side.
// hz/fz how far each hand/foot is from the middle; even puts both hands level; roll turns the shoulders (S) or hips (H);
// fix adjusts the solved poses; base and keys replace them, in metres (x ahead, y up, z to his right).
const lying = { s: [-.46, .13, 0], h: [0, .12, 0], fwd: [0, 1, 0], head: [-1, .18, 0] };
const both = (k, n, y, z) => { k.hand = [n, y, z]; k.hand2 = [n, y, -z]; };
const flip = k => { const m = q => [q[0], q[1], -q[2]], f = k.modes || {}; return { ...k, s: m(k.s), h: m(k.h), hand: m(k.hand2), hand2: m(k.hand), foot: m(k.foot2), foot2: m(k.foot), rollS: -(k.rollS || 0), rollH: -(k.rollH || 0), modes: { hand: f.hand2 || 'free', hand2: f.hand || 'free', foot: f.foot2 || 'flat', foot2: f.foot || 'flat' } }; };
const F = .078, feet = z => ({ foot: [0, F, z], foot2: [0, F, -z] }), clasp = (x, y, z = 0) => ({ hand: [x, y, z + .035], hand2: [x, y, z - .035] });
const temples = ks => { for (const k of ks) { const h = k.head || [k.s[0] - k.h[0], k.s[1] - k.h[1]], l = Math.hypot(h[0], h[1]); both(k, k.s[0] + h[0] / l * .17, k.s[1] + h[1] / l * .17, .15); } };
const CLASP = { palms: [0, 0, -1], along: [.5, .8, 0], flare: .5 };
const skater = { s: [.24, 1.06, .46], h: [-.10, .70, .52], hand: [-.12, .92, .86], hand2: [.42, .80, .42], foot: [0, F, .60], foot2: [-.42, .22, .30], modes: { foot: 'flat', foot2: 'free' } };
const shuffle = { s: [.20, 1.06, .26], h: [-.14, .72, .24], hand: [.40, .80, .42], hand2: [.40, .80, .10], foot: [0, F, .62], foot2: [0, F, -.06] };
const prone = { s: [.47, .15, 0], h: [0, .12, 0], fwd: [0, -1, 0], foot: [-.89, .062, .13], foot2: [-.89, .062, -.13], modes: { foot: 'point', foot2: 'point' }, bow: -2.5, head: [.9, .42, 0] };
const side = { fwd: [0, 0, 1], foot: [-.86, .17, .02], foot2: [-.86, .085, -.02], modes: { foot: 'free', foot2: 'free', hand2: 'forearm' }, s: [.48, .54, 0], h: [.03, .385, 0], hand2: [.47, .045, .27], hand: [.50, 1.27, 0] };
export const EXTRA = {
  'wide-pushup': { even: 1, hz: .47, flare: 1.6 }, 'diamond-pushup': { hz: .055, fingersIn: .55, flare: .55 }, 'archer-pushup': { even: 1, hz: [.22, .66], fz: .2, fix: k => { k[1].s[2] = .17; k[1].h[2] = .08; } },
  'one-arm-pushup': { hz: [.1, .2], fz: .3, hand2: 'free' }, 'pike-pushup': { fz: .14 }, 'planche-pushup': { fingersIn: -.3 },
  't-pushup': { fix: k => { k[1].rollS = 1.35; k[1].rollH = .9; k[1].hand2 = [k[1].s[0], k[1].s[1] + .73, -.06]; k[1].look = [0, .3, -1]; k[1].hand[2] = .1; }, view: 2.7 },
  'shoulder-tap': { fz: .2, fix: k => { k[0].hand[2] = -.10; k[1].hand2[2] = .10; } }, 'plank-tap': { fix: k => { k[0].hand[2] = -.10; k[1].hand2[2] = .10; } },
  plank: { hand: 'forearm', hand2: 'forearm', pole: [1, -1, .1] }, 'up-down-plank': { hand: ['forearm', 'flat'], hand2: ['forearm', 'flat'], pole: [.6, -1, .3] },
  'wall-handstand': { fix: k => {}, wallAt: 'foot' }, 'handstand-pushup': { wallAt: 'foot' },
  'straight-dip': { flare: .15 }, 'bent-dip': { flare: .15 }, 'raised-dip': { flare: .15 }, 'chair-dip': { flare: .1, pair: .34, hz: .30 }, 'l-sit': { flare: .1, pair: .30, hz: .27 },
  chinup: { under: 1, hz: .2, flare: .1 }, 'close-chinup': { under: 1, hz: .07, flare: .1 }, 'wide-pullup': { even: 1, hz: .52, flare: 1.2 }, 'archer-pullup': { even: 1, hz: [.2, .64], flare: .9, fix: k => { k[1].s[2] = .17; k[1].h[2] = .10; } },
  'commando-pullup': { barAlong: 1, neutral: 1, hz: .012, flare: .5, fix: k => { k[1].s[2] = .12; k[1].h[2] = .05; } }, 'towel-pullup': { neutral: 1, hz: .16, flare: .3, towels: 1 }, 'towel-row': { hz: .06, neutral: 1, flare: .3 },
  'bent-row': { hz: .24 }, 'table-row': { hz: .24 }, 'raised-row': { hz: .24 },
  'superman-hold': { hz: .2 }, 'prone-y': { hz: .5 },
  'snow-angel': { base: prone, pitch: .75, view: .5, keys: [{ hand: [1.0, .2, .2], hand2: [1.0, .2, -.2] }, { hand: [.5, .22, .74], hand2: [.5, .22, -.74] }, { hand: [-.03, .22, .30], hand2: [-.03, .22, -.30] }] },
  'prone-swimmer': { base: prone, pitch: .75, view: .5, keys: [{ hand: [1.0, .2, .2], hand2: [1.0, .2, -.2] }, { hand: [.5, .24, .72], hand2: [.5, .24, -.72] }, { hand: [.06, .32, .06], hand2: [.06, .32, -.06] }] },
  'sumo-squat': { ...CLASP, toes: .75, kneeOut: [.5, 1.3], keys: [{ s: [.02, 1.37, 0], h: [0, .905, 0], ...clasp(.27, 1.2), ...feet(.40) }, { s: [.10, .97, 0], h: [-.10, .545, 0], ...clasp(.36, .84), ...feet(.40) }] },
  'curtsy-lunge': { ...CLASP, keys: [{ s: [.02, 1.44, 0], h: [0, .976, 0], ...clasp(.27, 1.26), ...feet(.11) }, { s: [.10, 1.06, .04], h: [-.08, .63, .03], ...clasp(.36, .92, .04), foot: [0, F, .11], foot2: [-.52, .16, .38], modes: { foot2: 'toe', foot: 'flat' } }] },
  'lateral-lunge': { ...CLASP, toes: .25, keys: [{ s: [.02, 1.41, 0], h: [0, .95, 0], ...clasp(.27, 1.23), ...feet(.30) }, { s: [.14, .92, .34], h: [-.18, .565, .36], ...clasp(.40, .78, .36), foot: [0, F, .52], foot2: [0, F, -.45] }] },
  'skater-jump': { fist: 1,  keys: [skater, { s: [.14, 1.48, 0], h: [.02, 1.03, 0], hand: [.1, 1.2, .55], hand2: [.1, 1.2, -.55], foot: [-.12, .34, .30], foot2: [-.12, .34, -.30], modes: { foot: 'free', foot2: 'free' } }, flip(skater)] },
  'jumping-jack': { palms: [0, 0, -1], keys: [{ s: [.01, 1.44, 0], h: [0, .976, 0], hand: [.03, .89, .29], hand2: [.03, .89, -.29], ...feet(.09) }, { s: [.01, 1.43, 0], h: [0, .965, 0], hand: [.02, 1.42, .75], hand2: [.02, 1.42, -.75], ...feet(.25) }, { s: [.01, 1.39, 0], h: [0, .925, 0], hand: [.02, 1.96, .17], hand2: [.02, 1.96, -.17], ...feet(.42) }] },
  'lateral-shuffle': { keys: [shuffle, flip(shuffle)] },
  'side-plank': { base: side, view: .25, pitch: .12, fingers: [0, 0, 1], knees: 0, keys: [{}, { h: [.03, .395, 0] }], held2: 1 }, 'side-dip': { base: side, view: .25, pitch: .12, fingers: [0, 0, 1], knees: 0, keys: [{}, { h: [.03, .25, 0], s: [.48, .53, 0] }] },
  'russian-twist': { knees: .05, fix: k => { k[0].rollS = -.75; k[1].rollS = .75; k.forEach((q, i) => { const z = i ? -1 : 1, x = q.s[0] + .22, y = q.s[1] - .34; q.hand = [x, y, z * .34 + .03]; q.hand2 = [x, y, z * .34 - .03]; }); }, view: .9 },
  crunch: { fix: temples, flare: 1.6 }, 'bicycle-crunch': { fix: k => { temples(k); k[0].rollS = .5; k[1].rollS = -.5; }, flare: 1.6 },
  'heel-tap': { hz: .30 }, 'dead-bug': { hz: .2 }, 'hollow-hold': { hz: .14, fz: .07 }, 'hollow-rock': { hz: .14, fz: .07 }, 'toe-touch': { hz: .1, fz: .07 }, 'v-up': { hz: .12, fz: .07 },
  'greatest-stretch': { hz: [.10, .24], fz: [.24, .1], fix: k => { k[1].rollS = -1.25; k[1].hand = [k[1].s[0] + .02, k[1].s[1] + .72, .10]; k[1].look = [.2, .6, 1]; k[0].hand[2] = 0; } }, 'thoracic-rotation': { fix: k => { k[1].rollS = -1.2; k[1].hand = [k[1].s[0] + .02, k[1].s[1] + .71, .12]; k[1].look = [.1, .5, 1]; k[0].rollS = .3; k[0].hand[2] = -.15; } },
  'hamstring-curl': { slide: 1 }, 'step-up': { over: .28 }, squat: { hz: .2 }, 'pistol-squat': { hz: .2 }, 'shrimp-squat': { hz: .22 }, 'jump-squat': { hz: .24 }, 'box-pistol': { hz: .2, seat: 1 },
  'deep-squat': { ...CLASP, hz: .035, fz: .2, toes: .5, kneeOut: [.45, .45] }, dislocate: { hz: .5 }, 'high-knees': { fist: 1 }, 'butt-kick': { fist: 1 }, 'fast-feet': { fist: 1 }, 'jumping-lunge': { fist: 1 }, skipping: { fist: 1, hz: .36 }, 'nordic-negative': { down: 1 }, 'doorway-stretch': { post: 1, hz: [.33, .24] }, 'dragon-negative': { hold: 1, hz: .14 },
  'shadow-boxing': { down: 1,  hz: .11, fz: .13, fix: k => { k[0].rollS = .45; k[1].rollS = -.35; }, flare: .5 },
  'wall-sit': { wallAt: 'back' }, 'single-calf': { hz: .2 }, 'childs-pose': { fz: .13 }, 'figure-four': { base: lying, view: .75, outR: 2.2, down: 1, keys: [{ hand: [.10, .40, -.03], hand2: [.10, .40, -.20], foot: [.27, .53, -.13], foot2: [.44, F, -.12], modes: { foot: 'free', foot2: 'flat' } }, { hand: [-.04, .46, -.03], hand2: [-.04, .46, -.21], foot: [.02, .63, -.13], foot2: [.36, .66, -.12], modes: { foot: 'free', foot2: 'free' } }] },
};
