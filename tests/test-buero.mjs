/*
 * Büro + Zuhause: eine Einheit, zwei Orte (v279).
 *
 *     „Hab im büro immer nichts zu tun und hab n einzelbüro und kann tun und
 *      lassen was ich will."
 *     „Ich denk mal, nicht jede Übung eignet sich fürs Büro oder? Meiner
 *      Erfahrung nach sind Flaschen usw zb für Rudern nie schwer genug.
 *      Liegestütze auf der anderen Seite kann man ja gut machen. Kann mans
 *      nicht so machen dass ich die Übungen bei denen es Sinn macht immer im
 *      Büro mach und die anderen zuhause?"
 *
 * Geprüft wird:
 *
 *    1. Ohne die Wahl ändert sich nichts – ein Startknopf, keine Teilung.
 *    2. Die Zuordnung: Stange, schwere Hantelübungen und glatter Boden bleiben
 *       zu Hause; in jeder Einheit des Plans steht jede Übung genau an einem
 *       Ort.
 *    3. Mehr → Womit trainierst du: die dritte Wahl, und jede Übung lässt sich
 *       verlegen (nur die Stange nicht).
 *    4. Die Startseite hat zwei Starts und bleibt eine Bildschirmseite.
 *    5. Im Büro: nur der Büro-Teil, ohne Hanteln; gezählt wird die ganze
 *       Einheit; der Rest steht als Liste darunter und im Kalender.
 *    6. Ohne Netz: Der letzte Satz im Büro beendet den Büro-Teil, nicht die
 *       Einheit – nichts ist abgeschlossen, die Uhr steht.
 *    7. Zu Hause: der Rest mit Hanteln; was im Büro fertig wurde, steht nicht
 *       noch einmal da; der letzte Satz schließt die Einheit ab. Die nächste
 *       Einheit ist wieder ungeteilt.
 *    8. Jede Übung wird an der Fassung gemessen, in der sie gemacht wurde
 *       (zwei Sätze ohne Hanteln sind fertig, auch wenn es mit drei wären).
 *    9. Ein liegen gelassener Heim-Teil ist Rückstand, kein „stand nicht da".
 *   10. Was im Büro liegen bleibt, kommt zu Hause mit Hanteln.
 *   11. Die Wahl „Bodyweight" mitten im Büro-Teil macht aus der Einheit wieder
 *       eine gewöhnliche; Abbrechen stellt sie zurück auf Hanteln.
 */
import { chromium } from 'playwright';
import { URL } from './umgebung.mjs';
import { naechsterSatz } from './saetze.mjs';

const browser = await chromium.launch();
const errs = [];
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };

/** Frischer Zustand = neuer Kontext (siehe CLAUDE.md, „Tests"). */
async function frisch(stand) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await ctx.route('**/rest/v1/**', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate((s) => localStorage.setItem('workout.state.v1', JSON.stringify(s)), {
    greeted: true, name: 'T', level: 'geuebt', shift: 0, log: {}, focus: 'cut', mode: 'db', ...stand,
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  return { ctx, page };
}
const ueber = (page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
const zustand = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('workout.state.v1')));
const N = (page) => page.evaluate(() => Number(document.querySelector('.hero-eyebrow').dataset.n));
/** Die Teilung der Einheit n: Kennungen und Namen beider Teile. */
const teile = (page, n) => page.evaluate(async (k) => {
  const { teilung, resolve } = await import('./js/plan.js');
  const t = teilung(k);
  const zeile = (m) => (it) => ({ id: it.id, sets: it.sets, name: resolve(it, m).name });
  return { buero: t.buero.map(zeile('bw')), heim: t.heim.map(zeile('db')) };
}, n);
const alleSaetze = async (page, ids) => {
  for (const id of ids) { while (await naechsterSatz(page, id)) { /* bis keiner mehr offen ist */ } }
  await page.waitForTimeout(300);
};

// --- 1. Ohne die Wahl ändert sich nichts ---------------------------------
{
  const { ctx, page } = await frisch({});
  const st = await zustand(page);
  check(!st.teilen, 'frisch: „Büro + Zuhause" ist aus');
  check(await page.locator('[data-act="buero-start"]').count() === 0
    && await page.locator('[data-act="start-session"]').count() === 1,
  'ohne die Wahl: ein Startknopf, kein Büro-Start');
  const n = await N(page);
  const gleich = await page.evaluate(async (k) => {
    const { progressOf, workoutByNo, einheitSicht } = await import('./js/plan.js');
    const { istGeteilt } = await import('./js/store.js');
    return {
      geteilt: istGeteilt(k), total: progressOf(k, 'db').total,
      summe: workoutByNo(k, 'db').ex.reduce((a, x) => a + x.sets, 0),
      sicht: einheitSicht(k, 'db').ex.length, ganz: workoutByNo(k, 'db').ex.length,
    };
  }, n);
  console.log('     ohne Wahl:', JSON.stringify(gleich));
  check(!gleich.geteilt && gleich.total === gleich.summe && gleich.sicht === gleich.ganz,
    'eine ungeteilte Einheit zählt und zeigt wie bisher');
  await ctx.close();
}

// --- 2. Die Zuordnung ------------------------------------------------------
for (const fokus of ['cut', 'standard']) {
  const { ctx, page } = await frisch({ focus: fokus, teilen: true });
  const z = await page.evaluate(async () => {
    const { PLAN } = await import('./js/data.js');
    const { teilung, exOf } = await import('./js/plan.js');
    const { bueroTauglich, bueroStange } = await import('./js/buero.js');
    const { EX_BY_ID } = await import('./js/uebung.js');
    let doppelt = 0; let fehlt = 0; let stangeImBuero = 0; let buero = 0; let heim = 0; let ohneBuero = 0;
    PLAN.forEach((w) => {
      const t = teilung(w.n);
      const b = new Set(t.buero.map((x) => x.id));
      const h = new Set(t.heim.map((x) => x.id));
      [...b].forEach((id) => { if (h.has(id)) doppelt++; if (bueroStange(id)) stangeImBuero++; });
      exOf(w, 'db').forEach((x) => { if (!b.has(x.id) && !h.has(x.id)) fehlt++; });
      buero += t.buero.length; heim += t.heim.length;
      if (!t.buero.length) ohneBuero++;
    });
    const name = (id) => EX_BY_ID.get(id).db.name;
    return {
      doppelt, fehlt, stangeImBuero, buero, heim, ohneBuero, einheiten: PLAN.length,
      regeln: {
        liegestuetz: bueroTauglich('floor-press') && bueroTauglich('fuesse-erhoehte-liegestuetze'),
        band: bueroTauglich('band-seitheben') && bueroTauglich('sz-curls'),
        waden: bueroTauglich('einbeiniges-stehendes-wadenheben'),
        stange: bueroTauglich('chin-ups') || bueroTauglich('pull-ups') || bueroTauglich('haengendes-knieheben'),
        last: bueroTauglich('goblet-squat') || bueroTauglich('einarmiges-kh-rudern') || bueroTauglich('rucksack-rudern'),
        boden: bueroTauglich('sliding-leg-curl'),
      },
      rudern: name('einarmiges-kh-rudern'),
    };
  });
  console.log(`     ${fokus}:`, JSON.stringify(z));
  check(z.doppelt === 0 && z.fehlt === 0,
    `${fokus}: in allen ${z.einheiten} Einheiten steht jede Übung an genau einem Ort`);
  check(z.stangeImBuero === 0, `${fokus}: nichts, was die Klimmzugstange braucht, steht im Büro`);
  check(z.buero > 0 && z.heim > 0 && z.ohneBuero === 0,
    `${fokus}: jede Einheit hat etwas fürs Büro (${z.buero} Auftritte im Büro, ${z.heim} zu Hause)`);
  if (fokus === 'cut') {
    check(z.regeln.liegestuetz && z.regeln.band && z.regeln.waden,
      'Liegestütze, Band-Übungen und Waden gehören ins Büro');
    check(!z.regeln.stange, 'Chin-ups, Pull-ups und hängendes Knieheben bleiben zu Hause');
    check(!z.regeln.last, `Goblet Squat, ${z.rudern} und Rucksack-Rudern bleiben zu Hause – „nie schwer genug"`);
    check(!z.regeln.boden, 'Sliding Leg Curl bleibt zu Hause – im Büro liegt Teppich');
  }
  await ctx.close();
}

// --- 3. Mehr → Womit trainierst du ---------------------------------------
{
  const { ctx, page } = await frisch({});
  await page.click('.tab[data-tab="settings"]');
  await page.waitForTimeout(200);
  check(await page.locator('#modus-teilen').count() === 1
    && await page.locator('#modus-teilen').getAttribute('aria-pressed') === 'false',
  'unter „Womit trainierst du" steht „Büro + Zuhause", nicht gewählt');
  check(await page.locator('.buero-liste').count() === 0, 'die Liste „Welche Übung wo" steht erst mit der Wahl da');
  await page.click('#modus-teilen');
  await page.waitForTimeout(200);
  let st = await zustand(page);
  check(st.teilen === true && st.mode === 'db', 'gewählt: Hanteln und dazu die Teilung');
  check(await page.locator('#modus-teilen').getAttribute('aria-pressed') === 'true'
    && await page.locator('[data-act="set-modus"][data-v="db"][data-teilen="0"]').getAttribute('aria-pressed') === 'false',
  'gewählt ist dann die dritte Wahl, nicht „Hanteln"');
  const zeilen = await page.locator('.buero-zeile').count();
  check(zeilen >= 15, `„Welche Übung wo" listet die Übungen des Plans (${zeilen})`);
  check(await page.locator('.buero-zeile[data-ex="chin-ups"] [data-act="buero-wahl"]').count() === 0
    && (await page.locator('.buero-zeile[data-ex="chin-ups"]').innerText()).includes('Klimmzugstange'),
  'Chin-ups: zu Hause, mit Grund, ohne Knopf – die Stange lässt sich nicht verlegen');
  const fp = page.locator('.buero-zeile[data-ex="floor-press"]');
  check(await fp.getAttribute('data-ort') === 'buero' && (await fp.innerText()).includes('Liegestütze'),
    'Floor Press steht im Büro, und die Zeile sagt, als was (Liegestütze)');
  await fp.locator('[data-act="buero-wahl"]').click();
  await page.waitForTimeout(150);
  st = await zustand(page);
  check(st.bueroWahl['floor-press'] === 'heim'
    && await page.locator('.buero-zeile[data-ex="floor-press"]').getAttribute('data-ort') === 'heim',
  'ein Tipp verlegt Floor Press nach Hause');
  await page.locator('.buero-zeile[data-ex="floor-press"] [data-act="buero-wahl"]').click();
  await page.waitForTimeout(150);
  st = await zustand(page);
  check(!('floor-press' in st.bueroWahl), 'ein zweiter Tipp nimmt die eigene Wahl zurück (wieder die Vorgabe)');
  const gs = page.locator('.buero-zeile[data-ex="goblet-squat"]');
  check((await gs.innerText()).includes('deutlich schwerer'), 'Goblet Squat: zu Hause, mit Grund');
  await gs.locator('[data-act="buero-wahl"]').click();
  await page.waitForTimeout(150);
  st = await zustand(page);
  check(st.bueroWahl['goblet-squat'] === 'buero', '… und lässt sich trotzdem ins Büro verlegen');
  // „Was da ist" hat dieselben zwei Knöpfe – Hanteln dort lässt die Teilung an.
  await page.click('#vorrat-db');
  await page.waitForTimeout(150);
  st = await zustand(page);
  check(st.teilen === true, '„Hanteln" unter „Was da ist" lässt „Büro + Zuhause" an');
  await page.click('[data-act="set-modus"][data-v="db"][data-teilen="0"]');
  await page.waitForTimeout(150);
  st = await zustand(page);
  check(st.teilen === false && st.mode === 'db', '„Hanteln" oben schaltet die Teilung wieder aus');
  await ctx.close();
}

// --- 4. bis 7. Ein Tag: Büro, dann zu Hause ---------------------------------
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  console.log('     Einheit', n, JSON.stringify(t));
  const gesamt = [...t.buero, ...t.heim].reduce((a, x) => a + x.sets, 0);
  const imBuero = t.buero.reduce((a, x) => a + x.sets, 0);

  // 4. Startseite
  check(await page.locator('[data-act="buero-start"]').count() === 1
    && await page.locator('[data-act="start-session"]').count() === 1,
  'Startseite: „Im Büro" und „Alles zu Hause"');
  const knopf = await page.locator('[data-act="buero-start"]').innerText();
  check(knopf.includes('Im Büro') && knopf.includes(`${imBuero} Sätze`),
    `der Büro-Knopf sagt, wie viel dort dran ist (${knopf.replace(/\s+/g, ' ').trim()})`);
  check(await ueber(page) <= 0, 'die Startseite bleibt eine Bildschirmseite (360×740)');
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  const vorab = await page.locator('.buero-vorab').innerText();
  check(t.buero.every((x) => vorab.includes(x.name)), 'die Übungsliste sagt vorab, was davon ins Büro geht');
  await page.click('[data-act="hide-list"]');
  await page.waitForTimeout(150);

  // 5. Im Büro
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  let kopf = await page.locator('.focus-count').innerText();
  check(kopf.includes(`Übung 1 von ${t.buero.length}`) && kopf.includes(`0/${gesamt} Sätze`),
    `Fokus im Büro: ${t.buero.length} Übungen, gezählt wird die ganze Einheit (${kopf.replace(/\s+/g, ' ').trim()})`);
  check(await page.locator('.focus-name').innerText() === t.buero[0].name,
    `die erste Übung ist eine fürs Büro, ohne Hanteln (${t.buero[0].name})`);
  let st = await zustand(page);
  check(st.log[n].teil === true && st.log[n].mode === 'bw' && st.mode === 'db',
    'die Einheit ist geteilt und im Büro; die Wahl unter Mehr bleibt Hanteln');
  await page.click('[data-act="focus-list"]');
  await page.waitForTimeout(150);
  const karten = await page.locator('article.ex .ex-name').allInnerTexts();
  check(karten.length === t.buero.length && t.buero.every((x) => karten.includes(x.name)),
    `Liste im Büro: nur die Karten fürs Büro (${karten.join(', ')})`);
  const rest = await page.locator('.buero-rest').innerText();
  check(t.heim.every((x) => rest.includes(x.name)) && rest.includes('Zu Hause weitermachen'),
    'darunter steht, was zu Hause bleibt – mit den Namen der Hantel-Fassung');
  check((await page.locator('.hero-badges').innerText()).includes('Im Büro'), 'das Abzeichen sagt „Im Büro"');
  check(await page.locator('[data-act="buero-ende"]').count() === 1
    && await page.locator('[data-act="finish-session"]').count() === 0,
  'der Knopf heißt „Büro-Teil beenden", nicht „Abschließen"');
  const kal = await page.evaluate(async (k) => {
    const { kalenderTermine } = await import('./js/kalender.js');
    const e = kalenderTermine().find((x) => x.n === k);
    return e ? { titel: e.titel, text: e.beschreibung, fertig: e.fertig } : null;
  }, n);
  console.log('     Kalender:', kal && kal.titel);
  check(!!kal && kal.titel.includes(`${t.buero.length + t.heim.length} Übungen · ${gesamt} Sätze`)
    && [...t.buero, ...t.heim].every((x) => kal.text.includes(x.name)) && !kal.fertig,
  'im Kalender steht die ganze Einheit, jede Übung in ihrer Fassung, offen');

  // 6. Ohne Netz weiter: Der Server ist ab hier für die Seite nicht mehr da.
  await ctx.route('**/*', (r) => r.abort());
  await alleSaetze(page, t.buero.map((x) => x.id));
  st = await zustand(page);
  check(st.session === null, 'ohne Netz: nach dem letzten Satz im Büro steht die Uhr');
  check(!st.log[n].done, 'die Einheit ist damit nicht abgeschlossen');
  const offenNoch = await page.evaluate(async (k) => {
    const { completedMode, progressOf } = await import('./js/plan.js');
    return { fertig: completedMode(k), p: progressOf(k, 'bw') };
  }, n);
  check(offenNoch.fertig === null && offenNoch.p.done === imBuero && offenNoch.p.total === gesamt && !offenNoch.p.erledigt,
    `gezählt: ${offenNoch.p.done} von ${offenNoch.p.total} – der Tag ist noch offen`);
  const start = await page.locator('.ov').innerText();
  check(start.includes('Büro-Teil fertig') && start.includes('Zu Hause weitermachen'),
    'die Startseite sagt „Büro-Teil fertig" und bietet „Zu Hause weitermachen"');
  check(await ueber(page) <= 0, '… und bleibt eine Bildschirmseite');
  check(Object.keys(st.log[n].soll || {}).length === t.buero.length + t.heim.length,
    'im Protokoll steht die ganze Einheit, auch der Heim-Teil');

  // 7. Zu Hause
  await page.click('[data-act="heim-weiter"]');
  await page.waitForTimeout(300);
  kopf = await page.locator('.focus-count').innerText();
  check(kopf.includes(`Übung 1 von ${t.heim.length}`) && kopf.includes(`${imBuero}/${gesamt} Sätze`),
    `Fokus zu Hause: ${t.heim.length} Übungen, das Büro zählt mit (${kopf.replace(/\s+/g, ' ').trim()})`);
  // Mit Hanteln stehen die Übungen in Rüst-Reihenfolge – die erste ist eine
  // des Heim-Teils, welche auch immer.
  check(t.heim.some((x) => x.name === undefined) === false
    && t.heim.map((x) => x.name).includes(await page.locator('.focus-name').innerText()),
  'die erste Übung zu Hause ist eine aus dem Heim-Teil, mit Hanteln');
  st = await zustand(page);
  check(st.log[n].mode === 'db' && st.log[n].teil === true && st.session && st.session.n === n,
    'die Einheit läuft wieder, zu Hause, und bleibt geteilt');
  await page.click('[data-act="focus-list"]');
  await page.waitForTimeout(150);
  const zuHause = await page.locator('article.ex .ex-name').allInnerTexts();
  check(zuHause.length === t.heim.length && t.heim.every((x) => zuHause.includes(x.name)),
    `Liste zu Hause: nur der Rest (${zuHause.join(', ')})`);
  const gemacht = await page.locator('.buero-gemacht').innerText();
  check(t.buero.every((x) => gemacht.includes(x.name)), 'darüber: was im Büro schon gemacht ist');
  check(await page.locator('[data-act="buero-zurueck"]').count() === 0,
    'kein Weg zurück ins Büro, wenn dort alles steht');
  await alleSaetze(page, t.heim.map((x) => x.id));
  st = await zustand(page);
  const ende = await page.evaluate(async (k) => {
    const { completedMode, progressOf, fertigOhneNacharbeit } = await import('./js/plan.js');
    const { workoutMode, istGeteilt } = await import('./js/store.js');
    return {
      fertig: completedMode(k), ohneNach: fertigOhneNacharbeit(k), bw: progressOf(k, 'bw'), db: progressOf(k, 'db'),
      naechste: workoutMode(k + 1), naechsteGeteilt: istGeteilt(k + 1),
    };
  }, n);
  console.log('     Ende:', JSON.stringify(ende));
  check(st.session === null && !!st.log[n].done, 'der letzte Satz zu Hause schließt die Einheit ab');
  check(!!ende.fertig && !!ende.ohneNach && ende.bw.complete && ende.db.complete && ende.db.total === gesamt,
    `abgeschlossen mit ${ende.db.done}/${ende.db.total} – aus beiden Fassungen gesehen dieselbe Einheit`);
  check(ende.naechste === 'db' && !ende.naechsteGeteilt && st.mode === 'db' && st.teilen === true,
    'die nächste Einheit steht wieder ungeteilt mit Hanteln da, die Wahl bleibt');
  const kalDanach = await page.evaluate(async (k) => {
    const { kalenderTermine } = await import('./js/kalender.js');
    return kalenderTermine().find((x) => x.n === k).fertig;
  }, n);
  check(kalDanach === true, 'und im Kalender ist sie jetzt fertig');
  await ctx.close();
}

// --- 8. Jede Übung in ihrer Fassung ----------------------------------------
{
  const { ctx, page } = await frisch({ teilen: true });
  const r = await page.evaluate(async () => {
    const { PLAN } = await import('./js/data.js');
    const { teilung, progressOf, workoutByNo, saetzeErledigt, einheitEx } = await import('./js/plan.js');
    const store = await import('./js/store.js');
    // Eine Einheit, in der eine Büro-Übung ohne Hanteln weniger Sätze hat als mit.
    const w = PLAN.find((x) => {
      const t = teilung(x.n);
      const db = new Map(einheitEx(x, 'db').map((it) => [it.id, it.sets]));
      return t.heim.length && t.buero.some((it) => db.has(it.id) && it.sets < db.get(it.id));
    });
    if (!w) return null;
    const n = w.n;
    store.bueroStart(n);
    let t = teilung(n);
    const db = new Map(einheitEx(w, 'db').map((it) => [it.id, it.sets]));
    const knapp = t.buero.find((it) => db.has(it.id) && it.sets < db.get(it.id));
    t.buero.forEach((it) => {
      for (let i = 0; i < it.sets; i++) store.updateSet(n, 'bw', it.id, it.sets, i, { done: true }, 0);
    });
    store.heimWeiter(n);
    t = teilung(n);
    t.heim.forEach((it) => {
      for (let i = 0; i < it.sets; i++) store.updateSet(n, 'db', it.id, it.sets, i, { done: true, w: '10' }, 0);
    });
    // Wie ein bloßer Wechsel der Variante es gezählt hätte: alles am Soll der Hantel-Fassung.
    const roh = workoutByNo(n, 'db').ex.reduce((a, it) => ({
      done: a.done + saetzeErledigt(n, it.id, it.sets), total: a.total + it.sets,
    }), { done: 0, total: 0 });
    return {
      n, knapp: { id: knapp.id, ohne: knapp.sets, mit: db.get(knapp.id) },
      geteilt: progressOf(n, 'db'), roh, heimSicht: teilung(n).heimSicht.map((it) => it.id),
    };
  });
  console.log('     Fassung:', JSON.stringify(r));
  check(!!r, 'es gibt eine Einheit, in der eine Büro-Übung ohne Hanteln weniger Sätze hat');
  if (r) {
    check(r.roh.done < r.roh.total,
      `am Soll der Hantel-Fassung fehlte ein Satz, den es im Büro nie gab (${r.knapp.id}: ${r.knapp.ohne} statt ${r.knapp.mit}; ${r.roh.done}/${r.roh.total})`);
    check(r.geteilt.complete && r.geteilt.done === r.geteilt.total,
      `geteilt gezählt ist die Einheit fertig (${r.geteilt.done}/${r.geteilt.total})`);
    check(!r.heimSicht.includes(r.knapp.id), 'und die Übung steht zu Hause nicht noch einmal da');
  }
  await ctx.close();
}

// --- 9. Ein liegen gelassener Heim-Teil ist Rückstand ----------------------
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  await alleSaetze(page, t.buero.map((x) => x.id));
  const r = await page.evaluate(async (k) => {
    const { PLAN } = await import('./js/data.js');
    const { offenInWoche } = await import('./js/plan.js');
    const store = await import('./js/store.js');
    // Was der Tagesabschluss am nächsten Morgen tut: abgeschlossen, wie sie liegt.
    store.markDone(k, store.workoutMode(k));
    const o = offenInWoche(PLAN[k]);
    return { summe: o.summe, her: o.herkunft.map((h) => [h.id, h.offen]) };
  }, n);
  console.log('     Rückstand:', JSON.stringify(r));
  check(r.summe > 0 && t.heim.every((x) => r.her.some(([id, offen]) => id === x.id && offen === x.sets)),
    'bleibt der Heim-Teil liegen, zählt er in derselben Woche als Rückstand – jede Übung mit ihren Sätzen');
  check(t.buero.every((x) => !r.her.some(([id]) => id === x.id)), 'der gemachte Büro-Teil ist kein Rückstand');
  await ctx.close();
}

// --- 10. Was im Büro liegen bleibt, kommt zu Hause mit Hanteln -------------
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  await alleSaetze(page, [t.buero[0].id]);
  let st = await zustand(page);
  check(!!st.session, 'eine Büro-Übung fertig, eine offen: die Einheit läuft im Büro weiter');
  await page.click('[data-act="focus-list"]');
  await page.waitForTimeout(150);
  await page.click('[data-act="buero-ende"]');
  await page.waitForTimeout(300);
  st = await zustand(page);
  check(st.session === null && !st.log[n].done, '„Büro-Teil beenden": Uhr steht, nichts abgeschlossen');
  const start = await page.locator('.ov').innerText();
  check(start.includes('Im Büro weitermachen') && start.includes('Zu Hause weitermachen'),
    'die Startseite bietet beide Wege: im Büro weiter oder zu Hause');
  check(await ueber(page) <= 0, '… auf einer Bildschirmseite');
  await page.click('[data-act="heim-weiter"]');
  await page.waitForTimeout(300);
  await page.click('[data-act="focus-list"]');
  await page.waitForTimeout(150);
  const hantelName = await page.evaluate(async (id) => (await import('./js/uebung.js')).EX_BY_ID.get(id).db.name, t.buero[1].id);
  const zuHause = await page.locator('article.ex .ex-name').allInnerTexts();
  check(zuHause.length === t.heim.length + 1 && zuHause.includes(hantelName),
    `zu Hause steht die offene Büro-Übung mit da, in der Hantel-Fassung (${hantelName})`);
  check(await page.locator('[data-act="buero-zurueck"]').count() === 1,
    'solange zu Hause nichts steht, gibt es den Weg zurück in den Büro-Teil');
  await page.click('[data-act="buero-zurueck"]');
  await page.waitForTimeout(200);
  st = await zustand(page);
  check(st.log[n].mode === 'bw' && st.log[n].teil === true, 'ein Tipp, und die Einheit ist wieder im Büro');
  await ctx.close();
}

// --- 11. Andere Wahl mitten im Büro-Teil; Abbrechen ------------------------
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  await naechsterSatz(page, t.buero[0].id);
  await page.click('.tab[data-tab="settings"]');
  await page.waitForTimeout(200);
  await page.click('[data-act="set-modus"][data-v="bw"][data-teilen="0"]');
  await page.waitForTimeout(200);
  let st = await zustand(page);
  check(st.teilen === false && st.mode === 'bw' && !st.log[n].teil && st.log[n].mode === 'bw',
    '„Bodyweight" mitten im Büro-Teil: die Einheit ist wieder eine gewöhnliche, ohne Hanteln');
  const ganz = await page.evaluate(async (k) => {
    const { einheitSicht, workoutByNo, progressOf } = await import('./js/plan.js');
    return { sicht: einheitSicht(k, 'bw').ex.length, alle: workoutByNo(k, 'bw').ex.length, done: progressOf(k, 'bw').done };
  }, n);
  check(ganz.sicht === ganz.alle && ganz.sicht === t.buero.length + t.heim.length && ganz.done === 1,
    `dann stehen alle ${ganz.alle} Übungen da, und der Satz von eben zählt`);
  await ctx.close();
}
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  await page.click('[data-act="focus-list"]');
  await page.waitForTimeout(150);
  page.once('dialog', (d) => d.accept());
  await page.click('[data-act="discard-session"]');
  await page.waitForTimeout(300);
  const st = await zustand(page);
  const e = st.log[n] || {};
  check(!e.teil && !e.mode && st.session === null, 'Abbrechen: die Einheit ist wieder ungeteilt, mit Hanteln');
  check(await page.locator('[data-act="buero-start"]').count() === 1, 'und die Startseite bietet wieder beide Starts');
  await ctx.close();
}

await browser.close();
errs.forEach((e) => console.log(e));
check(errs.length === 0, 'keine Fehler auf der Seite');
console.log(fails ? `\n${fails} Prüfung(en) gescheitert` : '\nalles grün');
