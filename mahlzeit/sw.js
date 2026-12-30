/*
 * Service Worker von Mahlzeit – macht die App ohne Netz benutzbar.
 *
 * Liegt in mahlzeit/, sein Geltungsbereich ist genau dieser Ordner. Der
 * Worker der Workout-App eine Ebene höher deckt den Pfad formal mit ab; der
 * Browser nimmt aber die Registrierung mit dem längsten passenden Pfad, und
 * ../sw.js lässt /mahlzeit ausdrücklich in Ruhe.
 *
 * Gebaut wie schilddruese/sw.js, mit deren Lehren:
 *
 *   Die Fassung     (SHELL) Seite wie Code nur aus dem Vorrat dieser Fassung;
 *                   vom Netz nur, wenn der Vorrat weg ist.
 *   Andere Seiten   im Ordner: erst Netz, ohne Netz die App.
 *   Alles andere    vom Netz.
 *
 * Bis v44 kam die Seite frisch vom Netz und nur der Code aus dem Vorrat: Beim
 * ersten Öffnen nach einem Update lief die neue Seite mit altem Code (README
 * „Seite und Code aus einer Fassung“).
 *
 * Den Vorrat füllt nur die Installation, nie ein Abruf – sonst mischen sich
 * nach einem abgebrochenen Update Module zweier Fassungen, und die App
 * startet nicht mehr. Und die Installation gelingt nur ganz oder gar nicht:
 * Fehlt eine Datei oder passen Seite und Code nicht zu VERSION, bleibt der
 * alte Worker mit seinem vollständigen Vorrat.
 *
 * VERSION bei jeder Änderung an einer Datei aus SHELL hochzählen; dieselbe
 * Fassung steht als FASSUNG in js/app.js und oben in index.html
 * (tests/test-mz-offline.mjs vergleicht alle drei).
 */

const VERSION = 'v45';
const CACHE = `mahlzeit-${VERSION}`;
/*
 * Bilder der Vorkochen-Rezepte (v30) liegen bei Boxenstopp im selben
 * Ursprung (/Boxenstopp/bilder/rezepte/). Was einmal gesehen wurde, bleibt in
 * einem eigenen Vorrat, der eine neue Fassung überlebt – ohne Netz sind sie
 * dann trotzdem da.
 */
const BILDER = 'mahlzeit-bilder';
const BILD_PFAD = '/Boxenstopp/bilder/rezepte/';

const SHELL = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/rechnen.js',
  './js/speicher.js',
  './js/lebensmittel.js',
  './js/strichcode.js',
  './js/ki.js',
  './js/sport.js',
  './js/figuren.js',
  './js/lebenszeichen.js',
  './js/erinnerung.js',
  './js/uhr.js',
  './js/vorkochen.js',
  './js/einkauf.js',
  './js/wochenblick.js',
  './js/wette.js',
  './js/vorrat.js',
  './js/aufgaben.js',
  './js/fuehrung.js',
  './js/bericht.js',
  './js/pdf.js',
  './js/bericht-pdf.js',
  './js/vorkochen-daten.js',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './manifest.webmanifest',
];

const GEHOERT_DAZU = new Set(SHELL.map((url) => new URL(url, self.location).href));
/* Darin steht die Fassung als Text; daran erkennt fuellen(), dass alles aus derselben Auslieferung ist. */
const MIT_FASSUNG = ['./', './index.html', './js/app.js'];

/* Am Zwischenspeicher des Browsers vorbei: GitHub Pages gibt zehn Minuten Haltbarkeit. */
const frisch = (eingabe) => fetch(new Request(eingabe, { cache: 'reload' }));
const gut = (res) => res && res.ok && !res.redirected && res.type === 'basic';

/*
 * Erst alles holen und prüfen, dann ablegen: Ein Vorrat ist ganz da oder gar
 * nicht. Jede Datei wird gleich ganz gelesen – eine ungelesene Antwort hält
 * ihre Verbindung fest, und über HTTP/1.1 hat der Browser nur sechs je
 * Server; dann wartete das Einrichten auf sich selbst.
 */
async function fuellen() {
  const dateien = await Promise.all(SHELL.map(async (url) => {
    const res = await frisch(url);
    if (!gut(res)) throw new Error(`${url}: ${res ? res.status : 'keine Antwort'}`);
    return { url, art: res.headers.get('content-type') || '', inhalt: await res.arrayBuffer() };
  }));
  const text = (url) => new TextDecoder().decode(dateien.find((d) => d.url === url).inhalt);
  if (!MIT_FASSUNG.every((url) => text(url).includes(`'${VERSION}'`))) throw new Error('zwei Fassungen gemischt');
  const schonDa = await caches.has(CACHE);
  const cache = await caches.open(CACHE);
  try {
    await Promise.all(dateien.map((d) => cache.put(d.url, new Response(d.inhalt, { headers: { 'content-type': d.art } }))));
  } catch (e) {
    if (!schonDa) await caches.delete(CACHE);
    throw e;
  }
}

/* Nie auf Verdacht öffnen: caches.open() legte einen weggeräumten Vorrat leer wieder an, und er sähe aus, als wäre er da. */
const imVorrat = (was) => caches.has(CACHE)
  .then((da) => (da ? caches.open(CACHE).then((c) => c.match(was)) : undefined));

self.addEventListener('install', (event) => {
  // Gescheitert heißt: Der alte Worker bleibt, der Browser versucht es wieder.
  event.waitUntil(fuellen().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Nur die eigenen alten Fassungen – im selben Ursprung liegen die
      // Vorräte von Workout und Schilddrüse.
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith('mahlzeit-') && k !== CACHE && k !== BILDER)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith(BILD_PFAD)) {
    // Genau diese Fassung (?v=…) aus dem Vorrat, sonst holen und merken;
    // ohne Netz tut es auch eine ältere Fassung desselben Bildes.
    event.respondWith(caches.open(BILDER).then((c) => c.match(request).then((hit) => hit || fetch(request).then((res) => {
      if (res && res.ok) c.put(request, res.clone());
      return res;
    }).catch(() => c.match(request, { ignoreSearch: true }).then((alt) => alt || Response.error())))));
    return;
  }

  const seite = request.mode === 'navigate';
  const stueck = url.origin + url.pathname;

  // Die Fassung: Seite und Code aus demselben Vorrat. Bei einem Seitenaufruf
  // ist gleich, was hinter ? steht; wer eine Datei mit ? holt, will sie frisch.
  if (GEHOERT_DAZU.has(stueck) && (seite || !url.search)) {
    event.respondWith(imVorrat(stueck).then((hit) => hit || frisch(request).then((res) => {
      // Fehlt die Seite, ist der Vorrat weg (eine andere App im selben Ursprung
      // hat ihn geräumt, oder der Browser brauchte Platz) oder leer wieder da:
      // neu füllen.
      if (seite && gut(res)) event.waitUntil(fuellen().catch(() => null));
      return res;
    })));
    return;
  }

  if (seite) {
    const dieApp = () => imVorrat('./index.html');
    event.respondWith(
      frisch(request)
        .then((res) => (gut(res) ? res : dieApp().then((hit) => hit || res)))
        .catch(() => dieApp().then((hit) => hit || Response.error())),
    );
    return;
  }
  event.respondWith(frisch(request));
});

/*
 * Die Erinnerung am Abend (v18, js/erinnerung.js): Die Edge Function
 * mahlzeit-erinnerung schickt { titel, text, tag, url } – verschlüsselt, der
 * Browser packt es aus. Der tag lässt eine neuere Erinnerung die ältere
 * ersetzen. Kommt ein Anstoß ohne Inhalt, steht trotzdem ein Satz da (iOS
 * verlangt zu jedem Anstoß eine sichtbare Mitteilung). Ein Tipp darauf holt
 * die offene App nach vorn oder öffnet sie.
 */
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { text: event.data ? event.data.text() : '' }; }
  if (!d || typeof d !== 'object') d = {};
  const titel = typeof d.titel === 'string' && d.titel ? d.titel : 'Mahlzeit';
  event.waitUntil(self.registration.showNotification(titel, {
    body: typeof d.text === 'string' && d.text ? d.text : 'Schon alles eingetragen?',
    tag: typeof d.tag === 'string' && d.tag ? d.tag : 'mahlzeit-abend',
    renotify: true,
    icon: './icon-192.png',
    badge: './icon-192.png',
    data: { url: typeof d.url === 'string' && d.url.startsWith('./') ? d.url : './' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const basis = new URL('./', self.location.href).href;
  const ziel = new URL((event.notification.data && event.notification.data.url) || './', self.location.href).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenster) => {
    const offen = fenster.find((f) => f.url.startsWith(basis));
    return offen ? offen.focus() : self.clients.openWindow(ziel);
  }));
});
