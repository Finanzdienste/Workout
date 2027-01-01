/*
 * Arbeitsgewichte und die Reihenfolge, in der umgebaut wird.
 *
 * Beides gehört zusammen: Die Reihenfolge innerhalb einer Einheit richtet
 * sich nach Gerät und Gewicht, und dafür muss man die aktuellen
 * Arbeitsgewichte kennen.
 */
import * as store from './store.js';
import { EX_BY_ID, repsBereich } from './uebung.js';
import { esc, fmtNum } from './text.js';
import { levelFaktor } from './stufen.js';
import {
  belegung, belegungAlsText, belegungText, erreichbar, gepflegt, nachbar, normSatz, raste, scheibenJe, stangeZaehlt,
} from './scheiben.js';

/** Der eingetragene Scheibensatz – oder ein leerer, wenn nichts eingetragen ist. */
export const meinSatz = () => normSatz(store.getState().scheiben);

/**
 * Je Hand eine Scheibe statt einer Hantel (v308).
 *
 *     „Hier hab ich immer nur eine hantelscheibe in der Hand. Ist das schlimm?
 *      Dann könnte ich ja theoretisch auch 1,25 kg machen" (Tobi, 1.1.2027)
 *
 *     „Seitheben mach ich auch mit Scheiben, stell das auch ein" (v309)
 *
 * Reverse Fly, 2,5 kg je Hand: Als Hantelpaar sind das 1,25 auf jeder Seite, und
 * darunter kommt nur noch 0 – das − sprang von 2,5 auf 0. Mit einer Scheibe in
 * der Hand gibt es 1,25 und 2 auch. Gilt für Übungen mit `handscheibe` im
 * Katalog, für jede Größe, von der zwei daliegen, bis 5 kg – eine größere hält
 * man nicht mehr locker am Rand. Was dazwischen und darüber liegt, kommt weiter
 * an die Hanteln.
 */
const HANDSCHEIBE_BIS = 5;

function handScheiben(ex) {
  if (!ex || !ex.handscheibe) return [];
  return meinSatz().scheiben.filter(([w, n]) => n >= 2 && w <= HANDSCHEIBE_BIS).map(([w]) => w);
}

/** Hält diese Übung bei diesem Gewicht je Hand eine Scheibe? */
export function haeltScheibe(exId, kg) {
  return handScheiben(EX_BY_ID.get(exId)).some((w) => Math.abs(w - (kg || 0)) < 1e-9);
}

/** Womit diese Übung bei diesem Gewicht gemacht wird – ihr Gerät, oder 'handscheibe'. */
export const geraetJetzt = (exId, kg) => (haeltScheibe(exId, kg) ? 'handscheibe' : (EX_BY_ID.get(exId) || {}).equip);

/**
 * Ein Gewicht auf das einrasten, was sich hier wirklich einstellen lässt.
 *
 * Ist nichts eingetragen, bleibt die Zahl, wie sie war. Das ist der ganze
 * Vertrag: Die App rät keinen Scheibensatz herbei, aber sobald sie einen
 * kennt, schlägt sie nichts Unmögliches mehr vor.
 */
export function gerastet(ex, kg, einfach = false) {
  if (kg === null || !ex || !gepflegt(ex.equip, meinSatz())) return kg;
  // `einfach`: nur gleich bestückte Kurzhanteln – für Gewichte, die die App
  // von sich aus vorschlägt (siehe erreichbar() in js/scheiben.js).
  const r = raste(kg, ex.equip, meinSatz(), einfach, handScheiben(ex));
  return r === null ? kg : r;
}

/* ------------------------------------------------------------------ *
 * Aufwärmen
 *
 * Der erste Arbeitssatz war bisher wirklich der erste Satz. Bei 40 kg Hip
 * Thrust heißt das: aus dem Sessel auf die Bank und volles Gewicht. Das ist die
 * billigste Verletzungsvorbeugung, die es gibt, und sie stand nirgends.
 *
 * **Was hier absichtlich nicht passiert.** Aufwärmsätze werden nicht abgehakt
 * und nicht protokolliert. Sie sind keine Leistung – zählte man sie mit, stiege
 * die Satzzahl in der Statistik um ein Drittel, ohne dass mehr trainiert wurde,
 * und der Stufenaufstieg käme zu früh. Es ist eine Zeile, kein Knopf.
 *
 * **Wer sie bekommt.** Nur Übungen mit Last und nur die schweren: `tier` 1 und 2
 * – Grundübungen und schwere Nebenübungen. Ein Seitheben mit 5 kg braucht kein
 * Aufwärmen, und eine Zeile, die überall steht, liest bald niemand mehr.
 *
 * **Womit.** Die Hälfte und drei Viertel des Arbeitsgewichts, eingerastet auf
 * das, was sich mit den vorhandenen Scheiben wirklich aufstecken lässt – ein
 * Aufwärmsatz mit 17,3 kg wäre eine Rechnung, keine Ansage. Fällt ein Satz mit
 * dem Arbeitsgewicht zusammen oder mit dem anderen Aufwärmsatz, faellt er weg:
 * Zweimal dasselbe Gewicht ist kein Aufbau.
 *
 * Wiederholungen: gut die Hälfte der unteren Bereichsgrenze. Aufwärmen soll
 * wach machen, nicht müde.
 * ------------------------------------------------------------------ */

/** Anteile des Arbeitsgewichts je Stufe – schwerer heißt mehr Anlauf. */
const AUFWAERM_STUFEN = { 1: [0.5, 0.75], 2: [0.6] };

/** Geräte, auf die Scheiben paarweise kommen – je Seite eine. */
const STANGEN = new Set(['barbell', 'hipbar', 'szbar']);

/**
 * Ein Aufwärmgewicht auf etwas legen, das sich einstellen lässt.
 *
 * Mit eingetragenen Scheiben ist das das Raster daraus. Ohne – und das ist der
 * Normalfall – stand hier vorher das Viertelkilo: 26,25 kg an der Stange
 * (13,125 je Seite), 13,25 kg je Hand, 7,25 kg auf der Hüfte. Genau die
 * „Rechnung, keine Ansage", die der Abschnitt oben ausschließen will. Dasselbe
 * passierte *mit* Scheiben bei beiden Kurzhanteln, sobald von keiner Größe vier
 * Stück da sind: Dann gibt es dort kein Raster (siehe raste()), und das
 * Viertelkilo blieb stehen.
 *
 * Ohne Raster gilt deshalb die Schrittweite der Übung – dieselbe, in der auch
 * das Arbeitsgewicht wandert, bei Kurzhanteln also je Hand. An der Stange
 * höchstens 2,5 kg, ein Paar 1,25er: Die Schrittweite 5 ist dort für das
 * Arbeitsgewicht gedacht, und 17,5 kg für die Hälfte von 35 lassen sich
 * aufstecken. Bei gleichem Abstand nach unten, wie in raste().
 */
function aufwaermGewicht(ex, roh) {
  const satz = meinSatz();
  const r = gepflegt(ex.equip, satz) ? raste(roh, ex.equip, satz, true) : null;
  if (r !== null) return r;
  const step = ex.step || 2.5;
  const raster = STANGEN.has(ex.equip) ? Math.min(step, 2.5) : step;
  return Math.ceil(roh / raster - 0.5 - 1e-9) * raster;
}

/**
 * Die Aufwärmsätze einer Übung: [{ kg, reps }] – oder eine leere Liste.
 *
 * `kg` ist das Arbeitsgewicht dieser Übung in diesem Modus, `ex` der Eintrag
 * aus dem Katalog (mit `tier`, `equip` und dem Wiederholungsbereich).
 */
export function aufwaermsaetze(ex, kg, reps) {
  const stufen = AUFWAERM_STUFEN[ex && ex.tier];
  if (!stufen || kg === null || !(kg > 0)) return [];
  const unten = repsBereich(reps).lo || 8;
  const wdh = Math.max(4, Math.min(8, Math.round(unten * 0.6)));
  const gesehen = new Set([kg]);
  const liste = [];
  stufen.forEach((anteil) => {
    const w = aufwaermGewicht(ex, kg * anteil);
    // Über dem Arbeitsgewicht ist kein Aufwärmsatz, sondern ein Fehler: Das
    // passiert, wenn das Raster grob ist und nach oben schnappt.
    if (!(w > 0) || w >= kg || gesehen.has(w)) return;
    gesehen.add(w);
    liste.push({ kg: w, reps: wdh });
  });
  return liste;
}

/** Startgewicht einer Übung, auf die Erfahrung umgerechnet. */
export function startWeight(ex) {
  if (ex.weight === null) return null;
  const f = levelFaktor();
  // 0 kg heißt "ohne Zusatzlast" (Klimmzüge) – das bleibt 0, egal wer trainiert.
  if (!ex.weight || f === 1) return gerastet(ex, ex.weight, true);
  const step = ex.step || 2.5;
  return gerastet(ex, Math.max(step, Math.round((ex.weight * f) / step) * step), true);
}

/** Gewicht, mit dem diese Übung heute gearbeitet wird. */
export function workingWeight(exId) {
  const ex = EX_BY_ID.get(exId);
  if (ex.weight === null) return null;
  const own = store.weightOf(exId);
  return own === null ? startWeight(ex) : own;
}

/**
 * Womit die schon abgehakten Sätze gemacht wurden, wenn es abweicht.
 *
 * Jeder Satz merkt sich sein eigenes Gewicht, sobald er abgehakt wird. Das ist
 * der Grund, warum sich mitten im Training umentscheiden lässt: Wer nach dem
 * ersten Satz merkt, dass 40 kg zu viel sind, stellt auf 35 und macht die
 * restlichen Sätze damit. Die schon abgehakten bleiben, wie sie waren – nichts
 * wird rückwirkend umgeschrieben.
 *
 * Früher stand deshalb das *zuerst* benutzte Gewicht groß in der Zeile und jede
 * Änderung galt "nächstes Mal". Das war beim Erhöhen richtig und beim Senken
 * falsch: Man senkt es ja gerade, weil der nächste Satz jetzt dran ist. Jetzt
 * steht dort das Gewicht für den nächsten Satz, und diese Zeile sagt, womit die
 * bisherigen gemacht wurden.
 */
export function doneWeightNote(n, mode, exId) {
  const arr = store.peekSets(n, mode, exId) || [];
  const jetzt = workingWeight(exId);
  const andere = [];
  arr.forEach((x, i) => {
    if (!x.done || x.w === '') return;
    const kg = parseFloat(String(x.w).replace(',', '.'));
    if (Number.isNaN(kg) || Math.abs(kg - jetzt) < 0.01) return;
    andere.push({ i: i + 1, kg });
  });
  if (!andere.length) return '';
  const gruppen = new Map();
  andere.forEach(({ i, kg }) => gruppen.set(kg, (gruppen.get(kg) || []).concat(i)));
  return [...gruppen.entries()]
    .map(([kg, saetze]) => `Satz ${saetze.join(', ')} mit ${fmtNum(kg)} kg`)
    .join(' · ');
}

/* ------------------------------------------------------------------ *
 * Rüstzeit: Reihenfolge nach Gerät und Gewicht
 *
 * Zwischen zwei Übungen steht oft nicht die Pause, sondern der Umbau: Scheiben
 * abziehen, andere aufstecken, Verschlüsse zu. Das ist die Zeit, die eine
 * Einheit in der Wohnung wirklich lang macht, und sie steht in keinem Plan.
 *
 * Die Reihenfolge innerhalb einer Einheit ist dafür der ganze Hebel. Welche
 * Übungen an einem Tag stehen, entscheidet tools/build-plan.py nach dem
 * Wochenvolumen – daran wird hier nichts geändert. Aber ob die beiden
 * Langhantel-Übungen hintereinander kommen oder eine Kurzhantelübung dazwischen
 * liegt, kostet einen kompletten Auf- und Abbau.
 *
 * Sortiert wird deshalb nach Gerät und innerhalb des Geräts absteigend nach
 * Gewicht: Jedes Gerät wird einmal aufgebaut, und die Last geht in kleinen
 * Schritten nach unten statt hin und her – und schwer zuerst ist ohnehin die
 * richtige Reihenfolge fürs Training.
 *
 * Was das bringt, ist die Zahl der Auf- und Umbauten, nicht die Kilo. Über alle
 * 84 Einheiten mit den Startgewichten nachgezählt, ist es je Plan das Minimum,
 * das unter denselben Nebenbedingungen überhaupt geht. Wie viele das sind, steht
 * nicht hier, sondern als Rüstvorgänge je Einheit in tests/ruestaufwand-stand.json;
 * tests/test-reihenfolge.mjs misst sie mit setupOf() und ruestOrder() nach und
 * schlägt an, wenn es mehr werden. Hier standen sie einmal als Zahlen, und die
 * nächste Neurechnung der Pläne hat sie überholt. Die bewegten Kilo bleiben
 * dabei ungefähr gleich (bis 3 % mehr); hier stand einmal „rund 30 % weniger
 * Kilo", und das lässt sich an den heutigen Plänen nicht mehr nachmessen.
 *
 * Warum in der App und nicht im Generator: Hier stehen die *aktuellen*
 * Arbeitsgewichte. Der Generator kennt nur die Startwerte, und die stimmen nach
 * dem dritten Steigerungsvorschlag nicht mehr.
 *
 * Die Plätze der Übungen ohne Aufbau (Klimmzüge, Band, Bodyweight) bleiben, wo
 * sie sind: Sie kosten keinen Umbau, also darf zwischen zwei Langhantelübungen
 * ruhig ein Satz Pull-Apart liegen – die Stange bleibt ja geladen.
 * ------------------------------------------------------------------ */

export const RUEST_FAM = {
  barbell: 'lh', hipbar: 'lh',          // dieselbe Stange, nur einmal mit Polster
  szbar: 'sz',                          // eigene Stange, eigener Auf- und Abbau
  dumbbells: 'kh2',                     // beide Kurzhanteln auf dasselbe Gewicht
  goblet: 'kh1', onehand: 'kh1', plate: 'kh1',
  backpack: 'ruck',
};

export const FAM_LABEL = {
  lh: 'Stange', sz: 'SZ-Stange', kh2: 'Kurzhanteln', kh1: 'Kurzhantel', ruck: 'Rucksack',
};

/**
 * Der Zusatz hinter „kg" an einer Übung.
 *
 * „Stange gesamt" meinte: alles auf der Stange zusammen, nicht je Seite. Nur
 * ist die Zahl ohne eingetragenes Leergewicht Scheibengewicht (js/scheiben.js),
 * und unter Mehr → Stangen steht genau das – die Übung sagte das Gegenteil,
 * und wer ihr glaubte, zog beim Aufbauen die Stange ab. Jetzt folgt der Zusatz
 * der Einstellung: „Scheiben gesamt" oder, mit Leergewicht, „mit Stange".
 */
export function gewichtNotiz(exId) {
  const ex = EX_BY_ID.get(exId);
  if (!ex || !ex.weightNote) return '';
  if (ex.weightNote !== 'Stange gesamt') return ex.weightNote;
  return stangeZaehlt(meinSatz(), ex.equip) ? 'mit Stange' : 'Scheiben gesamt';
}

/** Was für eine Übung aufzubauen ist – oder null, wenn nichts zu schleppen ist. */
export function setupOf(exId, kg) {
  const ex = EX_BY_ID.get(exId);
  const fam = ex && RUEST_FAM[ex.equip];
  if (!fam || !kg) return null;   // Klimmzüge stehen mit 0 kg im Rucksack: nichts zu tun
  if (haeltScheibe(exId, kg)) return null;   // eine Scheibe je Hand: die Hanteln bleiben, wie sie sind
  return { fam, kg, label: FAM_LABEL[fam], note: gewichtNotiz(exId) };
}

/**
 * Übungen einer Einheit nach Rüstaufwand ordnen.
 *
 * Die Reihenfolge der Geräte bleibt die des Plans – das erste Vorkommen eines
 * Geräts bestimmt seinen Platz. Damit steht vorn weiter, was der Generator nach
 * vorn gestellt hat (schwere Grundübung zuerst), und nur das Verstreute rückt
 * zusammen.
 */
export const ruestCache = new Map();   // "Nummer|Modus|Übungen" -> Reihenfolge der IDs

/**
 * Wie ruestOrder(), aber die einmal gefundene Reihenfolge bleibt stehen.
 *
 * Ohne das springen die Karten unter dem Finger: Wer das Gewicht einer Übung
 * ändert, ändert damit ihren Platz in der Sortierung – und schon steht die
 * Übung, die man gerade bearbeitet, zwei Zeilen weiter oben. Die Reihenfolge
 * ist ein Plan für diese Einheit, keine ständig nachgeführte Sortierung; sie
 * wird beim ersten Ansehen festgelegt und beim nächsten Laden neu berechnet.
 *
 * Der Schlüssel enthält die Übungen selbst: Hakt jemand eine Verletzung an,
 * fällt eine Übung weg – dann ist es eine andere Einheit und wird neu sortiert.
 */
export function ruestOrderStabil(items, n, mode) {
  const key = `${n}|${mode}|${items.map((i) => i.id).join(',')}`;
  const gemerkt = ruestCache.get(key);
  if (gemerkt) {
    const byId = new Map(items.map((i) => [i.id, i]));
    return gemerkt.map((id) => byId.get(id));
  }
  const out = ruestOrder(items);
  ruestCache.set(key, out.map((i) => i.id));
  return out;
}

/**
 * Zieht diese Reihenfolge eine kleine Übung vor eine schwere am selben Muskel?
 *
 * Gibt beide Plätze zurück, sonst null. Zwei Übungen sind "am selben Muskel",
 * wenn beide ihn direkt treffen (Anteil ab 0,5) – der Trizepsstrecker vor den
 * Liegestützen ist der Fall, der Beinbeuger vor dem Drücken nicht.
 */
export function vorgezogen(liste) {
  const direkt = (it) => {
    const ex = EX_BY_ID.get(it.id);
    const sh = (ex && ex.db && ex.db.shares) || {};
    return new Set(Object.keys(sh).filter((m) => sh[m] >= 0.5));
  };
  const stufe = (it) => (EX_BY_ID.get(it.id) || {}).tier || 1;
  for (let a = 0; a < liste.length; a++) {
    for (let b = a + 1; b < liste.length; b++) {
      if (stufe(liste[a]) <= stufe(liste[b])) continue;
      const ma = direkt(liste[a]);
      if ([...direkt(liste[b])].some((m) => ma.has(m))) return [a, b];
    }
  }
  return null;
}

export function ruestOrder(items) {
  // Nach vorn geholte Übungen stehen vorn, Punkt. Sie gehen der Bündelung nach
  // Gerät vor und kosten damit womöglich einen zusätzlichen Aufbau – das ist
  // die bewusste Entscheidung dahinter: Eine Übung, die regelmäßig ausfällt,
  // bringt null Sätze, und ein zweiter Aufbau ist der billigere Preis. Wer sie
  // gesetzt hat, hat genau danach gefragt (siehe vorneUm() in js/muster.js).
  const vorn = store.getState().vorne || [];
  if (vorn.length) {
    const rang = (it) => {
      const i = vorn.indexOf(it.id);
      return i < 0 ? vorn.length : i;
    };
    const geholt = items.filter((it) => rang(it) < vorn.length)
      .sort((a, b) => rang(a) - rang(b));
    if (geholt.length) {
      const rest = ruestOrder(items.filter((it) => rang(it) === vorn.length));
      return [...geholt, ...rest];
    }
  }
  const geladen = [];
  items.forEach((it, i) => {
    const s = setupOf(it.id, workingWeight(it.id));
    if (s) geladen.push({ it, s, i });
  });
  if (geladen.length < 3) return items;   // darunter gibt es nichts zu gewinnen

  // `fest` sind Übungen, die auf ihrem Platz bleiben müssen. Anfangs keine;
  // wer eine Grundübung überholt hat, kommt dazu und wird neu sortiert.
  const fest = new Set();
  const bauen = () => {
    const platz = new Map();
    const key = (g) => (fest.has(g.i) ? `#${g.i}` : g.s.fam);
    geladen.forEach((g) => { if (!platz.has(key(g))) platz.set(key(g), g.i); });
    const sortiert = geladen.slice().sort((a, b) => (
      platz.get(key(a)) - platz.get(key(b)) || b.s.kg - a.s.kg || a.i - b.i));
    const out = items.slice();
    geladen.forEach((g, k) => { out[g.i] = sortiert[k].it; });
    return out;
  };

  // Höchstens so viele Durchgänge, wie es Übungen gibt: Jeder setzt eine fest,
  // und mit allen festgesetzten steht wieder die Reihenfolge des Plans da.
  let out = bauen();
  for (let runde = 0; runde < geladen.length; runde++) {
    const paar = vorgezogen(out);
    if (!paar) break;    // Festsetzen lässt sich nur, was überhaupt verschoben wurde. Drei Fälle,
    // in dieser Reihenfolge:
    //   1. die kleine Übung ist nach vorn gerutscht – sie bleibt stehen;
    //   2. sie stand schon immer da (Beinbeuger ohne Gewicht), und die schwere
    //      wurde nach hinten geschoben: dann bleibt das stehen, was ihren
    //      Platz eingenommen hat;
    //   3. sonst die schwere Übung selbst.
    const schwer = geladen.find((x) => x.it === out[paar[1]]);
    const kandidaten = [out[paar[0]], schwer ? out[schwer.i] : null, out[paar[1]]];
    const g = kandidaten.reduce((gefunden, it) => gefunden
      || (it ? geladen.find((x) => x.it === it && !fest.has(x.i)) : null), null);
    if (!g) break;
    fest.add(g.i);
    out = bauen();
  }
  // **Und wenn danach immer noch eine Isolation vor einer Grundübung steht,
  // gilt der Plan.**
  //
  // Das Festsetzen kann nicht jeden Fall lösen, und der Grund ist die Bauart:
  // Sortiert werden nur Übungen *mit* Gewicht, und zwar untereinander auf ihren
  // eigenen Plätzen. Steht eine Übung ohne Gewicht dazwischen, bleibt sie, wo
  // sie ist – und keine Vertauschung der geladenen bringt eine von ihnen noch
  // davor.
  //
  // Gemessen an Einheit 9 des Aufbau-Plans: Schulterdrücken, Floor Press und
  // Hip Thrust sind geladen und liegen auf den Plätzen 0, 1, 2 – der Beinbeuger
  // ohne Zusatzlast auf Platz 3, der Reverse Fly auf 5. Damit hat die
  // Sortierung die Plätze {0,1,2,5} zu vergeben; der Hip Thrust sortiert als
  // vierter und landet auf 5, also hinter dem Beinbeuger. Beide treffen das
  // Gesäß direkt. Zwei Runden Festsetzen ändern die Reihenfolge der Sortierung
  // und nicht die Plätze – der Konflikt bleibt.
  //
  // Dann ist die Plan-Reihenfolge die richtige Antwort: Sie ist nach Stufe
  // sortiert und damit konfliktfrei. Der Preis ist ein Aufbau mehr in dieser
  // einen Einheit, und der ist kleiner als eine Isolation, die den Muskel für
  // die schwere Übung danach vorermüdet.
  return vorgezogen(out) ? items : out;
}

/**
 * Wie oft in dieser Liste auf- oder umgebaut wird, in der Reihenfolge von
 * ruestOrder().
 *
 * Gezählt wie die Rüstzeile (ruestHint(), vorherAufgebaut()): Eine Übung mit
 * Aufbau kostet einen Schritt, wenn davor keine mit Aufbau stand oder deren
 * Gerät oder Gewicht ein anderes war. Übungen ohne Aufbau dazwischen ändern
 * nichts – die Stange bleibt ja geladen.
 *
 * Gebraucht, wenn ein Zusatztag in eine Einheit eingefügt wird (zusatztagEx()
 * in js/tagstart.js): Bei gleichem Nutzen gewinnt die Übung, die keinen weiteren
 * Umbau kostet.
 */
export function ruestSchritte(items) {
  let n = 0;
  let prev = null;
  ruestOrder(items).forEach((it) => {
    const s = setupOf(it.id, workingWeight(it.id));
    if (!s) return;
    if (!prev || prev.fam !== s.fam || !(Math.abs(prev.kg - s.kg) < 0.01)) n += 1;
    prev = s;
  });
  return n;
}

/**
 * Der Aufbau, der vor dieser Übung zuletzt dran war – oder null.
 *
 * Ohne Supersatz ist das die nächste Übung mit Aufbau weiter oben in der
 * Liste. Im Supersatz stimmt die Liste nicht mehr mit dem Ablauf überein:
 * Partner liegen bis zu drei Plätze auseinander, und dazwischen wird
 * gewechselt. Gefunden auf dem Weg durch Workout 3 des Aufbau-Plans: Beim
 * ersten RDL-Satz stand „Stange bleibt bei 40 kg – nichts umbauen" (die Stange
 * war noch leer, die 40 kg gehörten zum Floor Press darüber, der erst danach
 * kam), beim Floor Press direkt nach drei RDL-Sätzen mit 40 kg „Aufbauen", und
 * bei den Crunches „Umbauen: Kurzhantel von 20 auf 5 kg" – die 20 kg gehörten
 * zum Goblet Squat, den noch niemand angefasst hatte.
 *
 * `ablauf` sind deshalb, wenn es ihn gibt, die Übungen in der Reihenfolge der
 * Sätze (schritte() je Gruppe aus superGruppen() in js/app.js). Gezählt wird
 * vom ersten Satz dieser Übung rückwärts: Die Rüstzeile sagt, was vor ihr zu
 * tun ist, wie ohne Supersatz auch.
 */
function vorherAufgebaut(list, i, ablauf) {
  const aufbau = (id) => setupOf(id, workingWeight(id));
  const erst = ablauf ? ablauf.indexOf(list[i].id) : -1;
  let prev = null;
  if (erst < 0) {
    for (let k = i - 1; k >= 0 && !prev; k--) prev = aufbau(list[k].id);
    return prev;
  }
  for (let k = erst - 1; k >= 0 && !prev; k--) prev = aufbau(ablauf[k]);
  return prev;
}

/**
 * Zeile über der Gewichtsangabe: was vor dieser Übung umzubauen ist.
 *
 * `mit.ablauf`: die Reihenfolge der Sätze im Supersatz (vorherAufgebaut()).
 * `mit.belegung`: die Belegung, mit der diese Übung und ihr Partner zugleich
 * stehen (paarBelegung() in js/supersatz.js) – dann steht bei beiden genau
 * die, nicht jede für sich.
 * `mit.zweiteHantel`: Diese Übung nimmt die zweite Kurzhantel, die erste
 * bleibt für den Partner geladen (ruestMit() in js/app.js). Was darauf zuletzt
 * lag, weiß die Zeile nicht – sie kennt nur den Aufbau davor, und der ist der
 * des Partners. Also: aufbauen, und die erste in Ruhe lassen.
 */
/** Wo die Scheiben eines Geräts stecken – „an der Kurzhantel", „an der Stange". */
const AN_GERAET = {
  kh1: 'an der Kurzhantel', kh2: 'an den Kurzhanteln', lh: 'an der Stange', sz: 'an der SZ-Stange', ruck: 'im Rucksack',
};

/**
 * Im Supersatz: Welche Scheiben fehlen dieser Übung, weil der Partner sie
 * hält? (v276)
 *
 *     „Die Hanteln sind bisschen komisch oder? Wieso nicht 10 kg plus 2 je
 *      Seite?"
 *
 * Cut, Langhantelrudern 24 kg im Wechsel mit dem Goblet Squat 20 kg, zwei
 * 10er im Vorrat: Beide Aufbauten bleiben stehen (zusammenBelegung() in
 * js/scheiben.js), die 10er stecken an der Kurzhantel, und die Stange bekam
 * „je Seite 1× 5 + 2× 2,5 + 1× 2 kg" – richtig, aber ohne Grund, und für
 * sich allein wäre es 10 + 2 gewesen. Jetzt steht der Grund dahinter: die
 * Größen, von denen diese Übung allein mehr nähme, als sie im Paar bekommt,
 * und die der Partner trägt. Sonst nichts.
 */
function woSieStecken(id, kg, mit) {
  const ex = EX_BY_ID.get(id);
  if (!ex || !mit.belegung || !mit.partner || !mit.partnerBelegung) return '';
  const allein = belegung(kg, ex.equip, meinSatz());
  if (!allein) return '';
  // In Stück gezählt (scheibenJe()): Eine Belegung mit zwei Stapeln (v305) ist
  // keine Liste mehr.
  const hier = scheibenJe(allein, ex.equip);
  const imPaar = scheibenJe(mit.belegung, ex.equip);
  const beimPartner = scheibenJe(mit.partnerBelegung, (EX_BY_ID.get(mit.partner.id) || {}).equip);
  const fehlen = [...hier.keys()].sort((a, b) => b - a)
    .filter((w) => hier.get(w) > (imPaar.get(w) || 0) && (beimPartner.get(w) || 0) > 0);
  if (!fehlen.length) return '';
  const p = setupOf(mit.partner.id, workingWeight(mit.partner.id));
  const wo = (p && AN_GERAET[p.fam]) || 'beim Partner';
  return ` – die ${fehlen.map((w) => `${fmtNum(w)}er`).join(' und ')} stecken ${wo} (${mit.partner.name})`;
}

export function ruestHint(n, mode, list, i, mit = {}) {
  if (mode !== 'db') return '';
  const id = list[i].id;
  const jetzt = workingWeight(id);
  if (haeltScheibe(id, jetzt)) {
    // Im Supersatz können es zwei kleinere sein, weil der Partner die große trägt.
    const b = mit.belegung;
    const zwei = b && (b.length > 1 || b[0][1] > 1);
    return `<div class="ruest gleich">✓ ${zwei ? `Scheiben ${esc(belegungAlsText(b, 'handscheibe', meinSatz()))}`
      : `Je Hand eine Scheibe zu ${esc(fmtNum(jetzt))} kg`} – keine Hantel nötig</div>`;
  }
  const cur = setupOf(id, jetzt);
  if (!cur) return '';
  const prev = vorherAufgebaut(list, i, mit.ablauf || null);
  const kg = `${fmtNum(cur.kg)} kg${cur.note ? ` ${cur.note}` : ''}`;
  // Sind die Scheiben bekannt, steht hier nicht nur das Ziel, sondern der Weg
  // dahin: Welche Scheiben, wie viele, auf welche Seite. Das ist die Zeile, die
  // den Umbau kurz macht.
  const lade = ladeText(id, cur.kg, mit.belegung || null);
  let wie = lade ? ` <span class="ruest-lade">(${esc(lade)})${esc(woSieStecken(id, cur.kg, mit))}</span>` : '';
  // Lässt sich das Gewicht mit dem Vorrat gar nicht stecken – gesetzt, bevor
  // die Scheiben eingetragen waren, oder frei eingetippt –, blieb die Zeile
  // ohne Scheiben und ohne Grund: „Aufbauen: Kurzhanteln auf 12 kg", und an
  // der Hantel merkt man, dass es nicht aufgeht. Dann steht hier, was geht.
  const geht = gerastet(EX_BY_ID.get(id), cur.kg);
  if (!lade && geht !== null && Math.abs(geht - cur.kg) > 1e-9) {
    wie = ` <span class="ruest-lade knapp">(${esc(fmtNum(cur.kg))} kg lässt sich so nicht stecken – nächstes: ${
      esc(fmtNum(geht))} kg)</span>`;
  }
  if (mit.zweiteHantel) {
    // Ohne den Zusatz „eine Hantel": „zweite Kurzhantel auf 10 kg eine Hantel"
    // sagte dasselbe zweimal.
    return `<div class="ruest">Aufbauen: zweite ${esc(cur.label)} auf ${esc(fmtNum(cur.kg))} kg${
      wie} – die erste bleibt geladen</div>`;
  }
  if (prev && prev.fam === cur.fam && Math.abs(prev.kg - cur.kg) < 0.01) {
    // Im Paar kann die gemeinsame Belegung eine andere sein als die, mit der
    // die Stange gerade daliegt – dann muss sie dastehen.
    return `<div class="ruest gleich">✓ ${esc(cur.label)} bleibt bei ${esc(kg)} – nichts umbauen${
      mit.belegung ? wie : ''}</div>`;
  }
  if (prev && prev.fam === cur.fam) {
    return `<div class="ruest">Umbauen: ${esc(cur.label)} von ${esc(fmtNum(prev.kg))} auf ${esc(kg)}${wie}</div>`;
  }
  return `<div class="ruest">Aufbauen: ${esc(cur.label)} auf ${esc(kg)}${wie}</div>`;
}

/**
 * Wie viel eine Steigerung ausmacht, steht je Übung in exercise-meta.json.
 *
 * Fest 2,5 kg war für den Goblet Squat richtig (20 → 22,5, also ein Achtel
 * mehr) und für das Seitheben Unsinn: 6 → 8,5 kg je Hand sind über vierzig
 * Prozent auf einmal. Die Schrittweite der Knöpfe hängt deshalb an der Übung.
 */
export const stepOf = (exId) => {
  const ex = EX_BY_ID.get(exId);
  return (ex && ex.step) || 2.5;
};

/**
 * Wohin ein Druck auf + oder − führt.
 *
 * Ohne eingetragene Scheiben ist das die Schrittweite der Übung, wie bisher.
 * Mit Scheiben ist es der nächste Wert, der sich auch aufstecken lässt – und
 * der kann weiter weg liegen: Wer nur 2,5er-Scheiben hat, springt bei beiden
 * Kurzhanteln in Fünferschritten je Hand, ob ihm das passt oder nicht. Genau
 * das soll die Zahl auch zeigen.
 */
/**
 * Wie weit ein Schritt mindestens gehen muss – gemessen am aktuellen Gewicht.
 *
 *     „Ich will 20 kg machen aber wenn ich bei 16 auf plus drück dann geht er
 *      direkt hier hin [21,5]."
 *
 * Die Schrittweite aus dem Katalog ist eine absolute Zahl: 5 kg für alles an
 * der Langhantel. Sie ist auf das *typische* Arbeitsgewicht der Übung geeicht –
 * beim Langhantelrudern 35 kg, da sind 5 kg ein knappes Siebtel. Bei 16,5 kg
 * sind dieselben 5 kg **dreißig Prozent**, und der Knopf sprang über 17,5 und 19
 * hinweg, obwohl beide aufsteckbar gewesen wären.
 *
 * Deshalb ist die Mindestweite jetzt relativ: **fünf Prozent des aktuellen
 * Gewichts**, gedeckelt durch die Schrittweite der Übung und nach unten durch
 * ein halbes Kilo begrenzt, damit aus einem Schritt kein Krümel wird. Fünf
 * Prozent, weil das die Größenordnung ist, in der im Krafttraining tatsächlich
 * gesteigert wird – 2,5 kg auf 50 kg. Gerechnet an Beispielen:
 *
 *     bei 17,5 kg, Schritt 5    mindestens 0,88  →  19 statt 21,5
 *     bei 40 kg,   Schritt 5    mindestens 2,0   →  42,5 statt 45
 *     bei 6 kg,    Schritt 1    mindestens 0,5   →  7,  wie bisher
 *
 * Der Deckel bleibt wichtig: Bei einem feinen Scheibensatz läge sonst alle
 * 1,25 kg eine Stufe, und bei 40 kg wären das drei Prozent – ein Schritt, der
 * keiner ist.
 */
const mindestSchritt = (jetzt, schritt) =>
  Math.min(schritt, Math.max(0.5, jetzt * 0.05));

export function naechstesGewicht(exId, richtung, mode = 'db') {
  const ex = EX_BY_ID.get(exId);
  const jetzt = workingWeight(exId) || 0;
  const schritt = stepOf(exId);
  // Der Rucksack rastet nur mit Hanteln auf den Scheibenvorrat. Ohne Hanteln
  // ist man unterwegs, die Scheiben liegen zu Hause, und hinein kommen Bücher
  // oder Flaschen – dann freie Schritte wie ohne Eintrag (RASTER in
  // js/scheiben.js).
  const frei = mode === 'bw' && ex && ex.equip === 'backpack';
  const liste = ex && !frei ? erreichbar(ex.equip, meinSatz()) : null;
  // Kein Raster (nichts eingetragen, oder bei beiden Kurzhanteln von keiner
  // Größe vier Stück): freie Schritte. Vorher gab nachbar() im zweiten Fall
  // null zurück, und der Knopf blieb einfach stehen.
  if (!liste || (liste.length <= 1 && !handScheiben(ex).length)) return Math.max(0, jetzt + richtung * schritt);
  // Liegt das Gewicht neben dem Raster – gesetzt, bevor die Scheiben
  // eingetragen waren, oder frei eingetippt –, geht der erste Schritt auf den
  // nächsten erreichbaren Wert, ohne Mindestweite. Sonst sprang 12 kg je Hand
  // bei 2,5er-Schritten auf 15 und über die 12,5 hinweg, die nur ein halbes
  // Kilo daneben liegen.
  const lose = handScheiben(ex);
  const aufRaster = [...liste, ...lose].some((w) => Math.abs(w - jetzt) < 1e-9);
  const n = nachbar(jetzt, richtung, ex.equip, meinSatz(), aufRaster ? mindestSchritt(jetzt, schritt) : 0, lose);
  return n === null ? jetzt : n;
}

/* ------------------------------------------------------------------ *
 * Was hier einmal stand: "Wann ein Gewicht reif ist"
 *
 * Rund 180 Zeilen, die ausrechneten, wann die App zum Steigern raten sollte -
 * Serien voller Termine beim selben Gewicht, ein Deckel gegen zu grosse
 * Spruenge, ein gemerktes Nein je Uebung. Raus auf Ansage:
 *
 *     "Es sollen nie Steigerungsvorschlaege kommen. Egal wann."
 *
 * Das ist die saubere Loesung und nicht die faule. Das Signal war von Anfang an
 * duenn: Im Protokoll steht je Satz nur das Gewicht und ein Haken - keine
 * Wiederholungen (ausdruecklich so gewollt: "das ist mit Absicht, Wiederholungen
 * will ich nicht tracken"), keine Anstrengung. "Alle Saetze standen" kann nicht
 * zwischen "gerade so geschafft" und "viel zu leicht" unterscheiden. Wer die
 * Wiederholungen spuert, weiss es besser als jede Rechnung ueber Haken - und
 * der + Knopf an der Gewichtszeile steht ja da.
 *
 * Mit rausgegangen: STEIGERUNG_*, protokollEinheiten(), auftritte(), serie(),
 * reifeUebungen() und die Einstellung steigerungNein. Code, der nie wieder
 * laufen kann, ist keine Reserve, sondern Ballast.
 * ------------------------------------------------------------------ */

/**
 * „je Seite 1× 2,5 kg" – wenn bekannt ist, welche Scheiben es gibt.
 *
 * `belegung` ist eine schon bestimmte Belegung – im Supersatz die, mit der
 * beide Aufbauten zugleich stehen (paarBelegung() in js/supersatz.js). Ohne
 * gilt die mit den wenigsten Scheiben für diese Übung allein.
 */
export function ladeText(exId, kg, belegung = null) {
  const ex = EX_BY_ID.get(exId);
  if (!ex || kg === null) return '';
  if (belegung) return belegungAlsText(belegung, ex.equip, meinSatz());
  return belegungText(kg, ex.equip, meinSatz());
}

/**
 * Die Scheibe auf Brust oder Hüfte – wenn es mehr als eine ist (v277).
 *
 *     „Ich hab keine 3,25 kg Scheibe"
 *
 * Gewichtete Crunches mit 3,25 kg „auf der Brust": Dort zählt jede Scheibe
 * einzeln (RASTER.plate in js/scheiben.js), und 3,25 kg sind 2 + 1,25
 * aufeinander. Gesagt hat die App das nur in der Rüstzeile der Fokusansicht,
 * als „Umbauen: Kurzhantel von 11,5 auf 3,25 kg auf der Brust (1× 2 + 1×
 * 1,25 kg)"; in der Übersicht stand nur die Zahl, und unter „Scheibe" liest
 * man eine. Jetzt steht in beiden Ansichten unter dem Gewicht, welche
 * aufeinanderkommen (stapelZeile() in js/app.js). Eine einzelne Scheibe
 * braucht keine Zeile – die Zahl ist dann die Scheibe.
 *
 * `gemeinsam`: im Supersatz die Belegung, mit der beide Aufbauten zugleich
 * stehen (ruestMit() in js/app.js) – dieselbe, die die Rüstzeile nennt.
 *
 * Gibt { anzahl: 'Zwei', scheiben: '2 + 1,25 kg' } zurück, sonst null.
 */
const ZAHLWORT = ['', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht'];

export function stapel(exId, kg, gemeinsam = null) {
  const ex = EX_BY_ID.get(exId);
  if (!ex || ex.equip !== 'plate' || !(kg > 0)) return null;
  const b = gemeinsam || belegung(kg, ex.equip, meinSatz());
  if (!b) return null;
  const einzeln = b.flatMap(([w, k]) => Array.from({ length: k }, () => w));
  if (einzeln.length < 2) return null;
  return {
    anzahl: ZAHLWORT[einzeln.length] || String(einzeln.length),
    scheiben: `${einzeln.map((w) => fmtNum(w)).join(' + ')} kg`,
  };
}
