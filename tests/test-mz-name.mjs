/*
 * Mahlzeit v43: Der Name fürs Ernährungsprotokoll kommt vom Server. Tobi,
 * 14.12.2026, nach dem Protokoll als PDF: „Er heißt Uwe …“ (der Nachname nur in der Datenbank) – Uwe soll
 * nichts eintippen. Der echte Name steht nur in der Datenbank
 * (mahlzeit/supabase/name.sql); hier ein erfundener.
 *
 * Geprüft:
 * - einmal gefragt, mit der Kennung des Handys; der Name steht im Feld und im PDF
 * - ein Name, den Uwe selbst eingetragen hat, bleibt – es wird gar nicht gefragt
 * - ohne Netz: nichts kaputt, beim nächsten „online“ kommt der Name
 * - Antwort „keiner“: nicht noch einmal gefragt, auch nach dem Neuladen nicht
 * - Lebenszeichen aus oder Testbrowser: keine Anfrage
 * - steht das Protokoll schon offen, füllt sich das leere Feld
 */
import { readFileSync } from 'node:fs';
import { oeffne, pruefer } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const TAG = '2026-12-14';
const NAME = 'Max Muster';
const ADRESSE = /rest\/v1\/rpc\/mahlzeit_name_holen/;
const STAND = {
  v: 1,
  hinweise: { willkommen: TAG, sportNeu: TAG, uhrSpaeter: TAG, wochenblick: TAG, luecke: TAG },
  tage: { [TAG]: [{ id: 'a', f: 'x', n: 'Skyr', p: '150 g', m: 1, kcal: 95, kh: 6, ei: 17, z: 'morgens', uhr: '07:30' }] },
};

/** Antwortet auf die Namensfrage mit `antwort` (JSON) oder bricht ab; zählt die Anfragen. */
async function server(page, antwort) {
  const anfragen = [];
  const zustand = { antwort };
  await page.route(ADRESSE, (r) => {
    anfragen.push(JSON.parse(r.request().postData() || '{}'));
    if (zustand.antwort === 'abbrechen') return r.abort();
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(zustand.antwort), headers: { 'access-control-allow-origin': '*' } });
  });
  return { anfragen, zustand };
}
const warte = (page, ms) => page.waitForTimeout(ms);

// --- 1. Erstes Öffnen: der Name kommt und steht im Feld und im PDF
{
  const o = await oeffne({ tag: TAG, zeit: '18:00', stand: STAND });
  const s = await server(o.page, NAME);
  await o.page.waitForFunction(() => JSON.parse(localStorage.getItem('mahlzeit.stand.v1')).protokollName, null, { timeout: 15000 }).catch(() => {});
  const st = await o.gespeichert();
  const kennung = await o.page.evaluate(() => localStorage.getItem('mahlzeit.geraet.v2'));
  check(s.anfragen.length === 1 && s.anfragen[0].p_geraet === kennung, `einmal gefragt, mit der Kennung des Handys (${s.anfragen.length})`);
  check(st.protokollName === NAME && st.hinweise.nameGeholt === TAG, `Name übernommen und gemerkt (${st.protokollName}, ${st.hinweise.nameGeholt})`);
  await o.page.click('#protokoll-knopf');
  check(await o.page.inputValue('#protokoll-name') === NAME, 'im Protokoll steht der Name schon im Feld');
  await o.page.evaluate(() => { window.__datei = null; navigator.canShare = () => true; navigator.share = async (d) => { window.__datei = d.files[0]; }; });
  await o.page.click('#protokoll-pdf');
  const pdfName = await o.page.evaluate(() => window.__datei?.name);
  check(pdfName === 'Ernaehrungsprotokoll-Max-Muster-2026-12-08-bis-2026-12-14.pdf', `das PDF trägt den Namen (${pdfName})`);
  await o.page.reload({ waitUntil: 'load' });
  await warte(o.page, 5500);
  check(s.anfragen.length === 1, `nach dem Neuladen nicht noch einmal gefragt (${s.anfragen.length})`);
  check(o.fehler.length === 0, `keine Fehler${o.fehler.length ? `: ${o.fehler.slice(0, 2).join(' | ')}` : ''}`);
  await o.browser.close();
}

// --- 2. Selbst eingetragener Name bleibt, es wird nicht gefragt
{
  const o = await oeffne({ tag: TAG, zeit: '18:00', stand: { ...STAND, protokollName: 'Eigener Name' } });
  const s = await server(o.page, NAME);
  await warte(o.page, 5500);
  check(s.anfragen.length === 0 && (await o.gespeichert()).protokollName === 'Eigener Name', 'eigener Name bleibt, keine Anfrage');
  await o.browser.close();
}

// --- 3. Ohne Netz: nichts passiert, mit Netz kommt der Name
{
  const o = await oeffne({ tag: TAG, zeit: '18:00', stand: STAND });
  const s = await server(o.page, 'abbrechen');
  await warte(o.page, 5500);
  const vorher = await o.gespeichert();
  check(s.anfragen.length >= 1 && !vorher.protokollName && !vorher.hinweise.nameGeholt, 'ohne Netz: gefragt, nichts übernommen, nichts als erledigt gemerkt');
  await o.page.click('#protokoll-knopf');
  check(await o.page.inputValue('#protokoll-name') === '', 'Feld leer, Protokoll geht trotzdem');
  s.zustand.antwort = NAME;
  await o.page.evaluate(() => window.dispatchEvent(new Event('online')));
  await o.page.waitForFunction(() => document.getElementById('protokoll-name')?.value, null, { timeout: 10000 }).catch(() => {});
  check(await o.page.inputValue('#protokoll-name') === NAME && (await o.gespeichert()).protokollName === NAME, 'wieder Netz: Name kommt nach, ins offene Feld');
  check(o.fehler.every((f) => /ERR_FAILED|Failed to fetch|net::/.test(f)), `sonst keine Fehler${o.fehler.length ? `: ${o.fehler.slice(0, 2).join(' | ')}` : ''}`);
  await o.browser.close();
}

// --- 4. Antwort „keiner“ (etwa Tobis Handy): gemerkt, nicht wieder gefragt
{
  const o = await oeffne({ tag: TAG, zeit: '18:00', stand: STAND });
  const s = await server(o.page, null);
  await o.page.waitForFunction(() => JSON.parse(localStorage.getItem('mahlzeit.stand.v1')).hinweise?.nameGeholt, null, { timeout: 15000 }).catch(() => {});
  const st = await o.gespeichert();
  check(s.anfragen.length === 1 && !st.protokollName && st.hinweise.nameGeholt === TAG, 'keiner: kein Name, aber als gefragt gemerkt');
  await o.page.evaluate(() => window.dispatchEvent(new Event('online')));
  await warte(o.page, 1500);
  check(s.anfragen.length === 1, `danach nicht noch einmal gefragt (${s.anfragen.length})`);
  await o.browser.close();
}

// --- 5. Lebenszeichen aus, und der Testbrowser selbst: keine Anfrage
for (const [was, auf] of [['Lebenszeichen aus', { stand: { ...STAND, meldung: false } }], ['Testbrowser (wie echt)', { stand: STAND, wieEcht: true }]]) {
  const o = await oeffne({ tag: TAG, zeit: '18:00', ...auf });
  const s = await server(o.page, NAME);
  await warte(o.page, 5500);
  check(s.anfragen.length === 0 && !(await o.gespeichert()).protokollName, `${was}: keine Anfrage, kein Name`);
  await o.browser.close();
}

// --- 6. Der echte Name steht nicht im Repo
const sql = readFileSync(new URL('../mahlzeit/supabase/name.sql', import.meta.url), 'utf8');
const gesetzt = [...sql.matchAll(/voller_name\s*=\s*'([^']*)'/g)].map((m) => m[1]);
check(gesetzt.every((w) => w.startsWith('<')) && /voller_name text/.test(sql) && /security definer/.test(sql), `name.sql: Spalte und Funktion, aber kein echter Name (${gesetzt.join(', ')})`);

ende();
