/*
 * Schilddrüse: Seite und Module kommen immer aus derselben Fassung (v20). Was
 * geprüft wird und warum, steht in update-probe.mjs; hier nur, was an dieser
 * App besonders ist. Die Fälle, die es hier schon gab (C18, E25, E26, G1),
 * prüft test-sd-offline.mjs. schilddruese/README.md „Seite und Code aus einer
 * Fassung".
 */
import { chromium } from 'playwright';
import { plus, standMit, SCHLUESSEL } from './sd-hilfe.mjs';
import { ROOT } from './umgebung.mjs';
import { starte } from './server.mjs';
import { OHNE_DRAUSSEN, updateProbe } from './update-probe.mjs';

let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };
const heute = new Date().toISOString().slice(0, 10);
const browser = await chromium.launch(OHNE_DRAUSSEN);
await updateProbe({
  browser, check, starte, port: 8178, projekt: ROOT, unter: 'schilddruese/',
  teile: ['index.html', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'js', 'css'],
  vorrat: 'schilddruese-v', code: 'js/rueckkanal.js',
  element: { id: 'ansicht', in: ['index.html', 'js/app.js'] },
  // Bis v19 kannte das Skript vor der App keine Fassung.
  alteSeite: (t) => t.replace('if (!hatteWorker || SEITE.getauscht) return;', 'if (!hatteWorker) return;').replaceAll('SEITE.fassung', "'1'"),
  // Eingerichtet und begrüßt: Mitten in der Einrichtung lädt die App mit Absicht nicht neu (E25).
  eintragen: (s) => s.evaluate(({ key, st }) => localStorage.setItem(key, JSON.stringify(st)), { key: SCHLUESSEL, st: standMit(plus(heute, -3)) }),
  nochDa: (s) => s.evaluate((key) => (localStorage.getItem(key) || '').includes('L-Thyroxin'), SCHLUESSEL),
});
await browser.close();
console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);
