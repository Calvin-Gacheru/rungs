// Exercise pictures. clips/ holds a still (webp) and a looping clip (mp4) for every exercise, filmed on black like the app.
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: true };
export function figure(id, { move = false, label = '', plain = false } = {}) {
  const a = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"', still = `clips/${id}.webp`;
  if (!move) return `<img class="fig" src="${still}" width="320" height="240" loading="lazy" decoding="async" alt="${label}"${label ? '' : ' aria-hidden="true"'}>`;
  return `<video class="fig clip${plain ? ' plain' : ''}" src="clips/${id}.mp4" poster="${still}" width="480" height="360" ${a} muted loop playsinline disablepictureinpicture preload="auto" tabindex="-1"></video>`;
}
// Every file, stills first, for saving offline.
export const clipFiles = ids => ['webp', 'mp4'].flatMap(x => ids.map(id => `clips/${id}.${x}`));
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
