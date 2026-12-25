/*
 * Hat jede Übung im Katalog eine Aufgabe?
 *
 *     „wenn die Übungen keinen Sinn machen dann brauch man sie ja nicht mit
 *      reinzubringen"
 *
 * Der Katalog ist breiter als der Plan, und das ist Absicht: 35 Übungen, von
 * denen der ausgelieferte Plan 24 benutzt. Die anderen elf stehen nicht
 * herum – sie sind der Ersatz. Wer das Band abwählt, die Klimmzugstange nicht
 * hat oder eine Übung nicht mag, bekommt eine von ihnen.
 *
 * Nur: „ist Ersatz" ist eine Behauptung, und Behauptungen veralten. Eine neue
 * Übung, die niemand je zu sehen bekommt, ist tote Last im Katalog, in der
 * Übersicht unter „Mehr" und in jeder Rechnung, die über ihn läuft. Dieser
 * Test rechnet deshalb für **jede** Übung nach, auf welchem der drei Wege sie
 * tatsächlich erreichbar ist:
 *
 *   1. Sie steht in einem der vier Pläne.
 *   2. Sie springt ein, wenn eine andere Übung abgewählt wird (im geladenen Plan).
 *   3. Sie steht im geladenen Plan, wenn Geräte fehlen.
 *
 * Kein Weg, keine Daseinsberechtigung – dann gehört sie raus oder der Plan
 * muss sie benutzen. Gemessen am 16.09.2026: alle 35 sind erreichbar, neun der
 * elf Nicht-Plan-Übungen über Weg 2, alle elf über Weg 3.
 */
import { chromium } from 'playwright';
import { URL } from './umgebung.mjs';

const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };

await page.goto(URL, { waitUntil: 'networkidle' });

const daten = await page.evaluate(async () => {
  const { EXERCISES, PLAN, PLANS } = await import('./js/data.js');
  const vorrat = await import('./js/vorrat.js');
  const store = await import('./js/store.js');
  const alle = EXERCISES.map((e) => e.id);

  // Weg 1 über alle vier Pläne: Wer den Cut wählt, sieht dessen Übungen –
  // eine Übung, die nur dort steht, ist keine tote Last. Seit dem 25.09.
  // braucht das Inverted Row auch ohne Hanteln die Klimmzugstange und ist
  // damit im Aufbau ohne Gerät nicht mehr der Ersatz; im Cut steht es.
  const imPlan = new Set();
  Object.values(PLANS).forEach((p) => p.plan.forEach((w) => w.ex.forEach((it) => imPlan.add(it.id))));

  // Weg 2: jede Übung einzeln abwählen und aufschreiben, wer für sie einspringt.
  const ersatzVon = {};
  for (const mode of ['db', 'bw']) {
    for (const id of alle) {
      store.setSetting('ausUebungen', [id]);
      const zu = vorrat.ersatzFuer(id, mode);
      if (zu) (ersatzVon[zu] = ersatzVon[zu] || []).push(`${id}/${mode}`);
    }
  }
  store.setSetting('ausUebungen', []);

  // Weg 3: alles abwählen, was man abwählen kann – was steht dann im Plan?
  const ohneGeraet = {};
  for (const mode of ['db', 'bw']) {
    store.setSetting('fehlt', vorrat.GERAETE.map((g) => g.id));
    const drin = new Set();
    PLAN.forEach((w) => vorrat.vorratFassung(w.ex, mode).items.forEach((it) => drin.add(it.id)));
    ohneGeraet[mode] = [...drin];
    store.setSetting('fehlt', []);
  }

  return { alle, imPlan: [...imPlan], ersatzVon, ohneGeraet };
});

const wege = (id) => {
  const w = [];
  if (daten.imPlan.includes(id)) w.push('Plan');
  if ((daten.ersatzVon[id] || []).length) w.push(`Ersatz für ${daten.ersatzVon[id].length}`);
  const ohne = ['db', 'bw'].filter((m) => daten.ohneGeraet[m].includes(id));
  if (ohne.length) w.push(`ohne Gerät (${ohne.join(',')})`);
  return w;
};

console.log(`     Katalog ${daten.alle.length} · im Plan ${daten.imPlan.length}`);
const tot = daten.alle.filter((id) => wege(id).length === 0);
for (const id of daten.alle.filter((x) => !daten.imPlan.includes(x))) {
  console.log(`     ${id.padEnd(32)} ${wege(id).join(' · ') || '— kein Weg —'}`);
}
check(tot.length === 0,
  `jede Katalogübung ist erreichbar${tot.length ? ' – tote Last: ' + tot.join(', ') : ''}`);

console.log(`     der Plan benutzt ${daten.imPlan.length} von ${daten.alle.length} Übungen`);

// „sodass man trotzdem alle Muskelgruppen optimal trainiert" – das geht nur,
// wenn jede Gruppe mehr als eine Übung hat, die sie ernsthaft trifft. Bei einer
// einzigen ist ihre Abwahl das Ende der Gruppe, und keine Ersatzregel der Welt
// ändert daran etwas.
//
// Gezählt wird mit derselben Schwelle wie in ersatzFuer(): ein Anteil ab 0,5.
// Nicht „ist ihr Hauptmuskel" – danach steht das Gesäß allein am Hip Thrust,
// obwohl beide Kreuzheben voll darauf einzahlen und der Ersatz sie auch nimmt.
// Was der Tausch an Schwerpunkt verschiebt, rechnet vorratBilanz() vor.
const einsam = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const zaehl = {};
  const haupt = {};
  for (const mode of ['db', 'bw']) {
    EXERCISES.forEach((e) => {
      const anteile = e[mode].shares;
      const oben = Object.entries(anteile).sort((a, b) => b[1] - a[1])[0];
      if (oben) haupt[`${oben[0]}/${mode}`] = true;
      Object.entries(anteile).forEach(([m, v]) => {
        if (v >= 0.5) zaehl[`${m}/${mode}`] = (zaehl[`${m}/${mode}`] || 0) + 1;
      });
    });
  }
  // Nur Gruppen, um die es bei irgendeiner Übung überhaupt geht: Nacken und
  // vordere Schulter kommen nirgends als Schwerpunkt vor, sie fallen nebenbei
  // ab – und haben deshalb auch kein Ziel im Plan.
  return Object.keys(haupt).filter((k) => (zaehl[k] || 0) < 2);
});
console.log(`     Gruppen mit nur einer Übung: ${einsam.length ? einsam.join(', ') : 'keine'}`);
check(einsam.length === 0,
  `jede Muskelgruppe hat mindestens zwei Übungen${einsam.length ? ': ' + einsam.join(', ') : ''}`);

// Und der Ersatz greift wirklich: Jede Übung *im Plan* muss eine haben, sonst
// hinterlässt ihre Abwahl eine Lücke statt eines Tauschs.
const ohneErsatz = await page.evaluate(async (ids) => {
  const vorrat = await import('./js/vorrat.js');
  const store = await import('./js/store.js');
  const raus = [];
  for (const mode of ['db', 'bw']) {
    for (const id of ids) {
      store.setSetting('ausUebungen', [id]);
      if (!vorrat.ersatzFuer(id, mode)) raus.push(`${id}/${mode}`);
    }
  }
  store.setSetting('ausUebungen', []);
  return raus;
}, daten.imPlan);
console.log(`     ohne Ersatz: ${ohneErsatz.length ? ohneErsatz.join(', ') : 'keine'}`);
check(ohneErsatz.length === 0,
  `jede Übung des Plans hat einen Ersatz${ohneErsatz.length ? ': ' + ohneErsatz.join(', ') : ''}`);

// --- Startgewicht auf dem eigenen Schritt, eine Schreibweise für „ohne" ---
//
// Die Kurzhantel-Bodenpresse stand auf 12 kg bei 2,5er-Schritten: Der Knopf
// lief 12 → 14,5 → 17, der Anfänger bekam 5 statt 6. Und „ohne Gerät" stand in
// vier Schreibweisen im Katalog, die die Übungskarte roh anzeigt.
const form = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const daneben = EXERCISES.filter((e) => e.weight > 0 && e.step
    && Math.abs(e.weight / e.step - Math.round(e.weight / e.step)) > 1e-9)
    .map((e) => `${e.id} ${e.weight}/${e.step}`);
  const ohne = new Set();
  EXERCISES.forEach((e) => ['db', 'bw'].forEach((m) => {
    if (/^ohne/i.test(e[m].equip || '')) ohne.add(e[m].equip.replace(/ \(.*\)$/, ''));
  }));
  return { daneben, ohne: [...ohne] };
});
check(form.daneben.length === 0,
  `jedes Startgewicht liegt auf dem Schritt seiner Übung${form.daneben.length ? ': ' + form.daneben.join(', ') : ''}`);
check(form.ohne.length === 1 && form.ohne[0] === 'Ohne Gerät',
  `„ohne Gerät" in einer Schreibweise (${form.ohne.join(' | ')})`);

// --- Pausen nach der Regel aus dem README (Abschnitt Pausenlängen) -------
//
// Stufe 1 unter 8 Wdh. 3:00, Stufe 1 ab 8 Wdh. 2:30, Stufe 2 und 3 2:00,
// Stufe 4 1:30. Die Ausnahmen stehen dort mit Grund; jede andere Abweichung
// ist ein Versehen – wie das Band-Schulterdrücken, das mit 3:00 länger
// pausierte als die Hantelfassung.
const AUSNAHMEN = {
  'sitzendes-schulterdruecken.db': 150,   // „Und sicher 3 min Pause?" – nein
  'pike-liegestuetze.db': 150, 'pike-liegestuetze.bw': 150,
  'reverse-snow-angel.db': 90, 'reverse-snow-angel.bw': 90,
};
const pausen = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  return EXERCISES.flatMap((e) => ['db', 'bw'].map((m) => ({
    k: `${e.id}.${m}`, tier: e.tier, lo: Number((/\d+/.exec(e[m].reps) || [0])[0]), rest: e[m].rest })));
});
const regel = (p) => (p.tier === 1 ? (p.lo < 8 ? 180 : 150) : (p.tier === 4 ? 90 : 120));
const abweichend = pausen.filter((p) => p.rest !== (AUSNAHMEN[p.k] ?? regel(p)))
  .map((p) => `${p.k} ${p.rest} statt ${AUSNAHMEN[p.k] ?? regel(p)}`);
check(abweichend.length === 0,
  `jede Pause folgt der Regel oder einer benannten Ausnahme${abweichend.length ? ': ' + abweichend.join(', ') : ''}`);

// --- Beide zugleich oder je Bein -------------------------------------------
//
// „Vllt sollten bei Übungen bei denen man mit beiden Körperteilen unabhängig
// voneinander macht jedesmal abhaken oder? Also hier zb 6?" – gefragt beim
// Sliding Leg Curl. Dort arbeiten beide Beine zugleich, aber „Fersen auf je
// einem Handtuch" las sich wie ein Bein nach dem anderen, und drei Haken sahen
// dann nach drei Sätzen für ein Bein aus. Ein Haken ist ein Satz: Wo „je Bein"
// steht, kommt er nach beiden Seiten; sonst arbeiten beide Seiten zugleich, und
// wo jede Seite ihr eigenes Handtuch hat, sagt der Hinweis das ausdrücklich.
const seiten = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  return EXERCISES.flatMap((e) => ['db', 'bw'].map((m) => ({
    k: `${e.id}.${m}`, name: e[m].name, reps: e[m].reps || '', cue: e[m].cue || '' })));
});
const jeSeite = (s) => /je (Bein|Arm|Seite)/.test(s.reps);
const ohneJe = seiten.filter((s) => /^einbeinig|^einarmig/i.test(s.name) && !jeSeite(s)).map((s) => s.k);
check(ohneJe.length === 0,
  `einseitig im Namen heißt „je Bein" bei den Wiederholungen${ohneJe.length ? ': ' + ohneJe.join(', ') : ''}`);
const handtuch = seiten.filter((s) => !jeSeite(s) && /auf je einem Handtuch/.test(s.cue));
const unklar = handtuch.filter((s) => !/beide \S+ zugleich/.test(s.cue)).map((s) => s.k);
check(handtuch.some((s) => s.k === 'sliding-leg-curl.db') && unklar.length === 0,
  `ein Handtuch je Ferse, aber beide zugleich – so steht es im Hinweis${unklar.length ? ': fehlt bei ' + unklar.join(', ') : ''}`);

// --- Sliding Leg Curl: in Socken statt auf dem Handtuch (v276) -------------
//
// „Beim sliding leg curl verlier ich immer das Handtuch. Weil ich so viel
// Druck auf den Fersen hab und die matte auf der ich das mach recht rutschig
// ist" – mitten im Training. Der Hinweis sagt jetzt beides: Socken direkt auf
// glattem Boden, die Matte nur unter dem Rücken; und wie das Handtuch hält,
// wenn es doch eins sein muss.
const slc = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  return ['sliding-leg-curl', 'einbeiniger-sliding-leg-curl'].map((id) => {
    const e = EXERCISES.find((x) => x.id === id);
    const untergrund = ((e.detail || []).find(([t]) => t === 'Untergrund') || [])[1] || '';
    return { id, db: e.db.cue, bw: e.bw.cue, untergrund };
  });
});
slc.forEach((x) => {
  check(/Socke/.test(x.db) && /Socke/.test(x.bw) && /Handtuch/.test(x.db),
    `${x.id}: der Hinweis nennt Socken zuerst, das Handtuch als zweiten Weg`);
  check(/Matte nur unter Rücken und Schultern/.test(x.untergrund) && /klein falten/.test(x.untergrund),
    `${x.id}: „Untergrund" sagt, wohin die Matte gehört und wie das Handtuch hält`);
});

// --- Klimmzüge: ruhig hängen statt schwingen (v259) -------------------------
//
// „Irgendwie schwing ich bei den chin ups ziemlich hin und her" – mitten im
// Training. Die Erklärung nannte Schwingen nur als typischen Fehler, nicht, wie
// man es abstellt. Jetzt sagt sie es bei beiden Griffen, und der Hinweis an der
// Übung – in beiden Modi – nennt es gleich im ersten Satz. „Mit den Beinen
// nachhelfen" ist kein Fehler mehr: Mit den Füßen auf dem Stuhl ist es der Weg
// für den, der die untere Zahl noch nicht schafft; der Fehler ist der Tritt.
const stange = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  return ['chin-ups', 'pull-ups'].map((id) => {
    const e = EXERCISES.find((x) => x.id === id);
    return { id, detail: e ? e.detail || [] : [], cues: e ? ['db', 'bw'].map((m) => e[m].cue || '') : [] };
  });
});
const ruhig = (s) => /still hängen/.test(s) && /Bauch und Po fest/.test(s) && /Langsam ablassen/.test(s) && /Stuhl hinter dir/.test(s);
const ohneErklaerung = stange.filter((s) => !s.detail.some(([titel, text]) => /schwingen/.test(titel) && ruhig(text))).map((s) => s.id);
const ohneHinweis = stange.filter((s) => s.cues.length !== 2 || !s.cues.every((c) => /nicht schwingen/.test(c) && /langsam ablassen/.test(c)))
  .map((s) => s.id);
const fehlerChin = ((stange[0].detail.find(([titel]) => titel === 'Typische Fehler') || [])[1]) || '';
check(ohneErklaerung.length === 0 && ohneHinweis.length === 0 && !/mit den Beinen nachhelfen/.test(fehlerChin) && /Tritt der Beine/.test(fehlerChin),
  `Klimmzüge: Erklärung und Hinweis sagen, wie man das Schwingen abstellt${ohneErklaerung.length || ohneHinweis.length
    ? `: fehlt bei ${[...ohneErklaerung.map((i) => `${i} (Erklärung)`), ...ohneHinweis.map((i) => `${i} (Hinweis)`)].join(', ')}` : ''}`);

// --- Knieheben im Liegen: auch ein Weg nach oben (v260) ---------------------
//
// „Find beinheben im Liegen iwie noch immer null anstrengend" – die
// Anfängerfassung des hängenden Kniehebens. Ihr Hinweis kannte nur „Zu
// schwer?". Dabei gibt es den Schritt nach oben längst: das + an der Übung
// (tests/test-anfaenger.mjs, Abschnitt 6). Jetzt sagt der Hinweis in beiden
// Modi, wie es schwerer wird und wann das + dran ist, und die Erklärung, woran
// es meist liegt, wenn sie sich leicht anfühlt.
const liegend = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const e = EXERCISES.find((x) => x.id === 'liegendes-knieheben');
  return e ? { detail: e.detail || [], cues: ['db', 'bw'].map((m) => e[m].cue || '') } : null;
});
const nachOben = (s) => /Zu leicht\?/.test(s) && /drei Sekunden ablassen/.test(s) && /nicht absetzen/.test(s) && /auf \+ tippen: das hängende Knieheben/.test(s);
const zuLeicht = liegend ? ((liegend.detail.find(([titel]) => titel === 'Wenn es zu leicht ist') || [])[1]) || '' : '';
check(!!liegend && liegend.cues.length === 2 && liegend.cues.every(nachOben)
  && /Gesäß nicht bei jeder Wiederholung vom Boden ab/.test(zuLeicht) && /Das \+ an der Übung macht daraus das hängende Knieheben/.test(zuLeicht),
`Knieheben im Liegen: Hinweis und Erklärung nennen den Weg nach oben${liegend ? '' : ' – die Übung fehlt'}`);

// „Wenn ichs meinen Oberkörper leicht anhebe merk ichs richtig im Bauch, das
// bockt. Ist ok?" (v261) – ja: der Bauch von beiden Enden. Der Hinweis nennt es
// unter „Zu leicht?" zuerst, die Erklärung sagt, wie es den Nacken schont.
check(!!liegend && liegend.cues.every((s) => /Zu leicht\? Den Oberkörper leicht mit anheben/.test(s))
  && /Schulterblätter vom Boden/.test(zuLeicht) && /Kinn bleibt eine Faust vor der Brust/.test(zuLeicht)
  && /aus dem Bauch, nicht aus dem Nacken/.test(zuLeicht) && /Hände bleiben unter dem Gesäß/.test(zuLeicht),
'Knieheben im Liegen: den Oberkörper leicht mit anheben – im Hinweis und in der Erklärung, mit Kinn, Nacken und Händen');

// „Hab iwie das Gefühl ich mach reverse snow Angel falsch?" (v280) – der
// Hinweis sagte „Handrücken nach oben" und „Daumen die ganze Zeit nach oben"
// zugleich; mit den Armen neben dem Körper geht das nicht. Jetzt: Daumen zur
// Decke, Handflächen nach außen, in beiden Modi und in der Erklärung.
const engel = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const e = EXERCISES.find((x) => x.id === 'reverse-snow-angel');
  return e ? { detail: (e.detail || []).map(([t, x]) => `${t}: ${x}`).join(' '), cues: ['db', 'bw'].map((m) => e[m].cue || '') } : null;
});
check(!!engel && engel.cues.length === 2 && engel.cues.every((c) => !/Handrücken/.test(c) && /Daumen zeigen zur Decke/.test(c) && /Handflächen also nach außen/.test(c))
  && /Handflächen nach außen, nicht nach unten/.test(engel.detail) && /Woran du es merkst/.test(engel.detail),
'Reverse Snow Angel: Daumen zur Decke, Handflächen nach außen – kein „Handrücken nach oben" mehr, dazu woran man es merkt');

// „Ists normal dass ich Sitzendes Band-Seitheben größtenteils im Nacken
// merke?" (v298) – am Band ist der Zug oben am größten, und genau dort zieht
// der Nacken die Schulter hoch. Das stand bis v297 nur beim Band-Seitheben im
// Stehen unter „Mehr", und der Nacken-Hinweis riet „zwei Kilo weniger". Jetzt
// steht es an beiden Band-Fassungen dort, wo man beim Training hinsieht.
const seitheben = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  return ['sitzendes-seitheben', 'band-seitheben'].map((id) => {
    const e = EXERCISES.find((x) => x.id === id);
    return {
      id,
      band: e ? e.bw.cue || '' : '',
      hantel: e ? e.db.cue || '' : '',
      detail: e ? (e.detail || []).map(([t, x]) => `${t}: ${x}`).join(' ') : '',
      nacken: e ? ((e.schmerz || []).find((x) => x.ort === 'Nacken') || { text: '' }).text : '',
    };
  });
});
// Und v300: „Bei den Schulterübungen merk ich immer schon ziemlich den Nacken" –
// „Schultern unten lassen" (v298) war zu streng: Beim Heben dreht das
// Schulterblatt mit. Jetzt: locker fallen lassen, nur nicht zum Ohr ziehen.
check(seitheben.every((x) => /Schultern locker fallen lassen/.test(x.band) && /darf sich dabei leicht mitbewegen, nur nicht zum Ohr/.test(x.band)
  && /etwa 30° vor dem Körper/.test(x.band) && /Merkst du es vor allem im Nacken/.test(x.band)
  && /Füße enger zusammen, einarmig oder das leichtere Band/.test(x.band)),
'Seitheben am Band (sitzend und stehend): Schultern locker, leicht vor dem Körper, nicht zum Ohr – und was hilft, wenn es im Nacken ankommt');
check(seitheben.every((x) => ![x.band, x.hantel, x.detail, x.nacken].some((t) => /dort bleiben sie|nach unten ziehen|unten lassen/.test(t))),
  'nirgends mehr „Schultern nach unten ziehen und dort lassen"');
const sitzend = seitheben.find((x) => x.id === 'sitzendes-seitheben');
check(/bis knapp unter Schulterhöhe/.test(sitzend.band) && !/bis sie waagerecht sind/.test(sitzend.band),
  'Sitzendes Band-Seitheben: bis knapp unter Schulterhöhe');
check(/Wenn du es im Nacken merkst/.test(sitzend.detail) && /mit dem Band die Füße enger zusammen oder das leichtere Band/.test(sitzend.detail),
  'Sitzendes Seitheben: „Wenn du es im Nacken merkst" steht unter „Mehr zur Übung", für Hanteln und Band');
check(seitheben.every((x) => /Etwas Nacken ist dabei normal/.test(x.nacken) && /mit dem Band: die Füße enger zusammen oder das leichtere Band/.test(x.nacken)),
  'Nacken-Hinweis an beiden: etwas Nacken ist normal, und was mit dem Band hilft');
check(!/Band/.test(sitzend.hantel), 'der Hinweis mit Hanteln bleibt, wie er war');
check(seitheben.every((x) => /Die Schulter zieht zum Ohr/.test(x.detail) && /die freie Hand auf dem Nackenmuskel/.test(x.detail)
  && /zur Seite wegschieben statt hochheben/.test(x.detail) && /Probe ohne Widerstand/.test(x.detail)),
'beide Seitheben: „Die Schulter zieht zum Ohr" – einarmig mit der freien Hand am Nacken, zur Seite schieben, die Probe ohne Widerstand');

// „Hier Kipp ich immer um" und danach „Also ich kann mit der Übung iwie nichts
// anfangen" (Tobi, 25.12.2026): Aus der Standwaage wird das Kreuzheben in
// Schrittstellung mit Band (v302). Die Anteile bleiben, sonst wären alle Pläne
// neu zu rechnen. Das einbeinige Kreuzheben behält die Hand an der Wand (v301).
const kreuz = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const { ersatzFuer } = await import('./js/vorrat.js');
  const e = EXERCISES.find((y) => y.id === 'rumaenisches-kreuzheben');
  const ein = EXERCISES.find((y) => y.id === 'einbeiniges-kreuzheben');
  return {
    bw: e.bw, titel: e.detail.filter((d) => d[2] !== 'db').map((d) => d[0]),
    nurBw: e.detail.filter((d) => d[2] === 'bw').map((d) => d[0]),
    umkippen: (ein.detail.find((d) => d[0] === 'Wenn du umkippst') || [])[1] || '',
    ersatz: ersatzFuer('rumaenisches-kreuzheben', 'bw'),
    standwaage: EXERCISES.filter((y) => /Standwaage/.test(y.bw.name + y.db.name)).length,
  };
});
check(kreuz.bw.name === 'Kreuzheben in Schrittstellung (Band)' && kreuz.bw.reps === '10–20 je Bein'
  && kreuz.bw.equip === 'Loop-Band' && kreuz.standwaage === 0,
`ohne Hanteln Kreuzheben in Schrittstellung statt der Standwaage (${kreuz.bw.name}, ${kreuz.bw.reps})`);
check(kreuz.bw.pattern === 'hingestep' && JSON.stringify(kreuz.bw.braucht) === '["band"]',
  `eigene Figur, und die App weiß, dass sie das Band braucht (${kreuz.bw.pattern}, ${JSON.stringify(kreuz.bw.braucht)})`);
check(JSON.stringify(kreuz.bw.shares) === '{"hamstringsHip":1,"glutes":0.75,"abs":0.3}',
  'dieselben Anteile wie vorher – kein Plan ändert sich');
check(['Stand und Band', 'Wo du es merken sollst'].every((k) => kreuz.nurBw.includes(k)) && !kreuz.titel.includes('Die Wippe'),
  `erklärt werden Stand, Band und wo man es merkt, nicht mehr die Wippe (${kreuz.nurBw.join(', ')})`);
check(kreuz.ersatz === 'einbeiniges-kreuzheben' && /kein Schummeln/.test(kreuz.umkippen) && /Hand ohne Hantel/.test(kreuz.umkippen),
  `ohne Band springt das einbeinige Kreuzheben ein, mit der Hand an der Wand (${kreuz.ersatz})`);

check(errs.length === 0, `keine Fehler${errs.length ? ': ' + errs[0] : ''}`);
console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);
await browser.close();
