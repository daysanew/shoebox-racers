// Keeps the game playable with no signal. The network is asked first, so a new
// version shows up on the next visit; the saved copy is used when the network
// fails or is slow. test/game.test.js checks that FILES lists everything.
const CACHE = 'shoebox-racers';
const FILES = [
  './', 'manifest.webmanifest', 'css/style.css',
  'fonts/atkinson-hyperlegible-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-latin-700-normal.woff2', 'fonts/bowlby-one-latin-400-normal.woff2',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-mask-512.png',
  'js/audio.js', 'js/carbits.js', 'js/cars-more.js', 'js/cars.js', 'js/controls.js', 'js/cups.js', 'js/full.js', 'js/fx.js', 'js/gfx.js', 'js/ghost.js', 'js/icons.js', 'js/kit.js', 'js/main.js', 'js/paint.js',
  'js/parts.js', 'js/props-more.js', 'js/props.js', 'js/run.js', 'js/showroom.js', 'js/sim.js', 'js/stickers.js', 'js/store.js', 'js/themes.js', 'js/track.js', 'js/tracks.js', 'js/ui.js', 'js/world.js',
  'vendor/three.core.min.js', 'vendor/three.module.min.js',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), key = url.origin + url.pathname, saved = await cache.match(key);
    const fresh = fetch(e.request.mode === 'navigate' ? key : e.request, { cache: 'no-cache' }).then(async res => {
      if (res.ok) await cache.put(key, res.clone());
      return res;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    const slow = new Promise(r => setTimeout(r, 2500, saved));
    return Promise.race([fresh.then(r => r.ok ? r : saved, () => saved), slow]);
  })());
});
