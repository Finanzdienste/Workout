/*
 * Mahlzeit: Seite und Code kommen immer aus derselben Fassung (v45). Was
 * geprüft wird und warum, steht in update-probe.mjs; hier nur, was an dieser
 * App besonders ist. mahlzeit/README.md „Seite und Code aus einer Fassung“.
 */
import { chromium } from 'playwright';
import { ROOT } from './umgebung.mjs';
import { starte } from './server.mjs';
import { pruefer, SCHLUESSEL } from './mz-hilfe.mjs';
import { OHNE_DRAUSSEN, updateProbe } from './update-probe.mjs';

const { check, ende } = pruefer();
const browser = await chromium.launch(OHNE_DRAUSSEN);
await updateProbe({
  browser, check, starte, port: 8177, projekt: ROOT, unter: 'mahlzeit/',
  teile: ['index.html', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'js', 'css'],
  vorrat: 'mahlzeit-v',
  element: { id: 'ansicht', in: ['index.html', 'js/app.js'] },
  eintragen: (s) => s.evaluate((key) => localStorage.setItem(key, JSON.stringify({ v: 1, tage: { '2026-11-17': [{ id: 'e1', f: 'broetchen', n: 'Brötchen', p: '1 Stück', m: 1, kcal: 140, kh: 27, z: 'morgens' }] } })), SCHLUESSEL),
  nochDa: (s) => s.evaluate((key) => (localStorage.getItem(key) || '').includes('Brötchen'), SCHLUESSEL),
});
await browser.close();
ende();
