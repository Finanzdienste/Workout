/*
 * Der Kern des Abgleichs zwischen Geräten (js/abgleich.js): drei Stände zu
 * einem – der letzte gemeinsame, der von hier, der von dort.
 *
 *     „Ja bau den automatischen Abgleich"
 *
 * Nur Rechnung, darum hier in Node und ohne Browser. Geprüft wird, was die
 * Zusage ausmacht („zusammengeführt statt überschrieben"):
 *
 *   1. Die Grundregeln: nur hier geändert, nur dort, beide gleich, beide
 *      verschieden – und dass nichts verloren geht, was nur eine Seite hat.
 *   2. Tobis Fall: das Büro-Workout am PC, der Rest zu Hause am Handy ohne
 *      Netz – beide Teile stehen danach in derselben Einheit.
 *   3. Dieselbe Übung auf beiden Geräten: die Sätze Platz für Platz.
 *   4. Listen als Mengen (Beschwerden, abgewählte Geräte), Löschen gegen
 *      Ändern, und wer gewinnt, wenn beide dasselbe Feld ändern.
 *   5. Mit Zufall: Was nur eine Seite ändert, kommt immer durch; gegen sich
 *      selbst ändert das Mischen nichts; ohne Konflikt ist es egal, welche
 *      Seite „hier" heißt.
 *   6. Der Fingerabdruck und „zuletzt trainiert".
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './umgebung.mjs';

const A = await import(pathToFileURL(path.join(ROOT, 'js', 'abgleich.js')).href);
const { zusammenfuehren, gleich, fingerabdruck, letzteRegung } = A;

let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };
const kopie = (x) => JSON.parse(JSON.stringify(x));
const satz = (k, w = '') => Array.from({ length: k }, () => ({ w, done: true }));
const misch = (b, l, r, o) => zusammenfuehren(b, l, r, o);
const T = (iso) => Date.parse(iso);

/* ------------------------------------------------------------------ *
 * 1. Die Grundregeln
 * ------------------------------------------------------------------ */
{
  const b = { name: 'Tobi', level: 'geuebt', weights: { rudern: 30, curl: 12 }, log: {} };
  const l = kopie(b);
  l.weights.rudern = 32.5;
  const r = kopie(b);
  r.level = 'fortgeschritten';
  r.weights.curl = 14;
  const m = misch(b, l, r);
  check(gleich(m.stand, { name: 'Tobi', level: 'fortgeschritten', weights: { rudern: 32.5, curl: 14 }, log: {} }) && m.konflikte.length === 0,
    'hier ein Gewicht, dort die Stufe und ein anderes Gewicht: alle drei Änderungen stehen im Ergebnis, kein Konflikt');
  check(gleich(misch(b, l, b).stand, l) && gleich(misch(b, b, r).stand, r) && gleich(misch(b, l, l).stand, l) && gleich(misch(b, b, b).stand, b),
    'nur hier geändert → der von hier; nur dort → der von dort; beide gleich → der; niemand → die Basis');
  const l2 = kopie(b);
  l2.level = 'anfaenger';
  const dort = misch(b, l2, r, { vorrang: 'dort' });
  const hier = misch(b, l2, r, { vorrang: 'hier' });
  check(dort.stand.level === 'fortgeschritten' && hier.stand.level === 'anfaenger' && gleich(dort.konflikte, ['level']) && dort.stand.weights.curl === 14 && hier.stand.weights.curl === 14,
    'beide ändern dasselbe Feld verschieden: Es gewinnt die Seite mit Vorrang, der Pfad steht unter „konflikte" – und was daneben nur eine Seite änderte, bleibt');
  const neu = misch({ a: 1 }, { a: 1, hier: { x: 1 } }, { a: 1, dort: [1, 2] });
  check(gleich(neu.stand, { a: 1, hier: { x: 1 }, dort: [1, 2] }), 'ein neues Feld nur hier, ein anderes nur dort: beide kommen an');
  const weg = misch({ a: 1, b: 2, c: 3 }, { a: 1, c: 3 }, { a: 1, b: 2, c: 4 });
  check(gleich(weg.stand, { a: 1, c: 4 }) && !('b' in weg.stand), 'hier gelöscht, dort unberührt: bleibt gelöscht – und die Änderung von dort daneben gilt');
  const wegGegen = misch({ a: { x: 1 } }, {}, { a: { x: 2 } }, { vorrang: 'hier' });
  const wegGegen2 = misch({ a: { x: 1 } }, {}, { a: { x: 2 } }, { vorrang: 'dort' });
  check(!('a' in wegGegen.stand) && gleich(wegGegen2.stand, { a: { x: 2 } }) && wegGegen.konflikte.length === 1,
    'hier gelöscht, dort geändert: ein Konflikt – mit Vorrang hier bleibt es gelöscht, mit Vorrang dort bleibt die Änderung');
  check(gleich(misch(undefined, { a: 1 }, { b: 2 }).stand, { a: 1, b: 2 }) && gleich(misch(null, { a: 1 }, { a: 1 }).stand, { a: 1 }),
    'ohne Basis (nie einig gewesen): was nur eine Seite hat, kommt von ihr');
}

/* ------------------------------------------------------------------ *
 * 2. Tobis Fall: Büro am PC, der Rest zu Hause am Handy ohne Netz
 * ------------------------------------------------------------------ */
{
  const basis = {
    name: 'Tobi', teilen: true, mode: 'db', shift: 3, session: null, weights: { 'floor-press': 22.5 },
    log: { 8: { mode: 'db', db: { rudern: satz(3, '30') }, bw: {}, startedOn: '2026-12-14', done: 'db', zuletzt: T('2026-12-14T18:00:00Z') } },
  };
  // Am PC: das Büro-Workout der Einheit 9 – Liegestütze und Reverse Fly ohne Hanteln.
  const pc = kopie(basis);
  pc.log[9] = { mode: 'db', teil: true, bw: { 'floor-press': satz(3), 'reverse-fly': satz(2) }, db: {}, startedOn: '2026-12-16', zuletzt: T('2026-12-16T09:10:00Z') };
  // Am Handy, abends im Keller ohne Netz: Es weiß vom Büro nichts und macht den Rest mit Hanteln.
  const handy = kopie(basis);
  handy.log[9] = {
    mode: 'db', db: { 'rumaenisches-kreuzheben': satz(3, '60'), 'goblet-squat': satz(3, '24') }, bw: {},
    startedOn: '2026-12-16', zuletzt: T('2026-12-16T18:40:00Z'), soll: { 'rumaenisches-kreuzheben': 3 },
  };
  handy.weights['rumaenisches-kreuzheben'] = 60;
  const m = misch(basis, handy, pc, { vorrang: letzteRegung(handy) >= letzteRegung(pc) ? 'hier' : 'dort' });
  const e = m.stand.log[9];
  check(gleich(e.bw, pc.log[9].bw) && gleich(e.db, handy.log[9].db) && e.teil === true && e.zuletzt === T('2026-12-16T18:40:00Z') && e.startedOn === '2026-12-16',
    '★ Büro am PC, der Rest zu Hause am Handy ohne Netz: In der Einheit stehen danach beide – die Sätze vom Büro und die mit Hanteln, „geteilt", mit dem späteren Eintrag');
  check(gleich(m.stand.log[8], basis.log[8]) && m.stand.weights['rumaenisches-kreuzheben'] === 60 && m.stand.weights['floor-press'] === 22.5
    && gleich(e.soll, handy.log[9].soll) && m.konflikte.length === 0,
  'die Einheit davor bleibt, wie sie war, das neue Gewicht vom Handy steht da – und nichts davon war ein Konflikt');
  const andersherum = misch(basis, pc, handy, { vorrang: 'dort' });
  check(gleich(andersherum.stand, m.stand), 'vom PC aus gemischt kommt derselbe Stand heraus wie vom Handy aus');
  check(letzteRegung(handy) === T('2026-12-16T18:40:00Z') && letzteRegung(pc) === T('2026-12-16T09:10:00Z') && letzteRegung(basis) === T('2026-12-14T18:00:00Z')
    && letzteRegung({ log: {} }) === 0 && letzteRegung({ rounds: [{ log: { 1: { zuletzt: 77 } } }], log: {} }) === 77
    && letzteRegung({ log: { 4: { startedOn: '2026-12-01' } } }) === T('2026-12-01T00:00:00Z'),
  '„zuletzt trainiert": der späteste Eintrag über alle Einheiten, auch die abgelegter Runden; ohne Uhrzeit der Tag; nie → 0');
}

/* ------------------------------------------------------------------ *
 * 3. Dieselbe Übung auf beiden Geräten
 * ------------------------------------------------------------------ */
{
  const b = { log: { 5: { mode: 'db', db: { rudern: [{ w: '30', done: true }, { w: '30', done: false }, { w: '30', done: false }] }, bw: {}, zuletzt: 10 } } };
  const l = kopie(b);
  l.log[5].db.rudern[1].done = true;
  l.log[5].zuletzt = 20;
  const r = kopie(b);
  r.log[5].db.rudern[2] = { w: '32.5', done: true, wie: 'drin' };
  r.log[5].zuletzt = 30;
  const m = misch(b, l, r);
  check(gleich(m.stand.log[5].db.rudern, [{ w: '30', done: true }, { w: '30', done: true }, { w: '32.5', done: true, wie: 'drin' }]) && m.stand.log[5].zuletzt === 30 && !m.konflikte.length,
    'hier der zweite Satz abgehakt, dort der dritte mit mehr Gewicht: alle drei stehen, Platz für Platz, ohne Konflikt');
  const kurz = misch({ log: { 5: { db: { curl: satz(1) } } } }, { log: { 5: { db: { curl: satz(3) } } } }, { log: { 5: { db: { curl: [...satz(1), { w: '', done: false }] } } } });
  check(kurz.stand.log[5].db.curl.length === 3 && kurz.stand.log[5].db.curl.every((s) => s.done === true),
    'drei Sätze hier, zwei dort (einer offen): drei, und ein Satz ist abgehakt, wenn er es auf einer Seite ist');
  const zurueck = misch({ log: { 5: { db: { curl: satz(2) } } } }, { log: { 5: { db: {} } } }, { log: { 5: { db: { curl: satz(2) } } } });
  check(!('curl' in zurueck.stand.log[5].db), 'hier die Übung zurückgesetzt, dort unberührt: bleibt zurückgesetzt');
  const gewicht = misch({ log: { 5: { db: { curl: [] } } } }, { log: { 5: { db: { curl: [{ w: '12', done: true }] } } } }, { log: { 5: { db: { curl: [{ w: '14', done: true }] } } } }, { vorrang: 'hier' });
  check(gleich(gewicht.stand.log[5].db.curl, [{ w: '12', done: true }]) && gleich(gewicht.konflikte, ['log.5.db.curl.0.w']),
    'denselben Satz auf beiden Geräten mit verschiedenem Gewicht: einer, abgehakt, mit dem Gewicht der Seite mit Vorrang');
}

/* ------------------------------------------------------------------ *
 * 4. Listen, Löschen, Vorrang
 * ------------------------------------------------------------------ */
{
  const b = { injuries: ['haltung', 'plattfuss'], fehlt: ['stange'], customs: [{ id: 'c1', name: 'Alt', ex: [] }], termine: [] };
  const l = { ...kopie(b), injuries: ['haltung', 'plattfuss', 'schulter'], fehlt: [] };
  const r = { ...kopie(b), injuries: ['plattfuss'], fehlt: ['stange', 'baender'] };
  const m = misch(b, l, r);
  check(gleich(m.stand.injuries, ['plattfuss', 'schulter']) && gleich(m.stand.fehlt, ['baender']) && !m.konflikte.length,
    'Listen einfacher Werte als Menge: hier „Schulter" dazu, dort „Haltung" heraus → beides gilt; ein Gerät hier wieder da, dort ein anderes weg → beides gilt');
  const l2 = { ...kopie(b), customs: [{ id: 'c1', name: 'Hier', ex: [] }] };
  const r2 = { ...kopie(b), customs: [{ id: 'c1', name: 'Alt', ex: [] }, { id: 'c2', name: 'Dort', ex: [] }], termine: [{ datum: '2026-12-20', name: 'Padel' }] };
  const m2 = misch(b, l2, r2, { vorrang: 'dort' });
  const m3 = misch(b, l2, r2, { vorrang: 'hier' });
  check(gleich(m2.stand.customs, r2.customs) && gleich(m3.stand.customs, l2.customs) && gleich(m2.konflikte, ['customs']) && gleich(m3.stand.termine, r2.termine),
    'eine Liste von Einträgen, auf beiden Geräten geändert (eigene Einheiten): ganz von der Seite mit Vorrang, als Konflikt vermerkt – der Termin, den nur eine Seite eintrug, kommt in jedem Fall an');
  const z = misch({ log: { 3: { zuletzt: 5 } } }, { log: { 3: { zuletzt: 50 } } }, { log: { 3: { zuletzt: 40 } } }, { vorrang: 'dort' });
  check(z.stand.log[3].zuletzt === 50 && !z.konflikte.length, '„zuletzt" ist immer der spätere Zeitpunkt, egal wer Vorrang hat');
  const typ = misch({ scheiben: null }, { scheiben: { lh: { stange: 10 } } }, { scheiben: null });
  check(gleich(typ.stand.scheiben, { lh: { stange: 10 } }), 'aus „nicht eingetragen" (null) wird hier ein Eintrag: Er gilt');
}

/* ------------------------------------------------------------------ *
 * 5. Mit Zufall
 * ------------------------------------------------------------------ */
{
  let saat = 20261216;
  const zufall = () => {
    saat = (Math.imul(saat, 1664525) + 1013904223) >>> 0;
    return saat / 4294967296;
  };
  const wahl = (liste) => liste[Math.floor(zufall() * liste.length)];
  const blatt = () => wahl([0, 1, 2.5, 'a', 'b', true, false, null]);
  const baum = (tiefe) => {
    if (tiefe <= 0 || zufall() < 0.3) return zufall() < 0.2 ? [blatt(), blatt()] : blatt();
    const o = {};
    for (let i = 0; i < 1 + Math.floor(zufall() * 4); i++) o[wahl(['a', 'b', 'c', 'd', 'e', 'f'])] = baum(tiefe - 1);
    return o;
  };
  /** Ein paar zufällige Änderungen – jede an einem eigenen Schlüssel mit dem Vorsatz `seite`, damit beide Seiten nie dasselbe Feld treffen. */
  const aendern = (o, seite, mal) => {
    const out = kopie(o);
    const objekte = [];
    const sammle = (x) => { if (x && typeof x === 'object' && !Array.isArray(x)) { objekte.push(x); Object.values(x).forEach(sammle); } };
    sammle(out);
    for (let i = 0; i < mal; i++) wahl(objekte)[`${seite}${i}`] = baum(1);
    return out;
  };
  let durch = true;
  let neutral = true;
  let symmetrisch = true;
  let ohneKonflikt = true;
  for (let i = 0; i < 400; i++) {
    let b = baum(4);
    if (!b || typeof b !== 'object' || Array.isArray(b)) b = { a: b };
    const l = aendern(b, 'L', 3);
    const r = aendern(b, 'R', 3);
    const m = misch(b, l, r);
    const m2 = misch(b, r, l);
    // Jeder Schlüssel, den eine Seite neu anlegte, steht im Ergebnis mit ihrem Wert.
    const pruefe = (seite, quelle, ziel) => Object.entries(quelle).every(([k, v]) => {
      if (k.startsWith(seite)) return gleich(ziel && ziel[k], v);
      return !(v && typeof v === 'object' && !Array.isArray(v)) || pruefe(seite, v, ziel && ziel[k]);
    });
    if (!pruefe('L', l, m.stand) || !pruefe('R', r, m.stand)) durch = false;
    if (m.konflikte.length) ohneKonflikt = false;
    if (!gleich(m.stand, m2.stand)) symmetrisch = false;
    if (!gleich(misch(b, l, b).stand, l) || !gleich(misch(b, b, r).stand, r) || !gleich(misch(l, l, l).stand, l) || !gleich(misch(b, l, l).stand, l)) neutral = false;
  }
  check(durch && ohneKonflikt, '400 zufällige Stände, je drei Änderungen hier und dort an verschiedenen Feldern: Jede einzelne steht im Ergebnis, nie ein Konflikt');
  check(symmetrisch, '… und es kommt dasselbe heraus, egal welche Seite „hier" heißt');
  check(neutral, '… gegen die Basis oder gegen sich selbst gemischt ändert sich nichts');
  // Mit Konflikten: Das Ergebnis enthält an jeder Stelle einen Wert von hier oder von dort, nie etwas Drittes.
  let treu = true;
  for (let i = 0; i < 300; i++) {
    const b = { x: blatt(), y: { z: blatt() }, l: [blatt()] };
    const l = { x: blatt(), y: { z: blatt() }, l: [blatt(), blatt()] };
    const r = { x: blatt(), y: { z: blatt() }, l: [blatt()] };
    const m = misch(b, l, r, { vorrang: wahl(['hier', 'dort']) }).stand;
    if (![l.x, r.x].some((v) => gleich(v, m.x)) || ![l.y.z, r.y.z].some((v) => gleich(v, m.y.z))) treu = false;
  }
  check(treu, '300 zufällige Konflikte: An jeder Stelle steht der Wert von hier oder der von dort – nie etwas Drittes');
}

/* ------------------------------------------------------------------ *
 * 6. Fingerabdruck
 * ------------------------------------------------------------------ */
{
  const t = JSON.stringify({ log: { 1: { db: { rudern: satz(3, '30') } } }, name: 'Tobi' });
  const f = fingerabdruck(t);
  check(/^[0-9a-f]{16}$/.test(f) && f === fingerabdruck(t) && f !== fingerabdruck(t.replace('30', '31')) && fingerabdruck('') !== fingerabdruck(' '),
    `der Fingerabdruck: 16 Hex-Zeichen, derselbe Text → derselbe, ein Zeichen anders → ein anderer (${f})`);
  const viele = new Set();
  for (let i = 0; i < 20000; i++) viele.add(fingerabdruck(`{"log":{"${i}":{"zuletzt":${i * 7}}}}`));
  check(viele.size === 20000, '20 000 ähnliche Texte, 20 000 verschiedene Fingerabdrücke');
  check(gleich({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 }) && !gleich([1, 2], [2, 1]) && !gleich({ a: 1 }, { a: 1, b: 2 }) && gleich({ a: 1, b: undefined }, { a: 1 }) && !gleich(null, {}) && !gleich(0, false),
    '„gleich": Die Reihenfolge der Schlüssel zählt nicht, die einer Liste schon; ein fehlendes Feld ist wie undefined; 0 ist nicht false');
}

/* ------------------------------------------------------------------ *
 * 7. Die Stufe des Zustands
 *
 * Eine ältere App schreibt nicht über eine neuere (js/sicherung.js, „Abgleich
 * zwischen Geräten"): Jeder Stand trägt STAND_STUFE, und ein Gerät mit
 * kleinerer Zahl gleicht nicht ab. Das hält nur, wenn die Zahl mitgeht,
 * sobald der Zustand ein Feld bekommt – importJSON() ließe es auf dem Gerät
 * mit der älteren App fallen.
 *
 * Wird diese Prüfung rot: STAND_STUFE in js/store.js um eins hochzählen und
 * hier Stufe und Fingerabdruck eintragen (die Meldung nennt beide).
 * ------------------------------------------------------------------ */
{
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: (k) => { mem.delete(k); } };
  const store = await import(pathToFileURL(path.join(ROOT, 'js', 'store.js')).href);
  const felder = store.standFelder();
  const abdruck = fingerabdruck(felder.join(','));
  const FEST = { stufe: 1, abdruck: '423d70539c7e30d5' };
  check(store.STAND_STUFE === FEST.stufe && abdruck === FEST.abdruck,
    `die Felder des Zustands (${felder.length}) gehören zu STAND_STUFE ${FEST.stufe} – wer eines hinzufügt, zählt die Stufe hoch `
    + `(jetzt: Stufe ${store.STAND_STUFE}, Fingerabdruck ${abdruck})`);
}

console.log(fails ? `\n${fails} gescheitert` : '\nalles grün');
process.exit(fails ? 1 : 0);
