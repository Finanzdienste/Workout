/*
 * Mahlzeit v23: Die App sieht selbst nach einer neuen Fassung, wenn man sie
 * wieder nach vorn holt. Tobi, 1.12.2026: „Iwie ist bei Uwe noch v19“ – das
 * iPhone hält die App vom Home-Bildschirm im Speicher, und ohne Neuladen
 * fragte niemand nach der neuen Fassung.
 *
 * Nachgebaut mit einem Service Worker zum Zählen: Wie oft fragt die App
 * registration.update()? Und kommt eine neue Fassung, lädt sie einmal neu –
 * nur nicht mitten in einer offenen Ebene.
 */
import { oeffne, pruefer } from './mz-hilfe.mjs';

const { check, ende } = pruefer();

function swNachbauen() {
  const hoerer = {};
  window.__sw = { updates: 0, geladen: Number(sessionStorage.getItem('__sw_geladen') || 0) + 1 };
  sessionStorage.setItem('__sw_geladen', String(window.__sw.geladen));
  const reg = { update: async () => { window.__sw.updates++; return reg; }, pushManager: { getSubscription: async () => null } };
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      controller: {}, ready: Promise.resolve(reg),
      register: async () => reg, getRegistration: async () => reg,
      addEventListener: (art, fn) => { (hoerer[art] ||= []).push(fn); },
    },
  });
  // Wie der Browser, wenn die neue Fassung übernommen hat.
  window.__swNeu = () => (hoerer.controllerchange || []).forEach((fn) => fn());
}
const sichtbar = (page, ja) => page.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { value: v ? 'visible' : 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, ja);

const o = await oeffne({ skripte: [`(${swNachbauen.toString()})()`] });
const { page } = o;
const updates = () => page.evaluate(() => window.__sw.updates);
check(await updates() === 0, 'beim Öffnen fragt der Browser selbst (register) – die App nicht noch einmal');
await sichtbar(page, false);
await sichtbar(page, true);
await page.waitForTimeout(100);
check(await updates() === 1, 'wieder nach vorn geholt: die App fragt nach einer neuen Fassung');
await sichtbar(page, false);
await sichtbar(page, true);
await page.waitForTimeout(100);
check(await updates() === 1, 'gleich noch einmal: nicht schon wieder (höchstens alle zehn Minuten)');
await page.evaluate(() => { const echt = performance.now.bind(performance); const vor = echt(); performance.now = () => echt() - vor + 11 * 60 * 1000; });
await page.evaluate(() => window.dispatchEvent(new Event('online')));
await page.waitForTimeout(100);
check(await updates() === 2, 'Netz wieder da (zehn Minuten später): fragt wieder');

// Neue Fassung, während eine Ebene offen ist: erst beim Schließen neu laden.
await page.click('#essen-knopf');
await page.waitForSelector('#suche');
await page.evaluate(() => window.__swNeu());
await page.waitForTimeout(300);
check(await page.evaluate(() => window.__sw.geladen) === 1 && await page.locator('#suche').isVisible(), 'neue Fassung mitten im Eintragen: nichts wird weggerissen');
await Promise.all([page.waitForEvent('load'), page.click('#ebene [data-tun="ebene-zu"]')]);
await page.waitForSelector('html[data-bereit="1"]');
check(await page.evaluate(() => window.__sw.geladen) === 2, 'Ebene zu: einmal neu geladen – jetzt läuft die neue Fassung');
check(o.fehler.length === 0, `keine Fehler in der Seite ${o.fehler.join(' | ')}`);
await o.browser.close();

ende();
