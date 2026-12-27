// Network first, so a new deploy shows up at once; the saved copy is used when offline.
const CACHE = 'rungs-13';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'fonts/archivo.woff2', 'icons/icon.svg', 'icons/icon-192.png',
  'js/app.js', 'js/exercises.js', 'js/logic.js', 'js/store.js', 'js/figure.js', 'js/poses.js', 'js/motion.js', 'js/ui.js', 'js/library.js', 'js/muscles.js', 'js/timers.js', 'js/sound.js', 'js/player.js', 'js/builder.js', 'js/workouts.js', 'js/browse.js', 'js/programs.js', 'js/plan.js', 'js/plans.js', 'js/today.js', 'js/setup.js', 'js/start.js', 'js/daily.js', 'js/review.js', 'js/sync.js', 'js/account.js?v=4', 'js/lock.js?v=4', 'vendor/supabase-2.120.0.js', 'js/stats.js', 'js/charts.js', 'js/progress.js', 'js/body.js', 'js/athlete.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('rungs-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // no-cache: always ask the server, so files from two versions never mix.
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
