/* KAIZEN – Service Worker: App-Dateien für die Offline-Nutzung zwischenspeichern */
const CACHE = 'kaizen-v16';
const ASSETS = [
  './',
  './index.html',
  './css/app.css',
  './js/data.js',
  './js/muscles.js',
  './js/features.js',
  './js/split.js',
  './js/app.js',
  './manifest.webmanifest',
  './fonts/chakra-petch-latin-700-normal.woff2',
  './fonts/dmmono-500-latin.woff2',
  './assets/kaizen-icon-180.png',
  './assets/kaizen-icon-192.png',
  './assets/kaizen-katana.svg',
  './assets/nav-katana-cobalt.png',
  './assets/nav-quests-contour-cobalt.png',
  './assets/quests/pushups.webp',
  './assets/quests/pullups.webp',
  './assets/quests/squats.webp',
  './assets/quests/situps.webp',
  './assets/quests/run.webp',
  './assets/quests/bike.webp',
  './assets/quests/t-train.webp',
  './assets/quests/t-sets.webp',
  './assets/quests/t-volume.webp',
  './assets/quests/t-variety.webp',
  './assets/quests/t-focus.webp',
  './assets/quests/t-pr.webp',
  './assets/quests/t-long.webp',
  './assets/rank-a.png',
  './assets/rank-b.png',
  './assets/rank-c.png',
  './assets/rank-d.png',
  './assets/rank-e.png',
  './assets/rank-s.png',
  './assets/rank-ss.png',
  './assets/rank-sss.png',
  './assets/torii-cobalt.png',
  './assets/bosses/koloss.webp',
  './assets/bosses/oni.webp',
  './assets/bosses/drache.webp',
  './assets/bosses/shogun.webp',
  './assets/bosses/kraehe.webp',
  './assets/bosses/schlange.webp',
  './assets/bosses/tengu.webp',
  './assets/muscles/arm-biceps.webp',
  './assets/muscles/arm-forearms.webp',
  './assets/muscles/arm-front-shoulder.webp',
  './assets/muscles/arm-rear-shoulder.webp',
  './assets/muscles/arm-triceps.webp',
  './assets/muscles/lower-adductors.webp',
  './assets/muscles/lower-calves.webp',
  './assets/muscles/lower-glutes.webp',
  './assets/muscles/lower-hamstrings.webp',
  './assets/muscles/lower-quads.webp',
  './assets/muscles/torso-abs.webp',
  './assets/muscles/torso-chest.webp',
  './assets/muscles/torso-lats.webp',
  './assets/muscles/torso-lower-back.webp',
  './assets/muscles/torso-obliques.webp',
  './assets/muscles/torso-shoulders.webp',
  './assets/muscles/torso-upper-back.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Navigation: erst Netz (für Updates), sonst Cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Statische Dateien: Cache zuerst, im Hintergrund aktualisieren
  event.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
