/*
 * Service Worker der Schilddrüsen-App – macht sie ohne Netz benutzbar.
 *
 * Liegt in schilddruese/, und damit ist sein Geltungsbereich genau dieser
 * Ordner. Der Service Worker der Workout-App eine Ebene höher deckt zwar
 * formal auch diesen Pfad ab, aber der Browser nimmt für eine Seite immer die
 * Registrierung mit dem längsten passenden Pfad – also diese.
 *
 * Zwei Strategien:
 *
 *   Die Fassung     (SHELL) Seite wie Module nur aus dem Zwischenspeicher
 *                   dieser Fassung; vom Netz nur, wenn er weg ist.
 *   Alles andere    vom Netz; andere Seiten im Ordner (uebersicht.html) ohne
 *                   Netz durch die App ersetzt.
 *
 * Bis v19 kam die Seite zuerst vom Netz und nur die Module aus dem Vorrat:
 * Beim ersten Öffnen nach einem Update lief die neue Seite mit den alten
 * Modulen, bis der neue Worker übernahm (C18 und README „Seite und Code aus
 * einer Fassung").
 *
 * Den Vorrat einer Fassung beschreibt nur ihre Installation – nie ein Abruf.
 * Vorher legte der Worker jede gute Antwort des Servers in seinen Vorrat
 * („parallel erneuern"). Scheiterte die Installation einer neuen Fassung,
 * weil im Mobilnetz eine Datei abbrach (E26), blieb zwar der alte Worker –
 * er füllte seinen Vorrat aber beim nächsten Öffnen mit den Dateien der
 * neuen Fassung auf, bis auf die, die wieder abbrach. Ab dann passten die
 * Module nicht mehr zusammen, und die App startete nicht mehr, auch ohne
 * Netz nicht; nur die feste Notfallzeile blieb (Runde 6: G1, wie C18).
 * Neue Dateien kommen deshalb nur mit einer neuen VERSION, also über
 * install und activate.
 *
 * VERSION bei jeder Änderung an einer der unten gelisteten Dateien
 * hochzählen – ohne das bekommt kein Handy die Änderung.
 *
 * Rückkanal (Nov. 2026): Dieselbe Fassung steht als APP_FASSUNG in
 * js/rueckkanal.js – sie wird dem Betreiber gemeldet – und oben in
 * index.html. Alle drei zusammen hochzählen (tests/test-sd-offline.mjs
 * vergleicht sie; weicht eine ab, richtet sich keine neue Fassung ein). Die
 * Übersicht
 * (uebersicht.html, uebersicht.js) gehört nicht in SHELL: Sie ist nicht Teil
 * der App, und sie soll immer frisch vom Netz kommen.
 */

const VERSION = 'v20';
const CACHE = `schilddruese-${VERSION}`;

const SHELL = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/datum.js',
  './js/speicher.js',
  './js/text.js',
  './js/diagramm.js',
  './js/ics.js',
  './js/wissen.js',
  './js/bericht.js',
  './js/ansicht-heute.js',
  './js/ansicht-verlauf.js',
  './js/ansicht-mehr.js',
  './js/ansicht-formulare.js',
  './js/ansicht-willkommen.js',
  './js/ansicht-begruessung.js',
  './js/rueckkanal.js',
  './js/einheiten.js',
  './js/einschaetzung.js',
  './js/dosis.js',
  './js/ansicht-einschaetzung.js',
  './js/ansicht-dosis.js',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './manifest.webmanifest',
];

const GEHOERT_DAZU = new Set(SHELL.map((url) => new URL(url, self.location).href));
/* Darin steht die Fassung als Text; daran erkennt fuellen(), dass alles aus derselben Auslieferung ist. */
const MIT_FASSUNG = ['./', './index.html', './js/rueckkanal.js'];

/*
 * Am Zwischenspeicher des Browsers vorbei laden: GitHub Pages schickt die
 * Dateien mit zehn Minuten Haltbarkeit, und ein gewöhnliches fetch() bekäme
 * die alte Fassung – der Worker legte sie dann als vermeintlich frisch ab.
 */
const frisch = (eingabe) => fetch(new Request(eingabe, { cache: 'reload' }));

// Keine 503 von GitHub Pages und keine Umleitung ablegen oder ausliefern,
// solange der Vorrat eine bessere hat.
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

/*
 * Installiert wird nur ein vollständiger Vorrat. Vorher ging eine fehlende
 * Datei still durch („eine fehlende Datei darf nicht die gesamte Installation
 * scheitern lassen"), danach kamen trotzdem skipWaiting und das Aufräumen in
 * activate: Brach beim Update im Mobilnetz eine einzige Datei ab, war der
 * alte, vollständige Vorrat gelöscht, dem neuen fehlte ein Modul – und ohne
 * Netz startete die App nicht mehr, nur die feste Notfallzeile blieb
 * (Runde 4: E26). Jetzt scheitert die Installation. Der alte Worker bleibt
 * mit seinem Vorrat, und der Browser versucht das Update beim nächsten
 * Öffnen noch einmal. Dass jede Datei aus SHELL existiert, prüft
 * tests/test-sd-offline.mjs – sonst bliebe jedes Update hängen.
 *
 * Nicht stattdessen beim Abruf in allen Vorräten suchen: Das mischte Module
 * zweier Fassungen, genau der Fehler aus C18.
 */
self.addEventListener('install', (event) => {
  event.waitUntil(fuellen().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Nur die eigenen alten Fassungen wegräumen – der Zwischenspeicher der
      // Workout-App liegt im selben Ursprung und geht diesen Worker nichts an.
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith('schilddruese-') && k !== CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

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

  // Beide Wege lesen den Vorrat nur, keiner schreibt hinein (Runde 6: G1,
  // siehe oben).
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
 * Tippen auf eine Meldung („Tablette noch nicht genommen") bringt die App
 * nach vorn, statt eine zweite Instanz zu öffnen.
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    // Nur Fenster dieser App: Im selben Ursprung liegt die Workout-App, und
    // matchAll() liefert deren Fenster mit – der Hinweis zur Tablette holte
    // sonst womöglich das Training nach vorn.
    const liste = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
      .filter((c) => c.url.startsWith(self.registration.scope));
    for (const client of liste) {
      if ('focus' in client) {
        await client.focus();
        return;
      }
    }
    await self.clients.openWindow('./');
  })());
});
