// Network first, so a new deploy shows up at once; the saved copy is used when offline.
const CACHE = 'rungs-47';
const CLIPS = 'rungs-clips-4'; // raise the number whenever a file in clips/ changes
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'fonts/archivo.woff2', 'icons/icon.svg', 'icons/icon-192.png',
  'js/app.js', 'js/exercises.js', 'js/logic.js', 'js/store.js', 'js/figure.js', 'js/ui.js', 'js/library.js', 'js/muscles.js', 'js/timers.js', 'js/sound.js', 'js/player.js', 'js/workouts.js', 'js/programs.js', 'js/plan.js', 'js/today.js', 'js/ranks.js', 'js/rankview.js', 'js/edit.js', 'js/kegel.js', 'js/squeezes.js', 'js/lively.js', 'js/frames.js', 'js/challenges.js', 'js/arena.js', 'js/coach.js', 'js/setup.js', 'js/daily.js', 'js/habits.js', 'js/breaks.js', 'js/free.js', 'js/rings.js', 'js/review.js', 'js/remind.js', 'js/phone.js', 'js/party.js', 'js/photos.js', 'js/sync.js', 'js/account.js?v=13', 'js/lock.js?v=13', 'vendor/supabase-2.120.0.js', 'js/stats.js', 'js/charts.js', 'js/progress.js', 'js/body.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('rungs-') && k !== CACHE && k !== CLIPS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Clips never change under the same cache name, so the saved copy is used first. Phones ask for video in pieces, and Safari insists on getting pieces back.
const clip = async req => {
  const url = req.url.split(/[?#]/)[0], box = await caches.open(CLIPS); let r = await box.match(url);
  if (!r) { r = await fetch(url); if (!r.ok) return r; await box.put(url, r.clone()).catch(() => {}); }
  const want = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''); if (!want || (!want[1] && !want[2])) return r;
  const all = await r.arrayBuffer(), n = all.byteLength, from = want[1] ? +want[1] : Math.max(0, n - want[2]), to = want[1] && want[2] ? Math.min(+want[2], n - 1) : n - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${from}-${to}/${n}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
};
// The page sends the list once it has settled, so every clip is on the phone before the first workout without signal.
self.addEventListener('message', e => {
  if (!Array.isArray(e.data?.clips)) return;
  e.waitUntil((async () => { const box = await caches.open(CLIPS), have = new Set((await box.keys()).map(r => new URL(r.url).pathname)); for (const f of e.data.clips) { const u = new URL(f, self.registration.scope); if (have.has(u.pathname)) continue; try { const r = await fetch(u.href); if (r.ok) await box.put(u.href, r); } catch { return; } } })());
});
// Phone reminders. Tapping one opens the right screen, in the open app if there is one.
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  const timer = t => t?.startsWith('timer'), show = () => self.registration.showNotification(m.title || 'Rungs', { body: m.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: m.tag || 'rungs', data: { url: /^#[a-z]+$/.test(m.url) ? m.url : '#today' } });
  // Only the latest workout alert stays on the lock screen.
  const tidy = timer(m.tag) ? self.registration.getNotifications().then(l => l.forEach(n => timer(n.tag) && n.close())).catch(() => {}) : Promise.resolve();
  e.waitUntil(tidy.then(show));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL(e.notification.data?.url || '#today', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { const w = l.find(c => c.url.startsWith(self.registration.scope)); if (!w) return self.clients.openWindow(url); w.postMessage({ go: url.split('#')[1] }); return w.focus(); }));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/clips\/[\w-]+\.(mp4|webp)$/.test(new URL(e.request.url).pathname)) { e.respondWith(clip(e.request).catch(() => Response.error())); return; }
  // no-cache: always ask the server, so files from two versions never mix.
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
