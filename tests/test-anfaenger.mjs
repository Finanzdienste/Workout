/*
 * Die Erfahrungsstufe wählt jetzt auch die Übung, nicht nur Gewicht und Sätze.
 *
 *     „Beim hängenden Beinheben merk ich eigentlich nur die Arme und muss nach
 *      zwei Wiederholungen abbrechen … Dann brauch ich als Anfänger halt einfach
 *      ne andere Übung und zwar anscheinend die Boden Variante. Das soll nicht
 *      nur im Text stehen sondern wenn man Anfänger ausgewählt hat soll auch nur
 *      die Boden Variante kommen."
 *
 * Der Rat stand seit jeher im Katalogtext. Ein Rat, den man erst aufklappen
 * muss, ändert aber nichts an dem, was auf dem Bildschirm steht – und zwei
 * Wiederholungen an der Stange sind kein halbes Training, sondern keins.
 *
 * Vier Dinge müssen dafür zugleich stimmen, und der dritte ist der, an dem so
 * etwas sonst schiefgeht:
 *
 *   1. Auf der Anfängerstufe steht die Bodenfassung im Plan, sonst die
 *      hängende. Und zwar überall, wo die App rechnet – nicht nur in der
 *      Anzeige.
 *   2. Der Tausch ist sichtbar. Eine App, die stillschweigend etwas anderes
 *      zeigt, als sie sagt, ist genau das, was js/muster.js im Kopf ausschließt.
 *   3. Die Muskelanteile sind identisch. Sonst verschöbe der Tausch die
 *      Wochenziele für jeden Anfänger, ohne dass es jemand merkt – die
 *      Wochenrechnung hängt an den Anteilen der Übungen, die wirklich dastehen.
 *   4. Die Ersatzübung ist vollständig: eigenes Bewegungsbild, ein Weg nach
 *      unten im Text, und sie ist dem Verletzungsfilter bekannt.
 */
import { chromium } from 'playwright';
import { URL } from './umgebung.mjs';

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 414, height: 896 } });
await ctx.route('**/rest/v1/**', (r) => r.fulfill({ status: 204, body: '' }));
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };

await page.goto(URL, { waitUntil: 'networkidle' });

// --- 1. Alle Paare aus dem Katalog --------------------------------------
const paare = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const byId = new Map(EXERCISES.map((e) => [e.id, e]));
  return EXERCISES.filter((e) => e.anfaenger).map((e) => {
    const ziel = byId.get(e.anfaenger);
    return {
      von: e.id, nach: e.anfaenger, gibtEs: !!ziel,
      anteileGleich: ziel
        ? JSON.stringify(e.db.shares) === JSON.stringify(ziel.db.shares)
          && JSON.stringify(e.bw.shares) === JSON.stringify(ziel.bw.shares)
        : false,
      musterEigen: ziel ? ziel.db.pattern !== e.db.pattern : false,
      zielName: ziel && ziel.db.name,
    };
  });
});
console.log('     Paare:', JSON.stringify(paare));
check(paare.length >= 1, `es gibt mindestens ein Paar (${paare.length})`);
paare.forEach((p) => {
  check(p.gibtEs, `${p.nach} steht im Katalog`);
  check(p.anteileGleich,
    `${p.von} → ${p.nach}: dieselben Muskelanteile – sonst verschöbe der Tausch die Wochenziele`);
  check(p.musterEigen,
    `${p.nach} hat ein eigenes Bewegungsbild (${p.zielName}) – es ist eine andere Bewegung`);
});

// --- 2. Was im Plan steht, hängt an der Stufe ---------------------------
const imPlan = (stufe) => page.evaluate(async (lvl) => {
  const store = await import('./js/store.js');
  store.setSetting('level', lvl);
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  const ids = new Set();
  PLAN.forEach((w) => exOf(w, 'db').forEach((it) => ids.add(it.id)));
  return [...ids];
}, stufe);

const alsGeuebt = await imPlan('geuebt');
const alsAnfaenger = await imPlan('anfaenger');
console.log('     hängend/liegend als geübt:',
  alsGeuebt.includes('haengendes-knieheben'), '/', alsGeuebt.includes('liegendes-knieheben'));
console.log('     hängend/liegend als Anfänger:',
  alsAnfaenger.includes('haengendes-knieheben'), '/', alsAnfaenger.includes('liegendes-knieheben'));
check(alsGeuebt.includes('haengendes-knieheben') && !alsGeuebt.includes('liegendes-knieheben'),
  'als Geübter steht die hängende Fassung im Plan und die liegende nirgends');
check(alsAnfaenger.includes('liegendes-knieheben') && !alsAnfaenger.includes('haengendes-knieheben'),
  'als Anfänger genau umgekehrt – nicht beide, nicht nur im Text');

// --- 3. Und zwar überall, wo gerechnet wird -----------------------------
//
// Der Tausch sitzt in exBasis(), also vor allem anderen. Das ist der Punkt:
// Protokoll, Fortschritt, Wochenvolumen und Zeitschätzung sehen dann von selbst
// die richtige Übung. Ein Tausch erst in der Anzeige hätte das Gegenteil
// bewirkt – abgehakt worden wäre unter dem alten Schlüssel.
const durchgereicht = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { PLAN } = await import('./js/data.js');
  const { workoutByNo, exOf, resolve } = await import('./js/plan.js');
  store.setSetting('level', 'anfaenger');
  const w = PLAN.find((x) => x.ex.some((e) => e.id === 'haengendes-knieheben'));
  const items = exOf(w, 'db');
  const it = items.find((x) => x.id === 'liegendes-knieheben');
  const aufgeloest = it ? resolve(it, 'db') : null;
  const ausWorkout = workoutByNo(w.n, 'db').ex.map((x) => x.id);
  return {
    n: w.n,
    imBasis: !!it,
    statt: it && it.statt,
    name: aufgeloest && aufgeloest.name,
    resolveStatt: aufgeloest && aufgeloest.statt,
    ausWorkout: ausWorkout.includes('liegendes-knieheben'),
  };
});
console.log('     durchgereicht:', JSON.stringify(durchgereicht));
check(durchgereicht.imBasis, `exOf() liefert die Bodenfassung (Workout ${durchgereicht.n})`);
check(durchgereicht.statt === 'haengendes-knieheben',
  'und merkt sich, wofür sie eingesprungen ist');
check(durchgereicht.resolveStatt === 'haengendes-knieheben',
  'resolve() reicht das weiter – ohne das könnte die Anzeige es nicht sagen');
check(durchgereicht.ausWorkout, 'workoutByNo() sieht sie ebenfalls');

// --- 4. Und man sieht es ------------------------------------------------
//
// Über die Knöpfe der App und nicht über gesetzten Zustand: Welche Einheit
// gerade gezeigt wird und ob die Fokus- oder die Listenansicht läuft, ist
// Anzeige-Zustand – er übersteht kein Neuladen und lässt sich von außen nicht
// setzen. Die Reihenfolge ist dabei entscheidend: erst zu der Einheit blättern,
// dann starten. Umgekehrt führt „Nächstes" aus dem Training heraus in die
// Übersicht der nächsten Einheit, und dort stehen gar keine Übungskarten.
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('greeted', true);
  store.setSetting('name', 'T');
  store.setSetting('level', 'anfaenger');
  store.setSetting('tab', 'dashboard');
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);

// Erkannt wird die Einheit an data-n: Seit v271 steht die Nummer nicht mehr
// in der Augenbraue („Die Workout Nummer ist mir … komplett egal"), dort nur
// noch das Wann – „T · Heute", „T · in 2 Tagen" (wannWort() in js/app.js).
const ziel = await page.evaluate(async () => {
  const { PLAN } = await import('./js/data.js');
  const { effDate } = await import('./js/plan.js');
  const { daysBetween, todayISO } = await import('./js/dates.js');
  const w = PLAN.find((x) => x.ex.some((e) => e.id === 'haengendes-knieheben'));
  return { n: w.n, d: daysBetween(todayISO(), effDate(w)) };
});
const zielN = ziel.n;
const wann = (d) => (d === 0 ? 'Heute' : d === 1 ? 'Morgen' : d === -1 ? 'Gestern'
  : d > 1 ? `in ${d} Tagen` : `vor ${-d} Tagen`);
for (let k = 0; k < 20; k++) {
  if (await page.locator(`.hero-eyebrow[data-n="${zielN}"]`).count()) break;
  await page.locator('[data-act="nav-workout"][data-delta="1"]').first().click();
  await page.waitForTimeout(220);
}
const braue = ((await page.locator(`.hero-eyebrow[data-n="${zielN}"]`).first()
  .textContent({ timeout: 1500 }).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
check(braue === `T · ${wann(ziel.d)}`,
  `bei der Einheit mit dem hängenden Knieheben (data-n="${zielN}"), oben das Wann und keine Nummer („${braue}")`);
await page.locator('[data-act="start-session"]').first().click();
await page.waitForTimeout(600);
// Die Fokusansicht zeigt immer nur die eine Übung, an der man steht – das
// Knieheben steht hinten. Also in die Liste.
await page.locator('[data-act="focus-list"]').first().click();
await page.waitForTimeout(600);
const text = (await page.locator('#view').textContent()).replace(/\s+/g, ' ');
console.log(`     Workout ${zielN}, Liste:`,
  (/Knieheben[^▼]{0,80}/.exec(text) || ['(nicht gefunden)'])[0].trim());
check(/Knieheben im Liegen/.test(text), 'im Training steht die Bodenfassung');
// Gezählt an den Übungsnamen, nicht im ganzen Text: Seit v224 steht die
// hängende als Ziel auf dem +-Knopf, und dahinter folgen die Satzknöpfe 1 2 3.
const namen = await page.locator('.ex-name').allTextContents();
check(namen.length > 0 && !namen.some((x) => x.trim() === 'Hängendes Knieheben'),
  'und die hängende nicht als eigene Übung daneben');
// Der Tausch muss sichtbar sein und einen Weg zurück haben. Bis v183 war das
// eine Zeile „Statt Hängendes Knieheben – die Anfängerfassung. Höhere
// Erfahrungsstufe unter Mehr bringt die schwerere zurück." Beides steht
// weiterhin da, nur besser: Die andere Fassung wird beim Namen genannt, und
// der Weg zurück ist ein Knopf an der Übung statt eines Verweises auf eine
// Einstellung, die man gar nicht stellen soll.
check(/Hängendes Knieheben/.test(text),
  'die schwerere Fassung wird beim Namen genannt – ein stiller Tausch wäre keiner');
check(await page.locator('.fassung-row [data-v="haengendes-knieheben"]:not([disabled])').count() >= 1,
  'und der Weg zurück ist das + an der Übung');

// --- 5. Die Ersatzübung ist dem Verletzungsfilter bekannt ---------------
//
// Sie ist dort nicht nur bekannt, sondern das Ziel: Alle acht Regeln, die das
// hängende Knieheben bisher ersatzlos gestrichen haben, sind Arm-, Hand-,
// Schulter- oder Nackenprobleme – also genau das, was die hängende Fassung
// unmöglich macht und die liegende nicht.
const filter = await page.evaluate(async () => {
  const { INJURIES } = await import('./js/injuries.js');
  const tauschen = INJURIES.filter((i) => (i.swap || {})['haengendes-knieheben'] === 'liegendes-knieheben');
  const meiden = INJURIES.filter((i) => (i.avoid || []).includes('haengendes-knieheben'));
  return { tauschen: tauschen.map((i) => i.id), meiden: meiden.map((i) => i.id) };
});
console.log('     tauschen:', filter.tauschen.length, '· meiden:', filter.meiden.length);
check(filter.tauschen.length === filter.meiden.length && filter.tauschen.length >= 8,
  `jede Regel, die die hängende Fassung meidet, tauscht jetzt auf die liegende `
  + `(${filter.tauschen.length} von ${filter.meiden.length})`);

// --- 6. Und der Wechsel an der Übung selbst -----------------------------
//
//     „Lass machen dass wenn man bei knieheben im Liegen auf + drückt man
//      automatisch zu knieheben an der Stange kommt. Also die Übung sozusagen
//      umgewandelt wird. Genauso natürlich bei minus anders herum"
//
// Die Beziehung gab es schon, anfassbar war sie nicht: Getauscht wurde allein
// über die Erfahrungsstufe unter Mehr – für alle Übungen auf einmal, an einer
// Einstellung, die ausdrücklich keine sein soll. Jetzt stehen dieselben zwei
// Knöpfe an der Übung, an denen sonst die Kilo hängen.
//
// Der Kern dieses Abschnitts ist Punkt drei: Die eigene Wahl muss die Stufe
// schlagen, und zwar in *beide* Richtungen. Ein Schalter, der nur nach unten
// wirkt, wäre auf der Anfängerstufe wirkungslos – also genau dort, wo man ihn
// braucht.
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('level', 'anfaenger');
  store.setSetting('fassung', {});
});
const wahl = async (ziel) => page.evaluate(async (z) => {
  const store = await import('./js/store.js');
  store.setSetting('fassung', z ? { 'haengendes-knieheben': z } : {});
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  const w = PLAN.find((x) => exOf(x, 'db').some((it) => /knieheben/.test(it.id)));
  const it = exOf(w, 'db').find((x) => /knieheben/.test(x.id));
  return { id: it.id, statt: it.statt || null, warum: it.stattWarum || null };
}, ziel);

const ohneWahl = await wahl(null);
console.log('     ohne Wahl (Anfänger):', JSON.stringify(ohneWahl));
check(ohneWahl.id === 'liegendes-knieheben',
  'ohne eigene Wahl entscheidet weiter die Stufe');

const nachPlus = await wahl('haengendes-knieheben');
console.log('     nach +:', JSON.stringify(nachPlus));
check(nachPlus.id === 'haengendes-knieheben',
  'auf + kommt die hängende Fassung – auch auf der Anfängerstufe');
check(!nachPlus.statt, 'und sie steht als sie selbst da, nicht als Ersatz für etwas');

const nachMinus = await wahl('liegendes-knieheben');
console.log('     nach −:', JSON.stringify(nachMinus));
check(nachMinus.id === 'liegendes-knieheben', 'auf − wieder die liegende');
check(nachMinus.warum === 'fassung',
  `und der Grund ist jetzt die eigene Wahl, nicht die Stufe (${nachMinus.warum})`);

// Dasselbe von oben: Als Geübter muss − ebenso greifen.
const alsGeuebter = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('level', 'geuebt');
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  const holen = () => {
    const w = PLAN.find((x) => exOf(x, 'db').some((it) => /knieheben/.test(it.id)));
    return exOf(w, 'db').find((x) => /knieheben/.test(x.id)).id;
  };
  store.setSetting('fassung', {});
  const ohne = holen();
  store.setSetting('fassung', { 'haengendes-knieheben': 'liegendes-knieheben' });
  return { ohne, mit: holen() };
});
console.log('     als Geübter:', JSON.stringify(alsGeuebter));
check(alsGeuebter.ohne === 'haengendes-knieheben', 'ein Geübter bekommt sonst die hängende');
check(alsGeuebter.mit === 'liegendes-knieheben',
  'und darf sich trotzdem für die liegende entscheiden');

// Die Knöpfe selbst: einer aktiv, einer gesperrt, und die Zeile sagt, was der
// andere wäre. Ein Knopf, der auf die Fassung umstellt, die schon dasteht,
// verspricht eine Änderung, die nicht kommt.
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('level', 'anfaenger');
  store.setSetting('fassung', {});
  store.setSetting('tab', 'dashboard');
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.locator('[data-act="show-list"]').first().click();
await page.waitForTimeout(400);
const karte = page.locator('.ex').filter({ hasText: 'Knieheben' }).first();
await karte.locator('.ex-head').click();
await page.waitForTimeout(300);
// Seit v206 keine Auswahl-Reihe mehr – „ich will generell keine Alternativen,
// sondern höchstens nur statt + die schwerere Übungs-Version, ähnlich wie bei
// den gelben und roten Bändern". Also − und + in der Gewichtszeile: − die
// leichtere Ausführung, + die schwerere, nur wo der Katalog eine kennt.
check(await karte.locator('.fassung-row').count() === 1, 'der Umschalter steht an der Übung');
check(await karte.locator('.ex-fassung, .fassung-btn').count() === 0,
  'und keine Liste anderer Übungen mehr');
const minus = karte.locator('.fassung-row .kg-step:not(.kg-plus)');
const plus = karte.locator('.fassung-row .kg-step.kg-plus');
check(await minus.isDisabled(), 'leichter als die Bodenfassung gibt es nichts – das − ist aus');
check(!(await plus.isDisabled()) && (await plus.getAttribute('data-v')) === 'haengendes-knieheben',
  'das + führt zur hängenden Fassung');
check(/leicht/.test(await karte.locator('.fassung-row .kg-val').textContent()),
  'und die Zeile sagt „leicht"');
// „Bei schwerer kann ruhig die Übung stehen und so" – auf dem Knopf steht,
// wohin er führt, und der Name bleibt im Knopf, statt über den Rand zu laufen.
const plusText = (await plus.locator('.kg-step-d').textContent()).trim();
check(plusText === 'Hängendes Knieheben', `auf dem + steht die Übung, zu der es führt (${plusText})`);
const ueberlauf = await plus.evaluate((b) => {
  const k = b.getBoundingClientRect();
  const d = b.querySelector('.kg-step-d').getBoundingClientRect();
  return d.left < k.left - 0.5 || d.right > k.right + 0.5 || d.bottom > k.bottom + 0.5;
});
check(!ueberlauf, 'der Name passt in den Knopf');
check(!/statt Hängendes Knieheben/.test(await karte.locator('.fassung-row .kg-unit').textContent()),
  'und „statt …" steht nicht noch einmal daneben, wenn es schon auf dem Knopf steht');
await karte.screenshot({ path: process.env.FASSUNG_BILD || '/dev/null' }).catch(() => {});

// Und nach dem Tippen steht wirklich die andere Übung da – mit ihrem eigenen
// Wiederholungsbereich, nicht nur mit einem anderen Namen.
await plus.click();
await page.waitForTimeout(400);
const danach = (await karte.locator('.ex-name').textContent()).trim();
const meta = (await karte.locator('.ex-meta').textContent()).replace(/\s+/g, ' ');
console.log('     nach dem Tippen:', danach, '·', meta.trim());
check(danach === 'Hängendes Knieheben', 'nach + steht die hängende Fassung in der Karte');
check(/8–15/.test(meta) && /Klimmzugstange/.test(meta),
  'samt ihrem eigenen Bereich und ihrem eigenen Gerät');
check(await karte.locator('.fassung-row .kg-step.kg-plus').isDisabled()
  && !(await karte.locator('.fassung-row .kg-step:not(.kg-plus)').isDisabled()),
  'und jetzt ist das + aus und das − führt zurück');
check(/schwer/.test(await karte.locator('.fassung-row .kg-val').textContent()),
  'die Zeile sagt jetzt „schwer"');

// --- 7. Der Gerätefilter hat Vorrang, und die Zeile weiß das ------------
//
// Gefunden beim Nachsehen, nicht gemeldet – und es war ein echter Fehler der
// ersten Fassung: `statt` schreiben *beide* Filter, die Stufe und der
// Gerätevorrat. Ohne Klimmzugstange steht statt des hängenden Kniehebens die
// Gewichtete Crunches im Plan, und die Fassungszeile ritt auf diesem Ergebnis
// mit: „Leicht · ohne Gerät" unter einer Crunch-Karte, darunter „Schwerer:
// Hängendes Knieheben – dieselbe Bewegung", und ein + das nichts tat, weil
// der Gerätefilter danach läuft und sofort zurücktauscht.
const ohneStange = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('level', 'geuebt');
  store.setSetting('fassung', { 'haengendes-knieheben': 'haengendes-knieheben' });
  store.setSetting('fehlt', ['stange']);
  store.setSetting('tab', 'dashboard');
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  const w = PLAN.find((x) => exOf(x, 'db').some((it) => it.statt === 'haengendes-knieheben'));
  const it = w && exOf(w, 'db').find((x) => x.statt === 'haengendes-knieheben');
  return it ? { id: it.id, warum: it.stattWarum } : null;
});
console.log('     ohne Stange:', JSON.stringify(ohneStange));
check(ohneStange && ohneStange.warum === 'vorrat',
  'ohne Klimmzugstange springt der Gerätefilter ein, trotz eigener Wahl');

await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.locator('[data-act="show-list"]').first().click();
await page.waitForTimeout(400);
check(await page.locator('.ex').filter({ hasText: 'Crunches' }).first()
  .locator('.fassung-row').count() === 0,
  'und an dieser Karte steht keine Auswahl – der Tausch gehört nicht zu dieser Übung');

// Und andersherum: Steht die leichte Fassung da, weil die Stufe es so will,
// darf das + nicht auf eine Übung zeigen, deren Gerät fehlt.
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('level', 'anfaenger');
  store.setSetting('fassung', {});
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.locator('[data-act="show-list"]').first().click();
await page.waitForTimeout(400);
const gesperrt = page.locator('.ex').filter({ hasText: 'Knieheben' }).first()
  .locator('.fassung-row [data-v="haengendes-knieheben"]');
check(await gesperrt.count() === 1 && await gesperrt.first().isDisabled(),
  'ohne Klimmzugstange ist die hängende gesperrt statt wirkungslos');
const sagt = await gesperrt.first().getAttribute('aria-label');
console.log('     + sagt:', sagt);
check(/fehlt/.test(sagt || ''), `und sagt, woran es liegt (${sagt})`);
await page.evaluate(async () => (await import('./js/store.js')).setSetting('fehlt', []));

// --- 8. Keine Auswahl mehr – die Hammercurls kommen über die Beschwerde ---
//
// Bis v205 standen an jeder Übung mit gleichen Anteilen alle Geschwister zur
// Wahl, beim Seitheben vier. Das ist weg: Wer eine Übung nicht verträgt, hakt
// das unter Beschwerden an. Die SZ-Curls werden bei Handgelenksüberlastung zu
// Hammercurls (test-injuries prüft den Tausch), ein Umschalter steht dort nicht.
const curlWahl = await page.evaluate(async () => {
  const { fassungen } = await import('./js/plan.js');
  const { INJURIES } = await import('./js/injuries.js');
  const inj = INJURIES.find((i) => i.id === 'handgelenk-reizung');
  return { reihe: fassungen({ id: 'sz-curls' }), tausch: inj && inj.swap['sz-curls'] };
});
check(curlWahl.reihe === null,
  'an den SZ-Curls steht kein Umschalter – Hammercurls sind keine leichtere Fassung');
check(curlWahl.tausch === 'hammer-curls',
  'die Hammercurls kommen über die Beschwerde, nicht über eine Auswahl');

// Das Bewegungsbild muss sich unterscheiden, sonst ist der Tausch unsichtbar.
// Bei zwei Curls liegt der Unterschied allein in der Hand, und die hat ein
// Strichmännchen nicht – sichtbar wird er nur an der Lage der Hantel.
const bilder = await page.evaluate(async () => {
  const { PATTERNS } = await import('./js/figure.js');
  return { curl: !!PATTERNS.curl, hammer: !!PATTERNS.hammercurl,
    laengs: !!PATTERNS.hammercurl?.hantelLaengs, quer: !!PATTERNS.curl?.hantelLaengs };
});
check(bilder.curl && bilder.hammer, 'beide Curls haben ein eigenes Bewegungsbild');
check(bilder.laengs && !bilder.quer,
  'und die Hantel liegt beim Hammercurl längs, beim gewöhnlichen quer');

// --- 9. Sliding Leg Curl: + führt zur einbeinigen Fassung (v304) ---------
//
//     „Find sliding leg curl ziemlich leicht" (Tobi, 30.12.2026)
//
// Beide Fassungen stehen selbst im Plan, einen Weg von der einen zur anderen
// gab es nicht. `leichter` im Katalog verbindet sie für − und +, ohne dass die
// Anfängerstufe von selbst tauscht (leichterVon() in js/plan.js).
const curl = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { PLAN, EXERCISES } = await import('./js/data.js');
  const plan = await import('./js/plan.js');
  const A = 'sliding-leg-curl';
  const B = 'einbeiniger-sliding-leg-curl';
  const by = new Map(EXERCISES.map((e) => [e.id, e]));
  const zaehle = () => {
    const z = { [A]: 0, [B]: 0 };
    PLAN.forEach((w) => plan.exOf(w, 'db').forEach((it) => { if (it.id in z) z[it.id]++; }));
    return z;
  };
  const out = { paar: (by.get(B) || {}).leichter || null, anfaengerFeld: (by.get(B) || {}).anfaenger || null };
  // Die Anteile: alles ab 0,5 gleich, der Rest höchstens 0,05 auseinander.
  out.anteile = ['db', 'bw'].every((m) => {
    const a = by.get(A)[m].shares; const b = by.get(B)[m].shares;
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => {
      const d = Math.abs((a[k] || 0) - (b[k] || 0));
      return d <= 0.0501 && (((a[k] || 0) < 0.5 && (b[k] || 0) < 0.5) || d < 1e-9);
    });
  });
  out.pause = by.get(A).db.rest === by.get(B).db.rest && by.get(A).zuhause === by.get(B).zuhause;
  store.setSetting('fassung', {});
  store.setSetting('level', 'geuebt');
  out.geuebt = zaehle();
  store.setSetting('level', 'anfaenger');
  out.anfaenger = zaehle();
  store.setSetting('level', 'geuebt');
  out.reihe = [plan.fassungen({ id: A }), plan.fassungen({ id: B })];
  store.setSetting('fassung', { [A]: B });
  out.plus = zaehle();
  store.setSetting('fassung', { [B]: A });
  out.minus = zaehle();
  // Ein Satz der beidbeinigen ist abgehakt, dann +: Diese Einheit behält sie.
  store.setSetting('fassung', {});
  const w = PLAN.find((x) => plan.exOf(x, 'db').some((it) => it.id === A));
  store.updateSet(w.n, 'db', A, 3, 0, { done: true });
  store.setSetting('fassung', { [A]: B });
  out.angefangen = plan.exOf(w, 'db').filter((it) => /leg-curl/.test(it.id)).map((it) => it.id);
  store.resetWorkout(w.n, 'db');
  store.setSetting('fassung', {});
  return out;
});
console.log('     Sliding Leg Curl:', JSON.stringify(curl));
check(curl.paar === 'sliding-leg-curl' && !curl.anfaengerFeld,
  'der Katalog nennt die beidbeinige als leichtere Ausführung der einbeinigen – über `leichter`, nicht über `anfaenger`');
check(curl.anteile && curl.pause,
  'beide treffen dieselben Muskeln (Hauptanteile gleich, Nebenanteile höchstens 0,05 auseinander), gleiche Pause, gleicher Ort');
check(curl.geuebt['sliding-leg-curl'] > 0 && curl.geuebt['einbeiniger-sliding-leg-curl'] > 0
  && JSON.stringify(curl.geuebt) === JSON.stringify(curl.anfaenger),
  'ohne eigene Wahl ändert sich nichts – auch nicht auf der Anfängerstufe');
check(!!curl.reihe[0] && curl.reihe[0].schwerer === 'einbeiniger-sliding-leg-curl' && !curl.reihe[0].leichter
  && !!curl.reihe[1] && curl.reihe[1].leichter === 'sliding-leg-curl' && !curl.reihe[1].schwerer,
  'an der beidbeinigen steht + zur einbeinigen, an der einbeinigen − zurück');
check(curl.plus['sliding-leg-curl'] === 0
  && curl.plus['einbeiniger-sliding-leg-curl'] === curl.geuebt['sliding-leg-curl'] + curl.geuebt['einbeiniger-sliding-leg-curl'],
  `nach + ist jeder Leg Curl des Plans einbeinig (${curl.plus['einbeiniger-sliding-leg-curl']}-mal)`);
check(curl.minus['einbeiniger-sliding-leg-curl'] === 0 && curl.minus['sliding-leg-curl'] > curl.geuebt['sliding-leg-curl'],
  'nach − an der einbeinigen ist jeder beidbeinig');
check(curl.angefangen.length === 1 && curl.angefangen[0] === 'sliding-leg-curl',
  `eine Einheit mit schon abgehaktem Satz behält ihre Fassung (${curl.angefangen.join(', ')})`);

// Und an der Karte: der Knopf steht da und stellt um.
{
  const n = await page.evaluate(async () => {
    const store = await import('./js/store.js');
    const { PLAN } = await import('./js/data.js');
    const { exOf } = await import('./js/plan.js');
    store.setSetting('level', 'geuebt');
    store.setSetting('fassung', {});
    store.setSetting('mode', 'db');
    store.setSetting('tab', 'dashboard');
    return PLAN.find((x) => exOf(x, 'db').some((it) => it.id === 'sliding-leg-curl')).n;
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  // Einheit 1 des Plans hat ihn, und ein frischer Stand zeigt sie zuerst.
  await page.locator('[data-act="show-list"]').first().click();
  await page.waitForTimeout(400);
  const k = page.locator('.ex').filter({ hasText: 'Sliding Leg Curl' }).first();
  check(await k.count() > 0, `die Einheit ${n} zeigt den Sliding Leg Curl`);
  await k.locator('.ex-head').click();
  await page.waitForTimeout(300);
  const p = k.locator('.fassung-row .kg-step.kg-plus');
  check(await p.count() === 1 && !(await p.isDisabled())
    && (await p.getAttribute('data-v')) === 'einbeiniger-sliding-leg-curl'
    && /Einbeiniger Sliding Leg Curl/.test(await p.textContent()),
    'an der Karte steht + mit dem Namen der einbeinigen Fassung');
  check(await k.locator('.fassung-row .kg-step:not(.kg-plus)').isDisabled(), 'das − ist aus – leichter gibt es nichts');
  await p.click();
  await page.waitForTimeout(400);
  const e = page.locator('.ex').filter({ hasText: 'Einbeiniger Sliding Leg Curl' }).first();
  check(await e.count() > 0 && /je Bein/.test(await e.textContent()),
    'ein Tipp, und die Karte zeigt die einbeinige Fassung, gezählt je Bein');
  const m = e.locator('.fassung-row .kg-step:not(.kg-plus)');
  check(await m.count() === 1 && (await m.getAttribute('data-v')) === 'sliding-leg-curl' && !(await m.isDisabled()),
    'und dort führt − zurück');
  await page.evaluate(async () => (await import('./js/store.js')).setSetting('fassung', {}));
}

check(errs.length === 0, `keine Fehler${errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''}`);
await browser.close();
console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);
