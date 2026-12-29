// Front and back muscle diagram. Each shape is the right half; the left half is its mirror image.
import { MUSCLES } from './exercises.js';
const BODY = 'M50 3C57 3 60 8 60 15C60 22 57 27 54.5 29L55 34C62 37 71 37 74 43C78 49 77 58 79 67C82 77 87 86 88 98L91 108L87 113L83 100C79 91 74 82 72 72L70 60C69 74 67 82 68 92C70 104 71 114 69 128C70 142 70 156 65 176L66 188L72 193H60L59 178C56 162 58 150 56 138C55 124 53 114 50 106';
const FRONT = {
  shoulders: 'M61 37.500C68 37 74 40 75 48C74 52 71 54 69 53C67 47 64 42 60 40z', chest: 'M51 41C57 38 64 41 67 48C69 54 65 60 58 60C54 60 51 58 51 55z',
  biceps: 'M70 55C74 53 76 57 76.5 63C77.5 68 77 72 74.5 73C71 70 69 62 70 55z', forearms: 'M75 75C79 72 82 79 84 86C86 92 86 97 84.5 99C80 94 76 85 75 75z',
  abs: 'M51 62H57.500C59 70 59 82 57 92C55 97 53 100 51 101z', obliques: 'M60 62C64 62 67 59 68 60C67 70 66 78 66.5 88C63 91 61 92 59 92C61 82 61 70 60 62z',
  hipflexors: 'M58.5 94C62 93 65 91 67 91C67 97 65 101 61 105C58 103 57 99 58.5 94z', adductors: 'M51.5 105C55 106 58 108 60 112C60 122 58 130 57 135C55 126 53 115 51.5 105z',
  quads: 'M62 107C66 103 68 99 68.5 97C71 108 70 122 67 137C64 141 60 141 58.5 137C62 128 62.5 116 62 107z', calves: 'M59 147C62 144 66 145 67.5 149C68 157 66 166 63.5 174H60.500C60 164 58 155 59 147z',
};
const BACK = {
  upperback: 'M51 33C55 36 62 37 68 39C67 46 62 52 57 56C55 60 52 64 51 68z', shoulders: 'M69 39C74 41 76 46 75.5 53C72 54 69 52 66 48C68 45 69 42 69 39z',
  triceps: 'M70 54C74 55 77 58 77 65C77.5 70 77 73 75 73C71 69 69 61 70 54z', forearms: 'M75 75C79 72 82 79 84 86C86 92 86 97 84.5 99C80 94 76 85 75 75z',
  lats: 'M58 57C62 54 65 51 67 52C69 58 68 68 66 77C62 78 57 76 54 71C54 66 56 61 58 57z', lowerback: 'M51 71C55 76 61 80 66 80C66 84 66 87 66.5 90C61 91 55 91 51 94z',
  glutes: 'M51 96C56 92 63 92 67.5 94C71 102 70 110 66 114C60 116 54 114 51 110z', hamstrings: 'M54 116C59 118 64 118 69 114C70 124 68 134 66 141C63 143 59 143 57.5 140C57 132 55 124 54 116z',
  adductors: 'M51 112C53 114 53.5 118 54 124C53 121 51.5 116 51 112z', calves: 'M58.5 145C62 143 66 143 67.5 147C69 155 67 164 64 172H61C60 164 58 154 58.5 145z',
};
// `load` maps a muscle to 0..1. `label` is read out by screen readers.
// With `paint`, a map of muscle to colour, each muscle is filled with its own colour instead.
export function muscleMap(load, label, paint) {
  const half = (set, x) => { const g = Object.entries(set).map(([m, d]) => `<path d="${d}" style="${paint ? `fill:${paint[m] || 'none'};` : ''}fill-opacity:${paint ? 1 : load[m] ? (.28 + .72 * Math.min(1, load[m])).toFixed(2) : 0}"/>`).join('');
    const side = `<path class="m-body" d="${BODY}"/><g class="m-on">${g}</g>`; return `<g transform="translate(${x})">${side}<g transform="matrix(-1 0 0 1 100 0)">${side}</g></g>`; };
  return `<svg class="muscles" viewBox="4 0 192 212" role="img" aria-label="${label}">${half(FRONT, 0)}${half(BACK, 100)}<text x="50" y="208">Front</text><text x="150" y="208">Back</text></svg>`;
}
export const loadOf = e => Object.fromEntries([...e.help.map(m => [m, .3]), ...e.main.map(m => [m, 1])]);
export const names = l => l.map(m => MUSCLES[m]).join(', ');
