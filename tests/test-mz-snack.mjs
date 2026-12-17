/*
 * Mahlzeit v44: Snack am Nachmittag. Tobi, 17.12.2026: „Jo“ – auf den
 * Vorschlag, Uwe nachmittags an einen Snack zu erinnern („Snack
 * eingeplant?“), damit zwischen Mittag und Abend etwas Eingeplantes kommt.
 *
 *   1. die Edge Function (lauf.js): wann die Snack-Mitteilung dran ist, was
 *      beim Push-Dienst ankommt, nicht doppelt, neben der am Abend;
 *   2. die App: die Karte auf „Heute“ (14–19 Uhr, sechs Sachen mit einem
 *      Tipp, „Heute nicht“), auch ohne Netz; unter „Mehr“ die Uhrzeit, und
 *      an den Server gehen nur Uhrzeit und Anzahl.
 */
import * as L from '../mahlzeit/supabase/functions/mahlzeit-erinnerung/lauf.js';
import * as W from '../mahlzeit/supabase/functions/mahlzeit-erinnerung/webpush.js';
import { oeffne, pruefer, pushSkript } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const um = (iso) => new Date(iso).getTime();

// --- 1. Wer ist dran (17.12.2026, Winter: Berlin = UTC + 1) ------------------
const Z = { kennung: 'abcdefghjkmnpqrstuvw2345', uhr: '20:00', snack: '15:00', tz: 'Europe/Berlin', tag: '2026-12-17', abends: 0, gesamt: 2, nachm: 0, gesendet: null, snack_gesendet: '2026-12-16', at: '2026-12-17T08:00:00Z' };
check(L.snackFaellig(Z, um('2026-12-17T13:59:00Z')) === null, '14:59: noch nicht');
const f = L.snackFaellig(Z, um('2026-12-17T14:00:00Z'));
check(f?.tag === '2026-12-17' && f.text === L.SNACK_TEXT && /Snack/.test(f.text), `15:00: dran – „${f?.text}“`);
check(!/Uwe|Bäcker|\d{3}|zu viel|ungesund/.test(L.SNACK_TEXT), 'kein Name, keine Zahl, kein Urteil im Text');
check(L.snackFaellig({ ...Z, nachm: 1 }, um('2026-12-17T14:10:00Z')) === null, 'nachmittags schon etwas eingetragen: still');
check(L.snackFaellig({ ...Z, tag: '2026-12-16', nachm: 3 }, um('2026-12-17T14:10:00Z')) !== null, 'der Stand ist von gestern: heute zählt als nichts');
check(L.snackFaellig({ ...Z, snack_gesendet: '2026-12-17' }, um('2026-12-17T14:30:00Z')) === null, 'heute schon geschickt: kein zweites Mal');
check(L.snackFaellig(Z, um('2026-12-17T15:31:00Z')) === null, 'nach 16:30 nicht mehr (anderthalb Stunden)');
check(L.snackFaellig({ ...Z, snack: null }, um('2026-12-17T14:00:00Z')) === null && L.snackFaellig({ ...Z, snack: 'aus' }, um('2026-12-17T14:00:00Z')) === null, 'aus: nie');
check(L.snackFaellig({ ...Z, at: '2026-12-09T12:00:00Z' }, um('2026-12-17T14:00:00Z')) === null, 'App seit über sieben Tagen still: nichts');
check(L.snackFaellig({ ...Z, snack: '16:00', gesamt: 0 }, um('2026-12-17T15:05:00Z')) !== null, '16 Uhr gewählt, heute noch gar nichts eingetragen: trotzdem');

// --- Ein Durchlauf ---------------------------------------------------------------
const geraet = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const geraetPub = new Uint8Array(await crypto.subtle.exportKey('raw', geraet.publicKey));
const auth = crypto.getRandomValues(new Uint8Array(16));
const ABO = { endpoint: 'https://web.push.apple.com/QEtestabo', keys: { p256dh: W.b64url.zu(geraetPub), auth: W.b64url.zu(auth) } };
const VAPID = { ...(await W.schluesselpaar()), subject: L.SUBJECT };
function server(zeilen, { pushStatus = 201 } = {}) {
  const log = { push: [], patch: [], geloescht: [], select: '' };
  const holen = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/rest/v1/rpc/freizeit_push_schluessel')) return new Response(JSON.stringify({ oeffentlich: VAPID.oeffentlich, privat: VAPID.privat }));
    if (u.includes('/rest/v1/mahlzeit_rezept')) return new Response('[]');
    if (u.includes('/rest/v1/mahlzeit_erinnerung')) {
      const k = /kennung=eq\.([a-z0-9]+)/.exec(u)?.[1];
      if ((init.method || 'GET') === 'GET') { log.select = u; return new Response(JSON.stringify(zeilen)); }
      if (init.method === 'PATCH') { log.patch.push({ k, ...JSON.parse(init.body) }); Object.assign(zeilen.find((z) => z.kennung === k) || {}, JSON.parse(init.body)); return new Response(''); }
      if (init.method === 'DELETE') { log.geloescht.push(k); return new Response(''); }
    }
    log.push.push({ url: u, headers: init.headers, body: new Uint8Array(init.body) });
    return new Response('', { status: pushStatus });
  };
  return { holen, log };
}
const JETZT = um('2026-12-17T14:05:00Z');
let s = server([{ ...Z, abo: ABO }, { ...Z, kennung: 'schonsnackgehabt23456789', nachm: 1, abo: ABO }]);
let r = await L.lauf({ url: 'https://x.supabase.co', schluessel: 'geheim', holen: s.holen, jetzt: JETZT });
check(/snack,nachm,snack_gesendet/.test(s.log.select), 'die Funktion liest Snack-Uhrzeit, Anzahl und den letzten Tag');
check(r.snack.faellig === 1 && r.snack.gesendet === 1 && r.faellig === 0 && s.log.push.length === 1, `15:05: eine Snack-Mitteilung, die am Abend nicht (${JSON.stringify(r.snack)})`);
const p = s.log.push[0];
check(p.headers.Topic === 'mahlzeit-snack' && p.headers.TTL === String(L.SNACK_FENSTER_MIN * 60), 'Thema „mahlzeit-snack“ (ersetzt nicht die am Abend), anderthalb Stunden haltbar');
const klar = JSON.parse((await W.entschluesseln(p.body, { privat: geraet.privateKey, oeffentlich: geraetPub, auth })).text);
check(klar.titel === 'Mahlzeit' && klar.text === L.SNACK_TEXT && klar.url === './', `das Handy liest: „${klar.text}“`);
check(s.log.patch.length === 1 && s.log.patch[0].snack_gesendet === '2026-12-17' && !('gesendet' in s.log.patch[0]), 'gemerkt: Snack heute geschickt – die Erinnerung am Abend bleibt offen');
r = await L.lauf({ url: 'https://x.supabase.co', schluessel: 'geheim', holen: s.holen, jetzt: JETZT + 15 * 60000 });
check(r.snack.gesendet === 0 && s.log.push.length === 1, 'eine Viertelstunde später: kein zweites Mal');
r = await L.lauf({ url: 'https://x.supabase.co', schluessel: 'geheim', holen: s.holen, jetzt: um('2026-12-17T19:05:00Z') });
check(r.gesendet === 2 && r.snack.faellig === 0 && s.log.push.length === 3 && s.log.push.slice(1).every((x) => x.headers.Topic === 'mahlzeit-abend'), 'abends um 20 Uhr kommt die Erinnerung am Abend trotzdem (an beide), kein Snack mehr');
s = server([{ ...Z, abo: ABO }], { pushStatus: 410 });
r = await L.lauf({ url: 'https://x.supabase.co', schluessel: 'geheim', holen: s.holen, jetzt: JETZT });
check(r.snack.tot === 1 && s.log.geloescht.length === 1 && s.log.patch.length === 0, 'Abo beim Push-Dienst weg (410): Zeile weg, einmal');

// --- 2. In der App -----------------------------------------------------------
const TAG = '2026-12-17';
const STAND = {
  v: 1, hinweise: { willkommen: TAG, sportNeu: TAG, uhrSpaeter: TAG, installiert: TAG, erinnerung: TAG, wochenblick: TAG }, essenTeilen: false,
  tage: {
    '2026-12-16': [{ id: 'a', n: 'Brötchen', p: '1 Stück', m: 1, kcal: 140, z: 'morgens' }],
    [TAG]: [{ id: 'b', n: 'Overnight Oats', p: '1 Glas', m: 1, kcal: 385, z: 'morgens' }, { id: 'c', n: 'Salat', p: '1 Portion', m: 1, kcal: 300, z: 'mittags' }],
  },
};

// Mittags: keine Karte
let o = await oeffne({ tag: TAG, zeit: '12:30', stand: STAND });
check(!(await o.page.isVisible('#snack')), '12:30: keine Snack-Karte');
await o.browser.close();

// Nachmittags, ohne Netz
o = await oeffne({ tag: TAG, zeit: '15:10', stand: STAND });
let page = o.page;
let abgebrochen = 0;
await o.ctx.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (rt) => { abgebrochen++; return rt.abort(); });
check(await page.isVisible('#snack') && (await page.locator('#snack').innerText()).includes('Snack für den Nachmittag'), '15:10: „🥜 Snack für den Nachmittag“ auf Heute');
check(await page.locator('#snack [data-tun="snack-dazu"]').count() === 6, 'sechs Sachen zum Antippen (Skyr, Apfel, Nüsse, Banane, Möhre, Beeren)');
await page.click('#snack [data-f="skyr"]');
let st = await o.gespeichert();
const neu = st.tage[TAG].find((e) => e.f === 'skyr');
check(neu?.z === 'nachmittags' && neu.kcal === 95 && neu.uhr === '15:10', 'Skyr mit einem Tipp: als Nachmittag, 95 kcal, mit Uhrzeit');
check(!(await page.isVisible('#snack')), 'danach ist die Karte weg');
await page.click('#meldung button');
check(!(await o.gespeichert()).tage[TAG].some((e) => e.f === 'skyr') && await page.isVisible('#snack'), 'rückgängig: Eintrag weg, Karte wieder da');
await page.click('#snack-weg');
check((await o.gespeichert()).hinweise.snackWeg === TAG && !(await page.isVisible('#snack')), '„Heute nicht“: für heute weg');
console.log(`  (ohne Netz: ${abgebrochen} Anfragen abgebrochen)`);
const fehler = o.fehler.filter((x) => !/ERR_FAILED|Failed to load resource/.test(x));
check(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `: ${fehler.join(' | ')}` : ''}`);
await o.browser.close();

// Am nächsten Tag ist sie wieder da
o = await oeffne({ tag: '2026-12-18', zeit: '16:00', stand: { ...STAND, hinweise: { ...STAND.hinweise, snackWeg: TAG } } });
check(await o.page.isVisible('#snack'), 'am nächsten Tag wieder da');
await o.browser.close();

// Mehr: Uhrzeit wählen, an den Server gehen Uhrzeit und Anzahl
o = await oeffne({ tag: TAG, zeit: '13:00', stand: STAND, skripte: [pushSkript('granted')] });
page = o.page;
const gemeldet = [];
await page.route(/functions\/v1\/mahlzeit-erinnerung/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ oeffentlich: VAPID.oeffentlich }) }));
await page.route(/rpc\/mahlzeit_erinnerung_melden/, (rt) => {
  gemeldet.push(JSON.parse(rt.request().postData() || '{}'));
  return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"an":true}' });
});
await page.click('#reiter-mehr');
check(!(await page.isVisible('#snack-uhren')), 'Erinnerung aus: keine Snack-Wahl');
await page.click('#karte-erinnerung [data-uhr="20:00"]');
await page.waitForSelector('#snack-uhren');
let m = gemeldet.at(-1) || {};
check(m.p_snack === '15:00' && m.p_nachm === 0 && m.p_gesamt === 2 && !JSON.stringify(m).match(/Oats|Salat|kcal|385/), 'eingeschaltet: Snack um 15 Uhr dabei, dazu nur die Zahl (0 nachmittags)');
check(await page.locator('#snack-uhren [data-w="15:00"]').getAttribute('aria-pressed') === 'true', 'Mehr: 15 Uhr ist gewählt');
await page.click('#snack-uhren [data-w="16:00"]');
await page.waitForTimeout(400);
check(gemeldet.at(-1).p_snack === '16:00' && await page.locator('#snack-uhren [data-w="16:00"]').getAttribute('aria-pressed') === 'true', 'auf 16 Uhr gestellt: gleich beim Server');
await page.click('#snack-uhren [data-w="aus"]');
await page.waitForTimeout(400);
check(gemeldet.at(-1).p_snack === 'aus' && gemeldet.at(-1).p_uhr === '20:00', '„aus“: der Server bekommt „aus“, die Erinnerung am Abend bleibt');
await o.browser.close();

// Die Zahl nachmittags kommt mit, wenn etwas dazukommt
o = await oeffne({ tag: TAG, zeit: '15:30', stand: STAND, skripte: [pushSkript('granted')] });
page = o.page;
gemeldet.length = 0;
await page.route(/functions\/v1\/mahlzeit-erinnerung/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ oeffentlich: VAPID.oeffentlich }) }));
await page.route(/rpc\/mahlzeit_erinnerung_melden/, (rt) => {
  gemeldet.push(JSON.parse(rt.request().postData() || '{}'));
  return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"an":true}' });
});
await page.click('#reiter-mehr');
await page.click('#karte-erinnerung [data-uhr="20:00"]');
await page.waitForSelector('#snack-uhren');
await page.click('#reiter-heute');
await page.click('#snack [data-f="apfel"]');
await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await page.waitForTimeout(500);
m = gemeldet.at(-1);
check(m.p_nachm === 1 && m.p_gesamt === 3 && m.p_snack === '15:00', 'Apfel am Nachmittag, App weggelegt: der Server weiß es (1 nachmittags) – dann bleibt es still');
await o.browser.close();

ende();
