/*
 * Büro + Zuhause: jede Woche so gelegt, dass wenig für abends bleibt (v297).
 *
 *     „Kann man nicht den ganzen Plan generell so umstellen dass möglichst
 *      viele Übungen im Büro machen Kann und die Übungen die nicht im Büro
 *      gehen möglichst aufs Wochenende schieben?"
 *
 * Bis v296 stand in jeder Einheit wenigstens eine Übung, die zu Hause bleibt
 * (Klimmzugstange, Last, glatter Boden) – an jedem Trainingstag im Büro war
 * abends noch etwas dran, und am Wochenende stand am wenigsten davon.
 *
 * **Was sich ändert, und was nicht.** Der Plan bleibt der Plan: dieselben
 * Übungen mit denselben Sätzen in jeder Woche. Neu ist nur, an welchem der
 * vier Tage einer Woche eine Übung steht – und das nur für „Büro + Zuhause".
 * Wer alles zu Hause oder alles ohne Hanteln macht, bekommt den Plan, wie er
 * dasteht.
 *
 *     „Du vergisst irgendwie immer, dass wir mehrere Ziele haben nach denen
 *      wir optimieren. […] Über allem steht möglichst großer Muskelaufbau."
 *
 * Deshalb rechnet nicht die App, sondern der Generator: Je Plan liegen fünf
 * fertige Verteilungen bei (`lagen` in js/data.js, aus tools/plan-buero/),
 * jede hinter allem verteilt, was den Muskelaufbau trägt – 48 Stunden, je
 * Gruppe in jeder Woche mindestens so viele Termine wie im Plan, kein größerer
 * Abstand, kein stärkerer Tag (HEIMABENDE in tools/build-plan.py,
 * tools/pruefung/plan-buero.py).
 *
 * **Fünf, weil die Wochentage wandern.** Der Plan ist für Montag, Mittwoch,
 * Freitag, Samstag gerechnet. Fällt ein Tag aus, schiebt catchUpPlan() den
 * ganzen Rest – die Abstände bleiben, die Wochentage nicht. Eine einzige
 * Verteilung „Heimübungen auf die vierte Einheit" läge dann am Montag. Je
 * nachdem, welche Einheit der Woche aufs Wochenende fällt, gibt es deshalb
 * eine eigene: die vierte (im Takt), die dritte und vierte, die dritte, die
 * zweite, die erste.
 *
 *     „Mach 1 aber wenn du irgendwie nen weg findest, es schlauer zu machen,
 *      mach es"
 *
 * **Gewählt wird nicht nach dem Wochentag, sondern gemessen.** Für jede noch
 * nicht angefangene Woche hält die App alle Verteilungen – und den Plan selbst
 * – an die echten Termine und nimmt die beste, in dieser Reihenfolge:
 *
 *   1. keine Gruppe an zwei Tagen hintereinander direkt (48 Stunden);
 *   2. keine Gruppe in dieser Woche seltener direkt dran, als der Plan sie an
 *      denselben Tagen hätte;
 *   3. keine Gruppe pausiert länger als ihr größter Abstand im Plan – gezählt
 *      in Tagen darüber, über alle Gruppen, und die Woche danach mitgedacht
 *      (sie soll es auch noch halten können);
 *   4. kein Tag gibt einer Gruppe mehr als ihr stärkster im Plan;
 *   5. möglichst wenige Abende zu Hause: Tage im Büro (bueroTag(), also auch
 *      kein Feiertag) mit wenigstens einer Übung für zu Hause;
 *   6. möglichst wenige solche Übungen an diesen Tagen;
 *   7. sonst der Plan, wie er dasteht.
 *
 * Damit zählen ein Feiertag am Freitag, die eigene Zuordnung unter *Mehr →
 * Womit trainierst du* (`bueroWahl`) und das, was zuletzt wirklich trainiert
 * wurde, von selbst mit. Und 1 bis 4 stehen vorn: Mehr Büro gibt es nur, wo es
 * am Muskelaufbau nichts kostet – der Plan selbst ist immer unter den
 * Bewerbern, schlechter als er kann die Wahl dort nie sein. Der Generator hält
 * dasselbe schon beim Rechnen ein, aber nur für die Lage, für die eine
 * Verteilung gedacht ist; die App nimmt sie auch in einer anderen (ein
 * Feiertag, eine Lage, für die es keine gibt), und dort gilt nur, was hier
 * gemessen ist.
 *
 * **Eine angefangene Woche behält ihre Übungen.** Mit dem ersten Satz einer
 * Woche steht ihre Verteilung fest – auch wenn danach ein Tag ausfällt. Sonst
 * stünde eine Übung in derselben Woche zweimal da und eine andere gar nicht.
 * Die angefangene Einheit trägt dazu einen Vermerk (`lage` am Protokoll,
 * syncStartedOn() in js/store.js): die Verteilung, ihre Stelle darin und ihre
 * Liste. Ab da liest sie ihre Übungen von dort und hängt an keiner späteren
 * Rechnung mehr. Nur wo es nicht der Plan an seiner eigenen Stelle ist – wer
 * alles zu Hause macht, bekommt nie einen Vermerk.
 *
 * **Fällt mittendrin ein Tag aus, tauschen die restlichen Einheiten.** Die
 * Übungen der Woche stehen fest, die Reihenfolge der noch offenen Einheiten
 * nicht: Liegt die Einheit mit den Heimübungen nach zwei verpassten Tagen auf
 * einem Montag und die fürs Büro auf dem Sonntag, tauschen die beiden – nach
 * derselben Rangfolge, also nur, wenn dabei keine Gruppe zu früh wieder
 * drankommt oder länger pausiert. Ganze Einheiten, nichts wird zerlegt: Länge,
 * Sätze je Tag und Bewegungen jeder Einheit bleiben, wie der Generator sie
 * verteilt hat.
 *
 * **Wie es an den Rest der App kommt.** Alle lesen die Übungen einer Einheit
 * als `w.ex` – an weit über hundert Stellen. Hier wird daraus eine berechnete
 * Eigenschaft: Dieselbe Zeile liefert die Liste der Verteilung, die für die
 * Woche gilt. So gibt es keine Stelle, die noch die alte Liste sieht.
 */
import * as store from './store.js';
import { FOCUS, PLAN, REST } from './data.js';
import { EX_BY_ID } from './uebung.js';
import { addDays } from './dates.js';
import { bueroAn, bueroTag, bueroTauglich } from './buero.js';

/** Einheiten je Woche – dieselbe Zahl wie WEEK_SESSIONS in js/plan.js. */
export const LAGE_WOCHE = 4;
/** Der Plan, wie er dasteht. */
export const LAGE_BASIS = 'b';
/**
 * Die Lagen, nach der Einheit der Woche benannt, die aufs Wochenende fällt.
 * Die Reihenfolge ist der Vorrang bei Gleichstand – nach dem Plan selbst.
 */
export const LAGE_REIHE = ['4', '34', '3', '2', '1'];

/** Die Listen, wie sie im Plan stehen – festgehalten, bevor `ex` berechnet wird. */
const lageBasisListen = PLAN.map((w) => w.ex);

/** `lagen` aus js/data.js entpacken: { ids, '4': 'a,b:34;…', … } → Map(Lage → Listen je Einheit). */
function lagenLesen(roh) {
  const out = new Map();
  if (!roh || !Array.isArray(roh.ids)) return out;
  LAGE_REIHE.forEach((name) => {
    if (typeof roh[name] !== 'string') return;
    const einheiten = roh[name].split(';').map((einheit) => einheit.split(',').filter(Boolean).map((zeichen) => {
      const [nummer, satz] = zeichen.split(':');
      return {
        id: roh.ids[parseInt(nummer, 36)],
        sets: satz ? Number(satz[0]) : 3,
        bwSets: satz ? Number(satz[1]) : 3,
      };
    }));
    // Eine Lage, die nicht zum Plan passt, gilt nicht – lieber der Plan selbst.
    const passt = einheiten.length === PLAN.length
      && einheiten.every((l) => l.length && l.every((x) => EX_BY_ID.has(x.id) && x.sets > 0 && x.bwSets > 0));
    if (passt) out.set(name, einheiten);
  });
  return out;
}

const lageListen = lagenLesen(FOCUS.lagen);
/*
 * Frühere Verteilungen desselben Plans (`lagenVorher` in js/data.js, seit
 * v300), unter dem Namen „4@<Stand>". Nie Bewerber: Sie gelten nur für eine
 * Woche, die unter ihnen angefangen wurde. Ohne sie passte deren Vermerk nach
 * einem Update zu keiner Verteilung mehr, und in den übrigen Einheiten der
 * Woche stünde eine Übung zweimal und eine andere gar nicht.
 */
const lageStaende = [];
(Array.isArray(FOCUS.lagenVorher) ? FOCUS.lagenVorher : []).forEach((v) => {
  if (!v || !v.stand) return;
  lageStaende.push(v.stand);
  lagenLesen(v.lagen).forEach((listen, name) => lageListen.set(`${name}@${v.stand}`, listen));
});
/** Die Bewerber einer Woche: der Plan, dann die Lagen dieses Plans. */
const lageBewerber = [LAGE_BASIS, ...LAGE_REIHE.filter((x) => lageListen.has(x))];

/** Die Übungen der Stelle `i` des Plans unter dieser Lage. */
function lageListe(lage, i) {
  const l = lage !== LAGE_BASIS && lageListen.get(lage);
  return (l && l[i]) || lageBasisListen[i];
}

const lageGleich = (a, b) => a.length === b.length && a.every((x, i) => x.id === b[i].id);

/**
 * Zu welcher Fassung einer Lage die angefangenen Einheiten einer Woche passen:
 * der heutigen, sonst einer früheren (oben). Es entscheidet, zu welcher die
 * meisten passen – die erste allein kann in beiden gleich sein.
 * `da`: [{ name, i, liste }] – Lage laut Vermerk, Stelle im Plan, Übungen.
 */
function lageFassung(lage, da) {
  const name = lage.split('@')[0];
  if (name === LAGE_BASIS) return LAGE_BASIS;
  let beste = null;
  let treffer = -1;
  [name, ...lageStaende.map((x) => `${name}@${x}`)].filter((x) => lageListen.has(x)).forEach((x) => {
    const zahl = da.filter((e) => e.name.split('@')[0] === name && lageGleich(e.liste, lageListe(x, e.i))).length;
    if (zahl > treffer) { treffer = zahl; beste = x; }
  });
  return beste || LAGE_BASIS;
}

/* ------------------------------------------------------------------ *
 * Der Vermerk an einer angefangenen Einheit
 * ------------------------------------------------------------------ */

/** Die Listen aus den Vermerken, einmal gelesen – je Vermerk dieselbe Liste. */
const lageVermerkt = new WeakMap();

/**
 * Der Vermerk einer Einheit, geprüft – { lage, platz, liste } oder null.
 *
 * log[n].lage = { l: Lage, p: Stelle in der Woche, ex: [[id, sets, bwSets], …] }
 *
 * Er gilt nur an einer Einheit, in der etwas steht: Eine ältere Fassung der
 * App auf einem zweiten Gerät räumt ihn beim Zurücksetzen nicht weg.
 */
function lageVermerk(e) {
  const m = e && e.lage;
  if (!m || typeof m !== 'object' || !(e.startedOn || e.done)) return null;
  if (typeof m.l !== 'string' || !Array.isArray(m.ex) || !m.ex.length) return null;
  let liste = lageVermerkt.get(m.ex);
  if (liste === undefined) {
    const gelesen = m.ex.map((x) => (Array.isArray(x) && EX_BY_ID.has(x[0]) && Number(x[1]) > 0
      ? { id: x[0], sets: Number(x[1]), bwSets: Number(x[2]) > 0 ? Number(x[2]) : Number(x[1]) }
      : null));
    liste = gelesen.every(Boolean) ? gelesen : null;
    lageVermerkt.set(m.ex, liste);
  }
  return liste ? { lage: m.l, platz: Number.isInteger(m.p) ? m.p : null, liste } : null;
}

/* ------------------------------------------------------------------ *
 * Messen
 * ------------------------------------------------------------------ */

/** Die Anteile einer Übung in einer Fassung: [[Gruppe, Anteil, direkt?]] – einmal gelesen. */
const lageAnteile = new Map();
function anteileIn(id, fassung) {
  const schluessel = `${id}|${fassung}`;
  if (!lageAnteile.has(schluessel)) {
    const ex = EX_BY_ID.get(id);
    const anteile = (ex && ex[fassung] && ex[fassung].shares) || {};
    lageAnteile.set(schluessel, Object.keys(anteile).map((g) => [g, anteile[g], anteile[g] >= REST.direct]));
  }
  return lageAnteile.get(schluessel);
}

/*
 * Gemessen wird oft: je Woche jede Verteilung, jede mit der Woche danach, auf
 * zwei Wegen – rund zweitausend Wochen je Durchgang. Zuerst lief das über die
 * Datumsfunktionen und bueroTauglich() und brauchte 120 ms je Durchgang, bei
 * jedem abgehakten Satz. Deshalb steht hier alles, was sich nicht ändert, auf
 * Vorrat: ein Tag als Zahl, ob er ein Tag im Büro ist, und je Liste, was sie
 * trifft.
 */
const lageTagNr = new Map();
/** Ein Termin für die Messung: { nr: Tage seit 1970, buero: Tag im Büro? } – je Datum einmal. */
function lageTag(iso) {
  let t = lageTagNr.get(iso);
  if (!t) {
    t = {
      nr: Math.round(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 864e5),
      buero: bueroTag(iso),
    };
    lageTagNr.set(iso, t);
  }
  return t;
}

/** Größter Abstand und stärkster Tag je Gruppe im Plan (`abstand`, `spitze` in js/data.js). */
const LAGE_ABSTAND = FOCUS.abstand || {};
const LAGE_SPITZE = FOCUS.spitze || {};

/**
 * Was eine Liste an einem Tag trifft: { direkt: [Gruppen], zuHause, spitze } –
 * je Liste und Art des Tages (im Büro geteilt, oder ganz mit Hanteln) einmal
 * gerechnet. Hängt an der Zuordnung unter *Mehr* (`bueroWahl`): Ändert sie
 * sich, fängt der Vorrat neu an (lageVorratFuer()).
 */
let lageBilder = new WeakMap();
let lageWahl = null;
function lageVorratFuer(wahl) {
  if (wahl !== lageWahl) { lageWahl = wahl; lageBilder = new WeakMap(); }
}
function lageBild(liste, imBuero) {
  let b = lageBilder.get(liste);
  if (!b) { b = [null, null]; lageBilder.set(liste, b); }
  const k = imBuero ? 1 : 0;
  if (!b[k]) {
    const direkt = [];
    const menge = new Map();
    let zuHause = 0;
    liste.forEach((it) => {
      const dort = imBuero && bueroTauglich(it.id);
      if (imBuero && !dort) zuHause += 1;
      const saetze = dort ? it.bwSets : it.sets;
      anteileIn(it.id, dort ? 'bw' : 'db').forEach(([g, anteil, istDirekt]) => {
        menge.set(g, (menge.get(g) || 0) + saetze * anteil);
        if (istDirekt && !direkt.includes(g)) direkt.push(g);
      });
    });
    let spitze = 0;
    menge.forEach((x, g) => {
      const grenze = LAGE_SPITZE[g];
      if (grenze !== undefined && x > grenze + 0.005) spitze += x - grenze;
    });
    b[k] = { direkt, zuHause, spitze };
  }
  return b[k];
}

/**
 * Ein Weg durch die Woche: `geteilt` – an einem Tag im Büro läuft dort, was
 * dorthin gehört, ohne Hanteln –, oder alles mit Hanteln. `tage` sind Termine
 * aus lageTag().
 */
function lageWeg(listen, tage, vor, geteilt) {
  const zuletzt = new Map(vor ? vor.zuletzt : null);
  let davor = vor ? vor.davor : null;
  let eng = 0;
  let ueber = 0;
  let spitze = 0;
  let abende = 0;
  let daheim = 0;
  const termine = {};
  for (let j = 0; j < listen.length; j += 1) {
    const tag = tage[j];
    const b = lageBild(listen[j], geteilt && tag.buero);
    if (b.zuHause) { abende += 1; daheim += b.zuHause; }
    spitze += b.spitze;
    const nah = davor && Math.abs(tag.nr - davor.nr) < REST.days;
    for (let i = 0; i < b.direkt.length; i += 1) {
      const g = b.direkt[i];
      if (nah && davor.direkt.includes(g)) eng += 1;
      termine[g] = (termine[g] || 0) + 1;
      const letzter = zuletzt.get(g);
      if (letzter !== undefined) ueber += Math.max(0, tag.nr - letzter - (LAGE_ABSTAND[g] ?? 99));
      zuletzt.set(g, tag.nr);
    }
    davor = { nr: tag.nr, direkt: b.direkt };
  }
  return { eng, ueber, spitze, abende, daheim, termine, stand: { zuletzt, davor } };
}

/** Wie oft eine Gruppe seltener dran ist als im Plan – über alle Gruppen. */
function lageSeltener(termine, plan) {
  if (!plan) return 0;
  return Object.keys(plan).reduce((a, g) => a + Math.max(0, plan[g] - (termine[g] || 0)), 0);
}

/**
 * Eine Woche unter einer Verteilung, an ihren Terminen gemessen.
 *
 *   listen   die Übungen der Einheiten dieser Woche
 *   tage     ihre Termine – ISO-Tage, oder schon aus lageTag()
 *   vor      der Stand davor, wie ihn die Messung der Woche davor zurückgibt
 *            (`danach`), oder null: je Weg, wann jede Gruppe zuletzt direkt
 *            dran war und was in der Einheit unmittelbar davor lief
 *   buero    gilt „Büro + Zuhause"?
 *   plan     die Messung des Plans selbst an denselben Tagen – dagegen wird
 *            gezählt, ob eine Gruppe seltener drankommt; ohne: nicht gezählt
 *
 * Gemessen wird auf zwei Wegen, und beide zählen: so, wie die Woche geteilt
 * läuft (im Büro ohne Hanteln, der Rest zu Hause), und ganz mit Hanteln – wer
 * an einem Bürotag „Alles zu Hause" tippt, trainiert die andere Fassung, und
 * die trifft nicht überall dieselben Muskeln.
 *
 * Zurück: { eng, seltener, ueber, spitze, abende, daheim, termine, danach } –
 * die ersten sechs sind die Rangfolge (siehe oben), `termine` die Termine je
 * Gruppe auf beiden Wegen, `danach` der Stand für die nächste Woche.
 */
export function lageMessen(listen, tage, vor, { buero = true, plan = null } = {}) {
  const termine = tage.map((t) => (typeof t === 'string' ? lageTag(t) : t));
  const hanteln = lageWeg(listen, termine, vor && vor.hanteln, false);
  const geteilt = buero ? lageWeg(listen, termine, vor && vor.geteilt, true) : hanteln;
  const beide = (feld) => hanteln[feld] + (buero ? geteilt[feld] : 0);
  return {
    eng: beide('eng'),
    seltener: plan ? lageSeltener(hanteln.termine, plan.termine.hanteln) + (buero ? lageSeltener(geteilt.termine, plan.termine.geteilt) : 0) : 0,
    ueber: beide('ueber'),
    spitze: Math.round(beide('spitze') * 100),
    abende: geteilt.abende,
    daheim: geteilt.daheim,
    termine: { hanteln: hanteln.termine, geteilt: geteilt.termine },
    danach: { hanteln: hanteln.stand, geteilt: geteilt.stand },
  };
}

/** Rangfolge zweier Messungen – kleiner ist besser, bei Gleichstand der frühere Bewerber. */
function lageBesser(a, b) {
  return a.eng - b.eng || a.seltener - b.seltener || a.ueber - b.ueber || a.spitze - b.spitze
    || a.abende - b.abende || a.daheim - b.daheim;
}

/* ------------------------------------------------------------------ *
 * Wählen
 * ------------------------------------------------------------------ */

/** Der Termin einer Einheit – wie effDate() in js/plan.js. */
function lageTermin(w, log, shift) {
  const e = log[w.n];
  return (e && e.startedOn) || addDays(w.date, shift);
}

/** Alle Reihenfolgen einer kurzen Liste, die gegebene zuerst. */
function lageReihenfolgen(liste) {
  if (liste.length < 2) return [liste];
  return liste.flatMap((x, i) => lageReihenfolgen([...liste.slice(0, i), ...liste.slice(i + 1)]).map((r) => [x, ...r]));
}

/**
 * Was in einer Woche schon feststeht – oder null, solange in keiner ihrer
 * Einheiten etwas steht.
 *
 *   lage    die Verteilung der Woche: die der ersten angefangenen Einheit
 *   platz   je Einheit die Stelle, die sie belegt; null = noch offen, -1 =
 *           angefangen, aber nicht (mehr) Teil dieser Verteilung
 *   listen  je angefangener Einheit ihre Übungen
 *
 * Eine angefangene Einheit ohne Vermerk lief nach dem Plan an ihrer eigenen
 * Stelle – so steht jede Woche von vor v297 da. `ohne` nimmt eine Einheit aus:
 * die, die gerade angefangen wird (siehe lageBeimAnfang()).
 *
 * Passt ein Vermerk nicht zur Woche – zwei Geräte haben ohne Netz je eine
 * Einheit derselben Woche unter verschiedenen Verteilungen angefangen, oder
 * der Plan ist seither ein anderer –, bleibt die Einheit, was sie ist, und
 * belegt keine Stelle.
 */
function lageFest(log, k, ohne) {
  const von = k * LAGE_WOCHE;
  const zahl = Math.min(LAGE_WOCHE, PLAN.length - von);
  const platz = new Array(zahl).fill(null);
  const listen = new Array(zahl).fill(null);
  const da = [];
  for (let j = 0; j < zahl; j += 1) {
    const n = PLAN[von + j].n;
    const e = log[n];
    if (!e || n === ohne || !(e.startedOn || e.done)) continue;
    const v = lageVermerk(e);
    const p = v && v.platz !== null ? v.platz : j;
    listen[j] = v ? v.liste : lageBasisListen[von + j];
    da.push({ j, p, i: von + p, name: v ? v.lage : LAGE_BASIS, liste: listen[j] });
  }
  if (!da.length) return null;
  const lage = lageFassung(da[0].name, da);
  da.forEach((x) => {
    const passt = x.name.split('@')[0] === lage.split('@')[0] && x.p >= 0 && x.p < zahl && !platz.includes(x.p)
      && lageGleich(x.liste, lageListe(lage, x.i));
    platz[x.j] = passt ? x.p : -1;
  });
  return { lage, platz, listen };
}

/**
 * Woran die Wahl hängt, als Text: die Verschiebung, ob „Büro + Zuhause" gilt,
 * die eigene Zuordnung, und je angefangener Einheit ihr Tag und ihr Vermerk.
 * Gleicher Text, gleiche Wahl – die meisten Änderungen am Stand (der zweite
 * abgehakte Satz, ein Gewicht, die Pause) ändern daran nichts, und dann wird
 * nicht neu gerechnet. `ohne`: diese Einheit zählt als nicht angefangen.
 */
const lageListenNr = new WeakMap();
let lageListenZahl = 0;
function lageEingang(s, ohne) {
  const log = s.log || {};
  const teile = [Number(s.shift) || 0, bueroAn() ? 1 : 0, JSON.stringify(s.bueroWahl || 0)];
  for (let i = 0; i < PLAN.length; i += 1) {
    const n = PLAN[i].n;
    const e = log[n];
    if (!e || n === ohne || !(e.startedOn || e.done)) continue;
    const v = lageVermerk(e);
    let marke = '';
    if (v) {
      // Die Liste des Vermerks über ihre Nummer – dieselbe Liste, dieselbe Nummer.
      let nr = lageListenNr.get(v.liste);
      if (!nr) { lageListenZahl += 1; nr = lageListenZahl; lageListenNr.set(v.liste, nr); }
      marke = `${v.lage}.${v.platz}.${nr}`;
    }
    teile.push(`${n}:${e.startedOn || 'x'}:${marke}`);
  }
  return teile.join('|');
}

/**
 * Die Verteilung jeder Woche des Plans, der Reihe nach:
 * [{ lage, platz: [Stelle je Einheit] }].
 *
 * Eine Woche hängt an der davor: Was dort zuletzt trainiert wurde, bestimmt,
 * wie lange eine Gruppe pausiert. Deshalb ein Durchgang von vorn, der den
 * Stand mitführt.
 */
const lageGerechnet = { eingang: null, wochen: null };
function lagenRechnen(ohne) {
  const s = store.getState();
  const eingang = lageEingang(s, ohne);
  if (eingang === lageGerechnet.eingang) return lageGerechnet.wochen;
  const wochen = lagenWaehlen(s, ohne);
  lageGerechnet.eingang = eingang;
  lageGerechnet.wochen = wochen;
  return wochen;
}

function lagenWaehlen(s, ohne) {
  const log = s.log || {};
  const shift = Number(s.shift) || 0;
  const wochen = Math.ceil(PLAN.length / LAGE_WOCHE);
  const buero = bueroAn();
  lageVorratFuer(JSON.stringify(s.bueroWahl || 0));
  const grund = { buero };
  const zahlDer = (k) => Math.min(LAGE_WOCHE, PLAN.length - k * LAGE_WOCHE);
  const eigen = (k) => Array.from({ length: zahlDer(k) }, (_, j) => j);
  const tageDer = (k) => eigen(k).map((j) => lageTag(lageTermin(PLAN[k * LAGE_WOCHE + j], log, shift)));
  const out = [];
  let vor = null;
  for (let k = 0; k < wochen; k += 1) {
    const von = k * LAGE_WOCHE;
    const tage = tageDer(k);
    const fest = lageFest(log, k, ohne);
    // Die Woche danach mitgedacht: Was sie im besten Fall an Abstand nicht mehr
    // halten kann, zählt schon hier.
    const danach = k + 1 < wochen && !lageFest(log, k + 1, ohne) ? tageDer(k + 1) : null;
    const mitDanach = (m) => {
      if (danach && buero) {
        const naechste = (name) => eigen(k + 1).map((j) => lageListe(name, von + LAGE_WOCHE + j));
        m.ueber += Math.min(...lageBewerber.map((name) => lageMessen(naechste(name), danach, m.danach, grund).ueber));
      }
      return m;
    };
    // Der Plan selbst an diesen Tagen: das Maß für „seltener dran".
    const opts = buero
      ? { ...grund, plan: lageMessen(eigen(k).map((j) => lageBasisListen[von + j]), tage, vor, grund) } : grund;
    let wahl = null;
    let messung = null;
    const bewerben = (lage, platz, listen) => {
      // Ohne „Büro + Zuhause" gibt es nichts zu wählen und nichts zu messen.
      if (!buero) { wahl = wahl || { lage, platz }; return; }
      const m = mitDanach(lageMessen(listen, tage, vor, opts));
      if (!messung || lageBesser(m, messung) < 0) { messung = m; wahl = { lage, platz }; }
    };
    if (!fest) {
      // Noch nichts angefangen: der Plan und jede Lage, jede an ihren Stellen.
      (buero ? lageBewerber : [LAGE_BASIS]).forEach((name) => {
        bewerben(name, eigen(k), eigen(k).map((j) => lageListe(name, von + j)));
      });
    } else {
      // Angefangen: Die Übungen stehen fest, die offenen Einheiten nehmen die
      // offenen Stellen – in der Reihenfolge, die am besten liegt.
      const offen = eigen(k).filter((j) => fest.platz[j] === null);
      const frei = eigen(k).filter((p) => !fest.platz.includes(p));
      // Passt etwas nicht zusammen (siehe lageFest()), bleibt jede offene
      // Einheit auf ihrer eigenen Stelle oder nimmt die nächste freie.
      const klar = frei.length === offen.length;
      const vergeben = new Set();
      const schlicht = () => offen.map((j) => {
        const p = frei.includes(j) && !vergeben.has(j) ? j : frei.find((x) => !vergeben.has(x)) ?? j;
        vergeben.add(p);
        return p;
      });
      const reihen = klar && buero ? lageReihenfolgen(frei) : [klar ? frei : schlicht()];
      reihen.forEach((reihe) => {
        const platz = fest.platz.slice();
        offen.forEach((j, i) => { platz[j] = reihe[i]; });
        bewerben(fest.lage, platz, eigen(k).map((j) => fest.listen[j] || lageListe(fest.lage, von + platz[j])));
      });
    }
    out.push(wahl);
    if (buero) vor = lageMessen(eigen(k).map((j) => (fest && fest.listen[j]) || lageListe(wahl.lage, von + wahl.platz[j])), tage, vor, grund).danach;
  }
  return out;
}

/* Gemerkt bis zur nächsten Änderung am Stand: Ein Bild der App liest `ex`
 * tausendfach. Ändert sich der Stand, wird nur verglichen, woran die Wahl hängt
 * (lageEingang()) – gerechnet wird erst, wenn sich daran etwas geändert hat. */
const lageMerk = { stand: -1, wochen: null, signatur: '', plan: null };

/** Die Verteilung jeder Woche: [{ lage, platz }]. */
export function wochenLagen() {
  const stand = store.standNr();
  if (lageMerk.wochen && lageMerk.stand === stand) return lageMerk.wochen;
  const wochen = lagenRechnen(null);
  lageMerk.stand = stand;
  if (wochen !== lageMerk.wochen) {
    lageMerk.wochen = wochen;
    lageMerk.signatur = lageBewerber.length < 2 ? '' : wochen
      .map((z) => (z.platz.every((p, j) => p === j) ? z.lage : `${z.lage}${z.platz.join('')}`)).join('.');
    lageMerk.plan = null;
  }
  return wochen;
}

const lageIndex = new Map(PLAN.map((w, i) => [w.n, i]));

/** Die Übungen der Einheit mit Index `i`, wie sie jetzt gelten. */
function lageJetzt(i) {
  const e = store.getState().log[PLAN[i].n];
  if (e && (e.startedOn || e.done)) {
    // Angefangen: ihre eigene Liste – die aus dem Vermerk, sonst der Plan.
    const v = lageVermerk(e);
    return v ? v.liste : lageBasisListen[i];
  }
  const k = Math.floor(i / LAGE_WOCHE);
  const z = wochenLagen()[k];
  return lageListe(z.lage, k * LAGE_WOCHE + z.platz[i - k * LAGE_WOCHE]);
}

/** Die Lage der Woche, in der die Einheit n liegt. */
export function lageDerEinheit(n) {
  const i = lageIndex.get(Number(n));
  return i === undefined ? LAGE_BASIS : wochenLagen()[Math.floor(i / LAGE_WOCHE)].lage;
}

/**
 * Der Plan, wie er jetzt gilt, als feste Liste – für alles, was sich etwas
 * über den ganzen Plan merkt (satzZahlIm() in js/stufen.js verteilt die Sätze
 * einer Stufe über alle Auftritte einer Übung und merkt sich das je Plan).
 * Derselbe Plan, solange sich an der Verteilung nichts ändert.
 */
export function lagePlan() {
  wochenLagen();
  if (!lageMerk.plan) lageMerk.plan = PLAN.map((w, i) => ({ n: w.n, date: w.date, ex: lageJetzt(i) }));
  return lageMerk.plan;
}

/**
 * Der Vermerk für die Einheit n, die gerade angefangen wird – oder null, wenn
 * es der Plan an ihrer eigenen Stelle ist (dann wird nichts vermerkt).
 *
 * Gefragt aus syncStartedOn() in js/store.js, mitten im ersten Handgriff: Der
 * Satz steht schon im Protokoll, der Tag noch nicht. Gerechnet wird deshalb
 * ohne diese Einheit – es gilt, was vor dem Handgriff auf dem Bildschirm stand.
 */
export function lageBeimAnfang(n) {
  const i = lageIndex.get(Number(n));
  if (i === undefined || lageBewerber.length < 2) return null;
  const k = Math.floor(i / LAGE_WOCHE);
  const j = i - k * LAGE_WOCHE;
  const z = lagenRechnen(Number(n))[k];
  const p = z.platz[j];
  if (z.lage === LAGE_BASIS && p === j) return null;
  return { l: z.lage, p, ex: lageListe(z.lage, k * LAGE_WOCHE + p).map((x) => [x.id, x.sets, x.bwSets]) };
}

/**
 * Die Liste aus dem Vermerk der Einheit n, roh ([id, sets, bwSets]) – oder
 * null. Für den Planwechsel (vorherListe() in js/tagstart.js): Eine so
 * angefangene Einheit wird aus ihrer eigenen Liste festgeschrieben, nicht aus
 * dem Plan davor.
 */
export function lageEigeneListe(n) {
  const v = lageVermerk(store.getState().log[n]);
  return v ? v.liste.map((x) => [x.id, x.sets, x.bwSets]) : null;
}

/** Ändert sich mit jeder Wahl – für Zwischenstände, die an den Listen hängen. */
export function lageSignatur() {
  wochenLagen();
  return lageMerk.signatur;
}

/** Gibt es für diesen Plan überhaupt Lagen? */
export const lagenDa = () => lageBewerber.length > 1;

// `ex` jeder Einheit: die Liste, die jetzt gilt. Ohne Lagen bleibt der Plan
// unberührt.
if (lageBewerber.length > 1) {
  PLAN.forEach((w, i) => {
    Object.defineProperty(w, 'ex', { enumerable: true, configurable: true, get: () => lageJetzt(i) });
  });
}
