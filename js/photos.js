// Progress photos. They live in this browser's own storage and are never uploaded, synced or put in a backup.
import { dayKey } from './logic.js';
import { $, esc, niceDay, options, icon, sheet, dlg, toast, saveFile, confirmBox, act, app } from './ui.js';

const NAME = 'rungs-photos', LAST = 'rungs.photo';
let dbP; const db = () => dbP ??= new Promise((ok, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { dbP = null; no(r.error); }; });
const run = async (mode, fn) => { const t = (await db()).transaction('p', mode), r = fn(t.objectStore('p')); return new Promise((ok, no) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
const all = async () => (await run('readonly', s => s.getAll())).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id));
const put = p => run('readwrite', s => s.put(p)), drop = id => run('readwrite', s => s.delete(id));
let urls = []; const url = p => { const u = URL.createObjectURL(new Blob([p.data], { type: 'image/jpeg' })); urls.push(u); return u; }, clear = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; };
let list = [], pair = null;
const note = () => { try { list.length ? localStorage.setItem(LAST, list.at(-1).d) : localStorage.removeItem(LAST); } catch {} };
// A month since the last one: Today mentions it.
export const photoDue = () => { try { const d = localStorage.getItem(LAST); return !!d && Date.now() - new Date(`${d}T12:00`) > 30 * 864e5; } catch { return false; } };

async function shrink(file) {
  const src = URL.createObjectURL(file), im = new Image(); im.src = src;
  try { await im.decode(); const k = Math.min(1, 1440 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return (await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86))).arrayBuffer(); } finally { URL.revokeObjectURL(src); }
}
export async function photos() {
  const page = $('#page'); page.innerHTML = '<section class="sec"><p class="soft">Opening your photos…</p></section>';
  try { list = await all(); } catch { page.innerHTML = '<section class="sec"><div class="empty"><h3>Photos can’t be saved here</h3><p>This browser is blocking storage, often because it’s a private window.</p></div></section>'; return; }
  if (!page.isConnected) return; clear(); note(); const n = list.length;
  if (!pair || pair.some(id => !list.some(p => p.id === id)) || pair[2] !== n) pair = [list[0]?.id, list.at(-1)?.id, n];
  const pick = (k, v) => `<select id="ph-${k}" aria-label="${k ? 'After' : 'Before'}">${options(list.map(p => [p.id, niceDay(new Date(`${p.d}T12:00`))]), v)}</select>`, at = id => list.find(p => p.id === id);
  page.innerHTML = `<section class="sec"><div class="head"><h2>Progress photos</h2><button class="btn ${n ? '' : 'solid'}" data-do="phadd">${n ? 'Add photo' : 'Add your first photo'}</button></div><input type="file" id="ph-file" accept="image/*" hidden>
    ${n < 2 ? `<div class="empty">${n ? '<h3>Your starting point is saved</h3><p>Add another in about a month and they’ll appear here side by side.</p>' : '<h3>See the change you can’t feel</h3><p>Take one a month: same spot, same light, same time of day.</p>'}</div>`
    : `<div class="compare" id="cmp"><img src="${url(at(pair[1]))}" alt="After, ${niceDay(new Date(`${at(pair[1]).d}T12:00`))}"><img class="b" src="${url(at(pair[0]))}" alt="Before, ${niceDay(new Date(`${at(pair[0]).d}T12:00`))}"><i></i><input type="range" min="0" max="100" value="50" aria-label="Slide between before and after"></div>
      <div class="row between" style="margin-top:10px">${pick(0, pair[0])}${pick(1, pair[1])}</div>`}
    <p class="soft small" style="margin-top:14px;max-width:60ch">${icon('lock', 'inl')} Only on this phone. They’re not in your account or your backup, so save the ones you want to keep.</p></section>
  ${n ? `<section class="sec" style="padding-top:0"><h2>All photos</h2><ul class="shots">${[...list].reverse().map(p => `<li><button data-do="phopen" data-id="${p.id}" aria-label="Photo from ${niceDay(new Date(`${p.d}T12:00`))}"><img src="${url(p)}" alt="" loading="lazy"></button><span>${niceDay(new Date(`${p.d}T12:00`))}</span></li>`).join('')}</ul><button class="link" style="color:var(--bad);margin-top:12px" data-do="phwipe">Delete all photos</button></section>` : ''}`;
  $('#ph-file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const taken = dayKey(Math.min(Date.now(), f.lastModified || Date.now())); await put({ id: Date.now(), d: taken, data: await shrink(f) }); navigator.storage?.persist?.().catch(() => {}); toast('Photo saved on this phone'); app.render(false); } catch { toast('That picture couldn’t be saved. Try another, or free up some space.'); }
  };
  for (const k of [0, 1]) if ($(`#ph-${k}`)) $(`#ph-${k}`).onchange = e => { pair[k] = +e.target.value; app.render(false); };
  const c = $('#cmp'); if (c) { const r = $('input', c); r.oninput = () => c.style.setProperty('--at', `${r.value}%`); }
}
Object.assign(act, {
  phadd: () => $('#ph-file').click(),
  phopen: b => { const p = list.find(x => x.id === +b.dataset.id); if (!p) return;
    sheet(niceDay(new Date(`${p.d}T12:00`)), `<img src="${url(p)}" alt="Progress photo" style="display:block;width:100%;max-height:56dvh;object-fit:contain;border-radius:12px;margin-top:12px"><label class="f" style="margin-top:14px">Date<input type="date" id="ph-d" max="${dayKey(Date.now())}" value="${esc(p.d)}"></label><div class="row" style="margin-top:14px"><button class="btn" id="ph-save">Save a copy</button><button class="btn bad" id="ph-del">Delete</button></div>`);
    $('#ph-d').onchange = async e => { if (!e.target.value) return; p.d = e.target.value; await put(p); pair = null; app.render(false); };
    $('#ph-save').onclick = () => saveFile(`rungs-${p.d}.jpg`, 'image/jpeg', p.data);
    $('#ph-del').onclick = async () => { await drop(p.id); dlg.close(); app.render(false); toast('Photo deleted', 'Undo', async () => { await put(p); app.render(false); }); }; },
  phwipe: () => confirmBox('Delete all progress photos?', 'They’re only on this phone, so they can’t be brought back.', 'Delete all', async () => { await run('readwrite', s => s.clear()); app.render(false); toast('Photos deleted'); }),
});
