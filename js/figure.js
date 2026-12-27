// Exercise pictures. clips/ holds a still (webp) and a looping clip (mp4) for every exercise, on white.
// clips/dark/ holds the same on the app's night blue, for phones in dark mode.
const media = q => globalThis.matchMedia?.(q) ?? { matches: false };
const calm = media('(prefers-reduced-motion: reduce)'), night = media('(prefers-color-scheme: dark)');
const dir = () => (night.matches ? 'clips/dark/' : 'clips/');
export function figure(id, { move = false, label = '', plain = false } = {}) {
  const a = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"', still = `${dir()}${id}.webp`;
  if (!move) return `<img class="fig" src="${still}" width="320" height="240" loading="lazy" decoding="async" alt="${label}"${label ? '' : ' aria-hidden="true"'}>`;
  return `<video class="fig clip${plain ? ' plain' : ''}" src="${dir()}${id}.mp4" poster="${still}" width="480" height="360" ${a} muted loop playsinline disablepictureinpicture preload="auto" tabindex="-1"></video>`;
}
// Every file the current colours need, stills first, for saving offline.
export const clipFiles = ids => ['webp', 'mp4'].flatMap(x => ids.map(id => `${dir()}${id}.${x}`));
// Start every clip on the page. People who ask for less motion see the still picture.
export function animate() {
  for (const v of document.querySelectorAll('video.clip')) {
    v.muted = true; // the attribute alone isn't enough when a page is built from text
    if (calm.matches) v.pause(); else if (v.paused) v.play().catch(() => {});
  }
}
// Some phones, such as an iPhone saving battery, wait for a touch before they play anything.
globalThis.document?.addEventListener('pointerup', animate);
globalThis.document?.addEventListener('visibilitychange', () => { if (!document.hidden) animate(); });
calm.addEventListener?.('change', animate);
// The phone switched between light and dark: swap the pictures in place.
night.addEventListener?.('change', () => {
  const swap = s => s.replace(/clips\/(dark\/)?(?=[\w-]+\.\w+$)/, dir());
  for (const e of document.querySelectorAll('.fig')) { e.setAttribute('src', swap(e.getAttribute('src'))); if (e.poster) e.setAttribute('poster', swap(e.getAttribute('poster'))); }
  animate();
});
