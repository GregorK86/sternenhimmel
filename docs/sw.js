// Offline-Zwischenspeicher. Bei jeder Änderung VERSION erhöhen.
const VERSION = 'sterne-1.3.5';
const DATEIEN = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/inhalte.js', 'js/astronomy.browser.min.js', 'js/bilder.js', 'js/fragen.js', 'js/satellite.min.js', 'data/tle.txt',
  'bilder/andromeda2.jpg', 'bilder/carina.jpg', 'bilder/cmb.jpg', 'bilder/deepfield2.jpg', 'bilder/erdaufgang.jpg', 'bilder/erde.jpg', 'bilder/fussspur.jpg', 'bilder/iss.jpg', 'bilder/jupiter.jpg', 'bilder/krebsnebel.jpg', 'bilder/mars.jpg', 'bilder/merkur.jpg', 'bilder/milchstrasse.jpg', 'bilder/mond.jpg', 'bilder/neptun.jpg', 'bilder/orion.jpg', 'bilder/plejaden.jpg', 'bilder/rover.jpg', 'bilder/saeulen.jpg', 'bilder/saturn.jpg', 'bilder/schlafsack.jpg', 'bilder/schwarzesloch.jpg', 'bilder/sonne2.jpg', 'bilder/sternschnuppe.jpg', 'bilder/strudel.jpg', 'bilder/uranus.jpg', 'bilder/venus.jpg', 'bilder/voyager.jpg',
  'data/sky.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== VERSION).map((n) => caches.delete(n))))); self.clients.claim(); });
// Erst Netz (damit Updates sofort ankommen). Bei schwachem WLAN im Garten nach 2,5 s aus dem Speicher.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const netz = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, k)); } return r; });
  const gespeichert = caches.match(e.request, { ignoreSearch: true });
  const zeit = new Promise((ok) => setTimeout(ok, 2500)).then(() => gespeichert);
  e.respondWith(Promise.race([netz, zeit]).then((r) => r || netz).catch(() => gespeichert));
});
