// Service worker: makes the app work offline.
// Network first (so updates show up straight away), falling back to the cached copy when offline.

const CACHE = 'guitar-practice-v12';

const APP_FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/audio.js', 'js/circle.js', 'js/config.js', 'js/fretboard.js', 'js/merge.js', 'js/metronome.js', 'js/music.js', 'js/notation.js', 'js/notation-guide.js',
  'js/srs.js', 'js/steps-quiz.js', 'js/store.js', 'js/sync.js', 'js/terms.js', 'js/ui.js', 'js/why.js',
  'js/data/explain.js', 'js/data/glossary.js', 'js/data/licks.js', 'js/data/song-suggestions.js', 'js/data/theory.js', 'js/data/theory-path.js',
  'js/sections/ear.js', 'js/sections/fretboard-quiz.js', 'js/sections/glossary.js', 'js/sections/home.js', 'js/sections/keys.js', 'js/sections/licks.js',
  'js/sections/rhythm.js', 'js/sections/scales.js', 'js/sections/songs.js', 'js/sections/theory.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(APP_FILES.map((file) => new Request(file, { cache: 'no-cache' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) =>
    Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // cache: 'no-cache' asks the server whether the file changed, instead of trusting the browser's
  // own copy (GitHub Pages lets browsers keep files for 10 minutes, which hid fresh updates).
  event.respondWith(
    fetch(request, { cache: 'no-cache' })
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true })));
});
