/*
 * Aktualisierung: Seite und Code kommen immer aus derselben Fassung (v306).
 *
 * Nachgestellt wird der echte Ablauf: Version installieren, App benutzen, dann
 * eine neue Version ausliefern und die App wieder öffnen – mit echtem Service
 * Worker, auf einer Kopie mit eigenem Server, das Projekt wird nie angefasst.
 * Was im Einzelnen geprüft wird und warum, steht in update-probe.mjs; hier nur,
 * was an dieser App besonders ist. README „Seite und Code aus einer Fassung".
 *
 * Ausgeliefert wird mit einer Haltbarkeit von zehn Minuten, wie GitHub Pages es
 * tut. Genau daran ist es in der Praxis einmal gescheitert: ein gewöhnliches
 * fetch() im Service Worker bekam die alte Fassung aus dem Browser-
 * Zwischenspeicher und legte sie als frisch ab.
 */
import { chromium } from 'playwright';
import { ROOT } from './umgebung.mjs';
import { starte } from './server.mjs';
import { OHNE_DRAUSSEN, updateProbe } from './update-probe.mjs';

let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };
const browser = await chromium.launch(OHNE_DRAUSSEN);
await updateProbe({
  // Überschreibbar, damit zwei Läufe nebeneinander nicht um denselben Port streiten.
  browser, check, starte, port: Number(process.env.WORKOUT_PORT_UPDATE) || 8144, projekt: ROOT,
  teile: ['index.html', 'figuren.html', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'badge.svg', 'badge-96.png', 'icon-monochrome-512.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'js', 'css', 'kalender/workout-kalender.gs'],
  vorrat: 'workout-v',
  // Die Leiste unten braucht js/app.js gleich beim Laden.
  element: { id: 'tabbar', in: ['index.html', 'js/app.js'] },
  // Der Worker bis v305 legte neue Dateien nebenbei einzeln in seinen Vorrat.
  erneuern: true,
  eintragen: (s) => s.evaluate(() => localStorage.setItem('probe.bleibt', 'ja')),
  nochDa: (s) => s.evaluate(() => localStorage.getItem('probe.bleibt') === 'ja'),
});
await browser.close();
console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);
