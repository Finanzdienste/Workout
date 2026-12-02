/*
 * Mahlzeit v28: Einnahme zur Uhrzeit, wie in Uwes Medikamenten-App. Tobi,
 * 2.12.2026, mit einem Bild daraus (19:00: Tabletten zum Abhaken, „Alle
 * bestätigen“, Blutdruck): „In ner anderen app kriegt er hier die
 * Benachrichtigungen so. Das soll in unsere app übertragen werden.“
 *
 * Teile:
 *   1. gerechnet: Uhrzeiten, Plan des Tages, was an den Server geht;
 *   2. der Server: wann die Mitteilung kommt, die Nachfrage, abgehakt = still;
 *   3. in der App: Uhrzeit beim Medikament, „Heute“ zum Abhaken, „Alle
 *      bestätigen“, Blutdruck messen, gemeldet ohne Namen, ohne Netz.
 * Die Medikamente in den Tests sind erfunden.
 */
import * as R from '../mahlzeit/js/rechnen.js';
import * as L from '../mahlzeit/supabase/functions/mahlzeit-erinnerung/lauf.js';
import { oeffne, pruefer, pushSkript, werteReiter } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const TAG = '2026-12-02';

// --- 1. Gerechnet ----------------------------------------------------------------
const roh = {
  medis: [
    { id: 'm1', n: 'Tablette A', dosis: '5 mg', proTag: 1, vorrat: 30, vorratTag: TAG, zeiten: ['19:00'] },
    { id: 'm2', n: 'Tablette B', proTag: 2, vorrat: 30, vorratTag: TAG, zeiten: ['20:00', '08:00', '8:00', 'quatsch'] },
    { id: 'm3', n: 'Spray C', proTag: 0, vorrat: 1, vorratTag: TAG, zeiten: ['19:00'] },
  ],
  druckUhr: '19:00',
  genommen: { [TAG]: { 'm1@19:00': '19:04', kaputt: 'x' }, '2020-01-01': { 'm1@19:00': '19:00' } },
  werte: [],
};
const st = R.ordnen(roh);
check(JSON.stringify(st.medis.map((m) => m.zeiten || [])) === '[["19:00"],["08:00","20:00"],["19:00"]]', 'Uhrzeiten aufgeräumt: sortiert, ohne Doppel und Unsinn');
check(st.druckUhr === '19:00' && JSON.stringify(st.genommen[TAG]) === '{"m1@19:00":"19:04"}', 'Blutdruck-Uhrzeit und Abgehaktes kommen durch die Sicherung');
const plan = R.einnahmePlan(st, TAG);
check(plan.map((p) => p.uhr).join() === '08:00,19:00,20:00', `der Plan nach Uhrzeit (${plan.map((p) => p.uhr).join()})`);
const p19 = plan.find((p) => p.uhr === '19:00');
check(p19.eintraege.map((e) => `${e.key}:${e.erledigt}`).join() === 'm1@19:00:true,druck@19:00:false' && !p19.fertig, '19:00: Tablette A (abgehakt), Blutdruck (offen) – Spray C bei Bedarf steht nicht drin');
check(plan.find((p) => p.uhr === '08:00').eintraege[0].stueck === 1 && R.tablettenText(1) === '1 Tablette' && R.tablettenText(2) === '2 Tabletten' && R.tablettenText(0.5) === '½ Tablette', '2 am Tag auf zwei Zeiten: je 1 Tablette');
const mitWert = R.einnahmePlan({ ...st, werte: [{ id: 'd', art: 'druck', tag: TAG, wert: 130, dia: 80 }] }, TAG).find((p) => p.uhr === '19:00');
check(mitWert.fertig, 'ein Blutdruck an dem Tag eingetragen: Blutdruck gilt als erledigt');
const server = R.planFuerServer(st, TAG);
check(JSON.stringify(server) === '[{"uhr":"08:00","n":1,"druck":false},{"uhr":"19:00","n":1,"druck":true},{"uhr":"20:00","n":1,"druck":false}]' && !/Tablette|mg/.test(JSON.stringify(server)), 'an den Server: je Uhrzeit nur Anzahl und ob Blutdruck – keine Namen');
check(JSON.stringify(R.erledigteZeiten({ ...st, genommen: { [TAG]: { 'm2@08:00': '08:10' } } }, TAG)) === '["08:00"]', 'ganz abgehakte Uhrzeiten');

// --- 2. Der Server --------------------------------------------------------------
const um = (iso) => new Date(iso).getTime();
const Z = { plan: [{ uhr: '19:00', n: 3, druck: true }, { uhr: '08:00', n: 0, druck: true }], tz: 'Europe/Berlin', at: '2026-12-02T09:00:00Z', erledigt_tag: null, erledigt: [], einnahme_gesendet: {} };
check(L.einnahmeFaellig(Z, um('2026-12-02T17:59:00Z')).length === 0, '18:59: noch nicht');
let f = L.einnahmeFaellig(Z, um('2026-12-02T18:00:00Z'));
check(f.length === 1 && f[0].uhr === '19:00' && f[0].stufe === 1 && f[0].text === '19:00 Uhr: Zeit für deine 3 Tabletten – und Blutdruck messen. Abhaken in Mahlzeit.', `19:00: „${f[0]?.text}“`);
check(L.einnahmeFaellig({ ...Z, einnahme_gesendet: { '19:00': { tag: TAG, n: 1, min: 1140 } } }, um('2026-12-02T18:45:00Z')).length === 0, '19:45: schon erinnert – noch keine Nachfrage');
f = L.einnahmeFaellig({ ...Z, einnahme_gesendet: { '19:00': { tag: TAG, n: 1, min: 1140 } } }, um('2026-12-02T19:00:00Z'));
check(f.length === 1 && f[0].stufe === 2 && f[0].text === 'Noch nicht abgehakt: deine 3 Tabletten – und Blutdruck messen (19:00 Uhr).', `20:00, nicht abgehakt: „${f[0]?.text}“`);
check(L.einnahmeFaellig({ ...Z, einnahme_gesendet: { '19:00': { tag: TAG, n: 2, min: 1200 } } }, um('2026-12-02T19:30:00Z')).length === 0, 'nach der Nachfrage: Schluss für heute');
check(L.einnahmeFaellig({ ...Z, erledigt_tag: TAG, erledigt: ['19:00'] }, um('2026-12-02T18:00:00Z')).length === 0 && L.einnahmeFaellig({ ...Z, erledigt_tag: '2026-12-01', erledigt: ['19:00'] }, um('2026-12-02T18:00:00Z')).length === 1, 'heute abgehakt: still – gestern abgehakt zählt heute nicht');
check(L.einnahmeFaellig({ ...Z, einnahme_gesendet: { '19:00': { tag: '2026-12-01', n: 2, min: 1200 } } }, um('2026-12-02T18:05:00Z')).length === 1, 'gestern zweimal erinnert: heute wieder von vorn');
check(L.einnahmeFaellig(Z, um('2026-12-02T20:01:00Z')).length === 0, 'mehr als zwei Stunden danach: nichts mehr');
check(L.einnahmeFaellig({ ...Z, at: '2026-10-01T09:00:00Z' }, um('2026-12-02T18:00:00Z')).length === 0, 'App seit über 30 Tagen still: keine Mitteilungen mehr');
check(L.einnahmeFaellig(Z, um('2026-12-02T07:00:00Z'))[0]?.text === '08:00 Uhr: Zeit zum Blutdruck messen. Abhaken in Mahlzeit.', 'nur Blutdruck: „Zeit zum Blutdruck messen“');
check(L.einnahmeText({ uhr: '19:00', n: 1, druck: false }, 1) === '19:00 Uhr: Zeit für deine Tablette. Abhaken in Mahlzeit.', 'eine Tablette: Einzahl');
// Ein Durchlauf mit nachgebautem Push-Dienst
const log = { push: [], patch: [] };
const W = await import('../mahlzeit/supabase/functions/mahlzeit-erinnerung/webpush.js');
const geraet = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const ABO = { endpoint: 'https://web.push.apple.com/test', keys: { p256dh: W.b64url.zu(new Uint8Array(await crypto.subtle.exportKey('raw', geraet.publicKey))), auth: W.b64url.zu(crypto.getRandomValues(new Uint8Array(16))) } };
const VAPID = await W.schluesselpaar();
const zeilen = [{ ...Z, kennung: 'einnahmekennung234567890', abo: ABO, ab: null, gesendet: null }];
const holen = async (url, init = {}) => {
  const u = String(url);
  if (u.includes('freizeit_push_schluessel')) return new Response(JSON.stringify(VAPID));
  if (u.includes('/rest/v1/mahlzeit_erinnerung')) return new Response('[]');
  if (u.includes('/rest/v1/mahlzeit_rezept')) {
    if ((init.method || 'GET') === 'GET') return new Response(JSON.stringify(zeilen));
    if (init.method === 'PATCH') { log.patch.push(JSON.parse(init.body)); return new Response(''); }
  }
  log.push.push({ url: u, headers: init.headers });
  return new Response('', { status: 201 });
};
const ergebnis = await L.lauf({ url: 'https://x.supabase.co', schluessel: 'geheim', holen, jetzt: um('2026-12-02T18:00:00Z'), vapid: null });
check(ergebnis.einnahme.faellig === 1 && ergebnis.einnahme.gesendet === 1 && log.push.length === 1 && log.push[0].headers.Topic === 'mahlzeit-einnahme-1900' && log.push[0].headers.TTL === '7200', `Durchlauf um 19:00: eine Mitteilung, Thema je Uhrzeit, zwei Stunden haltbar (${JSON.stringify(ergebnis.einnahme)})`);
check(JSON.stringify(log.patch[0]) === `{"einnahme_gesendet":{"19:00":{"tag":"${TAG}","n":1,"min":1140}}}`, 'gemerkt: 19:00 heute einmal erinnert');

// --- 3. In der App ----------------------------------------------------------------
const STAND = { v: 1, hinweise: { willkommen: TAG, erinnerung: TAG, uhrSpaeter: TAG, installiert: TAG }, essenTeilen: false, tage: { [TAG]: [{ id: 'a', n: 'Apfel', p: '1 Stück', m: 1, kcal: 80, z: 'morgens' }] }, werte: [] };
const o = await oeffne({ tag: TAG, zeit: '18:55', stand: STAND, skripte: [pushSkript('granted')] });
const { page } = o;
const gemeldet = [];
await page.route(/functions\/v1\/mahlzeit-erinnerung/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ oeffentlich: 'B'.repeat(87) }) }));
await page.route(/rpc\/mahlzeit_rezept_melden/, (rt) => { gemeldet.push(JSON.parse(rt.request().postData() || '{}')); return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"an":true}' }); });
check(await page.locator('#einnahme').count() === 0, 'ohne Uhrzeiten: keine Einnahme-Karte auf Heute');
// Drei Medikamente um 19:00
await werteReiter(page, 'medis');
for (const [name, dosis] of [['Tablette A', '5 mg'], ['Tablette B', '20 mg'], ['Tablette C', '1.000 mg']]) {
  await page.click('#medi-neu');
  await page.fill('#medi-name', name);
  await page.fill('#medi-dosis', dosis);
  await page.fill('#medi-protag', '1');
  await page.fill('#medi-vorrat', '60');
  await page.locator('#medi-zeiten .medi-uhr').first().fill('19:00');
  await page.click('#ebene button[type="submit"]');
  await page.waitForSelector('#ebene', { state: 'hidden' });
}
let stand = await o.gespeichert();
check(stand.medis.length === 3 && stand.medis.every((m) => JSON.stringify(m.zeiten) === '["19:00"]'), 'drei Medikamente, je um 19:00');
check((await page.locator('#karte-medis').innerText()).includes('1 am Tag · um 19:00'), 'in der Liste: „1 am Tag · um 19:00“');
// Zweite Uhrzeit und Fehler bei Bedarf
await page.click('#medi-neu');
await page.fill('#medi-name', 'Spray D');
await page.fill('#medi-protag', '0');
await page.fill('#medi-vorrat', '1');
await page.locator('#medi-zeiten .medi-uhr').first().fill('08:00');
await page.click('#ebene button[type="submit"]');
check((await page.locator('#medi-fehler').innerText()).includes('Bei Bedarf'), 'bei Bedarf mit Uhrzeit: nachgefragt');
await page.fill('#medi-protag', '2');
await page.click('#medi-zeit-dazu');
await page.locator('#medi-zeiten .medi-uhr').nth(1).fill('20:00');
await page.click('#ebene button[type="submit"]');
await page.waitForSelector('#ebene', { state: 'hidden' });
stand = await o.gespeichert();
check(JSON.stringify(stand.medis[3].zeiten) === '["08:00","20:00"]', 'zwei Uhrzeiten: 08:00 und 20:00');
// Blutdruck um 19:00
await werteReiter(page, 'druck');
await page.fill('#druck-uhr', '19:00');
await page.click('form[data-form="druck-uhr"] button[type="submit"]');
check((await o.gespeichert()).druckUhr === '19:00' && (await page.locator('#karte-druck').innerText()).includes('Steht um 19:00 auf „Heute“'), 'Blutdruck: täglich um 19:00');
// Mitteilungen einschalten
await page.click('[data-tun="rezept-an"]');
await page.waitForFunction(() => document.querySelector('[data-tun="rezept-an"]')?.getAttribute('aria-pressed') === 'true');
let m = gemeldet.at(-1);
check(JSON.stringify(m.p_plan) === '[{"uhr":"08:00","n":1,"druck":false},{"uhr":"19:00","n":3,"druck":true},{"uhr":"20:00","n":1,"druck":false}]' && m.p_erledigt_tag === TAG && JSON.stringify(m.p_erledigt) === '[]', `beim Einschalten: der Plan des Tages, nichts abgehakt (${JSON.stringify(m.p_plan)})`);
check(!/Tablette|Spray|mg/.test(JSON.stringify({ ...m, p_abo: null })), 'kein Name, keine Stärke an den Server');
// Heute: abhaken
await page.click('#reiter-heute');
const karte = await page.locator('#einnahme').innerText();
check(karte.includes('19:00') && karte.includes('Tablette A') && karte.includes('5 mg · 1 Tablette') && karte.includes('Blutdruck messen') && karte.includes('Alle bestätigen') && karte.includes('08:00') && karte.includes('20:00'), `Heute: nach Uhrzeit, mit Stärke und Menge, „Alle bestätigen“, Blutdruck (${karte.replace(/\n/g, ' | ')})`);
const vorPosition = await page.evaluate(() => [...document.querySelectorAll('#ansicht section.karte')].findIndex((e) => e.id === 'einnahme'));
check(vorPosition >= 0 && vorPosition <= 1, 'die Karte steht oben');
await page.locator('#einnahme [data-uhr="19:00"] .haken').first().click();
stand = await o.gespeichert();
check(Object.keys(stand.genommen[TAG] || {}).length === 1 && Object.values(stand.genommen[TAG])[0] === '18:55', 'eine Tablette abgehakt, mit Uhrzeit');
await page.click('#einnahme [data-tun="alle-genommen"][data-uhr="19:00"]');
stand = await o.gespeichert();
check(Object.keys(stand.genommen[TAG]).filter((k) => k.endsWith('@19:00') && !k.startsWith('druck')).length === 3 && !stand.genommen[TAG]['druck@19:00'], '„Alle bestätigen“: alle drei Tabletten – den Blutdruck nicht (der wird gemessen)');
await page.waitForTimeout(400);
m = gemeldet.at(-1);
check(JSON.stringify(m.p_erledigt) === '[]', 'beim Server: 19:00 noch nicht ganz erledigt (Blutdruck fehlt)');
// Blutdruck messen
await page.click('#einnahme [data-tun="druck-messen"]');
check(await page.locator('#karte-druck').isVisible(), '„Blutdruck messen“ öffnet Werte → Blutdruck');
await page.fill('#w-druck', '128');
await page.fill('#w-druck-dia', '82');
await page.click('#karte-druck button[type="submit"]');
await page.click('#reiter-heute');
check((await page.locator('#einnahme [data-uhr="19:00"]').innerText()).includes('gemessen') && await page.locator('#einnahme [data-tun="alle-genommen"][data-uhr="19:00"]').count() === 0, 'gemessen: 19:00 ist erledigt');
await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await page.waitForTimeout(500);
check(JSON.stringify(gemeldet.at(-1).p_erledigt) === '["19:00"]', 'beim Server: 19:00 erledigt – keine Nachfrage');
// Zurücknehmen
await page.locator('#einnahme [data-uhr="19:00"] .haken[aria-pressed="true"]').first().click();
check(Object.keys((await o.gespeichert()).genommen[TAG]).length === 2, 'antippen nimmt das Abhaken zurück');
check(o.fehler.filter((x) => !/ERR_FAILED|Failed to load resource/.test(x)).length === 0, `keine Fehler in der Seite ${o.fehler.join(' | ')}`);
await o.browser.close();

// Ohne Netz: abhaken geht, gemeldet wird später
const o2 = await oeffne({ tag: TAG, zeit: '19:10', stand: { ...STAND, medis: [{ id: 'm1', n: 'Tablette A', proTag: 1, vorrat: 30, vorratTag: TAG, zeiten: ['19:00'] }] } });
let anfragen = 0;
await o2.ctx.route('**/*', (r) => { if (/supabase/.test(r.request().url())) { anfragen++; return r.abort(); } return r.fallback(); });
await o2.page.locator('#einnahme .haken').first().click();
check(Object.keys((await o2.gespeichert()).genommen[TAG]).length === 1 && (await o2.page.locator('#einnahme').innerText()).includes('alles erledigt'), 'ohne Netz: abgehakt, „alles erledigt“');
check(o2.fehler.filter((x) => !/ERR_FAILED|Failed to load resource/.test(x)).length === 0, `ohne Netz: keine Fehler (${anfragen} Anfragen abgebrochen)`);
await o2.browser.close();

ende();
