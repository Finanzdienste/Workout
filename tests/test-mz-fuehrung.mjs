/*
 * Mahlzeit v39: Führung durch das Neue. Tobi, 14.12.2026: „mach ihm n Pop up
 * was in das fragt und wo er das eintragen soll und was ihn durch die ganzen
 * neuen Funktionen durchführt“.
 *
 * Geprüft: die Menge des Ingwershots lesen und umrechnen, wann die Führung
 * beim Öffnen kommt; in der App: Frage beantworten (Chip und eigene Menge),
 * Shot unter „Eigene“ und in der Suche, heute eintragen, Antwort zum
 * Weiterschicken, „Zeig mir das“ mit Weitermachen auf „Heute“, „Fertig“ führt
 * zu Tobis Angebot, ✕ heißt „morgen wieder“, unter „Mehr“ neu starten – alles
 * ohne Netz (alle Anfragen nach draußen abgebrochen).
 */
import * as FU from '../mahlzeit/js/fuehrung.js';
import { oeffne, pruefer } from './mz-hilfe.mjs';

const { check, ende } = pruefer();

check(FU.mlLesen('60') === 60 && FU.mlLesen(' 60 ml') === 60 && FU.mlLesen('0,1 l') === 100 && FU.mlLesen('5 cl') === 50, 'Menge lesen: 60, „60 ml“, „0,1 l“, „5 cl“');
check(FU.mlLesen('5') === null && FU.mlLesen('2 l') === null && FU.mlLesen('viel') === null && FU.mlLesen('') === null, 'unsinnige Mengen: nichts');
const s60 = FU.shotSache(60);
check(s60.id === FU.SHOT_ID && s60.zu === 4.5 && s60.kcal === 25 && s60.p === '1 Shot (60 ml)', '60 ml: 4,5 g Zucker, 25 kcal');
check(FU.shotAntwort(60) === 'Eine Portion von meinem Ingwershot sind 60 ml – bei 7,5 g Zucker je 100 ml also etwa 4,5 g Zucker.', 'die Antwort an die Beratung');
check(!FU.faellig({ hinweise: {} }, 'x') && FU.faellig({ hinweise: { willkommen: 'a' } }, 'x'), 'erst nach dem Willkommen');
check(!FU.faellig({ hinweise: { willkommen: 'a', fuehrungFertig: true } }, 'x') && !FU.faellig({ hinweise: { willkommen: 'a', fuehrungSpaeter: 'x' } }, 'x') && FU.faellig({ hinweise: { willkommen: 'a', fuehrungSpaeter: 'w' } }, 'x'), 'fertig: nie; ✕: erst am nächsten Tag');
check(FU.schritt({ hinweise: { fuehrungSchritt: 3 } }) === 3 && FU.schritt({ hinweise: { fuehrungSchritt: 99 } }) === 0, 'Schritt merken, Unsinn heißt von vorn');

const TAG = '2026-12-15';
const STAND = { v: 1, hinweise: { willkommen: '2026-12-01', wochenblick: TAG }, tage: { [TAG]: [{ id: 'a', f: 'x', n: 'Skyr', p: '150 g', m: 1, kcal: 95, kh: 6, ei: 17, z: 'morgens' }] } };

// --- Durchgang ---------------------------------------------------------------------
{
  const o = await oeffne({ tag: TAG, zeit: '18:00', stand: STAND, fuehrung: true, wette: true });
  const p = o.page;
  let anfragen = 0;
  await o.ctx.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => { anfragen++; return r.abort(); });
  check(await p.isVisible('#fuehrung') && await p.getAttribute('#fuehrung', 'data-schritt') === 'shot', 'beim Öffnen: die Führung, zuerst die Frage zum Ingwershot');
  check((await p.locator('#fu-zaehler').innerText()) === `Schritt 1 von ${FU.SCHRITTE.length}` && (await p.locator('#fu-weiter-knopf').innerText()).includes('Später beantworten'), '„Schritt 1 von 7“, weiter heißt „Später beantworten“');
  check(!(await p.isVisible('#wette')), 'Tobis Angebot wartet bis nach der Führung');

  await p.click('[data-tun="fu-ml"][data-ml="60"]');
  let s = await o.gespeichert();
  const shot = s.eigene.find((e) => e.id === FU.SHOT_ID);
  check(s.hinweise.ingwerMl === 60 && shot?.zu === 4.5 && shot?.p === '1 Shot (60 ml)', '60 ml: gespeichert, Shot unter „Eigene“ angelegt');
  check((await p.locator('#fu-shot').innerText()).includes('4,5 g Zucker, 25 kcal') && (await p.locator('#fu-antwort').innerText()).includes('60 ml') && (await p.locator('#fu-shot').innerText()).includes('„Ingwer“ suchen'), 'zeigt die Antwort und wo er ihn einträgt');
  await p.click('#fu-shot-heute');
  s = await o.gespeichert();
  check(s.tage[TAG].some((e) => e.f === FU.SHOT_ID && e.zu === 4.5 && e.z === 'abends'), '„Heute einen eintragen“: steht abends im Tag');
  await p.click('[data-tun="fu-shot-aendern"]');
  await p.fill('#fu-ml-feld', '40');
  await p.click('form[data-form="fu-ml"] button[type="submit"]');
  s = await o.gespeichert();
  check(s.hinweise.ingwerMl === 40 && s.eigene.filter((e) => e.id === FU.SHOT_ID).length === 1 && s.eigene.find((e) => e.id === FU.SHOT_ID).zu === 3, 'Menge ändern: 40 ml, der Shot nur einmal, 3 g Zucker');
  await p.click('[data-tun="fu-shot-aendern"]');
  await p.fill('#fu-ml-feld', 'viel');
  await p.click('form[data-form="fu-ml"] button[type="submit"]');
  check((await o.gespeichert()).hinweise.ingwerMl === 40 && (await p.locator('#meldung').innerText()).includes('in ml'), 'Unsinn: bleibt bei 40, mit Hinweis');

  await p.click('#fu-weiter-knopf');
  check(await p.getAttribute('#fuehrung', 'data-schritt') === 'aufgabe', 'weiter: die Aufgabe der Woche');
  await p.click('#fu-zeig');
  check(await p.isHidden('#ebene') && await p.locator('#aufgabe-karte.fu-hier').count() === 1, '„Zeig mir das“: Fenster zu, die Karte ist markiert');
  check((await p.locator('#fu-weiter').innerText()).includes('Schritt 3 von'), 'auf „Heute“: „Führung … Schritt 3“ zum Weitermachen');
  await p.click('#fu-weiter [data-tun="fu-oeffnen"]');
  check(await p.getAttribute('#fuehrung', 'data-schritt') === 'vorrat', 'weiter beim Vorrat');
  await p.click('#fu-zeig');
  check(await p.isVisible('#vr-form'), '„Zeig mir das“: Einkauf → Zu Hause');
  await p.click('#reiter-heute');
  await p.click('#fu-weiter [data-tun="fu-oeffnen"]');
  check(await p.getAttribute('#fuehrung', 'data-schritt') === 'ki', 'weiter bei den KI-Rezepten');
  await p.click('[data-tun="fu-gehe"][aria-label="Zurück"]');
  check(await p.getAttribute('#fuehrung', 'data-schritt') === 'vorrat', 'zurück geht auch');
  for (let i = 0; i < 4; i++) await p.click('#fu-weiter-knopf');
  check(await p.getAttribute('#fuehrung', 'data-schritt') === 'protokoll' && await p.isVisible('#fu-fertig'), 'der letzte Schritt: Ernährungsprotokoll, „Fertig“');
  await p.click('#fu-fertig');
  s = await o.gespeichert();
  check(s.hinweise.fuehrungFertig === true && s.hinweise.fuehrungSchritt === undefined, 'fertig gemerkt');
  check(await p.isVisible('#wette'), 'danach: Tobis Angebot');
  await p.click('[data-tun="wette-spaeter"]');
  check(await p.locator('#fu-weiter').count() === 0, 'keine Karte zum Weitermachen mehr');

  // Die Suche findet den Shot.
  await p.click('#essen-knopf');
  await p.fill('#suche', 'Ingwer');
  check((await p.locator('#treffer').innerText()).includes('Ingwershot mit Kurkuma'), 'beim Eintragen: „Ingwer“ findet den Shot');
  await p.click('[data-tun="ebene-zu"]');

  await p.click('#reiter-mehr');
  await p.click('#fu-neu');
  check(await p.getAttribute('#fuehrung', 'data-schritt') === 'shot' && (await p.locator('#fu-shot').innerText()).includes('Gespeichert'), 'unter „Mehr“ neu starten: die Frage ist schon beantwortet');
  const fehler = o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f));
  check(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `: ${fehler.join(' | ')}` : ''}`);
  console.log(`  (ohne Netz: ${anfragen} Anfragen nach draußen abgebrochen)`);
  await o.browser.close();
}

// --- ✕ heißt „später“ ----------------------------------------------------------------
{
  const o = await oeffne({ tag: TAG, zeit: '09:00', stand: STAND, fuehrung: true, wette: true });
  const p = o.page;
  check(await p.isVisible('#fuehrung'), 'Führung da');
  await p.click('[data-tun="fu-spaeter"]');
  check((await o.gespeichert()).hinweise.fuehrungSpaeter === TAG && await p.isHidden('#fuehrung'), '✕: für heute weg');
  await p.reload();
  await p.waitForSelector('html[data-bereit="1"]');
  check(!(await p.isVisible('#fuehrung')) && await p.isVisible('#wette'), 'neu geöffnet: nicht noch einmal – dafür Tobis Angebot');
  await o.browser.close();
}
ende();
