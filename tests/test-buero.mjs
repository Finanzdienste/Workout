/*
 * Büro + Zuhause: eine Einheit im Protokoll, zwei Workouts auf dem Bildschirm
 * (v279, v281).
 *
 *     „Hab im büro immer nichts zu tun und hab n einzelbüro und kann tun und
 *      lassen was ich will."
 *     „Ich denk mal, nicht jede Übung eignet sich fürs Büro oder? Meiner
 *      Erfahrung nach sind Flaschen usw zb für Rudern nie schwer genug.
 *      Liegestütze auf der anderen Seite kann man ja gut machen. Kann mans
 *      nicht so machen dass ich die Übungen bei denen es Sinn macht immer im
 *      Büro mach und die anderen zuhause?"
 *     „Find es sollte an Wochentagen schon voreingestellt sein und es sollten
 *      einfach zwei unabhängige Workouts sein. Bedeutet vormittags sieht man
 *      im dashboard nur das Büro Workout und abends wenn ich im Büro trainiert
 *      hab nur das was noch für abends übrig ist" (v281)
 *
 * Die Uhr ist gestellt (page.clock): Montag, 14.12.2026, 9 Uhr, wenn nichts
 * anderes dasteht.
 *
 * Geprüft wird:
 *
 *    1. Ohne die Wahl ändert sich nichts – ein Startknopf, keine Teilung.
 *    2. Die Zuordnung: Stange, schwere Hantelübungen und glatter Boden bleiben
 *       zu Hause; in jeder Einheit des Plans steht jede Übung genau an einem
 *       Ort.
 *    3. Mehr → Womit trainierst du: die dritte Wahl, und jede Übung lässt sich
 *       verlegen (nur die Stange nicht).
 *    4. Die Vorgabe des Tages: Montag bis Freitag vor 16 Uhr steht das
 *       Büro-Workout da (Startseite und Liste), ab 16 Uhr, am Wochenende und
 *       am Feiertag alles für zu Hause – der andere Weg ist der kleine Knopf.
 *       Am Wochenende und am Feiertag gibt es den nicht (v296: „Heute ist
 *       Sonntag. Da brauch ich den „Büro" Button nicht").
 *       Im Protokoll und im Kalender „Workout" ändert die Uhrzeit nichts.
 *    5. Im Büro: nur das Büro-Workout, ohne Hanteln, für sich gezählt; der
 *       Rest steht als Liste darunter und im Kalender.
 *    6. Ohne Netz: Der letzte Satz im Büro beendet das Büro-Workout, nicht den
 *       Tag – und auf der Startseite steht nur noch das für zu Hause.
 *    7. Zu Hause: der Rest mit Hanteln, für sich gezählt; der letzte Satz
 *       schließt den Tag ab. Die nächste Einheit ist wieder ungeteilt.
 *    8. Jede Übung wird an der Fassung gemessen, in der sie gemacht wurde.
 *    9. Bleibt das Workout zu Hause liegen, schließt der nächste Morgen den
 *       Tag: Das Büro-Workout bleibt gemacht, der Rest ist Rückstand.
 *   10. Was im Büro liegen bleibt, kommt zu Hause mit Hanteln.
 *   11. Der erste Haken in der Liste macht aus der Vorgabe ein Büro-Workout;
 *       „Alles zu Hause" startet die ganze Einheit mit Hanteln.
 *   12. Die Wahl „Bodyweight" mitten im Büro macht aus der Einheit wieder
 *       eine gewöhnliche; Abbrechen stellt sie zurück.
 *   13. „Heute zu Hause" (v282): Eine Übung des Büro-Workouts lässt sich für
 *       diesen einen Tag nach Hause verlegen – vor dem Start (nur die Ansicht),
 *       mitten im Büro (ohne Netz; war sie die letzte offene, ist das
 *       Büro-Workout damit zu Ende) und alle zusammen (dann ist die Einheit
 *       wieder eine ganze für zu Hause). Mit Weg zurück, und am nächsten Tag
 *       steht eine unberührte Einheit wieder wie eingestellt.
 *
 *     „Hab mein Band vergessen. Kann also Band seitheben nicht im Büro machen."
 *     „Hier würde es doch mehr sinn machen wenn ich die eine Übung dann
 *      einfach zuhause mach"
 */
import { chromium } from 'playwright';
import { URL } from './umgebung.mjs';
import { naechsterSatz } from './saetze.mjs';

const browser = await chromium.launch();
const errs = [];
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };

const MO_FRUEH = '2026-12-14T09:00:00';
const MO_ABEND = '2026-12-14T17:30:00';
const DI_FRUEH = '2026-12-15T09:00:00';
const SAMSTAG = '2026-12-12T10:00:00';
const SONNTAG = '2026-12-20T16:46:00';     // Tobis Bildschirmfoto zu v296
const WEIHNACHTEN = '2026-12-25T09:00:00'; // ein Freitag

/** Frischer Zustand = neuer Kontext (siehe CLAUDE.md, „Tests"), die Uhr gestellt. */
async function frisch(stand, wann = MO_FRUEH) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await ctx.route('**/rest/v1/**', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
  await page.clock.setFixedTime(new Date(wann));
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
    const { teilung, exOf, effDate } = await import('./js/plan.js');
    const { bueroTauglich, bueroStange, bueroTag } = await import('./js/buero.js');
    const { EX_BY_ID } = await import('./js/uebung.js');
    let doppelt = 0; let fehlt = 0; let stangeImBuero = 0; let buero = 0; let heim = 0; let ohneBuero = 0; let nurHeim = 0; let nurBuero = 0;
    PLAN.forEach((w) => {
      const t = teilung(w.n);
      const b = new Set(t.buero.map((x) => x.id));
      const h = new Set(t.heim.map((x) => x.id));
      [...b].forEach((id) => { if (h.has(id)) doppelt++; if (bueroStange(id)) stangeImBuero++; });
      exOf(w, 'db').forEach((x) => { if (!b.has(x.id) && !h.has(x.id)) fehlt++; });
      buero += t.buero.length; heim += t.heim.length;
      // Seit v297 gibt es Einheiten ganz für zu Hause – die mit den
      // Heimübungen, die auf dem Wochenende liegt (js/lage.js). An einem Tag
      // im Büro hat weiter jede etwas fürs Büro.
      if (!t.buero.length) { if (bueroTag(effDate(w))) ohneBuero++; else nurHeim++; }
      if (!t.heim.length && bueroTag(effDate(w))) nurBuero++;
    });
    const name = (id) => EX_BY_ID.get(id).db.name;
    return {
      doppelt, fehlt, stangeImBuero, buero, heim, ohneBuero, nurHeim, nurBuero, einheiten: PLAN.length,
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
    `${fokus}: jede Einheit an einem Tag im Büro hat etwas fürs Büro (${z.buero} Auftritte im Büro, ${z.heim} zu Hause)`);
  check(z.nurBuero >= 10, `${fokus}: seit v297 gibt es Tage ganz im Büro (${z.nurBuero}; ${z.nurHeim} Einheiten am Wochenende sind ganz für zu Hause)`);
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
  check((await page.locator('#modus-teilen + .small').innerText()).includes('Montag bis Freitag'),
    'die Erklärung sagt, wann das Büro-Workout von selbst dasteht');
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

// --- 4. Die Vorgabe des Tages (v281) ---------------------------------------
{
  const tage = await (async () => {
    const { ctx, page } = await frisch({ teilen: true });
    const r = await page.evaluate(async () => {
      const { bueroTag, feiertag } = await import('./js/buero.js');
      return {
        montag: bueroTag('2026-12-14'), dienstag: bueroTag('2026-12-15'), freitag: bueroTag('2026-12-18'),
        samstag: bueroTag('2026-12-12'), sonntag: bueroTag('2026-12-13'),
        feier: ['2027-01-01', '2027-03-26', '2027-03-29', '2026-05-01', '2027-05-06', '2027-05-17',
          '2028-10-03', '2026-12-25', '2028-12-26'].map((d) => feiertag(d)),
        kein: ['2026-12-24', '2026-12-31', '2027-03-28', '2027-05-07'].map((d) => feiertag(d)),
      };
    });
    await ctx.close();
    return r;
  })();
  check(tage.montag && tage.dienstag && tage.freitag && !tage.samstag && !tage.sonntag,
    'Büro-Tage sind Montag bis Freitag');
  check(tage.feier.every(Boolean) && !tage.kein.some(Boolean),
    'die neun bundesweiten Feiertage zählen nicht dazu (Karfreitag, Ostermontag, Himmelfahrt, Pfingstmontag gerechnet)');

  // Montag, 9 Uhr: das Büro-Workout steht da.
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  console.log('     Einheit', n, JSON.stringify(t));
  const imBuero = t.buero.reduce((a, x) => a + x.sets, 0);
  const zuHause = t.heim.reduce((a, x) => a + x.sets, 0);
  const gross = page.locator('.ov .btn-start');
  check(await gross.count() === 1 && await gross.getAttribute('data-act') === 'buero-start'
    && (await gross.innerText()).includes('Im Büro'),
  'Montag 9 Uhr: der große Knopf startet im Büro');
  const sub = await page.locator('.ov .hero-sub').allInnerTexts();
  check(sub[0].includes('Im Büro') && sub[0].includes(`${t.buero.length} Übungen`) && sub[0].includes(`${imBuero} Sätze`),
    `der Kopf zählt nur das Büro-Workout (${sub[0]})`);
  check(sub.length === 2 && sub[1].includes('Abends zu Hause') && sub[1].includes(`${zuHause} Sätze`),
    `darunter eine Zeile, was abends bleibt (${sub[1] || '–'})`);
  check(await page.locator('.ov [data-act="start-session"]').count() === 1
    && (await page.locator('.ov [data-act="start-session"]').innerText()).includes('Alles zu Hause')
    && !(await page.locator('.ov [data-act="start-session"]').getAttribute('class')).includes('btn-start'),
  'der kleine Knopf darunter: „Alles zu Hause"');
  check(await ueber(page) <= 0, 'die Startseite bleibt eine Bildschirmseite (360×740)');
  let st = await zustand(page);
  check(!st.log[n] || (!st.log[n].teil && !st.log[n].mode), 'im Protokoll steht dafür nichts – es ist eine Ansicht');
  const kalFrueh = await page.evaluate(async (k) => {
    const { kalenderTermine } = await import('./js/kalender.js');
    return JSON.stringify(kalenderTermine().find((x) => x.n === k));
  }, n);
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  const karten = await page.locator('article.ex .ex-name').allInnerTexts();
  check(karten.length === t.buero.length && t.buero.every((x) => karten.includes(x.name)),
    `die Übungsliste zeigt nur das Büro-Workout (${karten.join(', ')})`);
  check((await page.locator('.focus-count').innerText()).includes(`0/${imBuero} Sätze`)
    && (await page.locator('.hero-badges').innerText()).includes('Im Büro'),
  '… für sich gezählt, mit dem Abzeichen „Im Büro"');
  const rest = await page.locator('.buero-rest').innerText();
  check(t.heim.every((x) => rest.includes(x.name)) && rest.includes('Alles zu Hause'),
    'darunter steht, was zu Hause bleibt');
  check(await page.locator('.btn-row [data-act="buero-start"]').count() === 1,
    'und der Startknopf der Liste startet im Büro');
  await ctx.close();

  // Montag, 17:30: alles für zu Hause – und der Kalender ist derselbe.
  //
  // „Heute ist Sonntag. Da brauch ich den „Büro" Button nicht" (v296): Der
  // kleine Knopf „Im Büro starten" steht nur noch an einem Tag im Büro da –
  // am Montagabend ja (doch noch dort), am Samstag, Sonntag und am Feiertag
  // nicht. Bis v295 stand er an allen vieren.
  for (const [wann, name, imBuero] of [[MO_ABEND, 'Montag 17:30', true], [SAMSTAG, 'Samstag', false],
    [SONNTAG, 'Sonntag', false], [WEIHNACHTEN, 'Freitag, 25.12.', false]]) {
    const a = await frisch({ teilen: true }, wann);
    const k = await N(a.page);
    const knopf = a.page.locator('.ov .btn-start');
    const kopf = (await a.page.locator('.ov .hero-sub').allInnerTexts());
    check(await knopf.getAttribute('data-act') === 'start-session' && kopf.length === 1 && kopf[0].includes('Hanteln'),
      `${name}: der große Knopf startet alles zu Hause (${kopf[0]})`);
    if (imBuero) {
      check(await a.page.locator('.ov [data-act="buero-start"]').count() === 1
        && !(await a.page.locator('.ov [data-act="buero-start"]').getAttribute('class')).includes('btn-start'),
      `${name}: „Im Büro starten" bleibt als kleiner Knopf`);
    } else {
      check(await a.page.locator('[data-act="buero-start"]').count() === 0
        && await a.page.locator('.ov [data-act="start-session"]').count() === 1,
      `${name}: kein „Im Büro starten" – ein Startknopf, wie ohne Büro`);
      check((await knopf.innerText()).includes('Hanteln'), `${name}: … und der sagt „Start · Hanteln"`);
    }
    check(await ueber(a.page) <= 0, `${name}: eine Bildschirmseite`);
    {
      // In der Liste dasselbe: die Zeile „Im Büro gehen davon …" nur am Büro-Tag.
      await a.page.click('[data-act="show-list"]');
      await a.page.waitForTimeout(150);
      const zeile = await a.page.locator('.buero-vorab').count();
      check(zeile === (imBuero ? 1 : 0), `${name}: in der Liste ${imBuero ? 'steht' : 'steht nicht'}, was davon ins Büro ginge`);
      check(await a.page.locator('article.ex').count() >= 4
        && await a.page.locator('.btn-row [data-act="start-session"]').count() === 1
        && await a.page.locator('.btn-row [data-act="buero-start"]').count() === 0,
      `${name}: die Liste zeigt die ganze Einheit und startet sie zu Hause`);
    }
    if (wann === MO_ABEND) {
      const kalSpaet = await a.page.evaluate(async (x) => {
        const { kalenderTermine } = await import('./js/kalender.js');
        return JSON.stringify(kalenderTermine().find((y) => y.n === x));
      }, k);
      // Seit v291 steht im Kalender und in To Do nur, was zu Hause dran ist: morgens der Heimteil, ab 16 Uhr die ganze
      // Einheit (niemand ist mehr im Büro) – wie auf der Startseite. Bis v290 stand zu beiden Zeiten die ganze da.
      const f = JSON.parse(kalFrueh);
      const sp = JSON.parse(kalSpaet);
      const zahl = (x) => Number((/· (\d+) Übung/.exec(x.titel) || [0, NaN])[1]);
      check(k === n && zahl(f) === t.heim.length && t.heim.every((x) => f.beschreibung.includes(x.name))
        && !t.buero.some((x) => f.beschreibung.includes(x.name)),
      `im Kalender „Workout" steht um 9 Uhr nur, was zu Hause dran ist (${f.titel})`);
      check(zahl(sp) === t.buero.length + t.heim.length && sp.dauer >= f.dauer && !sp.fertig,
        `… und um 17:30 Uhr die ganze Einheit – zu Hause ist dann alles dran (${sp.titel})`);
    }
    await a.ctx.close();
  }

  // Sonntagabend: Die Einheit von morgen zeigt schon, was morgen früh dran ist.
  const so = await frisch({ teilen: true }, '2026-12-13T20:00:00');
  const vor = await so.page.evaluate(async () => {
    const { PLAN } = await import('./js/data.js');
    const { bueroVorgabe, effDate } = await import('./js/plan.js');
    const { bueroTag } = await import('./js/buero.js');
    const kommend = PLAN.filter((w) => effDate(w) > '2026-12-13').slice(0, 12);
    return kommend.map((w) => ({ tag: effDate(w), buero: bueroTag(effDate(w)), vorgabe: !!bueroVorgabe(w.n) }));
  });
  check(vor.length > 5 && vor.every((x) => x.buero === x.vorgabe) && vor.some((x) => x.vorgabe) && vor.some((x) => !x.vorgabe),
    `kommende Einheiten: an Büro-Tagen als Büro-Workout, am Wochenende nicht (${vor.filter((x) => x.vorgabe).length} von ${vor.length})`);
  await so.ctx.close();
}

// --- 5. bis 7. Ein Tag: Büro, dann zu Hause ---------------------------------
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  const gesamt = [...t.buero, ...t.heim].reduce((a, x) => a + x.sets, 0);
  const imBuero = t.buero.reduce((a, x) => a + x.sets, 0);
  const zuHauseSaetze = t.heim.reduce((a, x) => a + x.sets, 0);

  // 5. Im Büro
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  let kopf = await page.locator('.focus-count').innerText();
  check(kopf.includes(`Übung 1 von ${t.buero.length}`) && kopf.includes(`0/${imBuero} Sätze`),
    `Fokus im Büro: ${t.buero.length} Übungen, für sich gezählt (${kopf.replace(/\s+/g, ' ').trim()})`);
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
  check(await page.locator('[data-act="buero-ende"]').count() === 1
    && (await page.locator('[data-act="buero-ende"]').innerText()).includes('Büro-Workout beenden')
    && await page.locator('[data-act="finish-session"]').count() === 0,
  'der Knopf heißt „Büro-Workout beenden", nicht „Abschließen"');
  const kal = await page.evaluate(async (k) => {
    const { kalenderTermine } = await import('./js/kalender.js');
    const e = kalenderTermine().find((x) => x.n === k);
    return e ? { titel: e.titel, text: e.beschreibung, fertig: e.fertig } : null;
  }, n);
  console.log('     Kalender:', kal && kal.titel);
  check(!!kal && kal.titel.includes(`· ${t.heim.length} Übung`) && t.heim.every((x) => kal.text.includes(x.name))
    && !t.buero.some((x) => kal.text.includes(x.name)) && !kal.fertig,
  'im Kalender steht, was zu Hause dran ist (v291) – das Büro-Workout hat seine eigene Aufgabe im Büro –, offen');

  // 6. Ohne Netz weiter: Der Server ist ab hier für die Seite nicht mehr da.
  await ctx.route('**/*', (r) => r.abort());
  await page.click('[data-act="focus-back"]');
  await page.waitForTimeout(150);
  await alleSaetze(page, t.buero.map((x) => x.id));
  st = await zustand(page);
  check(st.session === null, 'ohne Netz: nach dem letzten Satz im Büro steht die Uhr');
  check(!st.log[n].done, 'der Tag ist damit nicht abgeschlossen');
  check(st.log[n].teil === true && st.log[n].mode === 'db', 'die Einheit steht jetzt auf „zu Hause"');
  const offenNoch = await page.evaluate(async (k) => {
    const { completedMode, progressOf, teilFortschritt } = await import('./js/plan.js');
    return { fertig: completedMode(k), p: progressOf(k, 'db'), tf: teilFortschritt(k, 'db') };
  }, n);
  check(offenNoch.fertig === null && offenNoch.p.done === imBuero && offenNoch.p.total === gesamt && !offenNoch.p.erledigt,
    `der Tag zählt ${offenNoch.p.done} von ${offenNoch.p.total} – noch offen`);
  check(offenNoch.tf.done === 0 && offenNoch.tf.total === zuHauseSaetze,
    `das Workout zu Hause zählt für sich: ${offenNoch.tf.done} von ${offenNoch.tf.total}`);
  let start = await page.locator('.ov').innerText();
  let sub = await page.locator('.ov .hero-sub').allInnerTexts();
  check(sub.length === 1 && sub[0].includes('Zu Hause') && sub[0].includes(`${t.heim.length} Übungen`) && sub[0].includes(`${zuHauseSaetze} Sätze`),
    `Startseite: nur noch, was für abends übrig ist (${sub[0]})`);
  check(start.includes('Im Büro gemacht') && start.includes(`${imBuero} Sätze`),
    'eine Zeile sagt, dass das Büro-Workout gemacht ist');
  const gross = page.locator('.ov .btn-start');
  check(await gross.count() === 1 && await gross.getAttribute('data-act') === 'start-session'
    && (await gross.innerText()).includes('Zu Hause') && !start.includes('fortsetzen'),
  'ein eigener Start „Zu Hause" – kein „Training fortsetzen"');
  check(await page.locator('.ov .ov-prog').count() === 0, 'und kein angefangener Fortschrittsbalken');
  check(await ueber(page) <= 0, '… auf einer Bildschirmseite');
  check(Object.keys(st.log[n].soll || {}).length === t.buero.length + t.heim.length,
    'im Protokoll steht der ganze Tag, auch der Heim-Teil');

  // 7. Abends zu Hause – die Uhr steht auf 17:30, neu geladen wird nicht
  // (ohne Netz gäbe es nichts zu laden).
  await page.clock.setFixedTime(new Date(MO_ABEND));
  await page.click('.tab[data-tab="stats"]');
  await page.waitForTimeout(100);
  await page.click('.tab[data-tab="dashboard"]');
  await page.waitForTimeout(150);
  sub = await page.locator('.ov .hero-sub').allInnerTexts();
  check(sub.length === 1 && sub[0].includes('Zu Hause'), `abends steht dasselbe da (${sub[0]})`);
  await page.click('.ov .btn-start');
  await page.waitForTimeout(300);
  kopf = await page.locator('.focus-count').innerText();
  check(kopf.includes(`Übung 1 von ${t.heim.length}`) && kopf.includes(`0/${zuHauseSaetze} Sätze`),
    `Fokus zu Hause: ${t.heim.length} Übungen, für sich gezählt (${kopf.replace(/\s+/g, ' ').trim()})`);
  check(t.heim.map((x) => x.name).includes(await page.locator('.focus-name').innerText()),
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
  await page.click('[data-act="focus-back"]');
  await page.waitForTimeout(150);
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
  check(st.session === null && !!st.log[n].done, 'der letzte Satz zu Hause schließt den Tag ab');
  check(!!ende.fertig && !!ende.ohneNach && ende.bw.complete && ende.db.complete && ende.db.total === gesamt,
    `abgeschlossen mit ${ende.db.done}/${ende.db.total} – aus beiden Fassungen gesehen dieselbe Einheit`);
  check(ende.naechste === 'db' && !ende.naechsteGeteilt && st.mode === 'db' && st.teilen === true,
    'die nächste Einheit steht im Protokoll wieder ungeteilt mit Hanteln da, die Wahl bleibt');
  const kalDanach = await page.evaluate(async (k) => {
    const { kalenderTermine } = await import('./js/kalender.js');
    return kalenderTermine().find((x) => x.n === k).fertig;
  }, n);
  check(kalDanach === true, 'und im Kalender ist der Tag jetzt fertig');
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

// --- 9. Abends nichts gemacht: der nächste Morgen ---------------------------
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  await alleSaetze(page, t.buero.map((x) => x.id));
  // Dienstag, 9 Uhr: Die App wird wieder geöffnet – der Tagesabschluss läuft.
  await page.clock.setFixedTime(new Date(DI_FRUEH));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const st = await zustand(page);
  const r = await page.evaluate(async (k) => {
    const { PLAN } = await import('./js/data.js');
    const { offenInWoche, completedMode, progressOf } = await import('./js/plan.js');
    const o = offenInWoche(PLAN[k]);
    return { summe: o.summe, her: o.herkunft.map((h) => [h.id, h.offen]), fertig: completedMode(k), p: progressOf(k, 'bw') };
  }, n);
  console.log('     Rückstand:', JSON.stringify(r), 'done:', st.log[n].done);
  const imBuero = t.buero.reduce((a, x) => a + x.sets, 0);
  check(!!st.log[n].done && !!r.fertig, 'am nächsten Morgen ist der Tag von selbst abgeschlossen – das Büro-Workout bleibt gemacht');
  check(r.p.done === imBuero, `mit dem, was stand: ${r.p.done} von ${r.p.total} Sätzen`);
  check(r.summe > 0 && t.heim.every((x) => r.her.some(([id, offen]) => id === x.id && offen === x.sets)),
    'das Workout zu Hause zählt in derselben Woche als Rückstand – jede Übung mit ihren Sätzen');
  check(t.buero.every((x) => !r.her.some(([id]) => id === x.id)), 'das gemachte Büro-Workout ist kein Rückstand');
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
  check(!!st.session, 'eine Büro-Übung fertig, eine offen: das Büro-Workout läuft weiter');
  await page.click('[data-act="focus-list"]');
  await page.waitForTimeout(150);
  await page.click('[data-act="buero-ende"]');
  await page.waitForTimeout(300);
  st = await zustand(page);
  check(st.session === null && !st.log[n].done && st.log[n].mode === 'db' && st.log[n].teil === true,
    '„Büro-Workout beenden": Uhr steht, nichts abgeschlossen, weiter geht es zu Hause');
  const start = await page.locator('.ov').innerText();
  const sub = await page.locator('.ov .hero-sub').allInnerTexts();
  // Wie viele im Büro offen blieben, hängt an der Einheit: Mit der Verteilung
  // von v297 hat die erste im Cut drei Übungen fürs Büro, vorher zwei.
  const liegen = t.buero.slice(1);
  check(liegen.length >= 1 && sub[0].includes('Zu Hause') && sub[0].includes(`${t.heim.length + liegen.length} Übungen`) && start.includes('Im Büro gemacht'),
    `die Startseite zeigt das Workout für zu Hause, mit dem, was im Büro offen blieb (${sub[0]})`);
  check(await ueber(page) <= 0, '… auf einer Bildschirmseite');
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  const hantelNamen = await page.evaluate(async (ids) => {
    const { EX_BY_ID } = await import('./js/uebung.js');
    return ids.map((id) => EX_BY_ID.get(id).db.name);
  }, liegen.map((x) => x.id));
  const zuHause = await page.locator('article.ex .ex-name').allInnerTexts();
  check(zuHause.length === t.heim.length + liegen.length && hantelNamen.every((x) => zuHause.includes(x)),
    `zu Hause steht, was im Büro offen blieb, mit da – in der Hantel-Fassung (${hantelNamen.join(', ')})`);
  check(await page.locator('[data-act="buero-zurueck"]').count() === 1,
    'solange zu Hause nichts steht, gibt es den Weg zurück ins Büro-Workout');
  await page.click('[data-act="buero-zurueck"]');
  await page.waitForTimeout(200);
  st = await zustand(page);
  check(st.log[n].mode === 'bw' && st.log[n].teil === true, 'ein Tipp, und die Einheit ist wieder im Büro');
  await page.click('[data-act="hide-list"]');
  await page.waitForTimeout(150);
  const zurueck = await page.locator('.ov').innerText();
  check(zurueck.includes('Im Büro weitermachen') && zurueck.includes('Zu Hause weitermachen'),
    'die Startseite bietet dann beide Wege: im Büro weiter oder zu Hause');
  await ctx.close();
}

// --- 10b. Halb im Büro: die Sätze von dort stehen zu Hause abgehakt da (v300) --
//
//     „Die Sätze die ich im Büro schon gemacht hab, müssten doch eigentlich
//      schon abgehakt sein hier"
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  const u = t.buero[0];
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  for (let k = 0; k < u.sets - 1; k += 1) await naechsterSatz(page, u.id);
  await page.click('[data-act="focus-list"]');
  await page.waitForTimeout(150);
  await page.click('[data-act="buero-ende"]');
  await page.waitForTimeout(300);
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  const blick = () => page.evaluate(async ([k, id]) => {
    const { saetzeErledigt } = await import('./js/plan.js');
    const store = await import('./js/store.js');
    const e = store.getState().log[k];
    const art = [...document.querySelectorAll('article.ex')].find((a) => a.querySelector(`[data-ex="${id}"]`));
    const zahl = (m) => ((e[m] || {})[id] || []).filter((x) => x.done).length;
    return {
      an: art.querySelectorAll('.ex-sets .fremd').length, offen: art.querySelectorAll('.ex-sets [aria-pressed="false"]').length,
      text: (art.querySelector('.ex-anderswo') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim(),
      gezaehlt: saetzeErledigt(k, id, 9), bw: zahl('bw'), db: zahl('db'),
    };
  }, [n, u.id]);
  const vorher = await blick();
  console.log('     halb im Büro:', JSON.stringify(vorher));
  check(vorher.an === u.sets - 1 && vorher.offen >= 1 && vorher.offen <= 2 && vorher.bw === u.sets - 1 && vorher.db === 0,
    `zu Hause: ${vorher.an} von ${u.sets} Sätzen stehen abgehakt da, einer ist offen – im Protokoll bleiben sie im Büro`);
  check(/im Büro gemacht/.test(vorher.text), `darunter steht, wo („${vorher.text}")`);
  await page.locator('.ex-sets .fremd').first().click();
  await page.waitForTimeout(150);
  check((await blick()).gezaehlt === u.sets - 1, 'ein Tipp auf einen solchen Haken ändert nichts');
  await naechsterSatz(page, u.id);
  await page.waitForTimeout(300);
  const nachher = await page.evaluate(async ([k, id, s]) => (await import('./js/plan.js')).saetzeErledigt(k, id, s), [n, u.id, 9]);
  check(nachher === u.sets, 'mit dem einen offenen Satz ist die Übung fertig');
  await ctx.close();
}

// --- 11. Der erste Haken in der Liste; „Alles zu Hause" ---------------------
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  await naechsterSatz(page, t.buero[0].id);
  await page.waitForTimeout(200);
  const st = await zustand(page);
  const bw = Object.values((st.log[n].bw || {})[t.buero[0].id] || []).filter((x) => x && (x.done || x.seite)).length;
  const db = Object.values(st.log[n].db || {}).flat().filter((x) => x && (x.done || x.seite)).length;
  check(st.log[n].teil === true && st.log[n].mode === 'bw' && bw === 1 && db === 0,
    'ein Haken in der Liste des Büro-Workouts: Die Einheit ist geteilt, der Satz steht ohne Hanteln');
  await ctx.close();
}
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  const gesamt = [...t.buero, ...t.heim].reduce((a, x) => a + x.sets, 0);
  await page.click('.ov [data-act="start-session"]');
  await page.waitForTimeout(300);
  const kopf = await page.locator('.focus-count').innerText();
  let st = await zustand(page);
  check(kopf.includes(`Übung 1 von ${t.buero.length + t.heim.length}`) && kopf.includes(`0/${gesamt} Sätze`)
    && !(st.log[n] || {}).teil && st.session && st.session.n === n,
  `„Alles zu Hause" am Montagmorgen: die ganze Einheit mit Hanteln (${kopf.replace(/\s+/g, ' ').trim()})`);
  await page.click('[data-act="focus-list"]');
  await page.waitForTimeout(150);
  const karten = await page.locator('article.ex .ex-name').count();
  check(karten === t.buero.length + t.heim.length, `und ihre Liste zeigt alle ${karten} Übungen – solange sie läuft, gilt die Vorgabe nicht`);
  await ctx.close();
}

// --- 12. Andere Wahl mitten im Büro; Abbrechen ------------------------------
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
  const st = await zustand(page);
  check(st.teilen === false && st.mode === 'bw' && !st.log[n].teil && st.log[n].mode === 'bw',
    '„Bodyweight" mitten im Büro: die Einheit ist wieder eine gewöhnliche, ohne Hanteln');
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
  check(!e.teil && !e.mode && st.session === null, 'Abbrechen: im Protokoll ist die Einheit wieder ungeteilt, mit Hanteln');
  check(await page.locator('.ov .btn-start').getAttribute('data-act') === 'buero-start',
    'und die Startseite zeigt wieder das Büro-Workout des Tages');
  await ctx.close();
}

// --- 13. „Heute zu Hause" (v282) --------------------------------------------
const hantelName = (page, id) => page.evaluate(async (k) => (await import('./js/uebung.js')).EX_BY_ID.get(k).db.name, id);
const verlegen = async (page, id) => {
  await page.click(`[data-act="heim-heute"][data-ex="${id}"]`);
  await page.waitForTimeout(300);
};
// 13a. Vor dem Start: nur die Ansicht ändert sich, im Protokoll steht nichts.
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  check(t.buero.length >= 2, `die Einheit hat mindestens zwei Übungen fürs Büro (${t.buero.length})`);
  const weg = t.buero[t.buero.length - 1];
  const name = await hantelName(page, weg.id);
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  check(await page.locator('[data-act="heim-heute"]').count() === t.buero.length,
    `Liste des Büro-Workouts: an jeder der ${t.buero.length} Übungen steht „Heute zu Hause machen"`);
  await page.click(`.ex-head[data-ex="${weg.id}"]`);
  await page.waitForTimeout(150);
  await verlegen(page, weg.id);
  let st = await zustand(page);
  check(JSON.stringify((st.heimHeute[n] || {}).ex) === JSON.stringify([weg.id]) && st.heimHeute[n].tag === '2026-12-14',
    `ein Tipp: gemerkt ist die eine Übung für diesen Tag (${JSON.stringify(st.heimHeute)})`);
  check(!st.log[n] || (!st.log[n].teil && !st.log[n].mode), 'im Protokoll steht weiter nichts – es bleibt eine Ansicht');
  check(JSON.stringify(st.bueroWahl || {}) === '{}', 'die Zuordnung unter Mehr ist unberührt');
  let karten = await page.locator('article.ex .ex-name').allInnerTexts();
  check(karten.length === t.buero.length - 1 && !karten.includes(weg.name),
    `im Büro-Workout steht sie nicht mehr (${karten.join(', ')})`);
  const rest = page.locator('.buero-rest');
  check((await rest.innerText()).includes(name)
    && await rest.locator(`[data-act="heim-heute-zurueck"][data-ex="${weg.id}"]`).count() === 1,
  `unter „Zu Hause, mit Hanteln" steht sie mit dem Weg zurück (${name})`);
  const t2 = await teile(page, n);
  check(t2.buero.length === t.buero.length - 1 && t2.heim.length === t.heim.length + 1
    && t2.heim.some((x) => x.id === weg.id),
  'gerechnet: eine Übung weniger im Büro, eine mehr zu Hause');
  const kal = await page.evaluate(async (k) => {
    const { kalenderTermine } = await import('./js/kalender.js');
    const e = kalenderTermine().find((x) => x.n === k);
    return e ? { titel: e.titel, text: e.beschreibung } : null;
  }, n);
  check(!!kal && kal.titel.includes(`· ${t.heim.length + 1} Übung`) && kal.text.includes(name),
    `im Kalender und in To Do steht eine Übung mehr für zu Hause (v291: nur der Heimteil – ${kal && kal.titel})`);
  await page.click('[data-act="hide-list"]');
  await page.waitForTimeout(150);
  const sub = await page.locator('.ov .hero-sub').allInnerTexts();
  check(sub[0].includes(`${t.buero.length - 1} Übung`) && sub[1].includes(`${t.heim.length + 1} Übungen`),
    `Startseite: ${sub[0]} / ${sub[1]}`);
  check(await ueber(page) <= 0, '… auf einer Bildschirmseite');
  // Der Weg zurück
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  await page.click(`[data-act="heim-heute-zurueck"][data-ex="${weg.id}"]`);
  await page.waitForTimeout(300);
  st = await zustand(page);
  karten = await page.locator('article.ex .ex-name').allInnerTexts();
  check(!st.heimHeute[n] && karten.length === t.buero.length && karten.includes(weg.name),
    '„Doch im Büro": Sie steht wieder im Büro-Workout, gemerkt ist nichts mehr');
  // Am nächsten Tag gilt es nicht mehr, solange nichts trainiert ist. (Die
  // Karte ist noch aufgeklappt.)
  await verlegen(page, weg.id);
  await page.clock.setFixedTime(new Date(DI_FRUEH));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const n3 = await N(page);
  const t3 = await teile(page, n3);
  // Welche Übungen am Dienstag dastehen, hängt an den Terminen der Woche
  // (js/lage.js, v297) – geprüft wird, dass nichts mehr verlegt ist.
  const verlegt3 = await page.evaluate(async (k) => (await import('./js/plan.js')).teilung(k).verlegt.length, n3);
  check(n3 === n && t3.buero.length >= 2 && verlegt3 === 0 && !t3.heim.some((x) => x.id === weg.id),
    'Dienstag, nichts trainiert: Die Einheit steht wieder wie eingestellt – verlegt war nur für Montag');
  await ctx.close();
}
// 13b. Mitten im Büro, ohne Netz: die letzte offene verlegt – das Büro-Workout ist zu Ende.
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  const weg = t.buero[t.buero.length - 1];
  const name = await hantelName(page, weg.id);
  const davor = t.buero.slice(0, -1);
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  await ctx.route('**/*', (r) => r.abort());
  const unten = await page.evaluate(() => {
    const k = document.querySelector('.heim-heute');
    const s = document.querySelector('.focus-sets');
    return !!k && !!s && !!(s.compareDocumentPosition(k) & 4);
  });
  check(unten, 'Fokusansicht im Büro: der Knopf steht unter den Satz-Knöpfen');
  await alleSaetze(page, davor.map((x) => x.id));
  let st = await zustand(page);
  check(!!st.session && await page.locator('.focus-name').innerText() === weg.name,
    `alle bis auf die letzte gemacht: das Büro-Workout läuft, dran ist ${weg.name}`);
  await naechsterSatz(page, weg.id);
  await page.waitForTimeout(400);
  // Die Pause nach dem Satz kann über der Karte liegen – über die Liste geht es immer.
  await page.evaluate(() => { const b = document.querySelector('[data-act="rest-skip"]'); if (b) b.click(); });
  await page.waitForTimeout(200);
  await verlegen(page, weg.id);
  st = await zustand(page);
  check(st.session === null && !st.log[n].done && st.log[n].teil === true && st.log[n].mode === 'db',
    'ohne Netz: die letzte offene verlegt – die Uhr steht, der Tag bleibt offen, weiter geht es zu Hause');
  const sub = await page.locator('.ov .hero-sub').allInnerTexts();
  const start = await page.locator('.ov').innerText();
  check(sub[0].includes('Zu Hause') && sub[0].includes(`${t.heim.length + 1} Übungen`) && start.includes('Im Büro gemacht'),
    `Startseite: das Workout für zu Hause, mit der verlegten Übung (${sub[0]})`);
  const zahl = await page.evaluate(async (k) => {
    const { progressOf, teilFortschritt, teilung } = await import('./js/plan.js');
    const tt = teilung(k);
    return { p: progressOf(k, 'db'), tf: teilFortschritt(k, 'db'), heim: tt.heim.reduce((a, x) => a + x.sets, 0) };
  }, n);
  const imBuero = davor.reduce((a, x) => a + x.sets, 0);
  check(zahl.p.done === imBuero + 1 && zahl.p.total === imBuero + zahl.heim && zahl.tf.done === 1,
    `der angefangene Satz zählt mit: ${zahl.p.done} von ${zahl.p.total}, zu Hause ${zahl.tf.done} von ${zahl.tf.total}`);
  check(Object.keys(st.log[n].soll || {}).length === t.buero.length + t.heim.length,
    'im Protokoll steht der ganze Tag');
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  const zuHause = await page.locator('article.ex .ex-name').allInnerTexts();
  check(zuHause.length === t.heim.length + 1 && zuHause.includes(name),
    `zu Hause steht sie in der Hantel-Fassung da (${name})`);
  check(await page.locator('.buero-verlegt [data-act="heim-heute-zurueck"]').count() === 1,
    'solange zu Hause nichts steht, gibt es den Weg zurück');
  await page.click('.buero-verlegt [data-act="heim-heute-zurueck"]');
  await page.waitForTimeout(300);
  st = await zustand(page);
  check(st.log[n].mode === 'bw' && st.log[n].teil === true && !st.heimHeute[n],
    '„Doch im Büro": Die Einheit ist wieder im Büro, die Übung wieder dort');
  // Noch einmal verlegen und zu Hause alles machen: Der Tag ist fertig.
  await page.click(`.ex-head[data-ex="${weg.id}"]`);
  await page.waitForTimeout(150);
  await verlegen(page, weg.id);
  st = await zustand(page);
  check(st.log[n].mode === 'db', 'wieder verlegt (ohne laufende Uhr): die Einheit steht auf „zu Hause"');
  await page.click('[data-act="hide-list"]');
  await page.waitForTimeout(150);
  await page.click('.ov .btn-start');
  await page.waitForTimeout(300);
  const t2 = await teile(page, n);
  await alleSaetze(page, t2.heim.map((x) => x.id));
  await page.waitForTimeout(400);
  const ende = await page.evaluate(async (k) => {
    const { completedMode, progressOf } = await import('./js/plan.js');
    return { fertig: completedMode(k), p: progressOf(k, 'db') };
  }, n);
  check(ende.fertig === 'db' && ende.p.complete,
    `zu Hause alles gemacht: Der Tag ist abgeschlossen (${ende.p.done}/${ende.p.total})`);
  await ctx.close();
}
// 13c. Alles verlegt, nichts gemacht: Die Einheit ist wieder eine ganze für zu Hause.
{
  const { ctx, page } = await frisch({ teilen: true });
  const n = await N(page);
  const t = await teile(page, n);
  await page.click('[data-act="buero-start"]');
  await page.waitForTimeout(300);
  for (let i = 0; i < t.buero.length; i++) {
    const id = await page.locator('.heim-heute [data-act="heim-heute"]').getAttribute('data-ex');
    await verlegen(page, id);
  }
  let st = await zustand(page);
  const e = st.log[n] || {};
  check(st.session === null && !e.teil && !e.mode && st.heimHeute[n].ex.length === t.buero.length,
    'jede Büro-Übung verlegt, kein Satz gemacht: die Uhr steht, die Einheit ist ungeteilt');
  const gross = page.locator('.ov .btn-start');
  const sub = await page.locator('.ov .hero-sub').allInnerTexts();
  check(await gross.getAttribute('data-act') === 'start-session' && sub.length === 1
    && sub[0].includes(`${t.buero.length + t.heim.length} Übungen`),
  `Startseite: das ganze Training für zu Hause (${sub[0]})`);
  await page.click('[data-act="show-list"]');
  await page.waitForTimeout(150);
  check(await page.locator('article.ex').count() === t.buero.length + t.heim.length
    && await page.locator('.buero-verlegt [data-act="heim-heute-zurueck"]').count() === t.buero.length,
  'die Liste zeigt alle Übungen mit Hanteln, und oben steht der Weg zurück');
  await page.locator('.buero-verlegt [data-act="heim-heute-zurueck"]').first().click();
  await page.waitForTimeout(300);
  st = await zustand(page);
  check(st.heimHeute[n].ex.length === t.buero.length - 1 && await page.locator('article.ex').count() === 1,
    'eine zurückgeholt: Es steht wieder ein Büro-Workout da, mit dieser einen Übung');
  // Eine fertige Übung bietet den Knopf nicht mehr an.
  const id = await page.locator('article.ex .ex-head').getAttribute('data-ex');
  await alleSaetze(page, [id]);
  check(await page.locator(`[data-act="heim-heute"][data-ex="${id}"]`).count() === 0,
    'an einer fertigen Übung steht kein „Heute zu Hause machen"');
  await ctx.close();
}

await browser.close();
errs.forEach((e) => console.log(e));
check(errs.length === 0, 'keine Fehler auf der Seite');
console.log(fails ? `\n${fails} Prüfung(en) gescheitert` : '\nalles grün');
