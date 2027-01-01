/*
 * Der eigene Scheibensatz: was sich damit einstellen lässt – und was nicht.
 *
 * Der Anlass war ein Vorschlag der App: „Kurzhanteln auf 6 kg je Hand." Mit
 * einer 1,5-kg-Stange und Scheiben zu 1,25 kommt man auf 4 kg oder auf 6,5 –
 * auf 6 nicht. Eine Zahl, die sich nicht einstellen lässt, ist keine Ansage,
 * sondern eine Hausaufgabe.
 *
 * Geprüft wird hier die Rechnung dahinter, und zwar in beide Richtungen: dass
 * mit eingetragenem Eisen nur noch Erreichbares herauskommt, und dass ohne
 * eingetragenes Eisen alles bleibt, wie es war. Der zweite Teil ist der
 * wichtigere – wer nichts einträgt, darf nicht plötzlich andere Gewichte
 * bekommen, weil sich die App einen Scheibensatz ausgedacht hat.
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

// Ein Vorrat, zwei Stangen: Scheiben passen überall drauf, nur die Leergewichte
// unterscheiden sich.
const SATZ = {
  stange: { kh: 1.5, lh: 10 },
  scheiben: [[1.25, 8], [2.5, 4], [5, 4], [10, 2]],
};

// --- 1. Aufzählen -----------------------------------------------------
const zahlen = await page.evaluate(async (satz) => {
  const s = await import('./js/scheiben.js');
  return {
    kh2: s.erreichbar('dumbbells', satz),
    kh1: s.erreichbar('goblet', satz),
    lh: s.erreichbar('barbell', satz),
    ruck: s.erreichbar('backpack', satz),
    leer: s.erreichbar('dumbbells', s.leererSatz()),
    // Beide Stangen greifen in denselben Vorrat, nur die Basis unterscheidet sie.
    lhBasis: s.erreichbar('barbell', satz)[0],
  };
}, SATZ);
console.log('     beide Kurzhanteln:', JSON.stringify(zahlen.kh2));
console.log('     eine Kurzhantel:  ', JSON.stringify(zahlen.kh1));

// Beide Hanteln: vier Scheiben je Stufe. Von 8× 1,25 reichen also zwei Stufen
// (je +2,5 kg), von 4× 2,5 eine (+5 kg).
check(zahlen.kh2[0] === 1.5 && zahlen.kh2.includes(4) && zahlen.kh2.includes(6.5),
  `beide Kurzhanteln beginnen bei der leeren Stange und gehen 4 / 6,5 weiter (${JSON.stringify(zahlen.kh2.slice(0, 5))})`);
check(!zahlen.kh2.includes(6),
  'und 6 kg je Hand ist genau nicht dabei – der Fall, um den es ging');

// Eine einzelne Hantel darf denselben Vorrat doppelt so tief ausnutzen:
// zwei Scheiben je Stufe statt vier.
check(zahlen.kh1.length > zahlen.kh2.length,
  `eine Kurzhantel kommt weiter als zwei (${zahlen.kh1.length} statt ${zahlen.kh2.length} Werte)`);
check(zahlen.kh1.includes(6.5) && zahlen.kh1.includes(11.5),
  'sie erreicht auch die schwereren Stufen');

check(zahlen.lh[0] === 10, `die Langhantel beginnt bei ihrer leeren Stange (${zahlen.lh[0]})`);
check(zahlen.lh.includes(60), 'und kommt mit allem aus demselben Vorrat auf 60 kg');
check(zahlen.lhBasis === 10 && zahlen.kh2[0] === 1.5,
  'ein Vorrat, zwei Stangen – unterschieden werden sie nur durchs Leergewicht');
// Der Rucksack nimmt die Scheiben einzeln, wie die Scheibe auf der Brust.
// Bis v252 wurde er nicht gerastet („da passt auch eine Wasserflasche rein") –
// und bei den Chin-ups stand „Rucksack auf 1 kg":
//
//     „Wieso soll ich n Kilo reinpacken? Du weißt doch ich hab keine 1 Kilo
//      Scheibe. Hab ich doch in der app angegeben"
check(Array.isArray(zahlen.ruck) && zahlen.ruck[0] === 0 && zahlen.ruck.includes(1.25) && zahlen.ruck.includes(3.75),
  `der Rucksack rastet auf die Scheiben, einzeln (${JSON.stringify((zahlen.ruck || []).slice(0, 6))} …)`);
check(Array.isArray(zahlen.ruck) && !zahlen.ruck.includes(1),
  'und 1 kg ist nicht dabei – ohne 1-kg-Scheibe gibt es kein Kilo');
check(zahlen.leer === null,
  'und ohne Eintrag gibt es kein Raster, sondern ein ehrliches "weiß ich nicht"');

// --- 1b. Zwei Scheiben je Größe: für ein Paar reicht das nicht -------
// Genau der Stand, der in der App als „0 kg" dastand. Vier Scheiben kostet eine
// Stufe bei beiden Hanteln; von jeder Größe nur zwei heißt: geht nicht. Die
// Zahl war richtig, sie sah nur aus wie ein Fehler.
const knapp = await page.evaluate(async () => {
  const s = await import('./js/scheiben.js');
  const satz = { stange: { kh: 2.5, lh: 10 }, scheiben: [[2.5, 2], [5, 2], [4, 2]] };
  return { paar: s.erreichbar('dumbbells', satz), einzeln: s.erreichbar('goblet', satz) };
});
console.log('     knapper Vorrat, Paar:', JSON.stringify(knapp.paar));
check(knapp.paar.length === 1 && knapp.paar[0] === 2.5,
  'von jeder Größe nur zwei Scheiben: für ein Paar bleibt die leere Stange');
check(knapp.einzeln.length > 1,
  `für eine einzelne Hantel reicht derselbe Vorrat (${JSON.stringify(knapp.einzeln)})`);

// --- 1c. Eine einzige Möglichkeit ist kein Raster -----------------------
//
// Gemessen an einem echten Satz: 0,5 / 1,25 / 2 / 2,5 / 4 / 5 / 10 / 20, von
// jeder Größe zwei Stück. Für ein Paar Kurzhanteln ist damit nichts
// aufzusteckbar – erreichbar bleibt nur die leere Stange. raste() schnappte
// daraufhin **jedes** gewünschte Gewicht darauf: aus 12 kg Schulterdrücken
// wurden 0. Die App hätte behauptet, er könne nichts heben.
//
// Seit v305 hat genau dieser Satz doch ein Raster: Die vier Seiten müssen
// gleich schwer sein, nicht gleich bestückt (unten, Abschnitt 1e) – 5 kg je
// Hand sind eine Seite 2,5, die andere 2 + 0,5. Ohne Raster bleibt ein Satz,
// in dem keine zwei Stapel gleich schwer sind.
const echterSatz = { stange: { kh: null, sz: null, lh: null },
  scheiben: [[0.5, 2], [1.25, 2], [2, 2], [2.5, 2], [4, 2], [5, 2], [10, 2], [20, 2]] };
const ohneRaster = { stange: { kh: null, sz: null, lh: null }, scheiben: [[1.25, 2], [5, 2], [20, 2]] };
const mangel = await page.evaluate(async (satz) => {
  const s = await import('./js/scheiben.js');
  return {
    paar: s.erreichbar('dumbbells', satz),
    rasteZwoelf: s.raste(12, 'dumbbells', satz),
    schrittHoch: s.nachbar(12, 1, 'dumbbells', satz),
    // Zum Vergleich: dort, wo es wirklich etwas zu wählen gibt, rastet es weiter.
    einzeln: s.raste(12, 'goblet', satz),
  };
}, ohneRaster);
console.log('     Mangel-Fall:', JSON.stringify(mangel));
check(mangel.paar.length === 1,
  `mit zwei Scheiben je Größe und keinen gleich schweren Stapeln gibt es für ein Paar genau eine Möglichkeit (${JSON.stringify(mangel.paar)})`);
check(mangel.rasteZwoelf === null,
  `und darauf wird nicht gerastet, sondern gar nicht (${mangel.rasteZwoelf}) – sonst würden aus 12 kg 0`);
check(mangel.schrittHoch === null,
  'auch der +-Knopf greift dort nicht ins Leere, sondern rechnet frei weiter');
check(typeof mangel.einzeln === 'number' && mangel.einzeln > 0,
  `wo es etwas zu wählen gibt, rastet es weiter (eine Hantel: ${mangel.einzeln})`);

// --- 1e. Beide Kurzhanteln: zwei verschiedene Stapel, gleich schwer (v305) ---
//
//     „Man kann doch die 5 kg Scheiben bei ner Hantel auf die eine Seite und
//      2x2,5 auf die andere Seite machen. Hast du die Variante schon
//      berücksichtigt?" (Tobi, 30.12.2026)
//
// Sein Vorrat: 4× 1,25, 4× 2, 4× 2,5, 2× 5, 2× 10. Bis v304 war bei 11,5 kg je
// Hand Schluss – von den 5ern und 10ern gibt es keine vier.
const zweiStapel = await page.evaluate(async (echter) => {
  const s = await import('./js/scheiben.js');
  const satz = s.normSatz({ scheiben: [[1.25, 4], [2, 4], [2.5, 4], [5, 2], [10, 2]] });
  const liste = s.erreichbar('dumbbells', satz);
  const summe = (x) => x.reduce((a, [w, k]) => a + w * k, 0);
  // Jede Zahl der Liste hat eine Belegung, sie wiegt, was sie soll, auf allen
  // vier Seiten, und sie braucht nicht mehr Scheiben, als daliegen.
  const faul = liste.filter((kg) => {
    const b = s.belegung(kg, 'dumbbells', satz);
    if (!b) return true;
    const seiten = b.seiten || [b, b];
    if (seiten.some((x) => Math.abs(2 * summe(x) - kg) > 1e-9)) return true;
    const je = s.scheibenJe(b, 'dumbbells');
    return satz.scheiben.some(([w, n]) => (je.get(w) || 0) > n);
  });
  // Gegenprobe ohne die Rechnung: alle Paare (Stapel A, Stapel B) aufzählen.
  const roh = new Set();
  const geh = (i, a, b) => {
    if (i === satz.scheiben.length) { if (Math.abs(a - b) < 1e-9) roh.add(2 * a); return; }
    const [w, n] = satz.scheiben[i];
    for (let ka = 0; 2 * ka <= n; ka++) for (let kb = 0; 2 * (ka + kb) <= n; kb++) geh(i + 1, a + ka * w, b + kb * w);
  };
  geh(0, 0, 0);
  const gross = s.normSatz({ scheiben: [[1.25, 20], [2.5, 20], [5, 20], [10, 20], [15, 20], [20, 20]] });
  const t0 = performance.now();
  const grossListe = s.erreichbar('dumbbells', gross);
  return {
    liste, einfach: s.erreichbar('dumbbells', satz, true), faul,
    roh: [...roh].sort((x, y) => x - y),
    zehn: s.belegung(10, 'dumbbells', satz), text: s.belegungText(14, 'dumbbells', satz),
    gleich: s.belegung(11.5, 'dumbbells', satz), gleichText: s.belegungText(11.5, 'dumbbells', satz),
    fuenfzehn: s.belegung(15, 'dumbbells', satz),
    hoch: s.nachbar(11.5, 1, 'dumbbells', satz, 0.5), rasteEinfach: s.raste(13, 'dumbbells', satz, true), raste: s.raste(13, 'dumbbells', satz),
    echter: s.erreichbar('dumbbells', s.normSatz(echter)), echterFuenf: s.belegung(5, 'dumbbells', s.normSatz(echter)),
    // Im Wechsel: 14 kg je Hand brauchen alle vier 2er – für 3,25 kg auf der
    // Brust (2 + 1,25) bleibt keine. Mit 2 kg weniger an den Hanteln schon.
    mitCrunch: s.zusammen([['dumbbells', 14], ['plate', 3.25]], satz),
    mitCrunchLeicht: s.zusammen([['dumbbells', 10], ['plate', 3.25]], satz),
    paarLeicht: s.zusammenBelegung([['dumbbells', 10], ['plate', 3.25]], satz),
    // Was gleich bestückt zusammengeht, bleibt gleich bestückt.
    paarGleich: s.zusammenBelegung([['dumbbells', 5], ['plate', 2]], satz),
    grossAnzahl: grossListe.length, grossGleich: s.erreichbar('dumbbells', gross, true).length, ms: performance.now() - t0,
  };
}, echterSatz);
console.log('     zwei Stapel:', JSON.stringify(zweiStapel));
check(zweiStapel.einfach.at(-1) === 11.5 && [10, 12.5, 14, 16.5, 20, 26.5].every((kg) => zweiStapel.liste.includes(kg)),
  `Tobis Vorrat: gleich bestückt bis ${zweiStapel.einfach.at(-1)} kg, mit zwei Stapeln ${zweiStapel.liste.filter((kg) => kg > 11.5).join(' · ')} kg je Hand`);
check(JSON.stringify(zweiStapel.liste) === JSON.stringify(zweiStapel.roh),
  'die Liste ist genau die, die das Aufzählen aller Stapelpaare ergibt');
check(zweiStapel.faul.length === 0,
  `jede Zahl der Liste hat eine Belegung, die aufgeht und nur nimmt, was daliegt (${zweiStapel.faul.join(', ') || 'alle'})`);
check(JSON.stringify(zweiStapel.zehn) === JSON.stringify({ seiten: [[[5, 1]], [[2.5, 2]]] }),
  `10 kg je Hand: eine Seite der 5er, die andere zwei 2,5er (${JSON.stringify(zweiStapel.zehn)})`);
check(zweiStapel.text === 'beide Hanteln: eine Seite 1× 5 + 1× 2 kg, andere Seite 2× 2,5 + 1× 2 kg',
  `und so steht es da: „${zweiStapel.text}"`);
check(Array.isArray(zweiStapel.gleich) && /^je Seite .* \(beide Hanteln\)$/.test(zweiStapel.gleichText),
  `was gleich bestückt geht, bleibt es: 11,5 kg „${zweiStapel.gleichText}"`);
check(zweiStapel.fuenfzehn === null && zweiStapel.hoch === 12.5,
  `15 kg gehen auch so nicht, und + führt von 11,5 auf ${zweiStapel.hoch}`);
check(zweiStapel.rasteEinfach === 11.5 && zweiStapel.raste === 12.5,
  `ein Vorschlag der App bleibt beim einfachen Aufbau (13 → ${zweiStapel.rasteEinfach}), der Knopf nimmt beide (13 → ${zweiStapel.raste})`);
check(zweiStapel.echter.length > 1 && JSON.stringify(zweiStapel.echterFuenf) === JSON.stringify({ seiten: [[[2.5, 1]], [[2, 1], [0.5, 1]]] }),
  `der Satz mit je zwei Scheiben hat damit ein Raster (${zweiStapel.echter.join(' · ')}): 5 kg sind 2,5 | 2 + 0,5`);
check(zweiStapel.mitCrunch === false && zweiStapel.mitCrunchLeicht === true
  && zweiStapel.paarLeicht && !!zweiStapel.paarLeicht[0].seiten && JSON.stringify(zweiStapel.paarLeicht[1]) === '[[2,1],[1.25,1]]',
  'im Wechsel zählt jede Scheibe einmal: 14 kg je Hand und 3,25 kg auf der Brust gehen nicht zugleich, 10 kg und 3,25 schon');
check(Array.isArray(zweiStapel.paarGleich[0]),
  'und wo beide gleich bestückt nebeneinander passen, bleibt es dabei');
check(zweiStapel.grossAnzahl === zweiStapel.grossGleich && zweiStapel.ms < 1500,
  `ein großer Vorrat (6 Größen zu je 20) bleibt bei der alten Liste und hält nichts auf (${Math.round(zweiStapel.ms)} ms)`);

// --- 1d. Die SZ-Stange ist eine eigene Stange --------------------------
//
// *„Ich hab auch ne sz Stange."* Sie lädt wie eine Langhantel, wiegt leer aber
// anders – meist 6 bis 10 kg statt 10 bis 20. Vorher liefen die Curls über
// 'barbell' und bekamen das Leergewicht der grossen Stange aufgerechnet.
const sz = await page.evaluate(async () => {
  const s = await import('./js/scheiben.js');
  const { EX_BY_ID } = await import('./js/uebung.js');
  const satz = { stange: { kh: 2, sz: 7, lh: 20 }, scheiben: [[2.5, 4], [5, 4]] };
  return {
    stangen: Object.keys(s.STANGE_LABEL),
    leer: s.leererSatz().stange,
    szListe: s.erreichbar('szbar', satz),
    lhListe: s.erreichbar('barbell', satz),
    curlEquip: EX_BY_ID.get('sz-curls').equip,
  };
});
console.log('     SZ:', JSON.stringify(sz.szListe), '· LH:', JSON.stringify(sz.lhListe));
check(sz.stangen.includes('sz'), `es gibt drei Stangen (${sz.stangen.join(', ')})`);
check('sz' in sz.leer && sz.leer.sz === null,
  'ein leerer Satz kennt sie auch – nicht eingetragen heisst null');
check(sz.szListe[0] === 7 && sz.lhListe[0] === 20,
  `jede beginnt bei ihrem eigenen Leergewicht (SZ ${sz.szListe[0]}, LH ${sz.lhListe[0]})`);
check(sz.szListe.length === sz.lhListe.length,
  'geladen wird gleich – nur der Sockel unterscheidet sie');
check(sz.curlEquip === 'szbar',
  `die SZ-Curls hängen an ihr (${sz.curlEquip})`);

// --- 2. Einrasten -----------------------------------------------------
const gerastet = await page.evaluate(async (satz) => {
  const s = await import('./js/scheiben.js');
  return {
    sechs: s.raste(6, 'dumbbells', satz),
    weitUnten: s.raste(0.5, 'dumbbells', satz),
    weitOben: s.raste(99, 'dumbbells', satz),
    // Das Schwerste, was der Vorrat je Hand hergibt – nicht als Zahl im Test,
    // sondern aus der Aufzählung selbst. Sonst müsste jede Änderung am
    // Beispielvorrat hier nachgezogen werden.
    schwerstes: s.erreichbar('dumbbells', satz).at(-1),
    // Genau in der Mitte zwischen 4 und 6,5 liegt 5,25.
    mitte: s.raste(5.25, 'dumbbells', satz),
    ohne: s.raste(6, 'dumbbells', s.leererSatz()),
  };
}, SATZ);
check(gerastet.sechs === 6.5, `6 kg rasten auf 6,5 ein (${gerastet.sechs})`);
check(gerastet.weitUnten === 1.5, 'unterhalb der leeren Stange geht nichts');
check(gerastet.weitOben === gerastet.schwerstes,
  `und oberhalb des Vorrats auch nicht (${gerastet.schwerstes})`);
check(gerastet.mitte === 4,
  `bei gleichem Abstand nach unten (${gerastet.mitte}) – lieber ein bisschen zu leicht`);
check(gerastet.ohne === null, 'ohne Eintrag rastet nichts ein');

// --- 3. Der Schritt auf dem Raster ------------------------------------
// Das ist der Punkt, an dem sich die Knöpfe ändern: Wer 2 kg mehr will, aber
// nur in 2,5er-Stufen kann, bekommt 2,5 – nicht 2, und auch nicht 0,25.
const schritte = await page.evaluate(async (satz) => {
  const s = await import('./js/scheiben.js');
  return {
    hoch: s.nachbar(4, 1, 'dumbbells', satz, 2),
    runter: s.nachbar(6.5, -1, 'dumbbells', satz, 2),
    obenAm: s.nachbar(s.erreichbar('dumbbells', satz).at(-1), 1, 'dumbbells', satz, 2),
    // Verlangt jemand einen Schritt, den es nicht gibt, ist der nächste
    // erreichbare besser als gar keiner.
    zuGross: s.nachbar(1.5, 1, 'dumbbells', satz, 40),
  };
}, SATZ);
check(schritte.hoch === 6.5, `von 4 aus mit Wunsch 2 kg auf 6,5 (${schritte.hoch})`);
check(schritte.runter === 4, `und zurück auf 4 (${schritte.runter})`);
check(schritte.obenAm === null, 'am oberen Ende des Vorrats gibt es kein Weiter');
check(schritte.zuGross === 4,
  `ein zu großer Wunsch nimmt den nächsten erreichbaren Wert (${schritte.zuGross})`);

// --- 4. Welche Scheiben, auf welche Seite -----------------------------
const lade = await page.evaluate(async (satz) => {
  const s = await import('./js/scheiben.js');
  return {
    kh: s.belegungText(6.5, 'dumbbells', satz),
    khLeer: s.belegungText(1.5, 'dumbbells', satz),
    lh: s.belegungText(30, 'barbell', satz),
    // 9 kg je Hand sind 3,75 je Seite. Drei 1,25er tun es auch – eine 2,5er
    // plus eine 1,25er ist derselbe Wert mit einem Handgriff weniger.
    wenig: s.belegung(9, 'dumbbells', satz),
    einfach: s.belegung(6.5, 'dumbbells', satz),
    unmoeglich: s.belegung(7, 'dumbbells', satz),
  };
}, SATZ);
console.log('     6,5 kg je Hand:', lade.kh);
console.log('     30 kg Stange:  ', lade.lh);
check(/je Seite/.test(lade.kh) && /beide Hanteln/.test(lade.kh),
  'bei zwei Kurzhanteln steht dabei, dass es je Seite jeder Hantel gilt');
check(/2,5/.test(lade.kh), 'und welche Scheibe das ist');
check(lade.khLeer === 'leere Stange', 'die leere Stange heißt auch so');
check(/je Seite/.test(lade.lh) && /10/.test(lade.lh),
  `die Langhantel nennt die Scheibe je Seite (${lade.lh})`);
check(lade.wenig.reduce((n, [, k]) => n + k, 0) === 2,
  `9 kg gehen mit zwei Scheiben je Seite, nicht mit drei (${JSON.stringify(lade.wenig)})`);
check(lade.einfach.length === 1 && lade.einfach[0][0] === 2.5 && lade.einfach[0][1] === 1,
  `und 6,5 kg mit genau einer 2,5er je Seite (${JSON.stringify(lade.einfach)})`);
check(lade.unmoeglich === null, 'für ein unmögliches Gewicht gibt es keine Belegung');

// --- 5. Unsinn in der Eingabe -----------------------------------------
// Die Werte kommen aus Textfeldern. Eine 0 als Scheibengewicht wäre der
// schlimmste Fall: unendlich viele Stufen, die alle dasselbe wiegen.
const geputzt = await page.evaluate(async () => {
  const s = await import('./js/scheiben.js');
  const n = s.normSatz({
    stange: { kh: 'zwei', lh: 10 },
    scheiben: [[0, 4], [-1, 4], [2.5, 0], [1.25, 4], [1.25, 8], ['x', 4], null],
  });
  // Die erste Fassung hatte zwei Listen. So ein Stand darf nicht verloren gehen.
  const altBestand = s.normSatz({
    kh: { stange: 1.5, scheiben: [[1.25, 4], [2.5, 2]] },
    lh: { stange: 10, scheiben: [[2.5, 4], [5, 2]] },
  });
  return { n, altBestand, tief: s.normSatz(null) };
});
console.log('     geputzt:', JSON.stringify(geputzt.n));
console.log('     alter Stand:', JSON.stringify(geputzt.altBestand));
check(geputzt.n.stange.kh === null && geputzt.n.stange.lh === 10,
  'Text als Stangengewicht wird zu "nicht eingetragen", die gute Zahl bleibt');
check(geputzt.n.scheiben.length === 1 && geputzt.n.scheiben[0][0] === 1.25,
  'null-, negativ-, doppelt- und Textscheiben fallen raus');
check(geputzt.n.scheiben[0][1] === 8,
  'bei doppelter Größe gilt die größere Stückzahl, nicht die erste');
check(geputzt.altBestand.stange.kh === 1.5 && geputzt.altBestand.stange.lh === 10,
  'ein Stand aus der Fassung mit zwei Listen behält beide Stangen');
check(JSON.stringify(geputzt.altBestand.scheiben) === JSON.stringify([[1.25, 4], [2.5, 4], [5, 2]]),
  `und seine Listen werden zu einem Vorrat zusammengelegt (${JSON.stringify(geputzt.altBestand.scheiben)})`);
check(geputzt.tief.scheiben.length === 0, 'und null zu einem vollständigen leeren Satz');

// --- 6. Ohne Eintrag ändert sich nichts -------------------------------
// Der Vertrag der ganzen Sache. Erst der Stand ohne Scheiben, dann derselbe
// Stand mit – und nur der zweite darf sich verschieben.
const setze = (scheiben) => page.evaluate((sch) => {
  localStorage.removeItem('workout.rounds.v1');
  localStorage.setItem('workout.state.v1', JSON.stringify({
    greeted: true, name: 'T', level: 'anfaenger', shift: 0, log: {}, scheiben: sch,
  }));
}, scheiben);

await setze(null);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(300);
const ohne = await page.evaluate(async () => {
  const { EX_BY_ID } = await import('./js/uebung.js');
  const { workingWeight } = await import('./js/gewichte.js');
  return workingWeight('sitzendes-schulterdruecken') + 0 * EX_BY_ID.size;
});
check(ohne === 6, `ohne Eintrag steht das Schulterdrücken bei 6 kg je Hand (${ohne})`);

await setze(SATZ);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(300);
const mit = await page.evaluate(async () => {
  const { workingWeight, naechstesGewicht, ladeText } = await import('./js/gewichte.js');
  const w = workingWeight('sitzendes-schulterdruecken');
  return { w, hoch: naechstesGewicht('sitzendes-schulterdruecken', 1), text: ladeText('sitzendes-schulterdruecken', w) };
});
console.log('     mit Scheiben:', JSON.stringify(mit));
check(mit.w === 6.5, `mit Eintrag rastet es auf 6,5 kg ein (${mit.w})`);
check(mit.hoch === 9, `und der nächste Schritt ist 9, nicht 8,5 (${mit.hoch})`);
check(/2,5/.test(mit.text), `mit der Ansage, was draufkommt (${mit.text})`);

// Der Rucksack mit Hanteln: auf die Scheiben. Ohne Hanteln ist man unterwegs,
// die Scheiben liegen zu Hause, hinein kommen Bücher oder Flaschen – dort
// bleiben die freien Schritte. Eingetippt wird in beiden Fällen frei.
const ruck = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { naechstesGewicht, workingWeight, ladeText } = await import('./js/gewichte.js');
  const { erreichbar } = await import('./js/scheiben.js');
  const liste = erreichbar('backpack', store.getState().scheiben);
  const out = {
    jetzt: workingWeight('gewichtete-liegestuetze'),
    hoch: naechstesGewicht('gewichtete-liegestuetze', 1),
    hochBw: naechstesGewicht('gewichtete-liegestuetze', 1, 'bw'),
    chin: naechstesGewicht('chin-ups', 1),
    chinBw: naechstesGewicht('chin-ups', 1, 'bw'),
    chinText: ladeText('chin-ups', 1.25),
    nullText: ladeText('chin-ups', 0),
  };
  // Eine Wasserflasche, eingetippt: bleibt stehen, und + rastet erst ein.
  store.setWeight('chin-ups', 1.5);
  out.flasche = workingWeight('chin-ups');
  out.flascheHoch = naechstesGewicht('chin-ups', 1);
  delete store.getState().weights['chin-ups'];
  // Gleich schreiben: Sonst speichert der Store später und überschreibt den
  // Stand, den der nächste Abschnitt hinlegt.
  store.flush();
  out.aufRaster = liste.includes(out.jetzt) && liste.includes(out.hoch);
  return out;
});
console.log('     Rucksack:', JSON.stringify(ruck));
check(ruck.aufRaster && ruck.hoch > ruck.jetzt,
  `gewichtete Liegestütze: Start und nächster Schritt liegen auf den Scheiben (${ruck.jetzt} → ${ruck.hoch})`);
check(ruck.chin === 1.25 && /1× 1,25 kg/.test(ruck.chinText) && ruck.nullText === '',
  `Chin-ups von 0: + geht auf die kleinste Scheibe, nicht auf 1 kg (${ruck.chin}, „${ruck.chinText}")`);
check(ruck.hochBw - ruck.jetzt === 1 && ruck.chinBw === 1,
  `ohne Hanteln weiter freie Schritte – unterwegs liegen keine Scheiben (${ruck.jetzt} → ${ruck.hochBw}, Chin-ups → ${ruck.chinBw})`);
check(ruck.flasche === 1.5 && ruck.flascheHoch === 2.5,
  `eingetippt bleibt frei – eine Flasche mit 1,5 kg steht, + rastet dann ein (${ruck.flasche} → ${ruck.flascheHoch})`);

// Ein Gewicht neben dem Raster – gesetzt, bevor die Scheiben eingetragen
// waren. 12 kg je Hand bei 4× 1,25 / 4× 2,5 / 4× 5: Der Mindestschritt (5 % von
// 12) ließ den Knopf über die 12,5 hinweg auf 15 springen, die nur ein halbes
// Kilo daneben liegen. Erst einrasten, dann weiter.
const daneben = async (scheiben) => {
  await page.evaluate((sch) => {
    localStorage.removeItem('workout.rounds.v1');
    localStorage.setItem('workout.state.v1', JSON.stringify({
      greeted: true, name: 'T', shift: 0, log: {}, scheiben: sch,
      weights: { 'sitzendes-schulterdruecken': 12 },
    }));
  }, scheiben);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  return page.evaluate(async () => {
    const { workingWeight, naechstesGewicht, ruestHint } = await import('./js/gewichte.js');
    const id = 'sitzendes-schulterdruecken';
    return {
      jetzt: workingWeight(id), hoch: naechstesGewicht(id, 1), runter: naechstesGewicht(id, -1),
      zeile: ruestHint(1, 'db', [{ id }], 0).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
    };
  });
};
const neben = await daneben({ stange: { kh: null, sz: null, lh: null },
  scheiben: [[1.25, 4], [2.5, 4], [5, 4]] });
console.log('     neben dem Raster:', JSON.stringify(neben));
check(neben.jetzt === 12 && neben.hoch === 12.5,
  `12 kg neben dem Raster: + rastet erst auf 12,5 ein, statt auf 15 zu springen (${neben.hoch})`);
check(neben.runter === 10, `− geht auf den nächsten erreichbaren Wert darunter (${neben.runter})`);
// Bis jemand drückt, sagt die Rüstzeile, dass es so nicht aufgeht. Vorher stand
// dort nur „Aufbauen: Kurzhanteln auf 12 kg" – ohne Scheiben und ohne Grund.
check(neben.zeile.includes('12 kg lässt sich so nicht stecken – nächstes: 12,5 kg'),
  `die Rüstzeile sagt, dass 12 kg nicht aufgehen, und was geht (${neben.zeile})`);
// Und wo es für beide Kurzhanteln gar kein Raster gibt (zwei Stück je Größe,
// keine zwei Stapel gleich schwer), rechnet der Knopf frei weiter, statt
// stehen zu bleiben.
const frei = await daneben(ohneRaster);
console.log('     ohne Raster für beide Kurzhanteln:', JSON.stringify(frei));
check(frei.hoch === 14 && frei.runter === 10,
  `ohne Raster für beide Kurzhanteln: freie Schritte 12 → ${frei.hoch} / ${frei.runter}`);
check(!/nicht stecken/.test(frei.zeile),
  `ohne Raster gibt es nichts, wogegen 12 kg danebenliegen könnten – kein Hinweis (${frei.zeile})`);
// Der Satz mit je zwei von acht Größen hat seit v305 eins: 12 kg liegen
// zwischen 10 und 14, und die Zeile sagt es.
const zweiJe = await daneben(echterSatz);
check(zweiJe.hoch === 14 && zweiJe.runter === 10 && zweiJe.zeile.includes('12 kg lässt sich so nicht stecken – nächstes: 10 kg'),
  `je zwei Scheiben von acht Größen: + und − gehen auf 14 und 10, die Zeile nennt das Nächste (${zweiJe.zeile})`);

// Tobis Fall an der Übung selbst (v305): Kurzhantel-Bodenpresse 11,5 kg je
// Hand, „Wieso kann ich hier kein plus machen?" – das + stand gesperrt.
const tobisPlus = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { workingWeight, naechstesGewicht, ruestHint, aufwaermsaetze } = await import('./js/gewichte.js');
  const { EX_BY_ID } = await import('./js/uebung.js');
  const id = 'kurzhantel-bodenpresse';
  const davor = { scheiben: store.getState().scheiben, kg: store.weightOf(id) };
  store.setSetting('scheiben', { stange: {}, scheiben: [[1.25, 4], [2, 4], [2.5, 4], [5, 2], [10, 2]] });
  store.setWeight(id, 11.5);
  const zeile = () => ruestHint(1, 'db', [{ id }], 0).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const out = { jetzt: workingWeight(id), hoch: naechstesGewicht(id, 1), vorher: zeile() };
  store.setWeight(id, out.hoch);
  out.zeile = zeile();
  out.weiter = naechstesGewicht(id, 1);
  out.zurueck = naechstesGewicht(id, -1);
  const ex = EX_BY_ID.get(id);
  out.warm = aufwaermsaetze(ex, out.hoch, ex.db.reps).map((x) => x.kg);
  // Der Stand von vorher – die Abschnitte danach rechnen damit weiter.
  store.setSetting('scheiben', davor.scheiben);
  if (davor.kg === null) delete store.getState().weights[id]; else store.setWeight(id, davor.kg);
  return out;
});
console.log('     Tobis Plus:', JSON.stringify(tobisPlus));
check(tobisPlus.jetzt === 11.5 && tobisPlus.hoch === 12.5,
  `Bodenpresse bei 11,5 kg je Hand: + führt auf ${tobisPlus.hoch} kg, statt gesperrt zu sein`);
check(tobisPlus.zeile.includes('Kurzhanteln auf 12,5 kg je Hand (beide Hanteln: eine Seite 1× 5 + 1× 1,25 kg, andere Seite 2× 2,5 + 1× 1,25 kg)'),
  `und die Rüstzeile sagt, wie: ${tobisPlus.zeile}`);
check(/je Seite 1× 2,5 \+ 1× 2 \+ 1× 1,25 kg \(beide Hanteln\)/.test(tobisPlus.vorher),
  'bei 11,5 kg stand und steht der gleiche Aufbau auf allen vier Seiten');
check(tobisPlus.weiter === 14 && tobisPlus.zurueck === 11.5,
  `von dort weiter auf ${tobisPlus.weiter}, zurück auf ${tobisPlus.zurueck}`);
check(tobisPlus.warm.every((kg) => [0, 2.5, 4, 5, 6.5, 7.5, 9, 11.5].includes(kg)),
  `die Aufwärmsätze bleiben beim einfachen Aufbau (${tobisPlus.warm.join(', ')} kg)`);
await setze(SATZ);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(300);

// --- 7. Die Bedienung -------------------------------------------------
await page.locator('.tab[data-tab="settings"]').click();
await page.waitForTimeout(400);
const text = (await page.locator('#view').textContent()).replace(/\s+/g, ' ');
check(/Was bei dir rumliegt/.test(text), 'die Eingabe steht unter Mehr');
check(/Beide Kurzhanteln, je Hand:.*6,5/.test(text),
  'und zeigt die erreichbaren Gewichte – der Beleg, dass richtig eingetragen wurde');

// Ohne eingetragenes Leergewicht ist die Zahl das Scheibengewicht – und das ist
// der Normalfall, nicht ein Versäumnis.
//
//     „Wenn bei ner Übung aber 4kg steht mein ich damit 4kg Scheibengewicht
//      gesamt. Da will ich nicht jedesmal die Stange mit zurechnen und so."
//
// Hier stand zweimal etwas anderes: erst eine Mahnung („trag ihr Leergewicht
// ein, sonst sind alle Zahlen um genau diesen Betrag zu klein"), dann kurz eine
// Schätzung, die die Stange stillschweigend aufschlug. Beides ging von derselben
// falschen Annahme aus – dass die Zahl an einer Übung das Gesamtgewicht meint.
// Geprüft wird deshalb ausdrücklich, dass nichts dazukommt und nichts gemahnt
// wird.
await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem('workout.state.v1') || '{}');
  st.scheiben = { stange: { kh: null, lh: null }, scheiben: [[1.25, 8], [2.5, 4]] };
  localStorage.setItem('workout.state.v1', JSON.stringify(st));
});
await page.reload({ waitUntil: 'networkidle' });
await page.locator('.tab[data-tab="settings"]').click();
await page.waitForTimeout(400);
const ohneStangeText = (await page.locator('#view').textContent()).replace(/\s+/g, ' ');
console.log('     ohne Leergewicht:', (ohneStangeText.match(/Beide Kurzhanteln[^–]*/) || [''])[0].trim());
check(/Beide Kurzhanteln, je Hand: 0 /.test(ohneStangeText),
  'die Liste beginnt bei 0 – ohne Scheiben liegen null Kilo Scheiben drauf');
check(/Scheibengewicht, die Stange zählt nicht mit/.test(ohneStangeText),
  'und die Zeile sagt, welche der beiden Rechnungen gilt');
check(!/plus Stange|zu klein|geschätzt/.test(ohneStangeText),
  'gemahnt und geschätzt wird nichts – leer lassen ist die Vorgabe, kein Versäumnis');
check(/Leer lassen \(–\) ist der Normalfall: Die Stange zählt nicht mit/.test(ohneStangeText),
  'das steht auch bei den Eingabefeldern selbst');

// Wer Gesamtgewichte will, trägt ein Leergewicht ein. Dann zählt es überall mit,
// und die Zeile sagt das dazu – sonst finge die Liste plötzlich woanders an.
const mitStange = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { erreichbar, normSatz } = await import('./js/scheiben.js');
  store.setSetting('scheiben', { stange: { kh: 2, lh: 20 }, scheiben: [[1.25, 8], [2.5, 4]] });
  return erreichbar('dumbbells', normSatz(store.getState().scheiben)).slice(0, 3);
});
await page.reload({ waitUntil: 'networkidle' });
await page.locator('.tab[data-tab="settings"]').click();
await page.waitForTimeout(400);
const mitStangeText = (await page.locator('#view').textContent()).replace(/\s+/g, ' ');
console.log('     mit Leergewicht:', JSON.stringify(mitStange));
check(mitStange[0] === 2,
  `ein eingetragenes Leergewicht zählt mit (${mitStange.join(' · ')})`);
check(/mit dem Leergewicht der Kurzhantelstange/.test(mitStangeText),
  'und die Zeile nennt die andere Rechnung beim Namen');

// Eine eingetragene 0 ist dasselbe wie ein leeres Feld, nur ausdrücklich: „In
// der App soll 5 kg z. B. 2×2,5 Scheiben bedeuten." Dieselbe Liste, dieselbe
// Ansage – da war noch nie etwas zu mahnen.
await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem('workout.state.v1') || '{}');
  st.scheiben = { stange: { kh: 0, lh: 0 }, scheiben: [[1.25, 8], [2.5, 4]] };
  localStorage.setItem('workout.state.v1', JSON.stringify(st));
});
await page.reload({ waitUntil: 'networkidle' });
await page.locator('.tab[data-tab="settings"]').click();
await page.waitForTimeout(400);
const nullText = (await page.locator('#view').textContent()).replace(/\s+/g, ' ');
check(!/plus Stange/.test(nullText),
  'eine eingetragene 0 wird nicht angemahnt – das ist eine Entscheidung, kein Versäumnis');
// Und die SZ-Stange steht nur da, wenn es sie gibt: Ohne Eintrag ist sie kein
// Versäumnis, sondern schlicht nicht vorhanden. Sonst stünde bei jedem, der
// keine hat, eine Mahnung, ein Leergewicht für nichts einzutragen.
check(!/SZ-Stange:/.test(nullText),
  'ohne eingetragene SZ-Stange steht sie auch nicht in der Vorschau');
await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem('workout.state.v1') || '{}');
  st.scheiben = { stange: { kh: 0, sz: 7, lh: 0 }, scheiben: [[1.25, 8], [2.5, 4]] };
  localStorage.setItem('workout.state.v1', JSON.stringify(st));
});
await page.reload({ waitUntil: 'networkidle' });
await page.locator('.tab[data-tab="settings"]').click();
await page.waitForTimeout(400);
const szText = (await page.locator('#view').textContent()).replace(/\s+/g, ' ');
check(/SZ-Stange:/.test(szText), 'eingetragen steht sie mit ihren eigenen Zahlen da');
check(/SZ-Stange: 7/.test(szText),
  `und beginnt bei ihrem Leergewicht, nicht bei dem der Langhantel (${
    (/SZ-Stange: [^k]{0,30}/.exec(szText) || [''])[0].trim()})`);
check(/Scheibengewicht, die Stange zählt nicht mit/.test(nullText),
  'stattdessen steht da, was die Zahl dann bedeutet');

// Und sie überlebt das Bearbeiten. roherSatz() zählte kh und lh von Hand auf –
// aus der Zeit, als es nur zwei Stangen gab. scheibenAendern() schreibt genau
// dieses Objekt zurück; was dort fehlte, war nach dem nächsten Tipp auf
// irgendeine Zeile weg. Ein eingetragenes SZ-Leergewicht hielt damit bis zur
// nächsten Berührung der Karte, und das Eingabefeld dafür war von Anfang an leer.
const szFeld = await page.evaluate(() => {
  const feld = document.querySelector('[data-act="scheiben-stange"][data-satz="sz"]');
  return feld ? feld.value : null;
});
check(szFeld === '7', `das Eingabefeld zeigt das gespeicherte SZ-Leergewicht (${szFeld})`);

const nachBearbeiten = await page.evaluate(async () => {
  // Irgendetwas anderes auf der Karte anfassen – die Scheibenzahl der ersten Zeile.
  const feld = document.querySelector('[data-act="scheiben-n"]');
  feld.value = String(Number(feld.value) + 2);
  feld.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((ok) => setTimeout(ok, 300));
  const store = await import('./js/store.js');
  const { normSatz } = await import('./js/scheiben.js');
  return normSatz(store.getState().scheiben).stange;
});
console.log('     nach dem Bearbeiten einer Scheibenzeile:', JSON.stringify(nachBearbeiten));
check(nachBearbeiten.sz === 7,
  `und eine Änderung an einer Scheibenzeile löscht es nicht (${JSON.stringify(nachBearbeiten)})`);

// Und die Rechnung dahinter: 5 kg sind dann genau zwei 2,5er.
const reinScheiben = await page.evaluate(async () => {
  const m = await import('./js/scheiben.js');
  const satz = { stange: { kh: 0, lh: 0 }, scheiben: [[1.25, 4], [2.5, 4]] };
  return {
    liste: m.erreichbar('dumbbells', satz),
    fuenf: m.belegung(5, 'dumbbells', satz),
    text: m.belegungText(0, 'dumbbells', satz),
  };
});
console.log('     ohne Stangengewicht:', JSON.stringify(reinScheiben));
check(JSON.stringify(reinScheiben.liste) === JSON.stringify([0, 2.5, 5, 7.5]),
  `je Hand 0 / 2,5 / 5 / 7,5 – der Sockel ist schlicht null (${JSON.stringify(reinScheiben.liste)})`);
check(reinScheiben.fuenf.length === 1 && reinScheiben.fuenf[0][0] === 2.5
  && reinScheiben.fuenf[0][1] === 1,
  `5 kg heißen dann zwei 2,5er – eine je Seite (${JSON.stringify(reinScheiben.fuenf)})`);
check(reinScheiben.text === 'ohne Scheiben',
  `und 0 kg heißt „ohne Scheiben", nicht „leere Stange" (${reinScheiben.text})`);
check(/Eine Kurzhantel:/.test(text) && /Langhantel:/.test(text),
  'für alle drei Ladearten, weil derselbe Vorrat je nach Gerät anders weit reicht');

// Eine Größe hinzufügen und wieder wegnehmen, ohne dass etwas verrutscht.
const vorher = await page.locator('[data-act="scheiben-weg"]').count();
await page.locator('[data-act="scheiben-plus"]').click();
await page.waitForTimeout(300);
const dazu = await page.locator('[data-act="scheiben-weg"]').count();
check(dazu === vorher + 1, `"Scheibengröße hinzufügen" legt eine Zeile an (${vorher} → ${dazu})`);
await page.locator('[data-act="scheiben-weg"]').first().click();
await page.waitForTimeout(300);
check(await page.locator('[data-act="scheiben-weg"]').count() === dazu - 1,
  'und das ✕ nimmt sie wieder weg');

// --- 7b. Nach dem Eintippen zeigen Zeile und Vorschau den neuen Stand ------
// Gefunden auf dem Weg durch die App: „Scheibengröße hinzufügen" legt 0,5 kg
// × 4 an. 10 × 2 eingetippt, stand daneben weiter „+1 kg je Paar · 2 Paare",
// und „Damit einstellbar" zeigte je Hand 0 · 1 · 2,5 · 3,5 – Gewichte aus
// Scheiben, die es nicht gibt. Gespeichert war richtig, gezeichnet nicht.
await page.evaluate(() => localStorage.setItem('workout.state.v1', JSON.stringify({
  greeted: true, name: 'T', level: 'geuebt', shift: 0, log: {}, supersatz: true,
  scheiben: { stange: { kh: null, sz: null, lh: null }, scheiben: [[1.25, 4], [2.5, 4], [5, 4]] },
})));
await page.reload({ waitUntil: 'networkidle' });
await page.locator('.tab[data-tab="settings"]').click();
await page.waitForTimeout(400);
await page.locator('[data-act="scheiben-plus"]').click();
await page.waitForTimeout(300);
const neueZeile = await page.locator('[data-act="scheiben-kg"]').count() - 1;
await page.locator(`[data-act="scheiben-kg"][data-i="${neueZeile}"]`).click();
await page.keyboard.press('Control+A');
await page.keyboard.type('10');
await page.keyboard.press('Tab');
const fokusDanach = await page.evaluate(() => {
  const a = document.activeElement;
  return a ? `${a.dataset.act}/${a.dataset.i}` : '';
});
await page.keyboard.press('Control+A');
await page.keyboard.type('2');
await page.keyboard.press('Tab');
await page.waitForTimeout(200);
const nachTippen = await page.evaluate((i) => {
  const zeile = document.querySelector(`[data-act="scheiben-kg"][data-i="${i}"]`).closest('.scheiben-zeile');
  const t = (sel) => (document.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ');
  return {
    zeile: zeile.textContent.replace(/\s+/g, ' ').trim(),
    einstellbar: t('.scheiben-einstellbar'),
    paare: !!document.querySelector('.super-vorschau'),
    gespeichert: JSON.parse(localStorage.getItem('workout.state.v1') || '{}').scheiben,
  };
}, neueZeile);
console.log('     nach dem Eintippen:', JSON.stringify({ ...nachTippen, einstellbar: nachTippen.einstellbar.slice(0, 120) }));
check(fokusDanach === `scheiben-n/${neueZeile}`,
  `nach Tab steht der Cursor im Stückzahl-Feld derselben Zeile – nachgezogen wird ohne den Fokus zu nehmen (${fokusDanach})`);
check(/\+20 kg je Paar/.test(nachTippen.zeile) && !/\+1 kg/.test(nachTippen.zeile),
  `neben der Zeile steht, was 10 kg × 2 bringen (${nachTippen.zeile})`);
check(/Beide Kurzhanteln, je Hand: 0 · 2,5 · 5 · 7,5/.test(nachTippen.einstellbar) && !/ · 1 · /.test(nachTippen.einstellbar),
  'und „Damit einstellbar" rechnet mit dem, was eingetippt ist – keine 0,5er mehr');
check(nachTippen.paare, 'die Supersatz-Vorschau darüber steht weiter da');

// --- 8. Der Satz als Link ----------------------------------------------
// „Kannst ja bei mir eintragen" geht nicht – die Daten liegen im Browser des
// anderen. Ein Link geht: einmal tippen statt zwanzig Felder.
const code = await page.evaluate((satz) => {
  const bytes = new TextEncoder().encode(JSON.stringify(satz));
  let roh = ''; bytes.forEach((b) => { roh += String.fromCharCode(b); });
  return btoa(roh).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}, { stange: { kh: 2, lh: 10 }, scheiben: [[1.25, 8], [2.5, 4]] });

// Erst ablehnen: Ein Link darf nichts umstellen, was man nicht will.
await page.evaluate(() => localStorage.setItem('workout.state.v1', JSON.stringify({
  greeted: true, name: 'T', level: 'geuebt', shift: 0, log: {},
})));
// Erst mit vollem Laden – so kommt der Link von außen an.
page.once('dialog', (d) => d.dismiss());
await page.goto(`${URL}#eisen=${code}`, { waitUntil: 'networkidle' });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const abgelehnt = await page.evaluate(() => JSON.parse(
  localStorage.getItem('workout.state.v1') || '{}').scheiben);
check(!abgelehnt, 'abgelehnt bleibt der Satz leer – ein Link stellt nichts ungefragt um');
check(!/eisen=/.test(page.url()), 'und der Anker ist aus der Adresse raus, egal wie man antwortet');

// Dann annehmen – und diesmal auf eine schon offene App, also ohne Neuladen.
// Genau der Fall fiel beim Bauen durch: Ein Sprung im selben Dokument lädt die
// Seite nicht neu, und ohne einen Horcher auf hashchange passierte gar nichts.
page.once('dialog', (d) => d.accept());
await page.evaluate((c) => { location.hash = `eisen=${c}`; }, code);
await page.waitForTimeout(600);
const angenommen = await page.evaluate(() => JSON.parse(
  localStorage.getItem('workout.state.v1') || '{}').scheiben);
console.log('     aus dem Link:', JSON.stringify(angenommen));
check(!!angenommen && angenommen.scheiben.length === 2,
  'angenommen stehen die Scheiben drin');
check(angenommen && angenommen.stange.kh === 2 && angenommen.stange.lh === 10,
  'samt der beiden Leergewichte');

// Unsinn im Anker darf die App nicht umwerfen.
page.once('dialog', (d) => d.accept());
await page.goto(`${URL}#eisen=nicht-base64-und-kein-json`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
check(errs.length === 0, 'ein kaputter Link wirft die App nicht um');

// --- Der Zusatz hinter „kg" folgt der Einstellung -----------------------
// „kg · Stange gesamt" an der Übung, „Scheibengewicht" unter Mehr: zwei Stellen,
// die sich über dieselbe Zahl widersprachen. Jetzt sagt die Übung, was gilt.
const notizen = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { gewichtNotiz } = await import('./js/gewichte.js');
  store.setSetting('scheiben', { stange: { kh: null, sz: null, lh: null }, scheiben: [[2.5, 4]] });
  const ohne = gewichtNotiz('floor-press');
  store.setSetting('scheiben', { stange: { kh: null, sz: null, lh: 20 }, scheiben: [[2.5, 4]] });
  return { ohne, mit: gewichtNotiz('floor-press'), sz: gewichtNotiz('sz-curls'), hand: gewichtNotiz('sitzendes-seitheben') };
});
check(notizen.ohne === 'Scheiben gesamt', `ohne Leergewicht: „kg · ${notizen.ohne}"`);
check(notizen.mit === 'mit Stange' && notizen.sz === 'Scheiben gesamt',
  `mit Langhantel-Leergewicht: „${notizen.mit}", die SZ-Stange ohne eigenes bleibt bei „${notizen.sz}"`);
check(notizen.hand === 'je Hand', 'andere Zusätze bleiben, wie sie sind');

// --- 9. Die Scheibe auf der Brust: welche aufeinanderkommen (v277) --------
// „Ich hab keine 3,25 kg Scheibe" – Gewichtete Crunches mit 3,25 kg „auf der
// Brust". Auf der Brust zählt jede Scheibe einzeln, 3,25 kg sind 2 + 1,25
// aufeinander; in der Übersicht stand aber nur die Zahl. Jetzt steht unter dem
// Gewicht, welche Scheiben es sind – in der Übersicht und in der
// Fokusansicht. Eine einzelne Scheibe braucht keine Zeile, ohne Hanteln gibt
// es keine Scheibe, und im Supersatz gilt dieselbe Belegung wie in der
// Rüstzeile.
{
  const VORRAT = { stange: { kh: null, sz: null, lh: null }, scheiben: [[1.25, 4], [2, 2], [2.5, 4], [5, 2], [10, 2]] };
  const rechnung = await page.evaluate(async (vorrat) => {
    const store = await import('./js/store.js');
    // Ohne stapel() (bis v276) kommt hier überall „nichts" an – rot, aber die
    // Prüfungen an der Oberfläche darunter laufen trotzdem.
    const stapel = (await import('./js/gewichte.js')).stapel || (() => undefined);
    store.setSetting('scheiben', vorrat);
    const r = {
      brust: stapel('gewichtete-crunches', 3.25), eine: stapel('gewichtete-crunches', 2.5),
      drei: stapel('gewichtete-crunches', 5.75), huefte: stapel('beckenheben', 4.5),
      stange: stapel('floor-press', 3.25),
    };
    store.setSetting('scheiben', { stange: { kh: null, sz: null, lh: null }, scheiben: [] });
    r.ohneVorrat = stapel('gewichtete-crunches', 3.25);
    return r;
  }, VORRAT);
  const als = (x) => (x ? `${x.anzahl} Scheiben aufeinander: ${x.scheiben}` : 'nichts');
  check(als(rechnung.brust) === 'Zwei Scheiben aufeinander: 2 + 1,25 kg', `3,25 kg auf der Brust: „${als(rechnung.brust)}"`);
  check(rechnung.eine === null, '2,5 kg sind eine Scheibe – keine Zeile');
  check(als(rechnung.drei) === 'Drei Scheiben aufeinander: 2,5 + 2 + 1,25 kg', `5,75 kg: „${als(rechnung.drei)}"`);
  check(als(rechnung.huefte) === 'Zwei Scheiben aufeinander: 2,5 + 2 kg', `auf der Hüfte (Beckenheben) genauso: „${als(rechnung.huefte)}"`);
  check(rechnung.stange === null && rechnung.ohneVorrat === null,
    'nicht an der Stange (dort sagt es die Rüstzeile) und nicht ohne eingetragenen Vorrat');

  const ansehen = async (stand, zeigen) => {
    const c = await browser.newContext({ viewport: { width: 414, height: 896 } });
    await c.route('**/rest/v1/**', (r) => r.fulfill({ status: 204, body: '' }));
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
    await p.goto(URL, { waitUntil: 'networkidle' });
    await p.evaluate((s) => localStorage.setItem('workout.state.v1', JSON.stringify(s)),
      { greeted: true, name: 'T', level: 'geuebt', shift: 0, log: {}, ...stand });
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForTimeout(300);
    const n = zeigen || await p.evaluate(async (mode) => {
      const P = await import('./js/plan.js');
      const { PLAN } = await import('./js/data.js');
      const w = PLAN.find((x) => P.workoutByNo(x.n, mode).ex.some((e) => e.id === 'gewichtete-crunches'));
      return w ? w.n : null;
    }, stand.mode);
    for (let i = 0; i < 100; i++) {
      if (await p.locator(`#view .hero-eyebrow[data-n="${n}"]`).count()) break;
      await p.locator('[data-act="nav-workout"][data-delta="1"]').first().click();
      await p.waitForTimeout(60);
    }
    await p.locator('[data-act="show-list"]').first().click();
    await p.waitForTimeout(300);
    const karte = p.locator('article.ex', { has: p.locator('.ex-name', { hasText: 'Crunches' }) });
    const liste = await karte.count() ? ((await karte.first().locator('.stapel').count())
      ? (await karte.first().locator('.stapel').textContent()).trim() : '') : '(keine Karte)';
    await p.locator('[data-act="start-session"]').first().click();
    await p.waitForTimeout(400);
    const i = await p.evaluate(() => [...document.querySelectorAll('.prog-ex')]
      .findIndex((b) => /Crunches/.test(b.getAttribute('aria-label'))));
    await p.locator(`[data-act="focus-goto"][data-i="${i}"]`).click();
    await p.waitForTimeout(300);
    const fokus = await p.evaluate(() => ({
      name: (document.querySelector('.focus-name') || {}).textContent,
      stapel: (document.querySelector('.focus-weight + .stapel') || { textContent: '' }).textContent.trim(),
      ruest: (document.querySelector('.ruest') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim(),
    }));
    await c.close();
    return { n, liste, fokus };
  };

  const tobi = await ansehen({ focus: 'cut', mode: 'db', weights: { 'gewichtete-crunches': 3.25 }, scheiben: VORRAT });
  console.log(`     Einheit ${tobi.n} – Übersicht: „${tobi.liste}" · Fokus: „${tobi.fokus.stapel}" · ${tobi.fokus.ruest}`);
  check(tobi.liste === 'Zwei Scheiben aufeinander: 2 + 1,25 kg',
    `Tobis Fall in der Übersicht: unter „3,25 kg · auf der Brust" steht „${tobi.liste}"`);
  check(/Crunches/.test(tobi.fokus.name) && tobi.fokus.stapel === 'Zwei Scheiben aufeinander: 2 + 1,25 kg',
    `und in der Fokusansicht direkt unter dem Gewicht („${tobi.fokus.stapel}")`);
  check(/\(1× 2 \+ 1× 1,25 kg\)/.test(tobi.fokus.ruest), 'dieselben Scheiben wie in der Rüstzeile darüber');

  const eine = await ansehen({ focus: 'cut', mode: 'db', weights: { 'gewichtete-crunches': 2.5 }, scheiben: VORRAT });
  check(eine.liste === '' && eine.fokus.stapel === '', 'mit 2,5 kg – einer Scheibe – keine Zeile, weder in der Übersicht noch im Fokus');

  // Im Supersatz: Floor Press 40 kg ↔ Crunches 5 kg (Aufbau, Einheit 3). Die 5er
  // hängen an der Stange, auf die Brust kommen zwei 2,5er – für sich allein
  // wäre es eine 5er und keine Zeile.
  const paar = await ansehen({
    focus: 'standard', mode: 'db', supersatz: true, weights: { 'floor-press': 40, 'gewichtete-crunches': 5 },
    scheiben: { stange: { kh: null, sz: null, lh: null }, scheiben: [[1.25, 4], [2.5, 4], [5, 4], [10, 2]] },
  }, 3);
  console.log(`     Supersatz – Übersicht: „${paar.liste}" · Fokus: „${paar.fokus.stapel}" · ${paar.fokus.ruest}`);
  check(paar.liste === 'Zwei Scheiben aufeinander: 2,5 + 2,5 kg' && paar.fokus.stapel === paar.liste
    && /\(2× 2,5 kg\)/.test(paar.fokus.ruest),
    'im Supersatz die gemeinsame Belegung: zwei 2,5er, in Übersicht, Fokus und Rüstzeile gleich');

  const ohne = await ansehen({ focus: 'cut', mode: 'bw', weights: { 'gewichtete-crunches': 3.25 }, scheiben: VORRAT });
  check(ohne.liste === '' && ohne.fokus.stapel === '', 'ohne Hanteln keine Scheibe und keine Zeile');
}

// --- 10. Reverse Fly und Seitheben: je Hand eine Scheibe (v308, v309) -----
//
//     „Hier hab ich immer nur eine hantelscheibe in der Hand. Ist das schlimm?
//      Dann könnte ich ja theoretisch auch 1,25 kg machen" (Tobi, 1.1.2027)
//
//     „Seitheben mach ich auch mit Scheiben, stell das auch ein" (v309)
//
// Das − sprang von 2,5 auf 0: Als Hantelpaar sind 2,5 kg schon das Kleinste.
{
  const lose = await page.evaluate(async () => {
    const store = await import('./js/store.js');
    const G = await import('./js/gewichte.js');
    const U = await import('./js/supersatz.js');
    const id = 'reverse-fly';
    const davor = { scheiben: store.getState().scheiben, gewichte: { ...store.getState().weights } };
    const text = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    store.setSetting('scheiben', { stange: {}, scheiben: [[1.25, 4], [2, 4], [2.5, 4], [5, 2], [10, 2]] });
    const lauf = (was, von, richtung, mal) => {
      store.setWeight(was, von);
      const w = [von];
      for (let k = 0; k < mal; k++) { const kg = G.naechstesGewicht(was, richtung); store.setWeight(was, kg); w.push(kg); }
      return w;
    };
    const out = { hoch: lauf(id, 0, 1, 6), runter: lauf(id, 5, -1, 5), seitheben: lauf('sitzendes-seitheben', 0, 1, 6),
      druecken: lauf('sitzendes-schulterdruecken', 0, 1, 2) };
    const zeile = (kg) => { store.setWeight(id, kg); return text(G.ruestHint(1, 'db', [{ id }], 0)); };
    out.zeilen = [1.25, 2, 2.5, 4].map(zeile);
    store.setWeight('sitzendes-seitheben', 2);
    out.seitZeile = text(G.ruestHint(1, 'db', [{ id: 'sitzendes-seitheben' }], 0));
    // Die Hanteln bleiben, wie sie sind: Die nächste Übung baut von der davor um.
    store.setWeight(id, 2.5);
    store.setWeight('kurzhantel-bodenpresse', 11.5);
    store.setWeight('sitzendes-seitheben', 6.5);
    out.danach = text(G.ruestHint(1, 'db', [{ id: 'kurzhantel-bodenpresse' }, { id }, { id: 'sitzendes-seitheben' }], 2));
    // Im Wechsel mit einer Hantel geht es jetzt – solange die Scheiben reichen.
    const mit = (kg, goblet) => {
      store.setWeight(id, kg);
      store.setWeight('goblet-squat', goblet);
      return U.passtZusammen({ id }, { id: 'goblet-squat' }, 'db');
    };
    out.wechsel = [mit(2.5, 21.5), mit(4, 21.5)];
    store.setSetting('scheiben', { stange: {}, scheiben: [[2.5, 2], [10, 2]] });
    out.knapp = [mit(2.5, 20), mit(2.5, 25)];
    // Von einer Größe nur eine Scheibe: je Hand geht das nicht.
    store.setSetting('scheiben', { stange: {}, scheiben: [[1.25, 1], [2, 2], [2.5, 4]] });
    out.einzeln = lauf(id, 0, 1, 2);
    // Ohne eingetragene Scheiben rät die App weiter nichts.
    store.setSetting('scheiben', null);
    out.ohne = lauf(id, 5, -1, 1);
    out.ohneZeile = zeile(5);
    store.setSetting('scheiben', davor.scheiben);
    store.getState().weights = davor.gewichte;
    return out;
  });
  console.log('     Scheibe je Hand:', JSON.stringify(lose));
  check(JSON.stringify(lose.hoch) === '[0,1.25,2,2.5,4,5,6.5]' && JSON.stringify(lose.runter) === '[5,4,2.5,2,1.25,0]',
    `Reverse Fly: + und − gehen über 1,25, 2 und 2,5 kg (${lose.hoch.join(' → ')})`);
  check(JSON.stringify(lose.seitheben) === JSON.stringify(lose.hoch) && lose.seitZeile === '✓ Je Hand eine Scheibe zu 2 kg – keine Hantel nötig',
    `Seitheben im Sitzen genauso (${lose.seitheben.join(' → ')}, „${lose.seitZeile}")`);
  check(lose.druecken[1] === 2.5, `am Schulterdrücken ändert sich nichts (${lose.druecken.join(' → ')})`);
  check(lose.zeilen.slice(0, 3).every((z, k) => z === `✓ Je Hand eine Scheibe zu ${['1,25', '2', '2,5'][k]} kg – keine Hantel nötig`)
    && /^Aufbauen: Kurzhanteln auf 4 kg je Hand/.test(lose.zeilen[3]),
    `die Rüstzeile sagt, womit: „${lose.zeilen[2]}", bei 4 kg wieder die Hanteln`);
  check(/^Umbauen: Kurzhanteln von 11,5 auf 6,5 kg/.test(lose.danach),
    `danach stehen die Hanteln noch wie vorher (${lose.danach})`);
  check(lose.wechsel[0] === true && lose.wechsel[1] === false,
    'mit Scheiben in der Hand geht sie im Wechsel mit dem Goblet Squat, mit Hanteln nicht');
  check(lose.knapp[0] === true && lose.knapp[1] === false,
    'aber nur, wenn die Scheiben dann nicht an der anderen Hantel stecken');
  check(JSON.stringify(lose.einzeln) === '[0,2,2.5]', `eine Größe zählt nur, wenn zwei daliegen (${lose.einzeln.join(' → ')})`);
  check(lose.ohne[1] === 4 && /^Aufbauen: Kurzhanteln auf 5 kg je Hand$/.test(lose.ohneZeile),
    `ohne eingetragene Scheiben alles wie bisher (${lose.ohne.join(' → ')}, „${lose.ohneZeile}")`);
}

check(errs.length === 0, `keine Fehler${errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''}`);
console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);
await browser.close();
