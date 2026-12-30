// Shared helpers for every screen: finding elements, icons, messages, dialogs and saving files.
import * as S from './store.js';
export const $ = (q, r = document) => r.querySelector(q);
export const main = $('#main'), dlg = $('#dlg');
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const st = () => S.state, cfg = () => S.state.settings;
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const unit = e => (e.hold ? 'seconds' : 'reps') + (e.side ? ' each side' : '');
export const range = e => `${e.lo} to ${e.hi} ${unit(e)}`;
export const niceDay = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', ...(new Date(t).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
export const clockText = s => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s));
const I = {
  today: '<path d="M4 12h2M18 12h2M7 7v10M17 7v10M7 12h10"/>', moves: '<path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10"/>',
  workouts: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', progress: '<path d="M4 19h16M6 15l4-5 3 3 5-7"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  body: '<circle cx="12" cy="5" r="2.500"/><path d="M5 10h14M12 10v6M12 16l-3 5M12 16l3 5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', camera: '<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  challenges: '<path d="M6 21V4M6 5h12l-2.500 4L18 13H6"/>',
  habits: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>', sound: '<path d="M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', disk: '<path d="M12 4v11M7 10.500l5 5 5-5M4 20h16"/>',
  lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 0-3 0-6 2-9.500z"/>',
  swap: '<path d="M4 9h14l-3-3M20 15H6l3 3"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', check: '<path d="M5 12l5 5 9-10"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  star: '<path d="M12 4l2.4 5.2 5.6.7-4.1 3.9 1.1 5.600L12 16.6 7 19.400l1.1-5.600L4 9.900l5.6-.7z"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M8 5l11 7-11 7z"/>',
};
export const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const chips = (name, opts, val, type = 'radio') => opts.map(([v, t]) => `<label><input type="${type}" name="${name}" value="${v}" ${(Array.isArray(val) ? val.map(String).includes(String(v)) : String(v) === String(val)) ? 'checked' : ''}><span>${t}</span></label>`).join('');
export const options = (opts, val) => opts.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(t)}</option>`).join('');

let toastT;
export function toast(msg, action, fn) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button class="link">${esc(action)}</button>` : ''}`;
  if (action) $('button', t).onclick = () => { t.classList.remove('on'); fn(); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), action ? 8000 : 3500);
}
export function save() { S.save(); if (S.saveFailed) toast('This browser is blocking saved data, so this won’t be kept.'); }

export const back = (h, t) => `<a class="back" href="#${h}">${icon('left')}${t}</a>`;
export const closeBtn = () => `<button type="button" class="icon" data-do="close" aria-label="Close">${icon('close')}</button>`;
export function sheet(title, body) { dlg.onclick = null; dlg.classList.remove('alert', 'rankup'); dlg.innerHTML = `<div class="head"><h2>${esc(title)}</h2>${closeBtn()}</div>${body}`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
export function confirmBox(title, text, yes, fn) {
  dlg.onclick = null;
  dlg.innerHTML = `<h2>${esc(title)}</h2><p style="margin:12px 0 20px">${esc(text)}</p><div class="row"><button class="btn solid" id="yes">${esc(yes)}</button><button class="btn" data-do="close">Cancel</button></div>`;
  $('#yes').onclick = () => { dlg.close(); fn(); }; dlg.classList.add('alert'); if (!dlg.open) dlg.showModal(); dlg.tabIndex = -1; dlg.focus({ preventScroll: true }); // nothing dangerous starts out selected
}
dlg.addEventListener('close', () => dlg.classList.remove('alert', 'rankup'));
// Hands a file to the person: the share sheet on phones (iPhone web apps can't download), a download elsewhere.
export async function saveFile(name, type, text) {
  const file = new File([text], name, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

// Buttons say what they do with data-do="name"; each screen adds its own names here.
export const act = { close: () => dlg.close() };
export const app = { render() {}, changed() {} }; // filled in by app.js, so screens can refresh the page
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) act[b.dataset.do]?.(b); });
