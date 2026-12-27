// Celebrations: confetti, and a picture of a workout or a finished day to share.
import { dlg, sheet, toast, icon, act } from './ui.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)'), INK = ['#ffe14a', '#ffffff', '#9db5ff', '#ff6b4a'];
export function confetti() {
  if (calm.matches) return;
  const c = document.createElement('canvas'), W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'), t0 = performance.now(); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
  (dlg.open ? dlg : document.body).append(c);
  const bits = Array.from({ length: 110 }, (_, i) => ({ x: W * (.5 + (Math.random() - .5) * .5), y: H * .32, vx: (Math.random() - .5) * W * 1.3, vy: -H * (.35 + Math.random() * .75), s: 6 + Math.random() * 7, r: Math.random() * 6, w: (Math.random() - .5) * 14, c: INK[i % 4] }));
  const step = now => { const t = (now - t0) / 1000; if (t > 2.6 || !c.isConnected) return c.remove(); x.clearRect(0, 0, W, H); x.globalAlpha = Math.min(1, (2.6 - t) * 1.6);
    for (const b of bits) { const drag = (1 - Math.exp(-1.6 * t)) / 1.6; x.save(); x.translate(b.x + b.vx * drag, b.y + b.vy * drag + H * .55 * t * t * .5); x.rotate(b.r + b.w * t); x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2 * Math.abs(Math.cos(b.w * t + b.r)) + 1); x.restore(); }
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// A 4:5 card in the app's colours. `rows` are [words, number] pairs.
export async function card({ over, title, big, unit, rows = [] }) {
  await Promise.all([document.fonts.load('800 80px Archivo'), document.fonts.load('600 40px Archivo')]).catch(() => {});
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d'), M = 90; if ('fontStretch' in x) x.fontStretch = 'expanded';
  x.fillStyle = '#1746c7'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 8; x.beginPath(); x.arc(W, H * .36, 330, 0, 7); x.stroke();
  const fit = (t, size, max, w = 800) => { do x.font = `${w} ${size}px Archivo, sans-serif`; while (x.measureText(t).width > max && (size -= 4) > 28); return size; };
  x.fillStyle = '#dbe4ff'; fit(over, 42, W - 2 * M, 600); x.fillText(over, M, 150);
  x.fillStyle = '#fff'; const words = title.split(' '), lines = ['']; fit('x', 92, W); for (const w of words) { const t = `${lines.at(-1)} ${w}`.trim(); if (x.measureText(t).width > W - 2 * M && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; } lines.slice(0, 2).forEach((l, i) => { fit(l, 92, W - 2 * M); x.fillText(l, M, 270 + i * 100); });
  let y = 270 + Math.min(2, lines.length) * 100 + 200; x.fillStyle = '#ffe14a'; fit(String(big), 300, W - 2 * M); x.fillText(String(big), M - 8, y); y += 66; x.fillStyle = '#fff'; fit(unit, 48, W - 2 * M, 600); x.fillText(unit, M, y); y += 80;
  rows = rows.slice(0, 5); y = Math.max(y - 40, H - 200 - rows.length * 88);
  for (const [t, n] of rows) { x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(M, y, W - 2 * M, 3); x.fillStyle = '#ffe14a'; fit(n, 44, 330); const nw = x.measureText(n).width; x.fillText(n, W - M - nw, y + 60); x.fillStyle = '#fff'; fit(t, 42, W - 2 * M - nw - 40, 600); x.fillText(t, M, y + 60); y += 88; }
  x.fillStyle = '#fff'; fit('Rungs', 56, 400, 900); x.fillText('Rungs', M, H - 80);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
export async function shareCard(o) {
  const file = new File([await card(o)], 'rungs.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('Couldn’t share the picture from this browser.'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = 'rungs.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
let last = null;
export const shareBtn = o => { last = o; return `<button class="btn" data-do="sharecard">Share it</button>`; };
act.sharecard = () => last && shareCard(last);
// Every ring closed. Shown once a day.
export function allClosed(day, date, rows) {
  try { if (localStorage.getItem('rungs.closed') === day) return; localStorage.setItem('rungs.closed', day); } catch {}
  sheet('Every ring closed', `<div class="cheer"><i>${icon('check')}</i><p>All ${rows.length} habits done today. See you tomorrow.</p></div><div class="row" style="justify-content:center;margin-top:18px"><button class="btn solid" data-do="close">Nice</button>${shareBtn({ over: date, title: 'Every ring closed', big: rows.length, unit: rows.length === 1 ? 'habit done today' : 'habits done today', rows })}</div>`);
  confetti();
}
