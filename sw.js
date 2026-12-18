const CACHE = "t8lab-shell-v241-20261218";
const FILES = ["./index.html", "./manifest.webmanifest", "./css/style.css", "./css/battle-mode.css", "./js/battle-mode.js", "./js/memo-tables.js", "./css/memo-tables.css", "./js/storage.js", "./js/app.js", "./js/characters.js", "./js/punishment-storage.js", "./js/category-storage.js", "./js/punishment-ui.js", "./js/backup.js", "./js/punishment-edit.js", "./js/gif-storage.js", "./js/lab-records.js", "./js/grouped-lab.js", "./js/punishment-gif.js", "./data/characters.json", "./assets/icon-512.png", "./assets/icon-192.png", "./assets/icon-180.png", "./js/pwa.js"];
// アプリ本体のみ保存する。個人データには触れない。
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('t8lab-shell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const known = FILES.some(f => new URL(f,self.registration.scope).href === u.href);
  if(e.request.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match(new URL('./index.html',self.registration.scope).href)).then(r => r || fetch(e.request)));
  } else if(known) {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request)).then(r => r || fetch(e.request)));
  }
});
