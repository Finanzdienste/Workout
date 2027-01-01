/*
 * Supersätze: die Pause mit einer anderen Übung füllen, statt sie abzusitzen.
 *
 * Der Anstoß kam aus dem Training selbst: *„Könnte man statt den langen Pausen
 * nicht immer Supersätze machen? Zumindest wenns nicht gleiche Muskelgruppen
 * sind und nicht das gleiche Equipment mit anderem Gewicht benutzt wird."*
 * Beide Bedingungen sind genau die richtigen, und beide kann die App prüfen.
 *
 * **Warum das nichts kostet.** A1 → B1 → A2 → B2: Zwischen den beiden Sätzen
 * von A liegt ein ganzer Satz B plus zwei Übergänge. A ist also erholt, wenn A
 * wieder drankommt – nur hat man in derselben Zeit doppelt so viel geschafft.
 * Das ist kein Kompromiss zwischen Zeit und Qualität, sondern geschenkte Zeit.
 *
 * **Die beiden Regeln.**
 *   Kein gemeinsamer Muskel. Wer den Trizeps im Floor Press ermüdet und direkt
 *   danach Trizepsstrecker macht, hat keinen Supersatz gemacht, sondern den
 *   zweiten Satz verschenkt. Geprüft wird gegen die Anteile aus
 *   tools/exercise-meta.json: Ein Muskel zählt als „getroffen" ab einem Anteil
 *   von 0,5 – dieselbe Schwelle wie in vorgezogen() (js/gewichte.js).
 *
 *   Nicht dasselbe Gerät. Sonst müsste zwischen jedem Satz umgebaut werden, und
 *   der gewonnene Zeitvorteil ginge in Scheibenwechseln wieder drauf. Umgekehrt
 *   ist der Fall, in dem sich zwei *verschiedene* Geräte treffen, der beste:
 *   Beide Aufbauten bleiben stehen, es wird gar nichts gewechselt – sofern
 *   die Scheiben für beide zugleich reichen. Zwei Stangen, die dieselben
 *   Scheiben brauchen, sind beim Umstecken dasselbe Gerät. Zwei Übungen mit je
 *   einer Kurzhantel sind dagegen zwei Geräte: Es liegen zwei Griffe da
 *   (GRIFFE unten).
 *
 * **Warum Paare und nicht sechs im Kreis.** Der Vorschlag war ein Rundlauf über
 * alle Übungen. Der Gedanke stimmt, die Zahl nicht: Ab drei Übungen im Wechsel
 * staut sich die allgemeine Erschöpfung, und die hinteren Übungen leiden – die
 * schweren zuerst. Belegt gut ist der Wechsel zu zweit. Deshalb Paare, und der
 * Rest der Einheit bleibt, wie er war.
 *
 * **Was hier NICHT entschieden wird: die Pausenlänge.** Ein Supersatz verkürzt
 * keine Pause, er füllt sie. Wie lange A noch warten muss, wenn A wieder dran
 * ist, hängt davon ab, wie lange B gedauert hat – und das weiß nur die Uhr.
 * Deshalb rechnet js/app.js die Wartezeit aus „wann war A zuletzt fertig",
 * nicht aus einem festen Übergang. Wer zügig wechselt, wartet kurz; wer trödelt,
 * gar nicht.
 */

import { EX_BY_ID } from './uebung.js';
import { RUEST_FAM, geraetJetzt, meinSatz, workingWeight } from './gewichte.js';
import { RASTER, zusammen, zusammenBelegung } from './scheiben.js';
import { bwGeraet } from './figure.js';

/** Ab diesem Anteil gilt ein Muskel als von der Übung getroffen. */
export const DIREKT = 0.5;

/** Die Muskeln, die eine Übung wirklich meint – nicht die Randnotizen. */
function direkteMuskeln(id, mode) {
  const ex = EX_BY_ID.get(id);
  const sh = (ex && ex[mode] && ex[mode].shares) || {};
  return new Set(Object.keys(sh).filter((m) => sh[m] >= DIREKT));
}

/**
 * Das Gerät, das aufgebaut werden muss – oder null, wenn keins.
 *
 * Klimmzugstange, Band und Körpergewicht kosten keinen Umbau. Sie sind deshalb
 * die dankbarsten Partner: Sie kollidieren mit gar nichts.
 *
 * **Und zwar das Gerät der Fassung, die gerade trainiert wird.** Hier stand
 * immer das der Hantel-Fassung, auch ohne Hanteln. Dann trennte die Regel
 * Band-Reverse-Fly und Wadenheben, weil Kurzhantel und einarmige Kurzhantel
 * dieselben Griffe sind – obwohl ohne Hanteln weder Griff noch Scheibe im Spiel
 * ist. Über die 336 Einheiten blieben so ohne Hanteln 99 Paare liegen (gefunden
 * bei der Durchsicht). Ohne Hanteln ist nur der Rucksack ein Aufbau: Er wird
 * gepackt, und es gibt einen. Das Band liegt nur da (bwGeraet() in
 * js/figure.js liest das Gerät der Bodyweight-Fassung).
 */
const geraet = (id, mode) => {
  const ex = EX_BY_ID.get(id);
  if (!ex) return null;
  if (mode === 'bw') return bwGeraet(ex.bw && ex.bw.equip) === 'backpack' ? 'ruck' : null;
  return STANGE[RUEST_FAM[ex.equip]] || null;
};

/**
 * Welche *Stange* ein Aufbau belegt – nicht welche Gerätefamilie.
 *
 * Gefunden bei der Durchsicht der App: Eine Kurzhantel (Goblet, einarmiges
 * Kreuzheben) und ein Kurzhantel-Paar sind zwei Familien, laufen aber über
 * dieselben Griffe – die App kennt genau ein Paar. Gepaart wurde nach Familie,
 * also durften sie im Wechsel laufen, und zwischen jedem Satz war umzubauen:
 * 12 kg an einer Hantel gegen 5 kg an beiden. Gezählt über die 84 Einheiten
 * des Aufbau-Plans stiegen die Umbauten mit eingeschalteten Supersätzen damit
 * von 296 auf 404, obwohl der Hinweis unter Mehr verspricht, dass beide
 * Aufbauten stehen bleiben.
 */
const STANGE = { lh: 'lh', sz: 'sz', kh1: 'kh', kh2: 'kh', ruck: 'ruck' };

/**
 * Wie viele der beiden Kurzhantelgriffe eine Übung belegt.
 *
 *     „Wieso sind heute die letzten beiden Übungen nicht im Wechsel?"
 *     „Ich hab ja zwei kurzhanteln"
 *
 * Fersenerhöhter Goblet Squat und Wadenheben (gebeugtes Knie) liefen am Ende
 * der Einheit einzeln: Beide zählen zur einzelnen Kurzhantel, und die
 * Geräteregel oben sah dieselbe Stange. Jede der beiden braucht aber nur *eine*
 * Hantel, und es liegen zwei da. Die eine bleibt für den Goblet Squat geladen,
 * die andere fürs Wadenheben – im Wechsel wird nichts umgesteckt, solange die
 * Scheiben für beide zugleich reichen (scheibenReichen(), genau wie bei zwei
 * verschiedenen Stangen). Ein Kurzhantel-Paar (Seitheben, Bodenpresse) belegt
 * dagegen beide Griffe; daneben bleibt keiner frei, und dabei bleibt es.
 *
 * Die Scheibe auf der Brust zählt hier nicht mit: Sie hängt an keinem Griff,
 * kommt im Zweifel aber von einer Hantel – für sie gilt freieScheibeReicht().
 */
const GRIFFE = { dumbbells: 2, goblet: 1, onehand: 1 };

/**
 * Brauchen beide je eine Kurzhantel – also jede ihre eigene? Nur mit Hanteln:
 * Ohne sind Griffe gar nicht im Spiel (geraet()).
 */
export function eigeneGriffe(a, b, mode) {
  if (mode === 'bw') return false;
  const griffe = (x) => GRIFFE[(EX_BY_ID.get(x.id) || {}).equip] || 0;
  return griffe(a) === 1 && griffe(b) === 1;
}

/**
 * [Gerät, kg], mit dem diese Übung heute aufgebaut wird – Scheiben gibt es nur
 * mit Hanteln. Ohne steht hier kein Gerät, und zusammen() hat nichts zu rechnen.
 */
const last = (x, mode) => {
  const ex = EX_BY_ID.get(x.id);
  if (mode === 'bw') return [null, 0];
  const kg = ex ? workingWeight(x.id) || 0 : 0;
  return [ex ? geraetJetzt(x.id, kg) : x.equip, kg];
};

/**
 * Reichen die Scheiben, damit beide Aufbauten zugleich stehen bleiben?
 *
 * Zwei Stangen, ein Scheibenvorrat: Im Wechsel bleiben beide geladen, also
 * müssen die Scheiben für beide zugleich da sein (zusammen() in
 * js/scheiben.js). Goblet und Floor Press mit je zwei 5ern bei zwei 5ern im
 * Raum hieße sonst, zwischen jedem Satz die Scheiben umzustecken – genau der
 * Umbau, den die zweite Regel verhindern soll. Ohne eingetragenen Vorrat weiß
 * die App es nicht und sagt ja; ebenso, wenn eine der beiden gar keinen Aufbau
 * hat – und ohne Hanteln immer: Da liegt keine Scheibe auf.
 *
 * Eigens herausgezogen für die laufende Einheit: Dort steht die Paarung fest
 * (superGruppen() in js/app.js), und wer mittendrin so weit erhöht, dass es
 * nicht mehr reicht, behält sein Paar – bekommt aber gesagt, dass er umstecken
 * muss.
 */
export function scheibenReichen(a, b, mode) {
  if (mode === 'bw' || !geraet(a.id, mode) || !geraet(b.id, mode)) return true;
  return zusammen([last(a, mode), last(b, mode)], meinSatz()) !== false;
}

/**
 * Womit die beiden eines Paars zu laden sind, damit beide stehen bleiben –
 * als Map von der Übung auf ihre Belegung (wie belegung() in js/scheiben.js).
 *
 * Für die Rüstzeile beider Übungen. Rechnete jede für sich, kam beim Floor
 * Press „je Seite 1× 10 + 2× 5 kg" heraus und beim Crunch „1× 5 kg" – zwei
 * Anweisungen, die zusammen mehr 5er brauchen, als daliegen, obwohl die
 * Paarung gerade deshalb gilt, weil es anders geht. Gefragt wird in einer
 * festen Reihenfolge (nach der Kennung der Übung), damit beide Karten dieselbe
 * Antwort bekommen. null, wenn es nichts gemeinsam zu laden gibt oder die
 * Scheiben nicht für beide reichen – dann steht bei jeder ihre eigene.
 */
export function paarBelegung(a, b, mode) {
  if (mode === 'bw' || !geraet(a.id, mode) || !geraet(b.id, mode)) return null;
  const beide = [a, b].sort((x, y) => (x.id < y.id ? -1 : 1));
  const lasten = beide.map((x) => last(x, mode));
  const b2 = zusammenBelegung(lasten, meinSatz());
  if (!b2) return null;
  return new Map(beide.map((x, i) => [x.id, b2[i]]));
}

/**
 * Hält eine der beiden nur eine freie Scheibe – und ist bewiesen, dass sie
 * übrig ist, während die andere geladen bleibt?
 *
 *     „Wieso gibts heute keinen supersatz mit kurzhantel bodenpresse?"
 *
 * Cut, Einheit 8: Bodenpresse, Pike-Liegestütze, Seitheben, Gewichtete
 * Crunches, Wadenheben. Die Crunches zählen zur einzelnen Kurzhantel
 * (RUEST_FAM in js/gewichte.js), weil die Scheibe für die Brust im Zweifel von
 * der Hantel kommt – dann wäre der Wechsel ein Umbau je Satz, und so zählt auch
 * die Planrechnung. Damit blieb die Bodenpresse heute ohne Partner: Der
 * Seitheben braucht dieselben Hanteln, die Pike-Liegestütze den Trizeps.
 *
 * Eine Scheibe auf der Brust hängt aber an keiner Stange (RASTER in
 * js/scheiben.js). Liegt eine übrig, während die Hanteln geladen bleiben, ist
 * nichts umzubauen. Das gilt nur, wenn der eingetragene Vorrat es *beweist* –
 * zusammen() sagt ja, nicht bloß „weiß nicht". Ohne Vorrat bleibt es bei der
 * Annahme, die Scheibe komme von der Hantel.
 */
function freieScheibeReicht(a, b, mode) {
  if (mode === 'bw') return false;
  const frei = (x) => {
    // Auch die Scheibe in der Hand hängt an keiner Stange (haeltScheibe(), v308).
    const r = RASTER[geraetJetzt(x.id, workingWeight(x.id))];
    return !!r && !r.stange;
  };
  if (!frei(a) && !frei(b)) return false;
  return zusammen([last(a, mode), last(b, mode)], meinSatz()) === true;
}

/**
 * Dürfen diese beiden nur deshalb zusammen, weil eine davon eine Scheibe in der
 * Hand hält statt der Hantel (haeltScheibe() in js/gewichte.js, v308)?
 *
 * Solche Paare zählen wie die mit der zweiten Kurzhantel (paare()): nur, wo sie
 * ein Paar mehr bringen. Cut, Einheit 14 tauschte sonst Goblet Squat ↔
 * Wadenheben gegen Reverse Fly ↔ Goblet Squat – gleich viele Paare, nur andere.
 */
function nurMitScheibe(a, b, mode) {
  if (mode === 'bw') return false;
  const ga = geraet(a.id, mode);
  return !!ga && ga === geraet(b.id, mode)
    && [a, b].some((x) => geraetJetzt(x.id, workingWeight(x.id)) === 'handscheibe');
}

/** Dürfen diese beiden im Wechsel laufen? */
export function passtZusammen(a, b, mode) {
  if (a.id === b.id) return false;
  const ga = geraet(a.id, mode);
  const gb = geraet(b.id, mode);
  // Dasselbe Gerät hieße: zwischen jedem Satz umbauen. Zwei Übungen ohne Aufbau
  // dürfen sich dagegen treffen – da gibt es nichts zu wechseln. Und zwei mit
  // je einer Kurzhantel auch: Jede nimmt ihre eigene. Ob die Scheiben für
  // beide reichen, fragt die nächste Zeile.
  if (ga && gb && ga === gb && !eigeneGriffe(a, b, mode) && !freieScheibeReicht(a, b, mode)) return false;
  if (!scheibenReichen(a, b, mode)) return false;
  const ma = direkteMuskeln(a.id, mode);
  return ![...direkteMuskeln(b.id, mode)].some((m) => ma.has(m));
}

/**
 * Die Übungen einer Einheit zu Paaren ordnen.
 *
 * Gierig und in Planreihenfolge: Für jede noch freie Übung wird die nächste
 * passende gesucht. Das ist nicht die theoretisch beste Paarung – die wäre ein
 * Matching-Problem –, aber es hält die Reihenfolge des Plans ein, und die ist
 * nicht zufällig: Vorn stehen die schweren Grundübungen, und da gehören sie
 * hin. Eine optimale Paarung, die den Floor Press ans Ende schiebt, wäre auf
 * dem Papier besser und im Training schlechter.
 *
 * Der Partner wird zuerst unter den nächsten `FENSTER` Übungen gesucht: Ein
 * Paar aus Übung 1 und Übung 6 hieße, zwischen beiden durch den halben Raum zu
 * laufen. Weiter hinten nur, wenn das nicht weniger Paare ergibt (paareGierig()).
 *
 * **Die zweite Kurzhantel nur, wo sie ein Paar mehr bringt** (eigeneGriffe()).
 * Gierig hieß sonst: Wer vorn steht, greift sich die erste passende Übung –
 * und seit zwei Übungen mit je einer Hantel zusammen dürfen, ist das manchmal
 * die falsche. Bauch, Beine, Po, Einheit 62: Goblet Squat ↔ Pike-Liegestütze,
 * Wadenheben ↔ RDL, Crunches ↔ Rudern, drei Paare. Mit der zweiten Hantel nahm
 * sich der Goblet Squat das Wadenheben, und am Ende standen RDL und Rudern
 * allein da, beide an der Langhantel. Deshalb wird zuerst gepaart wie vorher
 * und mit der zweiten Hantel nur dann, wenn das mehr Paare ergibt. Bei gleich
 * vielen bleibt es bei der Paarung, die es schon gab. Mit `griffe = false`
 * kommt genau die heraus – tests/test-supersatz.mjs vergleicht damit.
 *
 * Gibt eine Liste von Gruppen zurück – jede mit einer oder zwei Übungen.
 */
export const FENSTER = 3;

export function paare(items, mode, griffe = true) {
  const zahl = (g) => g.filter((x) => x.length === 2).length;
  // Bis zu vier Durchgänge fragen dieselben Paare – gerechnet wird jedes einmal
  // (passtZusammen() fragt den Vorrat, und das ist der teure Teil).
  const gemerkt = new Map();
  const passt = (i, j) => {
    const k = i * 1000 + j;
    if (!gemerkt.has(k)) gemerkt.set(k, passtZusammen(items[i], items[j], mode));
    return gemerkt.get(k);
  };
  // Stufe 0: wie ohne beides. 1: auch mit der zweiten Kurzhantel. 2: auch mit
  // der Scheibe in der Hand (nurMitScheibe()).
  const waehle = (stufe) => {
    const p = (i, j) => (stufe > 0 || !eigeneGriffe(items[i], items[j], mode))
      && (stufe > 1 || !nurMitScheibe(items[i], items[j], mode)) && passt(i, j);
    const nah = paareGierig(items, false, p);
    const weit = paareGierig(items, true, p);
    // Über die Lücke nur, wenn es nicht weniger Paare ergibt. Bei gleich vielen
    // gewinnt das Paar für die frühere Übung: Vorn stehen die Grundübungen mit
    // den langen Pausen, dort spart ein Partner am meisten Zeit.
    return zahl(weit) >= zahl(nah) ? weit : nah;
  };
  const irgendwo = (fn) => items.some((a, i) => items.some((b, j) => j > i && fn(a, b, mode)));
  let beste = waehle(0);
  if (!griffe) return beste;
  // Jede Stufe nur, wenn sie ein Paar mehr bringt als die davor.
  [[1, eigeneGriffe], [2, nurMitScheibe]].forEach(([stufe, fn]) => {
    if (!irgendwo(fn)) return;
    const mit = waehle(stufe);
    if (zahl(mit) > zahl(beste)) beste = mit;
  });
  return beste;
}

/**
 * Gierig in Reihenfolge, Partner zuerst im Fenster.
 *
 * Mit `weit` wird dahinter weitergesucht, wenn im Fenster keiner passt:
 *
 *     „Wieso gibts heute keinen supersatz mit kurzhantel bodenpresse?"
 *
 * Cut, Einheit 8, in Rüst-Reihenfolge: Bodenpresse, Pike-Liegestütze,
 * Seitheben, Wadenheben, Gewichtete Crunches. Der einzige Partner der
 * Bodenpresse stand an fünfter Stelle, eine Übung hinter dem Fenster – und
 * die schwerste Übung des Tages lief allein mit 2:30 Pause.
 *
 * `passt(i, j)` sagt, ob die Übungen an diesen Plätzen ein Paar sein dürfen.
 */
function paareGierig(items, weit, passt) {
  const frei = items.map(() => true);
  const gruppen = [];
  items.forEach((a, i) => {
    if (!frei[i]) return;
    frei[i] = false;
    let partner = -1;
    const bis = weit ? items.length - 1 : i + FENSTER;
    for (let j = i + 1; j < items.length && j <= bis; j++) {
      if (frei[j] && passt(i, j)) { partner = j; break; }
    }
    if (partner < 0) { gruppen.push([a]); return; }
    frei[partner] = false;
    gruppen.push([a, items[partner]]);
  });
  return gruppen;
}

/**
 * Die Reihenfolge der Sätze innerhalb einer Gruppe.
 *
 * Im Wechsel, bis einer ausgeht: A1 B1 A2 B2 A3. Hat B nur zwei Sätze und A
 * drei, macht A den dritten allein zu Ende – genau das war auch die Erwartung
 * (*„Übungen die dann weniger Sätze haben fallen dann halt nach zwei Durchgängen
 * raus"*). Es wird also nichts gestrichen und nichts hinzugefügt; nur die
 * Reihenfolge ändert sich.
 *
 * Gibt Schritte zurück: [{ id, satz }] mit `satz` ab 0.
 */
export function schritte(gruppe) {
  const max = Math.max(...gruppe.map((x) => x.sets));
  const folge = [];
  for (let runde = 0; runde < max; runde++) {
    gruppe.forEach((x) => { if (runde < x.sets) folge.push({ id: x.id, satz: runde }); });
  }
  return folge;
}

/**
 * Der nächste Schritt nach einem abgehakten Satz.
 *
 * Gesucht wird der erste Schritt der Gruppe, der noch offen ist – nicht
 * stumpf „der danach". Wer einen Satz überspringt oder einen Haken wieder
 * wegnimmt, soll trotzdem an der richtigen Stelle landen.
 *
 * `erledigt(id, satz)` sagt, ob ein Satz schon steht. Eine Übung, die schon
 * ganz fertig ist, muss dabei für jeden ihrer Sätze „ja" sagen – auch wenn die
 * Sätze im anderen Modus abgehakt wurden (satzSteht() in js/app.js). Sonst
 * führte der Wechsel nach einem Umschalten mitten in der Einheit zurück zu
 * einer Übung, deren Karte längst „fertig" sagt.
 */
export function naechsterSchritt(gruppe, erledigt) {
  return schritte(gruppe).find((s) => !erledigt(s.id, s.satz)) || null;
}

/**
 * Der nächste Schritt der ganzen Einheit – gefragt, wo kein gerade abgehakter
 * Satz die Gruppe vorgibt: beim Öffnen der App, bei „Training fortsetzen" und
 * wenn die Gruppe des letzten Satzes durch ist.
 *
 * Die erste Gruppe in Planreihenfolge, in der noch etwas offen ist, und darin
 * der Schritt, der dran ist. Nach A1 ist das B1 und nicht A2, obwohl A noch
 * Sätze offen hat. Für eine Gruppe aus einer einzigen Übung ist es schlicht
 * deren erster offener Satz – also dasselbe wie ohne Supersätze.
 */
export function naechsterOffen(gruppen, erledigt) {
  for (const g of gruppen) {
    const s = naechsterSchritt(g, erledigt);
    if (s) return s;
  }
  return null;
}

/**
 * Dürfen sich diese beiden Sätze leihen – also die übrigen Sätze von `a` im
 * Wechsel mit Sätzen von `b` laufen, obwohl `b` zu einem anderen Paar gehört?
 *
 * Dieselben Regeln wie für ein Paar (passtZusammen()), und mit Hanteln eine
 * mehr: Höchstens eine der beiden hat einen Aufbau. `b` steht sonst neben zwei
 * Partnern – erst neben `a`, dann neben ihrem eigenen –, und die Belegung der
 * Scheiben ist nur je Paar gerechnet (paarBelegung()). Ohne Aufbau auf einer
 * Seite gibt es nichts umzustecken, egal wer daneben steht.
 */
export function leihbar(a, b, mode) {
  if (!passtZusammen(a, b, mode)) return false;
  return mode === 'bw' || !geraet(a.id, mode) || !geraet(b.id, mode);
}

/**
 * Der nächste Schritt der Einheit, wenn eben `zuletzt` dran war (v299).
 *
 *     „Die letzten beiden Sitzendes Band-Seitheben seitheben sätze könnte ich
 *      doch im Wechsel mit crunches machen"
 *
 * Im Paar aus Liegestützen (3 Sätze) und Seitheben (5) liefen die Sätze 4 und
 * 5 allein, mit voller Pause – und dahinter warteten Crunches und Wadenheben,
 * die mit beiden nichts teilen. schritte() kennt nur die eigene Gruppe: „Hat B
 * nur zwei Sätze und A drei, macht A den dritten allein zu Ende."
 *
 * Jetzt füllt eine spätere Übung diese Pausen: Ist in der Gruppe nur noch eine
 * Übung offen und war sie eben dran, kommt ein Satz aus der nächsten Gruppe,
 * die eine passende offene Übung hat (`leiht(a, b)`, siehe leihbar()) – dort
 * die mit den meisten offenen Sätzen, damit ihr eigenes Paar im Gleichgewicht
 * bleibt. Danach geht es zurück zum Rest. Es wechseln weiter immer nur zwei,
 * nichts wird gestrichen oder hinzugefügt, nur die Reihenfolge ändert sich.
 *
 * In der Gruppe, die verliehen hat, zählt danach nicht mehr die feste Folge
 * A1 B1 A2 B2: Ihr fehlen vorn Sätze, und die Folge stellte zwei von A
 * hintereinander. Dort kommt deshalb nie die Übung, die eben dran war, solange
 * die andere noch etwas offen hat.
 *
 * `vorn`: ohne die Gruppe des letzten Satzes zu bevorzugen – für das Öffnen
 * und Fortsetzen, wo die erste offene Gruppe zählt (wie naechsterOffen()).
 * Gibt { id, satz } zurück, oder null, wenn nichts mehr offen ist.
 */
export function naechsterWechsel(gruppen, erledigt, zuletzt, leiht, vorn = false) {
  const offen = (x) => {
    for (let s = 0; s < x.sets; s++) if (!erledigt(x.id, s)) return s;
    return -1;
  };
  const rest = (x) => {
    let k = 0;
    for (let s = 0; s < x.sets; s++) if (!erledigt(x.id, s)) k += 1;
    return k;
  };
  const schritt = (x) => ({ id: x.id, satz: offen(x) });
  const da = (g) => g.filter((x) => offen(x) >= 0);
  const eben = zuletzt === null || zuletzt === undefined ? -1 : gruppen.findIndex((g) => g.some((x) => x.id === zuletzt));
  // Ein angefangener Rest weiter vorn, der sich bei der Übung von eben Sätze
  // leiht: zurück zu ihm.
  if (!vorn && leiht && eben > 0) {
    const von = gruppen[eben].find((x) => x.id === zuletzt);
    for (let k = 0; k < eben; k++) {
      const offene = da(gruppen[k]);
      if (offene.length === 1 && rest(offene[0]) < offene[0].sets && leiht(offene[0], von)) return schritt(offene[0]);
    }
  }
  const start = !vorn && eben >= 0 && da(gruppen[eben]).length ? eben : gruppen.findIndex((g) => da(g).length > 0);
  if (start < 0) return null;
  const offene = da(gruppen[start]);
  if (offene.length > 1) {
    const s = naechsterSchritt(gruppen[start], erledigt);
    return s.id !== zuletzt ? s : schritt(offene.find((x) => x.id !== zuletzt));
  }
  const x = offene[0];
  if (x.id !== zuletzt || !leiht) return schritt(x);
  for (let k = start + 1; k < gruppen.length; k++) {
    const kandidaten = da(gruppen[k]).filter((y) => leiht(x, y));
    if (kandidaten.length) return schritt(kandidaten.reduce((a, y) => (rest(y) > rest(a) ? y : a)));
  }
  return schritt(x);
}

/**
 * Bei wem sich die Übung `id` für ihre übrigen Sätze die Pausen füllt – die
 * Übung aus einer späteren Gruppe, oder null. Für die Zeile in der
 * Fokusansicht („Rest im Wechsel mit …"): Sie soll dasselbe sagen, was
 * naechsterWechsel() nach dem nächsten Satz tut.
 */
export function leihtBei(gruppen, erledigt, id, leiht) {
  const k = gruppen.findIndex((g) => g.some((x) => x.id === id));
  if (k < 0) return null;
  const offen = (x) => Array.from({ length: x.sets }, (_, s) => s).filter((s) => !erledigt(x.id, s)).length;
  const offene = gruppen[k].filter((x) => offen(x) > 0);
  if (offene.length !== 1 || offene[0].id !== id || offen(offene[0]) >= offene[0].sets) return null;
  for (let j = k + 1; j < gruppen.length; j++) {
    const kandidaten = gruppen[j].filter((y) => offen(y) > 0 && leiht(offene[0], y));
    if (kandidaten.length) return kandidaten.reduce((a, y) => (offen(y) > offen(a) ? y : a));
  }
  return null;
}

/** Zu welcher Gruppe gehört diese Übung? */
export function gruppeVon(gruppen, id) {
  return gruppen.find((g) => g.some((x) => x.id === id)) || null;
}
