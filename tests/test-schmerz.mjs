/*
 * „Wenn etwas weh tut": von einer Stelle am Körper zu einer Folge im Plan.
 *
 *     „Okay also ich will nicht je Übung die Auswahl haben zwischen zwei
 *      Übungen. Viel mehr soll man bestimmte Schmerzen oder so die man bei
 *      bestimmten Übungen hat unter Krankheiten abhaken können bzw es soll bei
 *      der Übung ein Erklärungstext stehen was man machen soll wenn man
 *      schmerzen in bestimmten Bereichen hat. Wenn da rauskommt dass die Übung
 *      einfach nicht für einen geeignet ist dann soll sie natürlich ganz raus"
 *
 * Drei Schritte, und geprüft wird jeder einzeln – vor allem der dritte, denn
 * er ist der, an dem so etwas sonst eine Attrappe ist:
 *
 *   1. An der Übung steht, wo es weh tun kann und was dann zu tun ist.
 *   2. Wo es dafür eine Beschwerde gibt, führt ein Knopf dorthin.
 *   3. Nach dem Antippen ist die Übung wirklich aus dem Plan – überall, nicht
 *      nur an dieser Karte, und nicht nur in der Anzeige.
 *
 * Dazu die Gegenrichtung, die leicht vergessen wird: Jede Beschwerde, auf die
 * ein Schmerz-Eintrag zeigt, muss die Übung auch wirklich sperren. Ein Knopf,
 * der eine Beschwerde anhakt, die diese Übung gar nicht betrifft, sähe aus wie
 * eine Hilfe und wäre keine.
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

// --- 1. Der Katalog: jeder Eintrag ist vollständig und zeigt ins Leere ---
const katalog = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const { INJURIES, gesperrt } = await import('./js/injuries.js');
  const inj = new Map(INJURIES.map((i) => [i.id, i]));
  const raus = [];
  EXERCISES.forEach((e) => {
    (e.schmerz || []).forEach((s) => {
      (s.verletzung || []).forEach((v) => {
        // Ein Eintrag, der nur in einem Modus steht (`modus`), muss dort
        // sperren; einer für beide in beiden.
        const modi = s.modus ? [s.modus] : ['db', 'bw'];
        raus.push({
          ex: e.id,
          ort: s.ort + (s.modus ? ` (${s.modus})` : ''),
          inj: v,
          gibtEs: inj.has(v),
          // Der Kern: Die Beschwerde muss genau diese Übung sperren.
          sperrt: inj.has(v) && modi.every((m) => gesperrt([v], m).has(e.id)),
          ersatz: (inj.get(v) || { swap: {} }).swap[e.id] || null,
        });
      });
    });
  });
  return {
    zeilen: raus,
    mitSchmerz: EXERCISES.filter((e) => (e.schmerz || []).length).map((e) => e.id),
    unvollstaendig: EXERCISES.flatMap((e) => (e.schmerz || [])
      .filter((s) => !s.ort || !s.text || s.text.length < 80)
      .map((s) => `${e.id}/${s.ort}`)),
  };
});
console.log('     Übungen mit Schmerz-Einträgen:', katalog.mitSchmerz.length);

// **Jede Übung, die im Plan steht, braucht einen.** Das ist die eigentliche
// Regel und nicht eine Zahl: Ein Mechanismus, der bei vier von fünfundzwanzig
// Übungen greift, ist keiner – wer beim Seitheben etwas spürt, findet dort
// nichts und lernt, dass es sich nicht lohnt nachzusehen. Gemessen war der
// Stand genau so, bevor die fehlenden geschrieben wurden.
//
// Deshalb schlägt dieses Tor an, wenn eine Übung neu in einen Plan kommt und
// keinen Eintrag hat. Das ist beabsichtigt und keine Schikane: Eine Übung
// aufzunehmen, ohne zu sagen, was zu tun ist wenn sie weh tut, ist halb fertig.
//
// Je Modus: Seit Einträge nur in einem Modus gelten können, reicht es nicht,
// dass die Übung irgendeinen hat – beim Floor Press galten alle nur für die
// Stange, und die Liegestütze im Bodyweight-Modus standen ohne da.
const ohneEintrag = await page.evaluate(async () => {
  const { PLAN, EXERCISES } = await import('./js/data.js');
  const drin = new Set();
  PLAN.forEach((w) => w.ex.forEach((it) => drin.add(it.id)));
  const fehlt = [];
  ['db', 'bw'].forEach((m) => {
    const mit = new Set(EXERCISES.filter((e) => (e.schmerz || [])
      .some((s) => !s.modus || s.modus === m)).map((e) => e.id));
    drin.forEach((id) => { if (!mit.has(id)) fehlt.push(`${id} (${m})`); });
  });
  return fehlt;
});
check(ohneEintrag.length === 0,
  `jede Übung im Plan hat einen Schmerz-Eintrag${ohneEintrag.length
    ? ` – es fehlen: ${ohneEintrag.join(', ')}` : ` (${katalog.mitSchmerz.length} im Katalog)`}`);
check(katalog.unvollstaendig.length === 0,
  `jeder Eintrag hat Stelle und einen Text, der etwas sagt (${katalog.unvollstaendig.join(', ') || 'alle'})`);
katalog.zeilen.forEach((z) => {
  check(z.gibtEs, `${z.ex}/${z.ort} → ${z.inj}: die Beschwerde gibt es`);
  check(z.sperrt,
    `und sie sperrt ${z.ex} wirklich${z.ersatz ? ` (Ersatz: ${z.ersatz})` : ' (ersatzlos)'}`);
});

// --- 2. Die Zeile steht an der Karte ------------------------------------
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('greeted', true);
  store.setSetting('name', 'T');
  store.clearInjuries();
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
  const w = PLAN.find((x) => x.ex.some((e) => e.id === 'einarmiges-kh-rudern'));
  return { n: w.n, d: daysBetween(todayISO(), effDate(w)) };
});
const zielN = ziel.n;
const wann = (d) => (d === 0 ? 'Heute' : d === 1 ? 'Morgen' : d === -1 ? 'Gestern'
  : d > 1 ? `in ${d} Tagen` : `vor ${-d} Tagen`);
const hinZurEinheit = async (wozu) => {
  for (let k = 0; k < 25; k++) {
    if (await page.locator(`.hero-eyebrow[data-n="${zielN}"]`).count()) break;
    await page.locator('[data-act="nav-workout"][data-delta="1"]').first().click();
    await page.waitForTimeout(200);
  }
  const braue = ((await page.locator(`.hero-eyebrow[data-n="${zielN}"]`).first()
    .textContent({ timeout: 1500 }).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  check(braue === `T · ${wann(ziel.d)}`,
    `${wozu}: bei der Einheit mit dem Rudern (data-n="${zielN}"), oben das Wann und keine Nummer („${braue}")`);
};
await hinZurEinheit('vor dem Anhaken');
await page.locator('[data-act="show-list"]').first().click();
await page.waitForTimeout(400);
const karte = page.locator('.ex').filter({ hasText: 'Langhantelrudern' }).first();
await karte.locator('.ex-head').click();
await page.waitForTimeout(300);

const stellen = await karte.locator('.schmerz-h').allTextContents();
console.log('     Stellen an der Karte:', stellen.map((x) => x.replace(/\s+/g, ' ').trim()).join(' | '));
check(stellen.some((x) => /Unterer Rücken/.test(x)),
  'an der Rudern-Karte steht „Unterer Rücken" als Stelle');
// Zugeklappt ist zugeklappt: Der Text kostet sonst jedem Satz eine
// Bildschirmhöhe, und gelesen wird er einmal.
check(await karte.locator('.schmerz-b').count() === 0,
  'und zugeklappt steht dort nur die Zeile, nicht der ganze Text');

await karte.locator('.schmerz-h').first().click();
await page.waitForTimeout(300);
const text = (await karte.locator('.schmerz-b p').first().textContent()).replace(/\s+/g, ' ');
console.log('     Textanfang:', text.slice(0, 90), '…');
check(text.length > 400, `aufgeklappt steht dort der Text (${text.length} Zeichen)`);
check(!/\*/.test(text), 'ohne Sternchen im Text – die Anzeige kann kein Markdown');

const knopf = karte.locator('[data-act="schmerz-anhaken"]');
const beschriftung = (await knopf.first().textContent()).replace(/\s+/g, ' ').trim();
console.log('     Knopf:', beschriftung);
check(await knopf.count() === 1, 'und genau ein Knopf darunter');
// Der Knopf macht mehr, als diese Übung zu tauschen – er hakt eine Beschwerde
// an, die für den ganzen Plan gilt. Also muss er das auch sagen.
check(/Überlasteter unterer Rücken/.test(beschriftung) && /anhaken/.test(beschriftung),
  'der Knopf nennt die Beschwerde, die er anhakt – nicht „Übung tauschen"');

// --- 3. Und dann ist die Übung wirklich weg -----------------------------
const vorher = await page.evaluate(async () => {
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  return PLAN.filter((w) => exOf(w, 'db').some((it) => it.id === 'einarmiges-kh-rudern')).length;
});
await knopf.first().click();
await page.waitForTimeout(600);
const nachher = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  const zaehl = (id) => PLAN.filter((w) => exOf(w, 'db').some((it) => it.id === id)).length;
  return {
    angehakt: (store.getState().injuries || []).includes('rueckenstrecker'),
    rudern: zaehl('einarmiges-kh-rudern'),
    ersatz: zaehl('inverted-row'),
    // Auch im Bodyweight-Modus: Die Beschwerde gilt nicht je Modus.
    rudernBw: PLAN.filter((w) => exOf(w, 'bw').some((it) => it.id === 'einarmiges-kh-rudern')).length,
  };
});
console.log('     Rudern in Einheiten:', vorher, '→', nachher.rudern,
  '· Inverted Row jetzt in', nachher.ersatz);
check(nachher.angehakt, 'nach dem Tippen steht die Beschwerde unter den angehakten');
check(vorher > 0 && nachher.rudern === 0,
  `und das Langhantelrudern ist aus dem ganzen Plan raus (${vorher} → ${nachher.rudern} Einheiten)`);
check(nachher.rudernBw === 0, 'im Bodyweight-Modus genauso – die Beschwerde gilt für beide');
check(nachher.ersatz >= vorher, `die Inverted Row ist dafür eingesprungen (${nachher.ersatz} Einheiten)`);

// Und in der Liste steht danach der Ersatz. Neu geladen statt nur neu
// gezeichnet: Nach dem Anhaken springt die Ansicht, und ein Klick auf einen
// Knopf, der gerade woanders steht, prüft nichts.
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await hinZurEinheit('nach dem Anhaken');
await page.locator('[data-act="show-list"]').first().click();
await page.waitForTimeout(400);
const namen = (await page.locator('.ex-name').allTextContents()).map((x) => x.trim());
console.log('     Einheit danach:', namen.join(' | '));
check(namen.some((x) => /Inverted Row/.test(x)) && !namen.some((x) => /Langhantelrudern/.test(x)),
  'in der Einheit steht jetzt die Inverted Row und nicht mehr das Langhantelrudern');

// --- 4. Abgehakt wird unter Beschwerden, und dann ist alles zurück ------
const zurueck = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.toggleInjury('rueckenstrecker', false);
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  return PLAN.filter((w) => exOf(w, 'db').some((it) => it.id === 'einarmiges-kh-rudern')).length;
});
check(zurueck === vorher,
  `Haken weg, Übung zurück – vollständig und ohne Rest (${zurueck} von ${vorher})`);

// --- 5. Die abgeschaffte zweite Reihe ist auch wirklich weg -------------
//
// Nicht Kosmetik: Solange nachbarn() noch exportiert wäre, stünde neben dem
// neuen Weg der alte, und irgendwann liefe einer von beiden ins Leere.
const alt = await page.evaluate(async () => {
  const plan = await import('./js/plan.js');
  return { nachbarn: typeof plan.nachbarn, kosten: typeof plan.tauschKosten };
});
check(alt.nachbarn === 'undefined' && alt.kosten === 'undefined',
  'nachbarn() und tauschKosten() gibt es nicht mehr');
check(await page.locator('.lbl-nah').count() === 0,
  'und an keiner Karte steht noch eine zweite Auswahlreihe');

// --- 6. Kein Hinweis „steht schon unter Beschwerden" -------------------
//
// Nicht vergessen, sondern unmöglich: Jede Beschwerde, auf die ein
// Schmerz-Eintrag zeigt, sperrt genau diese Übung (Abschnitt 1). Ist sie
// angehakt, steht die Übung nicht mehr da, deren Karte den Hinweis tragen
// würde. Eine erste Fassung hatte ihn trotzdem – toter Code, gefunden beim
// Nachsehen und nicht durch einen Fehler. Diese Prüfung hält fest, dass die
// Lage wirklich so ist, damit ihn niemand gutgläubig wieder einbaut.
const beideAn = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  const { EXERCISES } = await import('./js/data.js');
  const mit = EXERCISES.filter((e) => (e.schmerz || []).some((x) => (x.verletzung || []).length));
  mit.forEach((e) => (e.schmerz || []).forEach((x) => (x.verletzung || [])
    .forEach((v) => store.toggleInjury(v, true))));
  const sichtbar = new Set();
  PLAN.forEach((w) => ['db', 'bw'].forEach((m) => exOf(w, m)
    .forEach((it) => sichtbar.add(it.id))));
  const raus = mit.filter((e) => sichtbar.has(e.id)).map((e) => e.id);
  store.clearInjuries();
  return { geprueft: mit.length, trotzdemDa: raus };
});
console.log('     alle Beschwerden an:', beideAn.geprueft, 'Übungen mit Knopf geprüft');
check(beideAn.trotzdemDa.length === 0,
  `mit allen angehakt steht keine davon mehr im Plan (${beideAn.trotzdemDa.join(', ') || 'keine'})`);

// --- Abschnitte je Modus -------------------------------------------------
// Gefunden bei der Durchsicht: „Enge Liegestütze" erklärten, warum zwei Hanteln
// besser sind als eine Stange, das Kreuzheben ohne Hanteln den Langhantelgriff, und der
// Goblet Squat mit Hantel begann mit der Bodyweight-Technik 1½-Wiederholung.
const abschnitte = await page.evaluate(async () => {
  const { resolve } = await import('./js/plan.js');
  const t = (id, m) => {
    const r = resolve({ id, sets: 3 }, m);
    return [...r.detail.map((d) => d[0]), ...(r.schmerz || []).map((x) => 'S:' + x.ort)].join(' | ');
  };
  return {
    engeBw: t('kurzhantel-bodenpresse', 'bw'), engeDb: t('kurzhantel-bodenpresse', 'db'),
    floorBw: t('floor-press', 'bw'), rdlBw: t('rumaenisches-kreuzheben', 'bw'),
    gobletDb: t('goblet-squat', 'db'), gobletBw: t('goblet-squat', 'bw'),
  };
});
console.log('     Enge Liegestütze (bw):', abschnitte.engeBw);
check(!/Hanteln|Bank|Halt unten/.test(abschnitte.engeBw) && /Eng heißt/.test(abschnitte.engeBw),
  'im Bodyweight-Modus erklären die engen Liegestütze keine Hanteln');
check(/Zwei Hanteln/.test(abschnitte.engeDb) && !/Eng heißt/.test(abschnitte.engeDb),
  'mit Hanteln dagegen die Bodenpresse, ohne Liegestütz-Abschnitt');
check(!/Aufbau ohne Ständer|Reserve|Griff/.test(abschnitte.floorBw) && /Pause unten/.test(abschnitte.floorBw)
  && /S:Handgelenk/.test(abschnitte.floorBw),
  `Liegestütze statt Floor Press: eigene Abschnitte und der Handgelenk-Hinweis (${abschnitte.floorBw})`);
check(!/Obergriff|Wohnung/.test(abschnitte.rdlBw) && /Stand und Band/.test(abschnitte.rdlBw),
  `Kreuzheben in Schrittstellung: ohne Langhantelgriff, mit „Stand und Band" (${abschnitte.rdlBw})`);
check(!/1½/.test(abschnitte.gobletDb) && /1½/.test(abschnitte.gobletBw) && !/Hantel hältst/.test(abschnitte.gobletBw),
  'Goblet Squat: 1½-Wiederholung nur ohne Hantel, Hantelhaltung nur mit');

// --- Der Text sagt, was im Modus wirklich passiert ----------------------
//
// „Hält es an, hier anhaken. Dann geht es auf die Bodenpresse" – ohne
// Hanteln stimmte das nie: Dort ist die Bodenpresse selbst ein Liegestütz,
// die Handgelenksüberlastung sperrt sie mit (avoidBw), und die Übung fällt
// ersatzlos weg. Geprüft wird jeder Eintrag in jedem Modus, in dem er steht:
// Kündigt er einen Ersatz an, muss es dort einen geben.
const zusagen = await page.evaluate(async () => {
  const { EXERCISES } = await import('./js/data.js');
  const { INJURIES, gesperrt } = await import('./js/injuries.js');
  const inj = new Map(INJURIES.map((i) => [i.id, i]));
  const falsch = [];
  let geprueft = 0;
  EXERCISES.forEach((e) => (e.schmerz || []).forEach((s) => {
    (s.modus ? [s.modus] : ['db', 'bw']).forEach((m) => (s.verletzung || []).forEach((v) => {
      if (!/geht es auf/.test(s.text)) return;
      geprueft += 1;
      const ziel = (inj.get(v) || { swap: {} }).swap[e.id];
      if (!ziel || gesperrt([v], m).has(ziel)) falsch.push(`${e.id}/${s.ort} (${m})`);
    }));
  }));
  return { falsch, geprueft };
});
check(zusagen.geprueft > 0, `Einträge, die einen Ersatz ankündigen, werden geprüft (${zusagen.geprueft})`);
check(zusagen.falsch.length === 0,
  `kein Eintrag verspricht einen Ersatz, den es im Modus nicht gibt (${zusagen.falsch.join(', ') || 'keiner'})`);

// --- Nach dem Anhaken geht es bei einer offenen Übung weiter ------------
//
// Ohne Hanteln fällt die Liegestütze ersatzlos weg, die Liste wird um eins
// kürzer, und die Fokusansicht blieb auf derselben Position stehen – bei der
// nächsten Übung, auch wenn die längst fertig war (Knieheben 4/4 statt
// Band-Seitheben). Hier: die Übung nach der Liegestütze ist schon fertig.
const aufbau = await page.evaluate(async () => {
  const { PLAN } = await import('./js/data.js');
  const { exOf } = await import('./js/plan.js');
  const w = PLAN.find((x) => {
    const ex = exOf(x, 'bw');
    const k = ex.findIndex((it) => it.id === 'gewichtete-liegestuetze');
    return k >= 0 && k < ex.length - 2;
  });
  const ex = exOf(w, 'bw');
  const k = ex.findIndex((it) => it.id === 'gewichtete-liegestuetze');
  return { n: w.n, k, danach: ex[k + 1].id, saetze: ex[k + 1].sets };
});
await page.evaluate(() => localStorage.setItem('workout.state.v1', JSON.stringify(
  { greeted: true, name: 'T', level: 'geuebt', mode: 'bw', shift: 0, log: {} })));
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(300);
await page.evaluate(async (a) => {
  const store = await import('./js/store.js');
  const { PLAN } = await import('./js/data.js');
  const { workoutByNo } = await import('./js/plan.js');
  // Alles davor fertig, damit die Einheit vorn steht; in ihr die Übung nach
  // der Liegestütze schon ganz abgehakt.
  PLAN.filter((w) => w.n < a.n).forEach((w) => store.completeWorkout(w.n, 'bw', workoutByNo(w.n, 'bw').ex));
  for (let i = 0; i < a.saetze; i++) store.updateSet(a.n, 'bw', a.danach, a.saetze, i, { done: true });
}, aufbau);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.locator('[data-act="start-session"]').first().click();
await page.waitForTimeout(400);
await page.locator(`[data-act="focus-goto"][data-i="${aufbau.k}"]`).first().click();
await page.waitForTimeout(300);
const vorAnhaken = (await page.locator('.focus-name').textContent()).trim();
await page.locator('.schmerz-h').filter({ hasText: 'Handgelenk' }).first().click();
await page.waitForTimeout(200);
const bwText = (await page.locator('.schmerz-b p').first().textContent()).replace(/\s+/g, ' ');
check(/fällt die Übung dann weg/.test(bwText) && !/geht es auf die Bodenpresse/.test(bwText),
  `ohne Hanteln sagt der Text, dass die Übung wegfällt (…${bwText.slice(-90)})`);
await page.locator('[data-act="schmerz-anhaken"]').first().click();
await page.waitForTimeout(400);
const nachAnhaken = await page.evaluate(async (a) => {
  const { workoutByNo, saetzeErledigt } = await import('./js/plan.js');
  const name = document.querySelector('.focus-name').textContent.trim();
  const ex = workoutByNo(a.n, 'bw').ex;
  const { resolve } = await import('./js/plan.js');
  const hier = ex.find((it) => resolve(it, 'bw').name === name);
  return { name, offen: hier ? saetzeErledigt(a.n, hier.id, hier.sets) < hier.sets : null,
           liegestuetze: ex.some((it) => it.id === 'gewichtete-liegestuetze') };
}, aufbau);
console.log(`     vor dem Anhaken: ${vorAnhaken} → danach: ${nachAnhaken.name}`);
check(!nachAnhaken.liegestuetze, 'die Liegestütze ist ohne Hanteln weg');
check(nachAnhaken.offen === true,
  `die Ansicht steht danach bei einer offenen Übung (${nachAnhaken.name})`);

check(errs.length === 0, `keine Fehler${errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''}`);
await browser.close();
console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);
