// Beeps, spoken cues, vibration and keeping the screen on. Each has its own setting.
import { cfg } from './ui.js';
let ac, lock, wanted = false;
// Browsers only allow sound after a tap, so every button that starts a workout calls this.
export function unlock() {
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {}
  try { if (cfg().voice && !speechSynthesis.speaking) speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch {}
}
export function beep(f = 880, d = .16) {
  if (!cfg().sound || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
export const buzz = ms => { if (cfg().vibrate) navigator.vibrate?.(ms); };
export const canBuzz = () => 'vibrate' in navigator;
let last = '', lastAt = 0;
export function say(text) {
  if (!cfg().voice || !('speechSynthesis' in window) || (text === last && Date.now() - lastAt < 1500)) return;
  last = text; lastAt = Date.now();
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = 1.05; speechSynthesis.speak(u); } catch {}
}
export const hush = () => { try { speechSynthesis.cancel(); } catch {} };

// The browser drops the lock whenever the app goes into the background, so ask again on return.
export const canStayAwake = () => 'wakeLock' in navigator;
async function ask() {
  if (!wanted || lock || document.hidden || !canStayAwake()) return;
  try { const l = await navigator.wakeLock.request('screen'); if (!wanted) return l.release(); lock = l; l.addEventListener('release', () => { lock = null; if (!document.hidden) setTimeout(ask, 500); }); } catch {}
}
export function stayAwake(on) { wanted = on && cfg().awake; if (wanted) ask(); else { lock?.release().catch(() => {}); lock = null; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { ask(); if (wanted) ac?.resume().catch(() => {}); } });
