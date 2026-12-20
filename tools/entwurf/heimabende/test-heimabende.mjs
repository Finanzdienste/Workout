/*
 * Büro + Zuhause: so wenige Abende zu Hause wie möglich – und nichts dafür
 * hergegeben (v296).
 *
 *     „Kann man nicht den ganzen Plan generell so umstellen dass möglichst
 *      viele Übungen im Büro machen Kann und die Übungen die nicht im Büro
 *      gehen möglichst aufs Wochenende schieben?"
 *
 * Bis v295 stand in jedem der vier Pläne an jedem Werktag wenigstens eine
 * Übung, die zu Hause bleibt (Klimmzugstange, Last, glatter Boden): drei
 * Heim-Abende in jeder Woche. Der erste Vorschlag dagegen – Beine und Rücken
 * ganz aufs Wochenende – hätte jede dieser Gruppen auf einen Termin die Woche
 * gedrückt und das Gesäß an zwei Tage hintereinander gelegt:
 *
 *     „Du vergisst irgendwie immer, dass wir mehrere Ziele haben nach denen
 *      wir optimieren. […] Über allem steht möglichst großer Muskelaufbau."
 *
 * Deshalb zwei Kriterien in der Rangfolge der Tagesaufteilung
 * (tools/build-plan.py, split_exakt()), **hinter** allem, was den Muskelaufbau
 * trägt: `heimabende` und `heimuebungen`. Neu verteilt sind nur die Tage
 * (WK_NUR_TAGE=1); welche Übung in welcher Woche wie oft vorkommt, ist
 * dasselbe.
 *
 * Geprüft wird:
 *
 *   A  Eine Stelle für „bleibt zu Hause": `zuhause` in exercise-meta.json und
 *      die Klimmzugstange – der Generator (zu_hause()) und die App
 *      (bueroVorgabeGrund()) sagen für jede Übung dasselbe.
 *   B  Die beiden Kriterien stehen in jeder Rangfolge hinter gleich, selten,
 *      luecke (und ausreisser), vor laengste, ruest und count.
 *   C  Die ausgelieferten Pläne: Heim-Abende je Woche gegen einen
 *      festgehaltenen Stand (tests/heimabende-stand.json) – mehr schlägt an.
 *   D  Nichts dafür hergegeben, gemessen gegen den Plan davor
 *      (tools/plan-vorher/): dieselben Übungen und Sätze in jeder Woche, je
 *      Gruppe in jeder Woche mindestens so viele Termine, kein größerer
 *      Abstand, kein stärkerer Tag, 48 Stunden – mit Hanteln, ohne, und in
 *      der Mischung, in der „Büro + Zuhause" wirklich trainiert wird.
 *   E  In der App: Mit „Büro + Zuhause" bleibt an einem Freitag des
 *      Aufbau-Plans nichts für zu Hause übrig, und teilung() zählt dieselben
 *      Heim-Abende wie der Generator.
 *   F  Der Generator selbst (nur wo scipy installiert ist): Ein zweiter Lauf
 *      lässt die Tage, wie sie sind, und ohne die Kriterien (WK_HEIM=0)
 *      werden es mehr Heim-Abende.
 */
import { chromium } from 'playwright';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, URL } from './umgebung.mjs';

let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };
const lies = (datei) => JSON.parse(readFileSync(path.join(ROOT, datei), 'utf8'));

const META = lies('tools/exercise-meta.json');
const DATEI = { standard: 'plan.json', bbp: 'plan-bbp.json', cut: 'plan-cut.json', oberkoerper: 'plan-oberkoerper.json' };
// Der Plan, der bis v295 ausgeliefert war – der Stand, gegen den „nichts
// hergegeben" gemessen wird. Er liegt in der Kette unter tools/plan-vorher/.
const DAVOR = { standard: '5d06c61de5e8', bbp: 'f689fd6497f1', cut: '345241a49404', oberkoerper: '49ced3ea3450' };
const STAND = lies('tests/heimabende-stand.json');
const WOCHE = 4;

/* --- A. Eine Stelle für „bleibt zu Hause" ---------------------------------- */
const generator = JSON.parse(execFileSync('python3', ['-c', `
import importlib.util, json, sys
sys.argv = ['build-plan.py']
spec = importlib.util.spec_from_file_location('bp', 'tools/build-plan.py')
bp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bp)
meta = json.load(open('tools/exercise-meta.json', encoding='utf-8'))
print(json.dumps({
    'zu_hause': {k: bp.zu_hause(v) for k, v in meta.items()},
    'rangfolge': {**{k: list(v) for k, v in bp.RANGFOLGE.items()}, 'sonst': list(bp.RANGFOLGE_SONST)},
    'buero_tage': list(bp.BUERO_TAGE),
    'an': bp.HEIMABENDE,
}))
`], { cwd: ROOT, encoding: 'utf8' }));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 414, height: 896 } });
await ctx.route('**/rest/v1/**', (r) => r.fulfill({ status: 204, body: '' }));
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.setItem('workout.state.v1',
  JSON.stringify({ greeted: true, name: 'T', level: 'geuebt', mode: 'db', teilen: true })));
await page.reload({ waitUntil: 'networkidle' });

const app = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const b = await import('./js/buero.js');
  return Object.fromEntries(EXERCISES.map((e) => [e.id, {
    grund: b.bueroVorgabeGrund(e.id), tauglich: b.bueroTauglich(e.id), zuhause: e.zuhause || null,
  }]));
});
const ids = Object.keys(META);
check(ids.length === Object.keys(app).length && ids.every((i) => app[i]), `der Katalog der App hat alle ${ids.length} Übungen`);
const anders = ids.filter((i) => (generator.zu_hause[i] || null) !== ((app[i] || {}).grund || null));
check(!anders.length, `Generator und App sagen für jede Übung dasselbe, ob und warum sie zu Hause bleibt${anders.length ? ` – anders: ${anders.join(', ')}` : ''}`);
check(ids.every((i) => !!app[i].tauglich === !generator.zu_hause[i]),
  'und was zu Hause bleibt, steht ohne eigene Wahl nicht im Büro-Workout (bueroTauglich)');
const mitFeld = ids.filter((i) => META[i].zuhause);
check(mitFeld.length === 9 && mitFeld.every((i) => ['last', 'boden'].includes(META[i].zuhause)),
  `neun Übungen tragen den Grund in exercise-meta.json (${mitFeld.length}), Last oder Boden`);
check(mitFeld.every((i) => app[i].zuhause === META[i].zuhause), 'und js/data.js reicht ihn durch');
const stange = ids.filter((i) => generator.zu_hause[i] === 'stange');
check(stange.includes('chin-ups') && stange.includes('pull-ups') && stange.includes('haengendes-knieheben')
  && stange.every((i) => /Klimmzugstange/.test(META[i].bwEquip)),
  `was die Stange braucht, kommt aus dem Gerät, nicht aus dem Feld (${stange.join(', ')})`);
check(!readFileSync(path.join(ROOT, 'js/buero.js'), 'utf8').includes("'goblet-squat'"),
  'js/buero.js führt keine eigene Liste mehr');
check(generator.zu_hause['wadenheben-gebeugtes-knie'] === null && generator.zu_hause['floor-press'] === null,
  'Wadenheben mit gebeugtem Knie und Floor Press bleiben Übungen fürs Büro');
const HEIM = new Set(ids.filter((i) => generator.zu_hause[i]));
const BUERO_TAGE = new Set(generator.buero_tage);
check(generator.buero_tage.join() === '0,1,2,3,4', 'Büro-Tage im Generator: Montag bis Freitag, wie bueroTag()');

/* --- B. Die Rangfolge ------------------------------------------------------ */
check(generator.an === true, 'die Kriterien sind ohne Schalter an (WK_HEIM=0 schaltet sie ab)');
for (const [name, reihe] of Object.entries(generator.rangfolge)) {
  const an = (k) => reihe.indexOf(k);
  const davor = ['gleich', 'selten', 'luecke', 'ausreisser'].filter((k) => reihe.includes(k));
  const danach = ['laengste', 'ruest', 'count'].filter((k) => reihe.includes(k));
  check(an('heimabende') >= 0 && an('heimuebungen') === an('heimabende') + 1,
    `Rangfolge „${name}": heimabende, direkt dahinter heimuebungen`);
  check(davor.every((k) => an(k) < an('heimabende')),
    `Rangfolge „${name}": hinter allem, was den Muskelaufbau trägt (${davor.join(', ')})`);
  check(an('laengste') > an('heimuebungen') && danach.filter((k) => k !== 'ruest' || name !== 'ruesten').every((k) => an(k) > an('heimuebungen')),
    `Rangfolge „${name}": vor dem, was nur bequem ist (${danach.join(', ')})`);
}

/* --- C. Die ausgelieferten Pläne ------------------------------------------- */
const tagVon = (iso) => (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7;      // 0 = Montag
const heimAbende = (plan) => {
  let abende = 0;
  let werktags = 0;
  let wochenende = 0;
  const jeWoche = [];
  plan.forEach((s, k) => {
    const n = s.ex.filter((e) => HEIM.has(e.id)).length;
    if (k % WOCHE === 0) jeWoche.push(0);
    if (BUERO_TAGE.has(tagVon(s.date))) {
      werktags += n;
      if (n) { abende += 1; jeWoche[jeWoche.length - 1] += 1; }
    } else wochenende += n;
  });
  return { abende, werktags, wochenende, jeWoche };
};
const plaene = {};
const davor = {};
for (const [v, datei] of Object.entries(DATEI)) {
  plaene[v] = lies(`tools/${datei}`).plan;
  const pfad = `tools/plan-vorher/${v}/${DAVOR[v]}.json`;
  check(existsSync(path.join(ROOT, pfad)), `${v}: der Plan davor liegt in der Kette (${pfad})`);
  davor[v] = existsSync(path.join(ROOT, pfad)) ? lies(pfad).plan : null;
}
for (const [v, plan] of Object.entries(plaene)) {
  const wochen = plan.length / WOCHE;
  const h = heimAbende(plan);
  const schnitt = +(h.abende / wochen).toFixed(2);
  check(typeof STAND[v] === 'number' && schnitt <= STAND[v] + 0.005,
    `${v}: ${schnitt} Heim-Abende je Woche, nicht mehr als festgehalten (${STAND[v]})`);
  if (typeof STAND[v] === 'number' && STAND[v] - schnitt > 0.01) {
    console.log(`     ${v} ist besser geworden – tests/heimabende-stand.json auf ${schnitt} nachziehen`);
  }
  check(Math.max(...h.jeWoche) <= 3 && h.jeWoche.filter((n) => n === 3).length <= 4,
    `${v}: höchstens vier Wochen mit drei Heim-Abenden (${h.jeWoche.filter((n) => n === 3).length})`);
  check(h.wochenende >= h.werktags * 0.85,
    `${v}: was zu Hause bleibt, steht etwa zur Hälfte oder mehr am Samstag (${h.wochenende} dort, ${h.werktags} an Werktagen)`);
  if (davor[v]) {
    const a = heimAbende(davor[v]);
    check(a.abende === 3 * wochen && h.abende <= a.abende - 0.6 * wochen,
      `${v}: vorher drei Heim-Abende in jeder Woche (${a.abende}), jetzt ${h.abende} in ${wochen} Wochen`);
    check(h.wochenende > 2 * a.wochenende, `${v}: am Samstag steht mehr als doppelt so viel davon wie vorher (${a.wochenende} → ${h.wochenende})`);
  }
}
{
  const frei = plaene.standard.filter((s) => tagVon(s.date) === 4 && !s.ex.some((e) => HEIM.has(e.id))).length;
  check(frei === plaene.standard.length / WOCHE, `Aufbau: jeder Freitag ist ganz Büro (${frei} von ${plaene.standard.length / WOCHE})`);
  const eins = heimAbende(plaene.standard).jeWoche.filter((n) => n <= 1).length;
  check(eins >= 5, `Aufbau: in ${eins} Wochen nur ein Heim-Abend`);
}

/* --- D. Nichts dafür hergegeben --------------------------------------------- */
const bewegung = (id, modus) => {
  const b = META[id].bewegung;
  if (!b) return null;
  return typeof b === 'string' ? b : (b[modus] || null);
};
/** Die Fassung, in der ein Auftritt gemacht wird: db, bw oder – bei „teil" – je nach Tag und Übung. */
const fassung = (modus, id, iso) => (modus !== 'teil' ? modus : (BUERO_TAGE.has(tagVon(iso)) && !HEIM.has(id) ? 'bw' : 'db'));
const messen = (plan, modus) => {
  const gruppen = new Set();
  const termine = {};          // gruppe -> [Tage]
  const jeWoche = {};          // gruppe -> [Termine je Woche]
  const spitze = {};           // gruppe -> stärkster Tag
  const spitzeWerktag = {};
  let konflikte = 0;
  let paare = 0;
  let vorher = null;
  plan.forEach((s, k) => {
    const tag = {};
    const direkt = new Set();
    s.ex.forEach((it) => {
      const f = fassung(modus, it.id, s.date);
      const n = f === 'bw' ? (it.bwSets ?? it.sets) : it.sets;
      Object.entries(META[it.id][`${f}Shares`]).forEach(([g, a]) => {
        gruppen.add(g);
        tag[g] = (tag[g] || 0) + n * a;
        if (a >= 0.5) direkt.add(g);
      });
    });
    const datum = Date.parse(`${s.date}T12:00:00Z`) / 864e5;
    direkt.forEach((g) => {
      (termine[g] ||= []).push(datum);
      (jeWoche[g] ||= Array(plan.length / WOCHE).fill(0))[Math.floor(k / WOCHE)] += 1;
    });
    Object.entries(tag).forEach(([g, x]) => {
      spitze[g] = Math.max(spitze[g] || 0, x);
      if (BUERO_TAGE.has(tagVon(s.date))) spitzeWerktag[g] = Math.max(spitzeWerktag[g] || 0, x);
    });
    if (vorher && datum - vorher.datum < 2) konflikte += [...direkt].filter((g) => vorher.direkt.has(g)).length;
    vorher = { datum, direkt };
    if (modus !== 'teil') {
      for (let a = 0; a < s.ex.length; a += 1) {
        for (let b = a + 1; b < s.ex.length; b += 1) {
          const x = bewegung(s.ex[a].id, modus);
          if (x && x === bewegung(s.ex[b].id, modus)) paare += 1;
        }
      }
    }
  });
  const abstand = {};
  Object.entries(termine).forEach(([g, t]) => {
    abstand[g] = t.length > 1 ? Math.max(...t.slice(1).map((x, i) => x - t[i])) : 0;
  });
  return { gruppen: [...gruppen].sort(), jeWoche, abstand, spitze, spitzeWerktag, konflikte, paare };
};
const MODI = { db: 'mit Hanteln', bw: 'ohne Hanteln', teil: 'Büro + Zuhause' };
for (const [v, plan] of Object.entries(plaene)) {
  const alt = davor[v];
  if (!alt) continue;
  const wochen = plan.length / WOCHE;
  check(alt.length === plan.length && plan.every((s, k) => s.date === alt[k].date),
    `${v}: dieselben ${plan.length} Termine`);
  // Dieselben Übungen mit denselben Sätzen in jeder Woche – nur die Tage sind andere.
  const inhalt = (p, w) => p.slice(w * WOCHE, (w + 1) * WOCHE).flatMap((s) => s.ex.map((e) => `${e.id}/${e.sets}`)).sort().join();
  const andere = [...Array(wochen).keys()].filter((w) => inhalt(plan, w) !== inhalt(alt, w));
  check(!andere.length, `${v}: in jeder Woche dieselben Übungen mit denselben Sätzen wie davor${andere.length ? ` – anders in Woche ${andere.map((w) => w + 1).join(', ')}` : ''}`);
  const laengen = (p, w) => p.slice(w * WOCHE, (w + 1) * WOCHE).map((s) => s.ex.reduce((a, e) => a + e.sets, 0));
  check([...Array(wochen).keys()].every((w) => Math.max(...laengen(plan, w)) <= Math.max(...laengen(alt, w))
    && Math.min(...laengen(plan, w)) >= Math.min(...laengen(alt, w))),
  `${v}: keine Einheit länger oder kürzer als die längste und kürzeste ihrer Woche davor`);
  for (const [modus, wort] of Object.entries(MODI)) {
    const a = messen(alt, modus);
    const n = messen(plan, modus);
    check(n.konflikte === 0, `${v}, ${wort}: 48 Stunden – keine Gruppe an zwei Tagen hintereinander direkt (${n.konflikte})`);
    const seltener = n.gruppen.filter((g) => (a.jeWoche[g] || []).some((x, w) => ((n.jeWoche[g] || [])[w] || 0) < x));
    check(!seltener.length, `${v}, ${wort}: jede Gruppe in jeder Woche mindestens so oft dran wie davor${seltener.length ? ` – seltener: ${seltener.join(', ')}` : ''}`);
    const weiter = n.gruppen.filter((g) => (n.abstand[g] || 0) > (a.abstand[g] || 0));
    check(!weiter.length, `${v}, ${wort}: kein größerer Abstand zwischen zwei Terminen einer Gruppe${weiter.length ? ` – größer: ${weiter.map((g) => `${g} ${a.abstand[g]} → ${n.abstand[g]}`).join(', ')}` : ''}`);
    // Der stärkste Tag: mit und ohne Hanteln an jedem Tag, in der Mischung an
    // den Werktagen (der Samstag steht dort ganz mit Hanteln da und ist mit
    // dem Hantel-Plan schon geprüft).
    const sp = modus === 'teil' ? 'spitzeWerktag' : 'spitze';
    const grenze = (g) => (modus === 'teil' ? Math.max(a.spitze[g] || 0, 0) : (a.spitze[g] || 0));
    const staerker = n.gruppen.filter((g) => (n[sp][g] || 0) > grenze(g) + 0.005);
    check(!staerker.length, `${v}, ${wort}: kein Tag gibt einer Gruppe mehr als ihr stärkster davor${staerker.length ? ` – mehr: ${staerker.map((g) => `${g} ${grenze(g).toFixed(2)} → ${n[sp][g].toFixed(2)}`).join(', ')}` : ''}`);
    if (modus !== 'teil') {
      check(n.paare <= a.paare, `${v}, ${wort}: nicht öfter dieselbe Bewegung zweimal in einer Einheit (${a.paare} → ${n.paare})`);
    }
  }
}

/* --- E. In der App ---------------------------------------------------------- */
const inApp = await page.evaluate(async () => {
  const { PLAN } = await import('./js/data.js');
  const { teilung } = await import('./js/plan.js');
  const { parseISO } = await import('./js/dates.js');
  let abende = 0;
  let freitage = 0;
  let freitageFrei = 0;
  PLAN.forEach((w) => {
    const wt = parseISO(w.date).getDay();
    if (wt < 1 || wt > 5) return;
    const t = teilung(w.n);
    if (t.heim.length) abende += 1;
    if (wt === 5) { freitage += 1; if (!t.heim.length && t.buero.length === w.ex.length) freitageFrei += 1; }
  });
  return { abende, freitage, freitageFrei, einheiten: PLAN.length };
});
check(inApp.abende === heimAbende(plaene.standard).abende,
  `die App zählt mit teilung() dieselben Heim-Abende wie der Generator (${inApp.abende})`);
check(inApp.freitage === 21 && inApp.freitageFrei === 21,
  `an jedem Freitag des Aufbau-Plans ist die ganze Einheit das Büro-Workout (${inApp.freitageFrei} von ${inApp.freitage})`);
// Auf der Startseite: an einem Freitagvormittag steht das Büro-Workout da, und
// nichts sagt „zu Hause geht es weiter".
{
  const freitag = plaene.standard.findIndex((s) => tagVon(s.date) === 4) + 1;
  await page.clock.setFixedTime(new Date(`${plaene.standard[freitag - 1].date}T09:00:00`));
  await page.evaluate(async (n) => {
    const s = await import('./js/store.js');
    const { PLAN } = await import('./js/data.js');
    PLAN.filter((w) => w.n < n).forEach((w) => s.completeWorkout(w.n, 'db', w.ex.map((x) => ({ id: x.id, sets: x.sets }))));
    s.flush();
  }, freitag);
  await page.reload({ waitUntil: 'networkidle' });
  const karte = await page.evaluate(async (n) => {
    const { bueroVorgabe } = await import('./js/plan.js');
    const t = bueroVorgabe(n);
    return t ? { buero: t.buero.length, heim: t.heim.length } : null;
  }, freitag);
  check(!!karte && karte.heim === 0 && karte.buero >= 5,
    `Freitagvormittag, Einheit ${freitag}: die Vorgabe ist das Büro-Workout mit allen ${karte && karte.buero} Übungen, nichts bleibt für abends`);
  const text = await page.locator('#app').innerText();
  check(/Büro/.test(text), 'und die Startseite zeigt es als Büro-Workout');
}
check(!errs.length, `keine Fehler in der Seite${errs.length ? `: ${errs.join(' | ')}` : ''}`);
await browser.close();

/* --- F. Der Generator selbst ------------------------------------------------ */
const scipy = spawnSync('python3', ['-c', 'import scipy, numpy'], { cwd: ROOT }).status === 0;
if (!scipy) {
  console.log('     (scipy fehlt – der Generator-Lauf wird ausgelassen; pip install scipy)');
} else {
  const ordner = mkdtempSync(path.join(os.tmpdir(), 'heimabende-'));
  const lauf = (umgebung) => {
    const ziel = path.join(ordner, `${Object.keys(umgebung).join('-') || 'an'}.json`);
    const r = spawnSync('python3', ['tools/build-plan.py', 'cut'], {
      cwd: ROOT, encoding: 'utf8',
      env: { ...process.env, WK_HEIM: '1', WK_NUR_TAGE: '1', WK_REIHUNG: 'einheiten', WK_STOPP: 'tage', WK_OUT: ziel, ...umgebung },
    });
    return { aus: r.stdout + r.stderr, plan: existsSync(ziel) ? JSON.parse(readFileSync(ziel, 'utf8')).plan : null };
  };
  const an = lauf({});
  check(!!an.plan && !/gelockert/.test(an.aus), 'Cut, nur die Tage neu: der Lauf geht durch und lockert nichts');
  const gleich = !!an.plan && an.plan.every((s, k) => s.ex.map((e) => e.id).join() === plaene.cut[k].ex.map((e) => e.id).join());
  check(gleich, 'ein zweiter Lauf lässt jede Einheit, wie sie ausgeliefert ist');
  const aus = lauf({ WK_HEIM: '0' });
  check(!!aus.plan && /ohne die Kriterien gerechnet/.test(aus.aus), 'WK_HEIM=0 rechnet ohne die beiden Kriterien und sagt es');
  check(!!aus.plan && !!an.plan && heimAbende(aus.plan).abende > heimAbende(an.plan).abende,
    `ohne die Kriterien werden es mehr Heim-Abende (${aus.plan && heimAbende(aus.plan).abende} gegen ${an.plan && heimAbende(an.plan).abende})`);
  rmSync(ordner, { recursive: true, force: true });
}

console.log(fails ? `\n${fails} fehlgeschlagen` : '\nalles gut');
