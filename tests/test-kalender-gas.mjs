/*
 * Das Skript in Tobis Google-Konto (kalender/workout-kalender.gs) – geprüft
 * ohne Google.
 *
 *     „Es soll von selbst einfach das optimale passieren"
 *
 * Von selbst heißt: Tobi richtet es einmal ein, und danach verschiebt es den
 * Kalender jede Stunde, ohne dass jemand zusieht. Was dort schiefgeht, sieht
 * man erst, wenn der Termin fehlt. Laufen kann das Skript nur in Tobis Konto –
 * hier läuft es deshalb in einem nackten V8-Kontext (node:vm, ohne fetch,
 * TextEncoder, setTimeout, Intl), mit Attrappen der Apps-Script-Dienste, die
 * sich so verhalten wie dort, wo es zählt: Skript-Eigenschaften mit 9 KB je
 * Wert und 500 KB insgesamt, Kalender mit Markierungen und Erinnerungen,
 * Auslöser, Sperre, Antworten per ContentService, Datum nur über
 * Utilities.formatDate/parseDate mit Zone. Und mit echten Vorschauen aus
 * vorschauRechnen() (js/kalender-vorschau.js) als Eingabe.
 *
 * Zwei Prozesse: Die Vorschauen rechnet der Kern in Europe/Berlin (wie die App
 * auf Tobis Handy). Das Skript läuft danach in America/Los_Angeles – wie ein
 * Apps-Script-Projekt mit fremder Zeitzone, das trotzdem in Berliner Tagen
 * rechnen muss. Berliner Mitternacht ist dort 15 oder 16 Uhr am Vortag; wer
 * irgendwo die lokale Zeit nimmt, liegt rund um Mitternacht einen Tag daneben.
 *
 *   1. Die Vorlage: Platzhalter statt Kennwort, kein Geheimnis, nichts läuft
 *      beim Laden, „einrichten" steht oben.
 *   2. Die vier Regeln des Vertrags sind dieselben wie im Kern.
 *   3. einrichten() räumt Tobis Probe weg und ist wiederholbar ohne Doppel.
 *   4. doPost: falsches und fehlendes Kennwort, kaputtes JSON, zu groß, alte
 *      Fassung – immer JSON, nie das Kennwort, nichts gespeichert.
 *   5. Der Abgleich über Wochen: anlegen, verschieben (derselbe Termin),
 *      abhaken, verpasste weg, fremde in Ruhe, idempotent; Mitternacht und
 *      Zeitumstellung in Berlin; zwei Geräte; Horizont abgelaufen;
 *      abschalten und wieder an.
 *   6. Leere Einheit, Zusatztag, Rundenende; Google bremst, Zeit um; ein
 *      zweites Projekt; Kalender gelöscht; ohne einrichten; Platzhalter.
 *   7. Speicher: Stücke unter 9 KB, alte weg, Format 1 bleibt lesbar,
 *      Beschädigtes fasst den Kalender nicht an. Sperre.
 *   8. Was die Prüfung des Entwurfs fand: eine gemerkte id, an der Google
 *      dauerhaft scheitert; die nächste Sendung 30 und 89 Tage nach dem Ende
 *      der Vorschau; doGet ohne Speicher; das Tageskontingent; eine
 *      Voreinstellung, die getPopupReminders() nicht meldet; die Probe ohne
 *      „einrichten".
 *   9. Fassung 2 – ein Jahr:
 *
 *        „Klappt alles aber bisschen wenig Termine. Lass doch mal ein Jahr
 *         machen"
 *
 *      Tobis Weg: Fassung 1 (tests/kalender-fassung1.gs, so wie sie seit dem
 *      27.10. in seinem Konto läuft) legt die Termine an, dann ersetzt er im
 *      selben Projekt den Code – ohne „einrichten" –, und die erste Sendung
 *      der Fassung 2 übernimmt jeden Termin, statt ihn neu anzulegen. (Ganz
 *      wörtlich war das nicht: Hier legt „einrichten" den Auslöser für
 *      Fassung 1 im Editor an, bei Tobi legte ihn doPost an – Abschnitt 12.)
 *      v 1 und v 2 werden angenommen; das Nächste zuerst, das
 *      Zeitbudget über mehrere Läufe mit dem Folge-Auslöser „weiter", Google
 *      mit drei Sekunden je angelegtem Termin wie bei Tobi gemessen; ein
 *      verpasster Tag verschiebt das ganze Jahr, ohne einen Termin neu
 *      anzulegen und mit einem Schreibzugriff je Termin; die Beschreibung
 *      während des Auffüllens und danach; eine gekürzte Ferne; eine ruhige
 *      Stunde liest nur die Nähe; Termine in der Ferne (Flicken); der Tag des
 *      Rundenwechsels; Abschalten mit einem ganzen Jahr.
 *  10. Was die Prüfung des Jahres fand: ein „weiter", das sich nicht löschen
 *      lässt oder nie lief (ein gefeuerter einmaliger Auslöser bleibt gelistet
 *      – die Attrappe hält es so); ein Lauf, der vor lauter Lesen nichts
 *      schafft; doPost nach 28 s Warten auf die Sperre; ein gescheitertes
 *      Löschen alter Stücke im Speicher; das Tageskontingent mitten im Jahr.
 *  11. Was das Gegenlesen von v246 fand: das Tageskontingent in einem Lauf
 *      „weiter" (die Probe sagt „morgen"); ein Lesefehler an der Meta-Zeile
 *      (doPost löscht nichts, eine ältere Sendung gilt nicht als neu); ein
 *      gelöschter Kalender, am selben Tag neu eingerichtet (wieder das Jahr).
 *  12. Was am 28.10. bei Tobi lief (v247): Fassung 2 bereitgestellt, der
 *      stündliche Auslöser – von doPost angelegt – noch mit Fassung 1. Er
 *      liest das Jahr nicht und wirft, die Probe der Web-App sagt danach
 *      nichts über `offen` (daran erkennt es die App), und „einrichten"
 *      richtet es. Seit v247 gehört „einrichten" zu jedem Code-Tausch; 9b
 *      zeigt weiter, dass der Code auch ohne zurechtkommt, wo der Auslöser
 *      im Editor entstand. Dazu aus der Prüfung von v247, was die App nicht
 *      unterscheiden kann: Scheitert ein Lauf von Fassung 2 selbst (das
 *      Tageskontingent trifft auch die Beschreibung), sagt die Probe genauso
 *      wenig über `offen` – und nichts über „morgen".
 *  13. Microsoft To Do (v248):
 *
 *        „Kann man machen dass immer wenn ich an dem Tag n workout machen
 *         muss, das als todo in meine app kommt und halt automatisch
 *         verschiebt usw?"
 *
 *      Gegen eine Attrappe von Microsoft (Anmeldung mit Gerätecode und To Do
 *      über Graph), die Zugänge nach einer Stunde ablaufen lässt und jeden
 *      Erneuerungs-Token nur einmal nimmt. Ohne Verbindung kein einziger
 *      Aufruf. Verbinden: Code, Warten, einrichten mittendrin, angenommen,
 *      abgelehnt, abgelaufen, ohne App-ID. Die Aufgabe des Tages: angelegt mit
 *      Titel, Übungen und Fälligkeit, eine ruhige Stunde ruft Microsoft gar
 *      nicht, verpasst rückt dieselbe Aufgabe mit, das Training hakt sie ab
 *      (auch eins von gestern Abend), die nächste Einheit an ihrem Tag. Was
 *      Tobi in To Do tut: gelöscht bleibt heute weg, abgehakt ohne Training
 *      ist morgen wieder offen, die Liste gelöscht. Microsoft bremst, ein
 *      Zugang wird abgelehnt, die Anmeldung gilt nicht mehr (einmal melden,
 *      dann still, der Kalender läuft weiter); Plan gewechselt, abgeschaltet,
 *      getrennt. Kein Zugang in Protokoll, Antwort oder Kalender, und der
 *      Zugang geht nur an To Do.
 *
 *      Seit v278 läuft To Do vor dem Kalender:
 *
 *        „Hab heute Workout abgeschlossen. Müsste dann nicht nicht Instant das
 *         todo abgehakt werden?"
 *
 *      Das Training gleich nach dem letzten Satz geschickt, und der Kalender
 *      liest sein Jahr so langsam, dass die 25 Sekunden von doPost um sind
 *      (Lesen kennt keine Uhr): Die Aufgabe ist trotzdem abgehakt, bevor der
 *      Kalender anfängt. Antwortet Microsoft in dem Moment nicht, kommt
 *      „weiter" nach ein paar Minuten statt der nächsten Stunde – einmal,
 *      nicht im Minutentakt. Die Beschreibung des Kalenders sagt, wie es um
 *      To Do steht. Pflegt ein anderes Projekt den Kalender, bleibt To Do in
 *      Ruhe, obwohl es jetzt zuerst drankäme.
 *  14. Der Posteingang „An To Do" (v284):
 *
 *        „Was? Wieso kannst du nichts anlegen? Dann lass dafür sorgen dass du
 *         das kannst" – „Ja Aufgaben von dir sollen angenommen werden können"
 *
 *      Claude kommt an Tobis Google-Kalender, aber nicht an sein To Do. Mit
 *      To Do verbunden legt das Skript einen zweiten eigenen Kalender an; ein
 *      Termin dort wird zur Aufgabe in der Standardliste „Aufgaben" (Titel,
 *      Notiz, fällig am Berliner Tag, Erinnerung zur Uhrzeit, ganztägig ohne)
 *      und dann gelöscht – sofort über einen Kalender-Auslöser, sonst mit der
 *      Stunde. Nichts doppelt (Microsoft antwortet nicht, das Löschen
 *      scheitert), nichts verloren (ein Termin, den To Do nicht nimmt, bleibt
 *      liegen und hält die anderen nicht auf – einmal gemeldet), kein fremder
 *      Kalender angefasst, Serientermine bleiben liegen, höchstens 20 je Lauf.
 *  15. Das Büro-Workout als Mail (v285): „Ich benutz bei der Arbeit ja meinen
 *      Outlook to Do Liste. Kann man das nicht connecten?" – Tobis Firma lässt
 *      keine fremde App an sein Arbeitskonto, eine Mail kommt hinein, und eine
 *      Regel in seinem Outlook macht aus ihr eine Aufgabe. Die App schickt je
 *      Tag das Büro-Workout mit (`buero`), das Skript schickt es an Bürotagen
 *      mit dem ersten Lauf ab 6 Uhr an die Adresse aus BUERO_MAIL: genau eine
 *      Mail je Tag, der Betreff fängt mit „Büro-Workout" an (daran hängt die
 *      Regel), keine am Wochenende, keine vor 6 und keine ab 16 Uhr, keine,
 *      wenn die Einheit angefangen ist, keine ohne Adresse – und nie an eine
 *      Adresse aus einer Sendung. Scheitert das Senden, wirft nichts, der
 *      Kalender läuft weiter, und die nächste Stunde versucht es wieder.
 *      Abhaken (v286): „Kann mans nicht automatisch abhaken wenn ich in der
 *      Workout app das Training beendet hab?" – meldet die App `buero.durch`,
 *      geht einmal „Workout erledigt · JJJJ-MM-TT" hinterher (darauf hakt ein
 *      Skript an Tobis Arbeits-PC die Aufgabe ab): gleich mit der Sendung,
 *      auch abends, nicht mitten im Büro-Workout, nicht ohne offene Mail,
 *      nicht ein zweites Mal für denselben Tag.
 */
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HIER = fileURLToPath(import.meta.url);
const GAS = process.argv[2] === '--gas';
if (!GAS && process.env.TZ !== 'Europe/Berlin') {
  const r = spawnSync(process.execPath, [HIER, ...process.argv.slice(2)], {
    stdio: 'inherit', env: { ...process.env, TZ: 'Europe/Berlin' },
  });
  process.exit(r.status === null ? 1 : r.status);
}

const { ROOT, ABLAGE } = await import('./umgebung.mjs');
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };
const zeige = (m) => console.log(`     ${m}`);
const um = (iso) => Date.parse(iso);
const addDays = (iso, k) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10);
};
const V = await import(pathToFileURL(path.join(ROOT, 'js', 'kalender-vorschau.js')).href);
// Kein echtes Kennwort – dasselbe wie in tests/test-kalender-vorschau.mjs.
const TOKEN = 'testtoken-kein-echtes-0123456789';
const DATEI = path.join(ABLAGE, 'kalender-gas-vorschau.json');

/* ------------------------------------------------------------------ *
 * Teil 1, in Europe/Berlin: die Vorschauen, mit dem Kern gerechnet
 * ------------------------------------------------------------------ */

if (!GAS) {
  const basisText = readFileSync(path.join(ROOT, 'tests', 'zusatz-tobi-do.json'), 'utf8');
  const kopie = () => JSON.parse(basisText);
  const satz = (k) => Array.from({ length: k }, () => ({ w: '', done: true }));
  const rechne = (z, jetzt) => V.vorschauRechnen(JSON.stringify(z), { jetzt: um(jetzt) });
  const N = {};
  const nutz = (name, v, geraet, seq, gesendet) => {
    N[name] = V.nutzlastBauen(v, { token: TOKEN, geraet, seq, gesendet: um(gesendet), app: 'v245' });
  };

  // Tobis Stand vom Do 08.10. – die Module laden dabei mit seinem Fokus (Cut).
  nutz('A', await rechne(kopie(), '2026-10-08T12:00:00+02:00'), 'handy-tobi', 1, '2026-10-08T12:00:00+02:00');
  const D = await import(pathToFileURL(path.join(ROOT, 'js', 'data.js')).href);
  const erste = (n) => D.PLAN.find((w) => w.n === n).ex[0].id;
  /** Workout n am Tag `tag` gemacht und abgeschlossen, letzter Satz um `uhr`. */
  const gemacht = (z, n, tag, uhr) => {
    z.log[n] = { mode: 'db', db: { [erste(n)]: satz(3) }, bw: {}, startedOn: tag, done: 'db', zuletzt: um(uhr) };
    return z;
  };
  const zT = gemacht(kopie(), 9, '2026-10-26', '2026-10-26T18:20:00+01:00');
  const zTab = gemacht(gemacht(kopie(), 9, '2026-10-26', '2026-10-26T18:20:00+01:00'), 10, '2026-10-28', '2026-10-28T18:00:00+01:00');
  nutz('T', await rechne(zT, '2026-10-26T19:00:00+01:00'), 'handy-tobi', 2, '2026-10-26T19:00:00+01:00');
  // Das Tablet aus der Schublade: Tobis Stand vom 08.10., einen Tag nach dem Training gesendet.
  nutz('Tablet', await rechne(kopie(), '2026-10-27T08:00:00+01:00'), 'tablet-01', 5, '2026-10-27T08:00:00+01:00');
  // Auf dem Tablet weiter trainiert (Workout 10 am 28.10.) – jetzt hat es zuletzt trainiert.
  nutz('Tab2', await rechne(zTab, '2026-10-28T19:00:00+01:00'), 'tablet-01', 6, '2026-10-28T19:00:00+01:00');
  nutz('HandyAlt', await rechne(zT, '2026-10-29T08:00:00+01:00'), 'handy-tobi', 3, '2026-10-29T08:00:00+01:00');
  nutz('Tab3', await rechne(zTab, '2026-12-10T18:00:00+01:00'), 'tablet-01', 7, '2026-12-10T18:00:00+01:00');
  nutz('Handy5', await rechne(zTab, '2026-12-11T09:00:00+01:00'), 'handy-tobi', 5, '2026-12-11T09:00:00+01:00');

  // Die Fälle der Recherche, die im Kalender etwas löschen oder stehen lassen.
  const F = kopie();
  F.termine = [{ datum: '2026-10-12', name: 'Turnier', schont: 'alles' }];
  nutz('F', await rechne(F, '2026-10-08T12:00:00+02:00'), 'handy-tobi', 1, '2026-10-08T12:00:00+02:00');
  {
    // Ruhetage mit Zusatztag – wie in tests/test-kalender-vorschau.mjs (R).
    const heute = '2026-10-08';
    const tage = { 1: -8, 2: -6, 3: -4, 4: -3 };
    const log = {};
    D.PLAN.slice(0, 4).forEach((w) => {
      const e = { mode: 'db', done: 'db', db: {}, bw: {}, startedOn: addDays(heute, tage[w.n]) };
      w.ex.slice(0, Math.max(1, w.ex.length - 2)).forEach((it) => {
        e.db[it.id] = Array.from({ length: it.sets }, () => ({ w: '20', r: '', done: true }));
      });
      log[w.n] = e;
    });
    const zwischen = (a, b) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000;
    const R = { greeted: true, name: 'T', level: 'geuebt', focus: 'cut', shift: zwischen(D.PLAN[4].date, addDays(heute, 3)), log };
    nutz('R', await rechne(R, '2026-10-08T12:00:00+02:00'), 'handy-tobi', 1, '2026-10-08T12:00:00+02:00');
  }
  {
    // Rundenende: Workout 1–83 erledigt, 84 am Fr 23.10. angefangen und liegen gelassen (E2).
    const z = kopie();
    z.customs = [];
    z.log = {};
    z.shift = 0;
    const start = um('2026-04-01T12:00:00+02:00');
    D.PLAN.forEach((w, i) => {
      const tag = new Date(start + i * 2 * 86400000).toISOString().slice(0, 10);
      z.log[w.n] = { mode: 'db', db: { [w.ex[0].id]: satz(1) }, bw: {}, done: 'db', startedOn: tag };
    });
    const w = D.PLAN[D.PLAN.length - 1];
    z.log[w.n] = {
      mode: 'db', db: { [w.ex[0].id]: satz(1), [w.ex[1].id]: satz(1) }, bw: {}, startedOn: '2026-10-23', zuletzt: um('2026-10-23T18:30:00+02:00'),
    };
    nutz('E2', await rechne(z, '2026-10-23T19:00:00+02:00'), 'handy-tobi', 1, '2026-10-23T19:00:00+02:00');
  }
  {
    // Fast 64 KiB, mit Umlauten und einem Zeichen außerhalb der BMP: zerteilt das Skript richtig?
    const g = JSON.parse(JSON.stringify(N.A));
    g.seq = 3;
    for (let i = 0; V.nutzlastBytes(g) < 60 * 1024; i++) {
      g.texte[`zz${i}`] = [`Übung ${i} · Sätze ✓ 💪`, 'Kniebeuge – Satz für Satz, Grüße aus dem Keller 💪 '.repeat(30)];
    }
    N.Gross = g;
  }

  // Lange nach dem Ende der Vorschau vom 08.10. (bis 18.11.): 30 und 89 Tage danach (Abschnitt 8).
  nutz('Spaet30', await rechne(kopie(), '2026-12-18T12:00:00+01:00'), 'handy-tobi', 8, '2026-12-18T12:00:00+01:00');
  nutz('Spaet89', await rechne(kopie(), '2027-02-15T12:00:00+01:00'), 'handy-tobi', 9, '2027-02-15T12:00:00+01:00');

  // Fassung 2: dieselben Stände, mit der Ferne – ein Jahr.
  const N2 = {};
  const rechne2 = (z, jetzt, mehr = {}) => V.vorschauRechnen(JSON.stringify(z), { jetzt: um(jetzt), ferne: V.VORSCHAU_FERNE, ...mehr });
  const nutz2 = (name, v, geraet, seq, gesendet) => {
    N2[name] = V.nutzlastBauen(v, { token: TOKEN, geraet, seq, gesendet: um(gesendet), app: 'v246' });
  };
  nutz2('A', await rechne2(kopie(), '2026-10-08T12:00:00+02:00'), 'handy-tobi', 11, '2026-10-08T12:00:00+02:00');
  nutz2('Kurz', await rechne2(kopie(), '2026-10-08T13:00:00+02:00', { maxBytes: 45 * 1024 }), 'handy-tobi', 12, '2026-10-08T13:00:00+02:00');
  // Tobis Tag: Workout 9 am 26.10. gemacht (wie N.T), die App am 27.10. offen.
  nutz2('T27', await rechne2(zT, '2026-10-27T17:00:00+01:00'), 'handy-tobi', 13, '2026-10-27T17:00:00+01:00');
  {
    // Termine in der Ferne: Padel, ein Turnier, das alles schont, Bouldern.
    const z = kopie();
    z.termine = [
      { datum: '2026-12-12', name: 'Padel', aktivitaet: 'padel', minuten: 90 },
      { datum: '2027-03-06', name: 'Turnier', schont: 'alles' },
      { datum: '2027-04-17', name: 'Bouldern', aktivitaet: 'bouldern', minuten: 120 },
    ];
    nutz2('Termine', await rechne2(z, '2026-10-08T12:00:00+02:00'), 'handy-tobi', 11, '2026-10-08T12:00:00+02:00');
  }
  {
    // Der Tag des Rundenwechsels: Workout 1–83 gemacht, Workout 84 heute
    // (Do 29.10.) – erst angefangen (Rund1), dann ganz gemacht (Rund2): Die
    // Vorschau für heute rollt die Runde im selben Start weiter.
    const z = kopie();
    z.customs = [];
    z.log = {};
    const zw = (a, b) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000;
    z.shift = zw(D.PLAN[83].date, '2026-10-29');
    D.PLAN.slice(0, 83).forEach((w) => {
      const db = {};
      w.ex.forEach((it) => { db[it.id] = satz(it.sets); });
      z.log[w.n] = { mode: 'db', db, bw: {}, done: 'db', startedOn: addDays(w.date, z.shift) };
    });
    const w84 = D.PLAN[83];
    const offen = JSON.parse(JSON.stringify(z));
    offen.log[84] = { mode: 'db', db: { [w84.ex[0].id]: satz(1) }, bw: {}, startedOn: '2026-10-29', zuletzt: um('2026-10-29T18:00:00+01:00') };
    nutz2('Rund1', await rechne2(offen, '2026-10-29T18:05:00+01:00'), 'handy-tobi', 21, '2026-10-29T18:05:00+01:00');
    const db = {};
    w84.ex.forEach((it) => { db[it.id] = satz(it.sets); });
    z.log[84] = { mode: 'db', db, bw: {}, startedOn: '2026-10-29', done: 'db', zuletzt: um('2026-10-29T18:50:00+01:00') };
    nutz2('Rund2', await rechne2(z, '2026-10-29T18:55:00+01:00'), 'handy-tobi', 22, '2026-10-29T18:55:00+01:00');
  }

  // Microsoft To Do (Abschnitt 13): Workout 9 steht am Mo 26.10. an – vor dem
  // Training (TodoVor), und am Tag danach schickt die App das Training vom
  // Montagabend nach (TodoSpaet, derselbe Stand wie T27).
  nutz2('TodoVor', await rechne2(kopie(), '2026-10-26T12:00:00+01:00'), 'handy-tobi', 31, '2026-10-26T12:00:00+01:00');
  nutz2('TodoSpaet', await rechne2(zT, '2026-10-27T17:00:00+01:00'), 'handy-tobi', 33, '2026-10-27T17:00:00+01:00');
  // v278: dasselbe Training, gleich nach dem letzten Satz geschickt – am Montagabend.
  nutz2('TodoGleich', await rechne2(zT, '2026-10-26T18:25:00+01:00'), 'handy-tobi', 32, '2026-10-26T18:25:00+01:00');

  // Das Büro-Workout als Mail (Abschnitt 15): derselbe Stand mit „Büro +
  // Zuhause". Workout 9 steht am Mo 26.10. an – am Sonntagabend geschickt
  // (BueroSo), am Montagmittag (BueroMo), und einmal zu Hause angefangen
  // (BueroAn: dann steht morgens kein Büro-Workout mehr da).
  const buero = () => Object.assign(kopie(), { teilen: true, mode: 'db' });
  nutz2('BueroSo', await rechne2(buero(), '2026-10-25T20:00:00+01:00'), 'handy-tobi', 41, '2026-10-25T20:00:00+01:00');
  nutz2('BueroMo', await rechne2(buero(), '2026-10-26T12:00:00+01:00'), 'handy-tobi', 43, '2026-10-26T12:00:00+01:00');
  {
    const z = buero();
    z.log[9] = { mode: 'db', db: { [erste(9)]: satz(1) }, bw: {}, startedOn: '2026-10-26', zuletzt: um('2026-10-26T07:40:00+01:00') };
    nutz2('BueroAn', await rechne2(z, '2026-10-26T07:45:00+01:00'), 'handy-tobi', 42, '2026-10-26T07:45:00+01:00');
  }
  // Geändert (v290): Mittags verlegt Tobi das Reverse Fly nach Hause („Heute zu
  // Hause machen", heimHeute im Stand) – das Büro-Workout von heute wird kleiner.
  nutz2('BueroVerlegt', await rechne2(Object.assign(buero(), { heimHeute: { 9: { tag: '2026-10-26', ex: ['reverse-fly'] } } }), '2026-10-26T12:05:00+01:00'), 'handy-tobi', 47, '2026-10-26T12:05:00+01:00');
  // Abhaken (v286): mitten im Büro-Workout (die Liegestütze sind gemacht,
  // das Reverse Fly fehlt), dann durch – und einmal am Dienstagabend zu Hause
  // ganz gemacht, nachdem es am Montag liegen blieb.
  {
    const im = (bw, mode, zuletzt, tag = '2026-10-26') => {
      const z = buero();
      z.log[9] = { mode, teil: true, bw, db: {}, startedOn: tag, zuletzt: um(zuletzt) };
      return z;
    };
    nutz2('BueroMitten', await rechne2(im({ 'floor-press': satz(3) }, 'bw', '2026-10-26T08:45:00+01:00'), '2026-10-26T08:50:00+01:00'), 'handy-tobi', 44, '2026-10-26T08:50:00+01:00');
    nutz2('BueroDurch', await rechne2(im({ 'floor-press': satz(3), 'reverse-fly': satz(2) }, 'db', '2026-10-26T09:10:00+01:00'), '2026-10-26T09:15:00+01:00'), 'handy-tobi', 45, '2026-10-26T09:15:00+01:00');
    nutz2('BueroDiAbend', await rechne2(gemacht(buero(), 9, '2026-10-27', '2026-10-27T18:20:00+01:00'), '2026-10-27T18:25:00+01:00'), 'handy-tobi', 46, '2026-10-27T18:25:00+01:00');
    check(!N2.BueroMitten.buero.durch && !N2.BueroMitten.buero.tage['2026-10-26'] && N2.BueroDurch.buero.durch === '2026-10-26'
      && N2.BueroDiAbend.buero.durch === '2026-10-27' && !N2.BueroSo.buero.durch && !N2.BueroMo.buero.durch,
    'Büro: mitten im Büro-Workout ist es nicht durch; nach dem Büro-Teil und nach dem ganzen Training zu Hause schon (`durch` = der Tag)');
  }
  // Dieselbe Vorschau im alten Vertrag – so bekäme sie ein Skript der Fassung 1.
  N.BueroV1 = V.nutzlastBauen(await rechne(buero(), '2026-10-26T12:00:00+01:00'), {
    token: TOKEN, geraet: 'handy-tobi', seq: 44, gesendet: um('2026-10-26T12:00:00+01:00'), app: 'v285',
  });
  check(['BueroSo', 'BueroMo'].every((k) => N2[k].buero && N2[k].buero.bis === 960 && N2[k].buero.tage['2026-10-26'] && !N2[k].buero.tage['2026-10-25']
    && !N2[k].buero.tage['2026-10-31']) && N.BueroV1.buero && N.BueroV1.v === 1,
  'Büro: die Vorschau trägt das Büro-Workout für Mo 26.10. (bis 16 Uhr), nicht für So 25.10. und Sa 31.10. – auch im alten Vertrag');
  check(N2.BueroSo.buero.tage['2026-10-26'] === N2.BueroMo.buero.tage['2026-10-26'] && !N2.BueroAn.buero.tage['2026-10-26'] && !N2.TodoVor.buero,
    'Büro: Sonntagabend und Montagmittag derselbe Text; zu Hause angefangen steht für heute keiner da; ohne „Büro + Zuhause" fehlt das Feld');

  const groessen = Object.entries(N).map(([k, n]) => `${k} ${(V.nutzlastBytes(n) / 1024).toFixed(1)}`);
  zeige(`Nutzlasten (KiB): ${groessen.join(', ')}`);
  zeige(`Fassung 2 (KiB): ${Object.entries(N2).map(([k, n]) => `${k} ${(V.nutzlastBytes(n) / 1024).toFixed(1)}`).join(', ')}`);
  check(Object.values(N).every((n) => V.nutzlastPruefen(n) === null), `alle ${Object.keys(N).length} Sendungen bestehen nutzlastPruefen() des Kerns`);
  check(Object.values(N2).every((n) => n.v === 2 && V.nutzlastPruefen(n) === null), `die ${Object.keys(N2).length} Sendungen der Fassung 2 ebenso`);
  check(N.Tablet.stand.zuletzt < N.T.stand.zuletzt && N.Tab2.stand.zuletzt > N.T.stand.zuletzt,
    'Trainingsstände: Tablet aus der Schublade hinter dem Handy, nach Workout 10 davor');
  writeFileSync(DATEI, JSON.stringify({ N, N2 }));
  const r = spawnSync(process.execPath, [HIER, '--gas', DATEI], { stdio: 'inherit', env: { ...process.env, TZ: 'America/Los_Angeles' } });
  process.exit(fails || r.status !== 0 ? 1 : 0);
}

/* ------------------------------------------------------------------ *
 * Teil 2, in America/Los_Angeles: die Attrappen
 * ------------------------------------------------------------------ */

const { N, N2 } = JSON.parse(readFileSync(process.argv[3], 'utf8'));
const VORLAGE = readFileSync(path.join(ROOT, 'kalender', 'workout-kalender.gs'), 'utf8');
const PLATZHALTER = '<<KENNWORT-AUS-DER-APP>>';
// So setzt die App das Kennwort beim „Code kopieren" ein.
const CODE = VORLAGE.replace(PLATZHALTER, TOKEN);
const FASSUNG = Number((/^const FASSUNG = (\d+);$/m.exec(VORLAGE) || [])[1]);
// Fassung 1, wörtlich so, wie sie seit dem 27.10. in Tobis Konto läuft (aus
// 7c56f14) – mit demselben Kennwort: Ein Code-Update tauscht nur den Code.
const CODE1 = readFileSync(path.join(ROOT, 'tests', 'kalender-fassung1.gs'), 'utf8').replace(PLATZHALTER, TOKEN);
const BERLIN = 'Europe/Berlin';

check(new Date(2026, 9, 26, 12).getTimezoneOffset() === 420,
  'das Skript läuft in America/Los_Angeles – Berliner Mitternacht ist hier der Nachmittag davor');

/** Datum und Uhrzeit eines Zeitpunkts in einer Zone, über Intl – nur in den Attrappen. */
const teile = (ms, tz) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
  timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
}).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));

/** Utilities.formatDate: nur die Muster, die das Skript braucht – „YYYY" (Wochenjahr) wirft. */
function formatDate(d, tz, fmt) {
  if (!d || typeof d.getTime !== 'function' || !Number.isFinite(d.getTime())) throw new Error('formatDate: kein gültiges Datum');
  if (typeof tz !== 'string' || !tz) throw new Error('formatDate: ohne Zeitzone');
  const p = teile(d.getTime(), tz);
  return fmt.replace(/[A-Za-z]+/g, (t) => {
    const w = { yyyy: p.year, MM: p.month, dd: p.day, HH: p.hour, mm: p.minute, ss: p.second }[t];
    if (w === undefined) throw new Error(`formatDate: Muster „${t}" kennt die Attrappe nicht`);
    return w;
  });
}

/** Utilities.parseDate: „yyyy-MM-dd HH:mm" als Wanduhrzeit in der Zone. */
function parseDate(s, tz, fmt) {
  if (fmt !== 'yyyy-MM-dd HH:mm') throw new Error(`parseDate: Format „${fmt}" kennt die Attrappe nicht`);
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(s);
  if (!m || typeof tz !== 'string' || !tz) throw new Error(`parseDate: „${s}" passt nicht`);
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const wand = Date.UTC(y, mo - 1, d, h, mi);
  const versatz = (ms) => {
    const p = teile(ms, tz);
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - ms;
  };
  return new Date(wand - versatz(wand - versatz(wand)));
}

check(parseDate('2026-10-09 17:30', BERLIN, 'yyyy-MM-dd HH:mm').toISOString() === '2026-10-09T15:30:00.000Z'
  && parseDate('2026-10-26 17:30', BERLIN, 'yyyy-MM-dd HH:mm').toISOString() === '2026-10-26T16:30:00.000Z'
  && formatDate(new Date('2026-10-25T22:30:00Z'), BERLIN, 'yyyy-MM-dd HH:mm') === '2026-10-25 23:30',
'die Attrappe von Utilities rechnet Berliner Zeit über die Zeitumstellung (17:30 = 15:30Z im Oktober, 16:30Z ab dem 25.)');

const DROSSEL = 'Service invoked too many times in a short time: calendar. Try Utilities.sleep(1000) between calls.';

/** Ein Google-Konto: Kalender, Uhr, Zähler. */
class Welt {
  constructor(jetzt) {
    Object.assign(this, {
      jetzt: um(jetzt), kalender: [], nr: 0, lesen: 0, schreiben: 0, terminSchreiben: 0,
      drossel: null, drosselText: DROSSEL, proSchreiben: 0, proLesen: 0, neueErinnerung: [10], voreinstellungVerdeckt: false,
      netzAufrufe: 0, ms: null,
      // Auch ein Blick in die Skript-Eigenschaften kostet bei Google Zeit
      // (ungemessen) – hier 0, außer eine Prüfung stellt es ein (Abschnitt 13,
      // v278): Ohne das stünde die Uhr zwischen zwei Zeilen des Skripts still.
      proEigenschaft: 0,
    });
    // Das Netz außerhalb von Google: nur Microsoft (Abschnitt 13), und nur,
    // wenn eine Prüfung es aufstellt. Sonst wirft jeder Aufruf.
    this.UrlFetchApp = {
      fetch: (url, o) => {
        this.netzAufrufe += 1;
        if (!this.ms) throw new Error(`Diese Prüfung kennt kein Netz: ${url}`);
        return this.ms.fetch(url, o);
      },
    };
    // Mails (Abschnitt 15): was hinausging, und – wenn eine Prüfung es
    // einstellt – der Fehler, mit dem Google das Senden abweist.
    this.mails = [];
    this.mailFehler = null;
    this.MailApp = {
      sendEmail: (an, betreff, text, ...rest) => {
        if (rest.length || typeof an !== 'string' || typeof betreff !== 'string' || typeof text !== 'string') throw new Error('sendEmail: nur (an, betreff, text)');
        if (this.mailFehler) throw new Error(this.mailFehler);
        this.mails.push({ an, betreff, text, um: this.jetzt });
      },
    };
    this.haupt = new Kal(this, 'Tobi', { zone: BERLIN });
    this.CalendarApp = {
      createCalendar: (name, o = {}) => {
        this.schreib();
        return new Kal(this, String(name), { zone: o.timeZone || 'America/Los_Angeles' });
      },
      getCalendarById: (id) => { this.lies(); return this.kalender.find((k) => !k.weg && k.id === id) || null; },
      getOwnedCalendarsByName: (name) => {
        this.lies();
        return this.kalender.filter((k) => !k.weg && k.eigen && k.name.toLowerCase() === String(name).toLowerCase());
      },
      getAllOwnedCalendars: () => { this.lies(); return this.kalender.filter((k) => !k.weg && k.eigen); },
      getDefaultCalendar: () => this.haupt,
    };
  }

  /** Ein Schreibzugriff: Google bremst ab einer Zahl, und jeder kostet Zeit. */
  schreib(termin = null) {
    if (this.drossel !== null) {
      if (this.drossel <= 0) throw new Error(this.drosselText);
      this.drossel -= 1;
    }
    this.schreiben += 1;
    this.jetzt += this.proSchreiben;
    if (termin) { this.terminSchreiben += 1; termin.schreibzugriffe += 1; }
  }

  // Lesen kostet bei Google Zeit, wie viel, ist ungemessen – hier 0, außer
  // eine Prüfung stellt es ein (Abschnitt 10).
  lies() { this.lesen += 1; this.jetzt += this.proLesen; }

  alle() { return this.kalender.flatMap((k) => k.termine); }

  heisst(name) { return this.kalender.filter((k) => !k.weg && k.name === name); }
}

class Kal {
  constructor(welt, name, { zone = 'America/Los_Angeles', eigen = true } = {}) {
    Object.assign(this, { welt, name, zone, eigen, id: `kal${++welt.nr}@group.calendar.google.com`, beschreibung: '', termine: [], weg: false, gewaehlt: true });
    welt.kalender.push(this);
  }

  lebt() { if (this.weg) throw new Error('Kalender wurde gelöscht'); }

  getId() { this.lebt(); return this.id; }

  getName() { this.lebt(); return this.name; }

  getTimeZone() { this.lebt(); return this.zone; }

  isOwnedByMe() { this.lebt(); return this.eigen; }

  getDescription() { this.lebt(); this.welt.lies(); return this.beschreibung; }

  setDescription(t) { this.lebt(); this.welt.schreib(); this.beschreibung = String(t); return this; }

  // In der Ansicht von Google Kalender an- oder abgewählt (Abschnitt 14).
  setSelected(b) { this.lebt(); this.welt.schreib(); this.gewaehlt = !!b; return this; }

  deleteCalendar() { this.lebt(); if (!this.eigen) throw new Error('nicht eigener Kalender'); this.welt.schreib(); this.weg = true; }

  getEvents(a, b) {
    this.lebt();
    this.welt.lies();
    return this.termine.filter((t) => !t.weg && t.beginn < b.getTime() && t.ende > a.getTime()).sort((x, y) => x.beginn - y.beginn);
  }

  getEventById(id) { this.lebt(); this.welt.lies(); return this.termine.find((t) => !t.weg && t.id === id) || null; }

  createEvent(titel, a, b, o = {}) {
    this.lebt();
    if (!this.eigen) throw new Error('nicht eigener Kalender');
    if (!(a.getTime() < b.getTime())) throw new Error('Das Ende liegt vor dem Beginn.');
    this.welt.schreib();
    this.welt.terminSchreiben += 1;
    this.welt.angelegt = (this.welt.angelegt || 0) + 1;
    const t = new Termin(this, titel, a.getTime(), b.getTime(), (o && o.description) || '');
    // Wie Google es vielleicht hält: Ein neuer Termin trägt die Voreinstellung
    // des Kalenders als eigenen Zustand (useDefault), und getPopupReminders()
    // meldet sie nicht. Belegt ist das nicht – darum beide Fälle.
    if (this.welt.voreinstellungVerdeckt) {
      t.popup = [];
      t.voreinstellung = true;
    }
    this.termine.push(t);
    return t;
  }
}

class Termin {
  constructor(kal, titel, beginn, ende, beschreibung) {
    Object.assign(this, {
      kal, welt: kal.welt, id: `ev${++kal.welt.nr}@google.com`, titel: String(titel), beginn, ende, beschreibung: String(beschreibung),
      tags: {}, popup: [...kal.welt.neueErinnerung], email: [], weg: false, schreibzugriffe: 0,
      // Abschnitt 14: ganztägig am Tag `ganztag` (ISO), Teil einer Serie.
      ganztag: null, serie: false,
    });
  }

  lebt() { if (this.weg) throw new Error('Das Ereignis wurde gelöscht.'); }

  w() { this.lebt(); this.welt.schreib(this); }

  r() { this.lebt(); this.welt.lies(); }

  getId() { this.lebt(); return this.id; }

  getTitle() { this.r(); return this.titel; }

  setTitle(t) { this.w(); this.titel = String(t); return this; }

  getDescription() { this.r(); return this.beschreibung; }

  setDescription(t) { this.w(); this.beschreibung = String(t); return this; }

  getStartTime() { this.r(); return new Date(this.beginn); }

  getEndTime() { this.r(); return new Date(this.ende); }

  setTime(a, b) {
    if (!(a.getTime() < b.getTime())) throw new Error('Das Ende liegt vor dem Beginn.');
    this.w();
    this.beginn = a.getTime();
    this.ende = b.getTime();
    return this;
  }

  getTag(k) { this.r(); return Object.prototype.hasOwnProperty.call(this.tags, k) ? this.tags[k] : null; }

  setTag(k, v) { this.w(); this.tags[String(k)] = String(v); return this; }

  deleteTag(k) { this.w(); delete this.tags[k]; return this; }

  getAllTagKeys() { this.r(); return Object.keys(this.tags); }

  getPopupReminders() { this.r(); return [...this.popup]; }

  getEmailReminders() { this.r(); return [...this.email]; }

  addPopupReminder(m) {
    if (!Number.isInteger(m) || m < 0 || m > 40320) throw new Error('Ungültige Erinnerung');
    this.w();
    this.popup.push(m);
    this.voreinstellung = false;
    return this;
  }

  removeAllReminders() { this.w(); this.popup = []; this.email = []; this.voreinstellung = false; return this; }

  deleteEvent() { this.w(); this.weg = true; }

  isAllDayEvent() { this.r(); return !!this.ganztag; }

  // Wie bei Google: Mitternacht in der Zeitzone des Skript-Projekts, nicht des Kalenders.
  getAllDayStartDate() {
    this.r();
    if (!this.ganztag) throw new Error('Kein ganztägiger Termin.');
    return parseDate(`${this.ganztag} 00:00`, 'America/Los_Angeles', 'yyyy-MM-dd HH:mm');
  }

  isRecurringEvent() { this.r(); return !!this.serie; }
}

/** Ein Termin, den nicht das Skript angelegt hat (von Hand, eingelesen, ein anderes Werkzeug). */
const fremd = (kal, titel, iso, min, tags = {}) => {
  const t = new Termin(kal, titel, um(iso), um(iso) + min * 60000, 'von Hand');
  t.tags = { ...tags };
  t.popup = [10];
  kal.termine.push(t);
  return t;
};

const GRENZE_WERT = 9000; // „9 KB je Wert" – streng gelesen
const GRENZE_GESAMT = 500 * 1000;
const bytes = (s) => Buffer.byteLength(s, 'utf8');

const ContentService = {
  MimeType: { JSON: 'JSON', TEXT: 'TEXT' },
  createTextOutput: (s) => {
    const o = { inhalt: String(s), typ: 'TEXT' };
    o.setMimeType = (t) => { o.typ = t; return o; };
    o.getContent = () => o.inhalt;
    o.getMimeType = () => o.typ;
    return o;
  },
};

let ausloeserNr = 0;
const ausloeser = (fn, art, wert) => {
  const id = `ausl${++ausloeserNr}`;
  return { fn, art, wert, getHandlerFunction: () => fn, getUniqueId: () => id, getEventType: () => 'CLOCK' };
};

/** Ein Apps-Script-Projekt in der Welt: eigener Speicher, eigene Auslöser, eigene Sperre – derselbe Kalender. */
function projekt(welt, code = CODE) {
  // sperreBis: bis dahin hält ein anderer Lauf die Sperre – tryLock wartet so
  // lange, wie es darf (Abschnitt 10). belegt: sie bleibt belegt.
  const p = {
    props: new Map(), ausloeser: [], belegt: false, sperreBis: null, protokoll: [], id: `skript${++welt.nr}`, scopes: 0, maxWert: 0,
  };
  const store = {};
  const setzen = (k, v) => {
    const key = String(k);
    const wert = String(v);
    if (bytes(wert) > GRENZE_WERT) throw new Error(`Argument too large: value (${bytes(wert)} Byte)`);
    const vorher = p.props.get(key);
    p.props.set(key, wert);
    if ([...p.props].reduce((s, [a, b]) => s + bytes(a) + bytes(b), 0) > GRENZE_GESAMT) {
      if (vorher === undefined) p.props.delete(key); else p.props.set(key, vorher);
      throw new Error('Der Speicher der Skript-Eigenschaften ist voll (500 KB).');
    }
    p.maxWert = Math.max(p.maxWert, bytes(wert));
  };
  Object.assign(store, {
    getProperty: (k) => { welt.jetzt += welt.proEigenschaft; return p.props.has(String(k)) ? p.props.get(String(k)) : null; },
    setProperty: (k, v) => { setzen(k, v); return store; },
    setProperties: (o, alleAnderen) => { if (alleAnderen) p.props.clear(); Object.entries(o).forEach(([k, v]) => setzen(k, v)); return store; },
    getProperties: () => Object.fromEntries(p.props),
    getKeys: () => [...p.props.keys()],
    deleteProperty: (k) => { p.props.delete(String(k)); return store; },
    deleteAllProperties: () => { p.props.clear(); return store; },
  });
  const ScriptApp = {
    AuthMode: { FULL: 'FULL' },
    EventType: { CLOCK: 'CLOCK' },
    requireAllScopes: () => { p.scopes += 1; },
    getScriptId: () => p.id,
    getProjectTriggers: () => p.ausloeser.slice(),
    deleteTrigger: (t) => {
      const i = p.ausloeser.indexOf(t);
      if (i < 0) throw new Error('unbekannter Auslöser');
      p.ausloeser.splice(i, 1);
    },
    newTrigger: (fn) => ({
      // Ein Kalender-Auslöser (Abschnitt 14): feuert, wenn sich in dem
      // Kalender ein Termin ändert. `p.ohneKalenderAusloeser`: Google lässt
      // ihn nicht zu.
      forUserCalendar: (id) => {
        const b = { fn, art: null, wert: String(id) };
        b.onEventUpdated = () => { b.art = 'kalender'; return b; };
        b.create = () => {
          if (!b.art) throw new Error('Auslöser ohne Ereignis');
          if (p.ohneKalenderAusloeser) throw new Error('Calendar triggers are not available for this calendar.');
          if (!welt.kalender.some((k) => !k.weg && k.id === b.wert)) throw new Error('unbekannter Kalender');
          if (p.ausloeser.length >= 20) throw new Error('zu viele Auslöser');
          const t = ausloeser(b.fn, b.art, b.wert);
          p.ausloeser.push(t);
          return t;
        };
        return b;
      },
      timeBased: () => {
        const b = { fn, art: null, wert: null };
        b.everyHours = (n) => {
          if (![1, 2, 4, 6, 8, 12].includes(n)) throw new Error('everyHours: 1, 2, 4, 6, 8 oder 12');
          Object.assign(b, { art: 'stunden', wert: n });
          return b;
        };
        b.after = (ms) => { Object.assign(b, { art: 'nach', wert: ms }); return b; };
        b.everyMinutes = (n) => {
          if (![1, 5, 10, 15, 30].includes(n)) throw new Error('everyMinutes: 1, 5, 10, 15 oder 30');
          Object.assign(b, { art: 'minuten', wert: n });
          return b;
        };
        b.create = () => {
          if (!b.art) throw new Error('Auslöser ohne Zeitplan');
          if (p.ausloeser.length >= 20) throw new Error('zu viele Auslöser');
          const t = ausloeser(b.fn, b.art, b.wert);
          p.ausloeser.push(t);
          return t;
        };
        return b;
      },
    }),
  };
  const LockService = {
    getScriptLock: () => {
      let halte = false;
      const lock = {
        tryLock: (ms = 0) => {
          if (p.sperreBis !== null && welt.jetzt < p.sperreBis) {
            if (p.sperreBis - welt.jetzt > ms) { welt.jetzt += ms; return false; }
            welt.jetzt = p.sperreBis;
            p.sperreBis = null;
          }
          if (p.belegt) return false;
          p.belegt = true;
          halte = true;
          return true;
        },
        waitLock: (ms) => { if (!lock.tryLock(ms)) throw new Error('Sperre nicht bekommen'); },
        releaseLock: () => { if (halte) { p.belegt = false; halte = false; } },
        hasLock: () => halte,
      };
      return lock;
    },
  };
  const Utilities = {
    formatDate, parseDate,
    sleep: (ms) => { welt.jetzt += ms; },
    getUuid: () => randomUUID(),
    Charset: { UTF_8: 'UTF-8' },
  };
  const konsole = { log: (...a) => p.protokoll.push(a.map(String).join(' ')) };
  konsole.info = konsole.log;
  konsole.warn = konsole.log;
  konsole.error = konsole.log;
  // Den Code laden – auch ein zweites Mal: So tauscht Tobi im selben Projekt
  // den Code aus. Speicher, Auslöser und Sperre bleiben, wie sie sind.
  const laden = (quelle) => {
    const ctx = vm.createContext({
      CalendarApp: welt.CalendarApp, Utilities, PropertiesService: { getScriptProperties: () => store }, LockService, ContentService, ScriptApp,
      UrlFetchApp: welt.UrlFetchApp, MailApp: welt.MailApp,
      Session: { getScriptTimeZone: () => 'America/Los_Angeles' }, console: konsole, __uhr: () => welt.jetzt,
    });
    // Wie Apps Script: kein Intl, und `new Date()` ist die Uhr der Welt.
    vm.runInContext(`delete globalThis.Intl;
      (() => { const E = Date; const uhr = globalThis.__uhr; delete globalThis.__uhr;
        globalThis.Date = class extends E { constructor(...a) { if (a.length) super(...a); else super(uhr()); } static now() { return uhr(); } }; })();`, ctx);
    const vorher = welt.lesen + welt.schreiben;
    vm.runInContext(quelle, ctx, { filename: 'Code.gs' });
    p.beimLaden = welt.lesen + welt.schreiben - vorher;
    p.g = ctx;
    p.lauf = (s) => vm.runInContext(s, ctx);
  };
  laden(code);
  p.ersetzen = laden;
  return p;
}

const alleAntworten = [];
/** Ein POST wie aus der App: text/plain, der Body als Text. */
const post = (p, body) => {
  const out = p.g.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body), type: 'text/plain' }, parameter: {} });
  const roh = out.getContent();
  // Die Antworten von Fassung 1 (Tobis Weg in 9) zählen nicht zur Vorlage.
  if (!p.fassung1) alleAntworten.push(roh);
  let a = null;
  try { a = JSON.parse(roh); } catch { a = null; }
  return { a: a || {}, json: !!a, typ: out.getMimeType(), roh };
};
const probe = (p, geraet = 'handy-tobi') => post(p, { v: 1, token: TOKEN, geraet, seq: 99, gesendet: 1, probe: true }).a;
/** Der stündliche Auslöser feuert – über den Namen, den er trägt. */
const feuern = (p, jetzt) => {
  p.welt.jetzt = um(jetzt);
  const t = p.ausloeser.filter((x) => x.art === 'stunden');
  if (t.length !== 1) throw new Error(`${t.length} stündliche Auslöser`);
  return p.g[t[0].fn]();
};
/** Einmalige Auslöser, die noch feuern werden. */
const wartend = (p) => p.ausloeser.filter((x) => x.art === 'nach' && !x.gefeuert);
/**
 * Der einmalige Folge-Auslöser „weiter" feuert – es muss genau einer warten.
 * Wie bei Google bleibt er danach gelistet, bis ihn jemand löscht; er feuert
 * nur nie wieder (`gefeuert`).
 */
const weiterFeuern = (p, jetzt, { abgebrochen = false } = {}) => {
  p.welt.jetzt = um(jetzt);
  const t = wartend(p);
  if (t.length !== 1 || t[0].fn !== 'weiter') throw new Error(`${t.length} einmalige Auslöser (${t.map((x) => x.fn).join(', ')})`);
  t[0].gefeuert = true;
  // `abgebrochen`: Google bricht den Lauf ab, bevor seine erste Zeile läuft.
  return abgebrochen ? null : p.g[t[0].fn]();
};
const kennungOk = (k) => typeof k === 'string' && V.KENNUNG_MUSTER.test(k);
const eigene = (kal) => kal.termine.filter((t) => !t.weg && t.tags.workoutSkript && kennungOk(t.tags.workout));
const hinweise = (kal) => kal.termine.filter((t) => !t.weg && t.tags.workoutSkript && t.tags.workoutHinweis);
const tagB = (ms) => formatDate(new Date(ms), BERLIN, 'yyyy-MM-dd');
const uhrB = (ms) => formatDate(new Date(ms), BERLIN, 'HH:mm');
const berlin = (tag, minuten) => parseDate(`${tag} ${String(Math.floor(minuten / 60)).padStart(2, '0')}:${String(minuten % 60).padStart(2, '0')}`, BERLIN, 'yyyy-MM-dd HH:mm').getTime();
const workout = (welt) => {
  const k = welt.heisst('Workout');
  if (k.length !== 1) throw new Error(`${k.length} Kalender „Workout"`);
  return k[0];
};

/**
 * Zeigt der Kalender genau die Liste dieses Tages? '' oder die erste
 * Abweichung. Je Eintrag genau ein eigener Termin mit Beginn (Berlin), Ende,
 * Titel („✓ " bei fertig), Beschreibung und Erinnerung nur an offenen; kein
 * eigener doppelt; und was im Fenster ohne Eintrag steht, darf nur stehen,
 * wenn bleibtStehen() des Kerns es sagt.
 */
function abweichung(kal, n, tag, { nah = false } = {}) {
  // Fassung 2: die Nähe und dahinter die Ferne des Tages (fernListe() des Kerns).
  const liste = n.tage[tag] && [...n.tage[tag], ...V.fernListe(n, tag)];
  if (!liste) return `keine Liste für ${tag}`;
  // `nah`: nur heute − 7 bis heute + 28 – was nach jedem Lauf stimmen muss.
  const nahBis = addDays(tag, n.fenster[1]);
  const nach = {};
  eigene(kal).forEach((t) => { (nach[t.tags.workout] = nach[t.tags.workout] || []).push(t); });
  for (const [k, ts] of Object.entries(nach)) if (ts.length > 1) return `${k} ${ts.length}× im Kalender`;
  for (const [kennung, datum, dauer, h, fertig] of liste) {
    if (nah && datum > nahBis) continue;
    const t = (nach[kennung] || [])[0];
    if (!t) return `${kennung} fehlt`;
    const beginn = berlin(datum, n.minuten);
    const popup = fertig || !n.erinnerung ? [] : [n.erinnerung];
    const titel = (fertig ? '✓ ' : '') + n.texte[h][0];
    if (t.beginn !== beginn || t.ende !== beginn + dauer * 60000) return `${kennung}: ${tagB(t.beginn)} ${uhrB(t.beginn)} statt ${datum} (${dauer} min)`;
    if (t.titel !== titel) return `${kennung}: Titel „${t.titel}" statt „${titel}"`;
    if (t.beschreibung !== n.texte[h][1]) return `${kennung}: Beschreibung`;
    if (JSON.stringify([...t.popup].sort()) !== JSON.stringify(popup) || t.email.length) return `${kennung}: Erinnerung ${JSON.stringify(t.popup)} statt ${JSON.stringify(popup)}`;
    if (t.voreinstellung) return `${kennung}: trägt noch die Voreinstellung des Kalenders`;
  }
  const drin = new Set(liste.map((e) => e[0]));
  const von = addDays(tag, -n.fenster[0]);
  const bis = nah ? nahBis : addDays(tag, n.ferne ? n.ferne.bis : n.fenster[1]);
  for (const t of eigene(kal)) {
    const d = tagB(t.beginn);
    if (drin.has(t.tags.workout) || d < von) continue;
    // Hinter dem Fenster: Bei Fassung 2 steht dort nichts Eigenes mehr.
    if (d > bis) {
      if (n.ferne && !nah) return `${t.tags.workout}@${d} liegt hinter dem Fenster (bis ${bis})`;
      continue;
    }
    if (!V.bleibtStehen({ kennung: t.tags.workout, datum: d }, liste, tag)) return `${t.tags.workout}@${d} hätte weg müssen`;
  }
  return '';
}
/** Die ersten Termine ab einem Tag, kurz: kennung@MM-TT. */
const kurz = (kal, ab, k = 4) => eigene(kal).filter((t) => tagB(t.beginn) >= ab).sort((a, b) => a.beginn - b.beginn)
  .slice(0, k).map((t) => `${t.tags.workout}@${tagB(t.beginn).slice(5)}`).join(' ');
/** Alles, was nicht vom Skript ist – samt Zahl der Schreibzugriffe darauf. */
const fremdBild = (welt) => JSON.stringify(welt.alle().filter((t) => !t.tags.workoutSkript).map((t) => ({
  id: t.id, kal: t.kal.name, titel: t.titel, beginn: t.beginn, ende: t.ende, beschreibung: t.beschreibung, popup: t.popup, tags: t.tags, weg: t.weg, s: t.schreibzugriffe,
})));
const bildEigene = (kal) => JSON.stringify(eigene(kal).map((t) => [t.id, t.tags.workout, t.beginn, t.ende, t.titel, t.popup]));
const ohneToken = (n) => { const x = JSON.parse(JSON.stringify(n)); delete x.token; return x; };
const kanon = (x) => (Array.isArray(x) ? x.map(kanon) : x && typeof x === 'object'
  ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, kanon(x[k])])) : x);
const gleich = (a, b) => JSON.stringify(kanon(a)) === JSON.stringify(kanon(b));
const mitWelt = (welt, code) => { const p = projekt(welt, code); p.welt = welt; return p; };

/* ------------------------------------------------------------------ *
 * 1. Die Vorlage
 * ------------------------------------------------------------------ */

check(VORLAGE.split(PLATZHALTER).length === 2 && /^const TOKEN = '<<KENNWORT-AUS-DER-APP>>';$/m.test(VORLAGE),
  `Vorlage: der Platzhalter ${PLATZHALTER} genau einmal, in der Zeile const TOKEN = '…';`);
check(!/^[A-Za-z0-9_-]{16,128}$/.test(PLATZHALTER), 'der Platzhalter selbst ist kein gültiges Kennwort – unersetzt nimmt das Skript nichts an');
{
  // Seit v248 ruft das Skript Microsoft auf (To Do) – genau diese zwei
  // Adressen, sonst keine; die Vorlage verrät weiter niemandes Konto.
  const adressen = [...new Set([...VORLAGE.matchAll(/https?:\/\/[^\s'"]+/g)].map((m) => m[0]))].sort();
  check(!/[\w.+-]+@[\w-]+\.[\w.-]+/.test(VORLAGE) && !/sb_publishable|eyJ[A-Za-z0-9]/.test(VORLAGE)
    && gleich(adressen, ['https://graph.microsoft.com/v1.0/', 'https://login.microsoftonline.com/consumers/oauth2/v2.0/']),
  `Vorlage: keine E-Mail-Adresse, kein Schlüssel, als Adressen nur Microsofts Anmeldung und Graph (${adressen.join(', ')})`);
  const app = /^const TODO_APP = '([^']*)';$/m.exec(VORLAGE);
  check(!!app && (app[1] === '' || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(app[1])),
    `Vorlage: die App-ID von Microsoft in einer Zeile für sich – leer oder eine GUID (${app ? app[1] || 'leer' : 'fehlt'})`);
}
{
  const fassung = /^const FASSUNG = (\d+);$/m.exec(VORLAGE);
  check(fassung && Number(fassung[1]) >= 1, `Vorlage: die Fassung steht lesbar für die App da (const FASSUNG = ${fassung && fassung[1]};)`);
  const funktionen = [...VORLAGE.matchAll(/^function (\w+)\(/gm)].map((m) => m[1]);
  const oeffentlich = funktionen.filter((f) => !f.endsWith('_'));
  check(funktionen[0] === 'einrichten', 'Vorlage: „einrichten" ist die erste Funktion – im Editor ist sie damit schon ausgewählt');
  check(gleich(oeffentlich.sort(), ['abgleichen', 'bueroMailAus', 'doGet', 'doPost', 'einrichten', 'stuendlich', 'todoEingang', 'todoTrennen', 'todoVerbinden', 'todoWarten', 'weiter']),
    `Vorlage: oben auswählbar nur ${oeffentlich.join(', ')} – alles andere endet auf _`);
}
{
  const welt = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(welt);
  check(p.beimLaden === 0 && p.props.size === 0 && p.ausloeser.length === 0 && welt.netzAufrufe === 0,
    'beim Laden ruft das Skript keinen Dienst auf (Apps Script lädt es bei jedem Lauf neu) – auch kein Netz');
  const fehlt = ['Intl', 'TextEncoder', 'fetch', 'setTimeout', 'Buffer', 'process', 'require'].filter((g) => p.lauf(`typeof ${g}`) !== 'undefined');
  check(!fehlt.length, `der Kontext hat kein ${['Intl', 'TextEncoder', 'fetch', 'setTimeout', 'Buffer', 'process'].join(', ')}${fehlt.length ? ` – doch: ${fehlt}` : ''}`);
  check(p.lauf('KENNUNG_MUSTER.source') === V.KENNUNG_MUSTER.source && p.lauf('VORSCHAU_MAX_BYTES') === V.VORSCHAU_MAX_BYTES
    && p.lauf('VORSCHAU_V') === V.VORSCHAU_V, 'Kennung, Größengrenze und Fassung des Vertrags wie im Kern');

  /* -------------------------------------------------------------- *
   * 2. Die vier Regeln = Kern
   * -------------------------------------------------------------- */
  const g = p.g;
  const n = N.A;
  const tag = n.ab;
  const mut = (f) => { const k = JSON.parse(JSON.stringify(n)); f(k); return k; };
  const faelle = [
    ...Object.values(N), null, [], 'text', { ...n, v: 2 }, { ...n, token: 'kurz' }, { ...n, token: 'mit leerzeichen 0123456789' },
    { ...n, geraet: 'ab' }, { ...n, seq: -1 }, { ...n, seq: 1.5 }, { ...n, gesendet: 0 }, { ...n, minuten: 1440 }, { ...n, erinnerung: 1441 },
    { ...n, ab: 'heute' }, { ...n, fenster: [7] }, { ...n, fenster: [7, 61] }, { ...n, stand: null }, { ...n, stand: { ...n.stand, saetze: -1 } },
    { ...n, texte: [] }, mut((k) => { k.texte['ÄÖ'] = ['a', 'b']; }), mut((k) => { k.texte.x1 = ['t'.repeat(201), '']; }),
    mut((k) => { k.texte.x1 = ['t', 'b'.repeat(4001)]; }), mut((k) => { k.tage = {}; }), mut((k) => { k.tage.heute = []; }),
    mut((k) => { k.tage[tag][0][0] = 'Workout 9'; }), mut((k) => { k.tage[tag][0][3] = 'constructor'; }), mut((k) => { k.tage[tag][0][4] = true; }),
    mut((k) => { k.tage[tag][0][2] = 601; }), mut((k) => { k.tage[tag][0].pop(); }), mut((k) => { k.tage[tag][0][1] = '8.10.2026'; }),
    mut((k) => { for (let i = 0; i < 61; i++) k.tage[addDays('2027-01-01', i)] = []; }),
    mut((k) => { for (let i = 0; i < 70; i++) k.texte[`gross${i}`] = ['x', 'ü'.repeat(1000)]; }),
    { v: 1, token: TOKEN, geraet: 'handy-tobi', seq: 1, gesendet: 1, probe: true }, { v: 1, token: TOKEN, geraet: 'handy-tobi', seq: 1, gesendet: 1, aus: true },
  ];
  const anders = faelle.filter((x) => V.nutzlastPruefen(x) !== g.nutzlastPruefen_(x));
  const gruende = new Set(faelle.map((x) => V.nutzlastPruefen(x)));
  check(!anders.length, `nutzlastPruefen_() = Kern in ${faelle.length} Fällen (${[...gruende].map(String).join(', ')})`);
  const s = (geraet, seq, gesendet, stand) => ({ geraet, seq, gesendet, stand });
  const handy = s('handy', 10, 1000, { einheiten: 9, saetze: 120, zuletzt: 500 });
  const paare = [
    [null, handy], [handy, { ...handy }], [handy, s('handy', 11, 1100, handy.stand)], [handy, s('handy', 9, 900, handy.stand)],
    [handy, s('handy', 0, 2000, { einheiten: 5, saetze: 60, zuletzt: 100 })], [handy, s('tablet', 3, 5000, { einheiten: 9, saetze: 120, zuletzt: 400 })],
    [handy, s('tablet', 3, 5, { einheiten: 9, saetze: 120, zuletzt: 600 })], [handy, s('tablet', 3, 5, { ...handy.stand })],
    [handy, s('tablet', 3, 5, { einheiten: 9, saetze: 119, zuletzt: 500 })], [handy, s('tablet', 3, 5, null)], [s('a', 1, 1, null), handy],
    [N.T, N.Tablet], [N.Tablet, N.T], [N.T, N.Tab2], [N.Tab2, N.HandyAlt], [N.A, N.A], [N.T, N.A],
  ];
  check(paare.every(([a, b]) => V.sendungVergleichen(a, b) === g.sendungVergleichen_(a, b)),
    `sendungVergleichen_() = Kern in ${paare.length} Fällen (${[...new Set(paare.map(([a, b]) => V.sendungVergleichen(a, b)))].join(', ')})`);
  const heuteListe = ['2026-10-01', n.ab, '2026-10-25', '2026-10-26', '2026-11-18', '2026-11-19', '2027-02-01'];
  check(heuteListe.every((h) => JSON.stringify(V.vorschauFuer(n.tage, h)) === JSON.stringify(g.vorschauFuer_(n.tage, h))),
    'vorschauFuer_() = Kern: vor dem ersten Tag, am ersten, über die Zeitumstellung, am letzten, danach (aufgebraucht)');
  const listeE = N.E2.tage['2026-10-24'];
  const stehen = [
    [{ kennung: 'cut-1-84', datum: '2026-10-23' }, listeE, '2026-10-24'], [{ kennung: 'cut-2-1', datum: '2026-10-23' }, listeE, '2026-10-24'],
    [{ kennung: 'cut-1-9', datum: '2026-10-12' }, N.F.tage['2026-10-12'], '2026-10-12'], [{ kennung: 'cut-1-z1', datum: '2026-10-10' }, N.R.tage['2026-10-11'], '2026-10-11'],
    [{ kennung: 'aufbau-1-3', datum: '2026-10-01' }, n.tage[tag], tag], [{ kennung: 'cut-1-3', datum: '2026-10-30' }, n.tage[tag], tag], [{ kennung: 'cut-1-3', datum: '2026-10-01' }, [], tag],
  ];
  check(stehen.every(([t, l, h]) => V.bleibtStehen(t, l, h) === g.bleibtStehen_(t, l, h)),
    `bleibtStehen_() = Kern in ${stehen.length} Fällen (Rundenende, leere Einheit, Zusatztag, anderer Fokus, Zukunft)`);
  const texte = ['', 'abc', 'Übung · Sätze ✓', '💪 Grüße', 'a\ud800b', JSON.stringify(N.Gross)];
  check(texte.every((t) => g.utf8Bytes_(t) === bytes(t)), 'utf8Bytes_() zählt wie UTF-8 (Umlaute, ·, ✓, 💪, ein einzelnes Surrogat)');
  const st = g.teilen_(JSON.stringify(N.Gross), 8000);
  check(st.join('') === JSON.stringify(N.Gross) && st.every((x) => bytes(x) <= 8000) && st.every((x) => !/[\ud800-\udbff]$/.test(x)),
    `teilen_(): ${st.length} Stücke ≤ 8000 Byte, zusammen wieder dasselbe, kein Zeichen zerteilt`);
  check(g.gleich_(TOKEN, TOKEN) && !g.gleich_(TOKEN, `${TOKEN}x`) && !g.gleich_(TOKEN, TOKEN.slice(0, -1)) && !g.gleich_('', TOKEN) && !g.gleich_(TOKEN.replace(/.$/, 'X'), TOKEN),
    'das Kennwort-Vergleichen: gleich, länger, kürzer, leer, ein Zeichen anders');
}

/* ------------------------------------------------------------------ *
 * 3. Einrichten mit Tobis Probe
 * ------------------------------------------------------------------ */

const welt = new Welt('2026-10-08T10:00:00+02:00');
fremd(welt.haupt, 'Zahnarzt', '2026-10-09T10:00:00+02:00', 60);
// Früher aus der Kalenderdatei eingelesen: dieselbe Einheit, aber ohne Markierung.
fremd(welt.haupt, 'Workout 9 · 6 Übungen · 17 Sätze', '2026-10-08T18:00:00+02:00', 65);
const urlaub = new Kal(welt, 'Urlaub');
fremd(urlaub, 'Mallorca', '2026-10-20T00:00:00+02:00', 24 * 60);
new Kal(welt, 'Feiertage in Deutschland', { eigen: false });
const probeKal = new Kal(welt, 'Workout-Probe', { zone: BERLIN });
fremd(probeKal, 'Probe', '2026-10-26T17:30:00+01:00', 30);
new Kal(welt, 'Workout-Probe', { zone: BERLIN }); // die Probe zweimal ausgeführt
const p1 = mitWelt(welt);
p1.props.set('kal', probeKal.id);
p1.ausloeser.push(ausloeser('stuendlich', 'stunden', 1));
const probeAusloeser = p1.ausloeser[0];

let text = p1.g.einrichten();
{
  check(!welt.heisst('Workout-Probe').length && !p1.props.has('kal'), 'einrichten: beide Kalender „Workout-Probe" gelöscht, die Eigenschaft „kal" entfernt');
  check(welt.heisst('Urlaub').length === 1 && welt.heisst('Tobi').length === 1 && welt.heisst('Feiertage in Deutschland').length === 1,
    'einrichten: Hauptkalender, „Urlaub" und ein abonnierter Kalender bleiben');
  check(p1.ausloeser.length === 1 && p1.ausloeser[0] !== probeAusloeser && p1.ausloeser[0].fn === 'stuendlich'
    && p1.ausloeser[0].art === 'stunden' && p1.ausloeser[0].wert === 1, 'einrichten: der alte Auslöser der Probe weg, genau ein neuer – „stuendlich" jede Stunde');
  const k = workout(welt);
  check(k.zone === BERLIN && /Skript-Kennung: wk-[0-9a-f]{12}/.test(k.beschreibung) && new RegExp(`Fassung ${FASSUNG}\\)`).test(k.beschreibung),
    'einrichten: Kalender „Workout" in Europe/Berlin, mit Fassung und Skript-Kennung in der Beschreibung');
  check(p1.scopes === 1, 'einrichten: fragt alle Rechte auf einmal ab (requireAllScopes)');
  check(/Workout-Probe" gelöscht \(2 Stück\)/.test(text) && /angelegt/.test(text) && /Genau ein Auslöser/.test(text)
    && /Noch keine Vorschau/.test(text) && /Neue Version/.test(text) && !text.includes(TOKEN),
  'einrichten: das Protokoll sagt, was es getan hat und was als Nächstes kommt – ohne das Kennwort');
  zeige(text.split('\n').join('\n     '));
  check(!k.termine.length, 'einrichten: ohne Vorschau keine Termine');
}
text = p1.g.einrichten();
check(welt.heisst('Workout').length === 1 && p1.ausloeser.length === 1 && /wiedergefunden – kein zweiter/.test(text) && /Keine Probe mehr da/.test(text),
  'einrichten noch einmal: derselbe Kalender, wieder genau ein Auslöser, nichts doppelt');
const kal = workout(welt);
// Von Hand in „Workout": eine eingelesene Kalenderdatei, eine eigene Notiz,
// und ein Termin eines anderen Werkzeugs mit derselben Art Kennung, aber ohne
// Markierung des Skripts.
fremd(kal, 'Workout 10 · 5 Übungen · 15 Sätze', '2026-10-10T18:00:00+02:00', 60);
fremd(kal, 'Physio', '2026-10-09T08:00:00+02:00', 45);
fremd(kal, 'Fremdes Werkzeug', '2026-10-16T17:30:00+02:00', 60, { workout: 'cut-1-11' });
const fremdVorher = fremdBild(welt);

{
  const vorher = welt.schreiben;
  const r = feuern(p1, '2026-10-08T11:07:00+02:00');
  check(welt.schreiben === vorher && r && /Noch keine Vorschau/.test(r.hinweis),
    'stündlich ohne Vorschau: fasst den Kalender gar nicht an (kein Schreibzugriff, auch nicht die Beschreibung)');
}

/* ------------------------------------------------------------------ *
 * 4. doPost: was nicht angenommen wird
 * ------------------------------------------------------------------ */

{
  welt.jetzt = um('2026-10-08T11:10:00+02:00');
  const propsVorher = JSON.stringify([...p1.props]);
  const schreibVorher = welt.schreiben;
  const n = N.A;
  const k = (f) => { const x = JSON.parse(JSON.stringify(n)); f(x); return x; };
  const gross = k((x) => { x.texte.gross = ['x', 'y'.repeat(70 * 1024)]; });
  const faelle = [
    ['ohne Ereignis', () => ({ a: JSON.parse(p1.g.doPost(undefined).getContent()) }), 'format'],
    ['ohne Body', () => ({ a: JSON.parse(p1.g.doPost({ parameter: {} }).getContent()) }), 'format'],
    ['kaputtes JSON', () => post(p1, '{"v":1,"token":"' + TOKEN + '",'), 'format'],
    ['ein Array', () => post(p1, '[]'), 'format'],
    ['ohne Kennwort', () => post(p1, k((x) => { delete x.token; })), 'token'],
    ['Kennwort ein Zeichen anders', () => post(p1, k((x) => { x.token = TOKEN.replace(/.$/, 'X'); })), 'token'],
    ['Kennwort länger', () => post(p1, k((x) => { x.token = `${TOKEN}0`; })), 'token'],
    ['über 64 KiB', () => post(p1, gross), 'format'],
    ['eine Fassung der App, die das Skript nicht kennt', () => post(p1, k((x) => { x.v = 3; })), 'format'],
    ['Kennung ohne Muster', () => post(p1, k((x) => { x.tage[x.ab][0][0] = 'Workout 9'; })), 'format'],
    ['Verweis auf „constructor"', () => post(p1, k((x) => { x.tage[x.ab][0][3] = 'constructor'; })), 'format'],
    ['24:00', () => post(p1, k((x) => { x.minuten = 1440; })), 'format'],
  ];
  const ergebnis = faelle.map(([name, f, code]) => {
    const r = f();
    return { name, ok: r.a.ok === false && r.a.code === code && r.a.version === FASSUNG && r.a.kalender === 'Workout', a: r.a };
  });
  ergebnis.forEach((e) => check(e.ok, `doPost, ${e.name}: ok false, „${e.a.code}"${e.a.hinweis ? ` – ${e.a.hinweis}` : ''}`));
  check(/64 KiB/.test(ergebnis[7].a.hinweis) && /neuer als dieses Skript/.test(ergebnis[8].a.hinweis), 'die Hinweise sagen, was zu tun ist (zu groß, „Kalender-Code erneuern")');
  check(JSON.stringify([...p1.props]) === propsVorher && welt.schreiben === schreibVorher && !p1.belegt,
    'nichts davon hat etwas gespeichert oder den Kalender angefasst, und die Sperre ist wieder frei');
  const pr = probe(p1);
  check(pr.ok && pr.code === 'probe' && /Verbunden/.test(pr.hinweis) && JSON.stringify([...p1.props]) === propsVorher,
    `„Verbinden" (probe): ok, nichts gespeichert – ${pr.hinweis}`);
  const out = p1.g.doGet({ parameter: {} });
  const st = JSON.parse(out.getContent());
  check(out.getMimeType() === 'JSON' && st.ok && st.code === 'status' && st.kennwort === true && st.version === FASSUNG
    && st.stand === null && !('eingerichtet' in st) && !('vorschau' in st) && !out.getContent().includes(kal.id) && !out.getContent().includes(TOKEN),
  'doGet: Lebenszeichen mit Fassung, ohne Kennwort, ohne Stand, ohne Kalender-ID – und ohne Auskunft aus dem Speicher');
}

/* ------------------------------------------------------------------ *
 * 5. Der Abgleich über die Wochen
 * ------------------------------------------------------------------ */

{
  welt.jetzt = um('2026-10-08T12:00:10+02:00');
  const l = welt.lesen;
  const s = welt.schreiben;
  const r = post(p1, N.A);
  const a = r.a;
  check(r.typ === 'JSON' && a.ok && a.code === 'angekommen' && a.tag === '2026-10-08' && a.geaendert === N.A.tage['2026-10-08'].length
    && a.seq === 1 && gleich(a.stand, N.A.stand), `erste Sendung: angekommen, ${a.geaendert} Termine für den 08.10. angelegt`);
  zeige(`erste Sendung: ${welt.lesen - l} Lesezugriffe, ${welt.schreiben - s} Schreibzugriffe im Kalender`);
  const ab = abweichung(kal, N.A, '2026-10-08');
  check(!ab, `der Kalender zeigt genau die Liste vom 08.10. – 17:30 Berlin, Dauer, Titel, Übungen${ab ? ` – ${ab}` : ''}`);
  const offen = eigene(kal).filter((t) => !t.titel.startsWith('✓ '));
  const fertig = eigene(kal).filter((t) => t.titel.startsWith('✓ '));
  check(offen.length && fertig.length && offen.every((t) => gleich(t.popup, [30])) && fertig.every((t) => !t.popup.length && !t.email.length),
    `erledigte (${fertig.length}) mit „✓ " und ohne Erinnerung, offene (${offen.length}) mit 30 Minuten – die Voreinstellung des Kalenders (10 min) ist weg`);
  const werte = [...p1.props.values()];
  const meta = JSON.parse(p1.props.get('workout.meta'));
  check(meta.format === 1 && meta.teile === [...p1.props.keys()].filter((x) => x.startsWith('workout.teil.')).length && p1.maxWert <= 9000,
    `gespeichert: Format 1 in ${meta.teile} Stück(en), größter Wert ${p1.maxWert} Byte`);
  check(!werte.some((v) => v.includes(TOKEN)), 'das Kennwort steht nirgends in den Skript-Eigenschaften');
  check(fremdBild(welt) === fremdVorher, 'fremde Termine unberührt – auch die eingelesene Datei und der Termin mit fremder Kennung ohne Markierung');
}
{
  const r = post(p1, N.A);
  check(r.a.ok && r.a.code === 'gleich' && r.a.geaendert === 0, 'dieselbe Sendung noch einmal: „gleich", 0 Änderungen');
  const l = welt.lesen;
  const s = welt.schreiben;
  const r1 = feuern(p1, '2026-10-08T13:20:00+02:00');
  check(r1.tag === '2026-10-08' && r1.geaendert === 0, 'stündlich am selben Tag: 0 Änderungen (idempotent)');
  zeige(`eine ruhige Stunde: ${welt.lesen - l} Lesezugriffe, ${welt.schreiben - s} Schreibzugriff (die Beschreibung mit der Uhrzeit)`);
  const r2 = feuern(p1, '2026-10-08T23:59:30+02:00');
  check(r2.tag === '2026-10-08' && r2.geaendert === 0, 'um 23:59:30 Berlin (hier 14:59 Uhr): noch der 08.10.');
}
{
  const w9 = eigene(kal).find((t) => t.tags.workout === 'cut-1-9');
  const r = feuern(p1, '2026-10-09T00:00:30+02:00');
  const ab = abweichung(kal, N.A, '2026-10-09');
  check(r.tag === '2026-10-09' && r.geaendert > 0 && !ab, `um 0:00:30 Berlin (hier 15:00 am 08.10.): die Liste vom 09.10., ${r.geaendert} Änderungen${ab ? ` – ${ab}` : ''}`);
  const w9neu = eigene(kal).filter((t) => t.tags.workout === 'cut-1-9');
  check(w9neu.length === 1 && w9neu[0].id === w9.id && tagB(w9neu[0].beginn) === '2026-10-09' && new Date(w9neu[0].beginn).toISOString() === '2026-10-09T15:30:00.000Z',
    'Workout 9 verpasst: derselbe Termin verschoben auf Fr 09.10. 17:30 (15:30Z) – am 08.10. steht kein eigener mehr');
  check(feuern(p1, '2026-10-09T01:30:00+02:00').geaendert === 0, 'eine Stunde später: 0 Änderungen');
  const r12 = feuern(p1, '2026-10-12T00:40:00+02:00');
  check(r12.tag === '2026-10-12' && !abweichung(kal, N.A, '2026-10-12') && kurz(kal, '2026-10-12') === 'cut-1-9@10-12 cut-1-10@10-14 cut-1-11@10-16 cut-1-12@10-17',
    `drei Tage ohne App: alles rückt nach (${kurz(kal, '2026-10-12')})`);
}
{
  feuern(p1, '2026-10-25T00:30:00+02:00');
  check(!abweichung(kal, N.A, '2026-10-25'), 'So 25.10. 0:30 Sommerzeit: die Liste vom 25.10.');
  const r = feuern(p1, '2026-10-25T23:30:00+01:00');
  check(r.tag === '2026-10-25' && r.geaendert === 0, 'So 25.10. 23:30 Winterzeit (22:30Z, der Tag hat 25 Stunden): noch der 25.10.');
  const r2 = feuern(p1, '2026-10-26T00:10:00+01:00');
  const w9 = eigene(kal).find((t) => t.tags.workout === 'cut-1-9');
  check(r2.tag === '2026-10-26' && !abweichung(kal, N.A, '2026-10-26') && kurz(kal, '2026-10-26') === 'cut-1-9@10-26 cut-1-10@10-28 cut-1-11@10-30 cut-1-12@10-31'
    && new Date(w9.beginn).toISOString() === '2026-10-26T16:30:00.000Z', `Mo 26.10. 0:10 (hier noch So 25.10.): ${kurz(kal, '2026-10-26')} – Workout 9 um 16:30Z`);
  const alle = eigene(kal);
  check(alle.every((t) => uhrB(t.beginn) === '17:30' && new Date(t.beginn).getUTCHours() === (tagB(t.beginn) >= '2026-10-25' ? 16 : 15)),
    `alle ${alle.length} eigenen Termine um 17:30 Berliner Zeit – vor der Zeitumstellung 15:30Z, danach 16:30Z`);
}
{
  welt.jetzt = um('2026-10-26T19:00:05+01:00');
  const a = post(p1, N.T).a;
  const w9 = eigene(kal).find((t) => t.tags.workout === 'cut-1-9');
  check(a.ok && a.code === 'angekommen' && a.seq === 2 && !abweichung(kal, N.T, '2026-10-26'),
    `trainiert: die neue Vorschau gilt sofort (${a.geaendert} Änderungen)`);
  // Der Termin ist cut-1-9 (seine Markierung); der Titel trägt seit v271 keine
  // Nummer mehr: „✓ Workout · 6 Übungen · 17 Sätze".
  check(/^✓ Workout · \d+ Übungen · \d+ Sätze$/.test(w9.titel) && !w9.popup.length && tagB(w9.beginn) === '2026-10-26',
    `Workout 9 abgehakt: „${w9.titel}" – ohne Nummer, ohne Erinnerung`);
}

/* ------------------------------------------------------------------ *
 * Zwei Geräte
 * ------------------------------------------------------------------ */

{
  welt.jetzt = um('2026-10-27T08:00:05+01:00');
  const vorher = welt.terminSchreiben;
  const tab = post(p1, N.Tablet).a;
  check(!tab.ok && tab.code === 'aelter' && tab.seq === 2 && gleich(tab.stand, N.T.stand) && welt.terminSchreiben === vorher,
    'das Tablet aus der Schublade sendet einen Tag später: „aelter", der Kalender bleibt beim Handy');
  const alt = post(p1, N.A).a;
  check(!alt.ok && alt.code === 'alt' && alt.seq === 2, 'eine verspätete Wiederholung der ersten Sendung des Handys: „alt"');
  welt.jetzt = um('2026-10-28T19:00:05+01:00');
  const tab2 = post(p1, N.Tab2).a;
  check(tab2.ok && tab2.code === 'angekommen' && !abweichung(kal, N.Tab2, '2026-10-28'), 'auf dem Tablet weiter trainiert (Workout 10): jetzt gilt das Tablet');
  welt.jetzt = um('2026-10-29T08:00:05+01:00');
  const h = post(p1, N.HandyAlt).a;
  check(!h.ok && h.code === 'aelter' && h.seq === 6, 'und das Handy, das seitdem nur nachgerückt ist, ist jetzt das ältere');
  check(probe(p1).seq === 6, '„Verbinden" zeigt, was gilt (seq 6 vom Tablet)');
}

/* ------------------------------------------------------------------ *
 * Horizont abgelaufen
 * ------------------------------------------------------------------ */

{
  const letzter = Object.keys(N.Tab2.tage).sort().pop();
  check(letzter === '2026-12-08', `die Vorschau vom 28.10. reicht bis ${letzter}`);
  feuern(p1, '2026-12-08T12:00:00+01:00');
  check(!abweichung(kal, N.Tab2, '2026-12-08'), 'am letzten Tag der Vorschau: noch angeglichen');
  const bild = bildEigene(kal);
  const r = feuern(p1, '2026-12-09T00:30:00+01:00');
  const h = hinweise(kal);
  check(r.tag === null && /aufgebraucht/.test(r.hinweis) && bildEigene(kal) === bild,
    'einen Tag danach: aufgebraucht – kein eigener Termin verschoben');
  check(h.length === 1 && tagB(h[0].beginn) === '2026-12-09' && uhrB(h[0].beginn) === '17:30' && gleich(h[0].popup, [30]) && /App öffnen/.test(h[0].titel),
    `stattdessen genau ein Hinweis heute um 17:30 mit Erinnerung: „${h[0] && h[0].titel}"`);
  check(/aufgebraucht/.test(kal.beschreibung) && /Zuletzt abgeglichen/.test(kal.beschreibung), 'und die Beschreibung des Kalenders sagt es auch');
  const r2 = feuern(p1, '2026-12-09T05:30:00+01:00');
  check(r2.geaendert === 0 && hinweise(kal).length === 1 && bildEigene(kal) === bild, 'Stunden später: derselbe Hinweis, 0 Änderungen');
  feuern(p1, '2026-12-10T00:30:00+01:00');
  const h2 = hinweise(kal);
  check(h2.length === 1 && h2[0].id === h[0].id && tagB(h2[0].beginn) === '2026-12-10' && bildEigene(kal) === bild, 'am nächsten Tag: derselbe Hinweis, mitgewandert auf heute');
  welt.jetzt = um('2026-12-10T18:00:05+01:00');
  const a = post(p1, N.Tab3).a;
  check(a.ok && a.code === 'angekommen' && !hinweise(kal).length && !abweichung(kal, N.Tab3, '2026-12-10'), 'eine neue Vorschau: Hinweis weg, wieder angeglichen');
}

/* ------------------------------------------------------------------ *
 * Abschalten und wieder an
 * ------------------------------------------------------------------ */

{
  welt.jetzt = um('2026-12-10T20:00:05+01:00');
  const vorher = eigene(kal).filter((t) => tagB(t.beginn) < '2026-12-10').length;
  const a = post(p1, { v: 1, token: TOKEN, geraet: 'handy-tobi', seq: 4, gesendet: um('2026-12-10T20:00:00+01:00'), aus: true }).a;
  const ab = eigene(kal).filter((t) => tagB(t.beginn) >= '2026-12-10');
  check(a.ok && a.code === 'aus' && a.geaendert > 0 && !ab.length && eigene(kal).filter((t) => tagB(t.beginn) < '2026-12-10').length === vorher,
    `„Abschalten" (vom Handy): ${a.geaendert} eigene Termine ab heute gelöscht, die ${vorher} davor bleiben`);
  check(![...p1.props.keys()].some((x) => x.startsWith('workout.teil.')) && JSON.parse(p1.props.get('workout.meta')).aus === true && /abgeschaltet/.test(kal.beschreibung),
    'die Vorschau ist aus dem Speicher weg, die Beschreibung sagt „abgeschaltet"');
  const r = feuern(p1, '2026-12-11T00:30:00+01:00');
  check(r.geaendert === 0 && /abgeschaltet/.test(r.hinweis) && /abgeschaltet/.test(probe(p1).hinweis), 'danach stündlich: nichts, ohne Fehler; „Verbinden" sagt es');
  welt.jetzt = um('2026-12-11T09:00:05+01:00');
  const b = post(p1, N.Handy5).a;
  check(b.ok && b.code === 'angekommen' && !abweichung(kal, N.Handy5, '2026-12-11'), 'die nächste Vorschau schaltet wieder an');
}
check(fremdBild(welt) === fremdVorher, 'nach elf Wochen Abgleich: kein fremder Termin angefasst – in keinem Kalender');
check(p1.ausloeser.length === 1 && welt.heisst('Workout').length === 1 && !p1.belegt, 'weiter genau ein Auslöser, ein Kalender „Workout", die Sperre frei');

/* ------------------------------------------------------------------ *
 * 6. Leere Einheit, Zusatztag, Rundenende
 * ------------------------------------------------------------------ */

const neu = (jetzt, n, wann) => {
  const w = new Welt(jetzt);
  const p = mitWelt(w);
  p.g.einrichten();
  w.jetzt = um(wann);
  const a = post(p, n).a;
  return { w, p, k: workout(w), a };
};
{
  const { p, k, a } = neu('2026-10-08T10:00:00+02:00', N.F, '2026-10-08T12:00:05+02:00');
  check(a.ok && !abweichung(k, N.F, '2026-10-08'), 'F (Turnier am 12.10. schont alles): angelegt');
  ['2026-10-09', '2026-10-10'].forEach((t) => feuern(p, `${t}T00:30:00+02:00`));
  const w9 = eigene(k).find((t) => t.tags.workout === 'cut-1-9');
  check(w9 && tagB(w9.beginn) === '2026-10-10', 'F, Sa 10.10.: Workout 9 verpasst und nachgerückt');
  const ohneW9 = ['2026-10-11', '2026-10-12', '2026-10-13'].filter((t) => {
    feuern(p, `${t}T00:30:00+02:00`);
    return !eigene(k).some((x) => x.tags.workout === 'cut-1-9') && !abweichung(k, N.F, t);
  });
  check(ohneW9.length === 3 && w9.weg,
    'F, So 11. bis Di 13.10.: Workout 9 ist leer (das Turnier am 12.10. schont alles) – sein verpasster Termin vom Sa kommt weg, kein neuer');
  feuern(p, '2026-10-14T00:30:00+02:00');
  check(!abweichung(k, N.F, '2026-10-14') && kurz(k, '2026-10-14', 2) === 'cut-1-9@10-14 cut-1-10@10-16', `F, Mi 14.10.: Workout 9 ist wieder ein Termin (${kurz(k, '2026-10-14', 2)})`);
}
{
  const { p, k } = neu('2026-10-08T10:00:00+02:00', N.R, '2026-10-08T12:00:05+02:00');
  const z1 = eigene(k).find((t) => t.tags.workout === 'cut-1-z1');
  check(z1 && tagB(z1.beginn) === '2026-10-08' && /^Zusatztag Woche 1/.test(z1.titel), 'R, Ruhetag: der Zusatztag allein, heute');
  feuern(p, '2026-10-09T00:30:00+02:00');
  feuern(p, '2026-10-10T00:30:00+02:00');
  const z1b = eigene(k).find((t) => t.tags.workout === 'cut-1-z1');
  check(z1b && z1b.id === z1.id && tagB(z1b.beginn) === '2026-10-10', 'R, Sa 10.10.: unberührt wandert er mit (derselbe Termin)');
  feuern(p, '2026-10-11T00:30:00+02:00');
  const w5 = eigene(k).find((t) => t.tags.workout === 'cut-1-5');
  const ue = (titel) => Number(/· (\d+) Übungen/.exec(titel)[1]);
  const w5vorher = N.R.texte[N.R.tage['2026-10-08'].find((e) => e[0] === 'cut-1-5')[3]][0];
  check(!eigene(k).some((t) => t.tags.workout === 'cut-1-z1') && !abweichung(k, N.R, '2026-10-11') && ue(w5.titel) > ue(w5vorher),
    `R, So 11.10.: der Zusatztag steckt in Workout 5 – sein Termin vom Sa kommt weg (${w5vorher} → ${w5.titel})`);
}
{
  const { p, k, a } = neu('2026-10-23T10:00:00+02:00', N.E2, '2026-10-23T19:00:05+02:00');
  const w84 = eigene(k).find((t) => t.tags.workout === 'cut-1-84');
  check(a.ok && w84 && tagB(w84.beginn) === '2026-10-23' && !w84.titel.startsWith('✓'), 'E2, Fr 23.10.: Workout 84 angefangen, offen');
  feuern(p, '2026-10-24T00:30:00+02:00');
  const w84b = eigene(k).find((t) => t.tags.workout === 'cut-1-84');
  check(w84b && w84b.id === w84.id && tagB(w84b.beginn) === '2026-10-23' && eigene(k).some((t) => t.tags.workout === 'cut-2-1') && !abweichung(k, N.E2, '2026-10-24'),
    'E2, Sa 24.10.: die Runde rollt weiter (cut-2-…), der Termin von Workout 84 bleibt als Verlauf stehen');
}

/* ------------------------------------------------------------------ *
 * Google bremst, die Zeit ist um
 * ------------------------------------------------------------------ */

{
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  w.drossel = 20;
  const r = post(p, N.A);
  check(r.json && r.a.ok && r.a.code === 'angekommen' && /bremst/.test(r.a.hinweis) && r.a.geaendert < N.A.tage['2026-10-08'].length,
    `Google bremst nach 20 Schreibzugriffen: trotzdem JSON, angekommen, ${r.a.geaendert} Termine, „${r.a.hinweis}"`);
  const halb = k.termine.filter((t) => !t.weg && !t.tags.workoutSkript);
  check(halb.length === 1 && p.props.has('workout.offen'), 'dabei blieb ein Termin halb markiert – seine id hat sich das Skript gemerkt');
  w.drossel = null;
  let fehler = null;
  try { feuern(p, '2026-10-08T13:07:00+02:00'); } catch (e) { fehler = e; }
  check(!fehler && !abweichung(k, N.A, '2026-10-08') && !k.termine.some((t) => !t.weg && !t.tags.workoutSkript) && !p.props.has('workout.offen'),
    'die nächste Stunde holt den Rest nach – der halbe Termin ist markiert, nicht doppelt angelegt');
}
{
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.proSchreiben = 6000; // jeder Schreibzugriff dauert sechs Sekunden
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  const a = post(p, N.A).a;
  const laeufe = [a.geaendert];
  let fehler = null;
  for (let h = 13; h < 20 && abweichung(k, N.A, '2026-10-08'); h++) {
    try { laeufe.push(feuern(p, `2026-10-08T${h}:00:00+02:00`).geaendert); } catch (e) { fehler = e; break; }
  }
  // Fassung 2: doPost gleicht nur 25 s an (die App wartet), sagt, was offen
  // ist (offen, folge – nicht im Hinweis, den die App sonst veraltet zeigte),
  // und legt den einmaligen Auslöser „weiter" an; den Rest machen die Läufe.
  check(a.ok && a.offen > 0 && a.folge === true && !/offen/.test(a.hinweis || '')
    && !fehler && !abweichung(k, N.A, '2026-10-08') && laeufe.length > 2,
  `langsames Google (6 s je Schreibzugriff, 25 s für doPost, 4,5 Minuten je Lauf): in ${laeufe.length} Läufen fertig (${laeufe.join(' + ')}), `
    + `ohne Fehler und ohne Doppel – die Antwort sagt noch ${a.offen} offen, Rest in Minuten (folge)`);
}

/* ------------------------------------------------------------------ *
 * Ein zweites Projekt
 * ------------------------------------------------------------------ */

{
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const alt = mitWelt(w);
  alt.g.einrichten();
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  post(alt, N.A);
  const k = workout(w);
  const anzahl = eigene(k).length;
  w.jetzt = um('2026-10-08T13:00:00+02:00');
  const zweit = mitWelt(w);
  const text2 = zweit.g.einrichten();
  check(w.heisst('Workout').length === 1 && /übernommen – kein zweiter/.test(text2) && eigene(k).length === anzahl,
    'ein zweites Projekt eingerichtet: übernimmt den Kalender „Workout", statt einen zweiten anzulegen');
  const s = w.schreiben;
  w.jetzt = um('2026-10-08T14:00:00+02:00');
  const r = alt.g.stuendlich();
  check(w.schreiben === s && !alt.ausloeser.length && /anderes Skript-Projekt/.test(r.hinweis),
    'das alte Projekt fasst ihn danach nicht mehr an und schaltet seinen Auslöser ab (kein Hin und Her)');
  w.jetzt = um('2026-10-08T14:10:00+02:00');
  const a = post(zweit, { ...N.A, seq: 2 }).a;
  check(a.ok && !abweichung(k, N.A, '2026-10-08') && eigene(k).length === anzahl && eigene(k).every((t) => t.tags.workoutSkript === zweit.props.get('workout.projekt')),
    'das neue Projekt gleicht dieselben Termine an – keiner doppelt, alle jetzt mit seiner Kennung');
  const s2 = w.terminSchreiben;
  const b = post(alt, { ...N.A, seq: 3 }).a;
  check(b.ok && /anderes Skript-Projekt/.test(b.hinweis) && w.terminSchreiben === s2 && !alt.ausloeser.length,
    'schickt die App noch an die alte URL: angekommen, aber mit dem Hinweis – und der Kalender bleibt beim neuen');
  check(/gehört zum alten/.test(probe(alt).hinweis) && /^Verbunden/.test(probe(zweit).hinweis), '„Verbinden" mit der alten URL sagt es auch, mit der neuen nicht');
}

/* ------------------------------------------------------------------ *
 * Kalender gelöscht, ohne einrichten, ohne Kennwort
 * ------------------------------------------------------------------ */

{
  const { w, p, k } = neu('2026-10-08T10:00:00+02:00', N.A, '2026-10-08T12:00:05+02:00');
  k.weg = true; // Tobi löscht „Workout" in Google Kalender
  let fehler = null;
  try { feuern(p, '2026-10-08T13:00:00+02:00'); } catch (e) { fehler = e; }
  check(fehler && /einrichten/.test(fehler.message) && !w.heisst('Workout').length,
    `Kalender gelöscht: der Auslöser wirft (Google schickt die Fehlermail), legt ihn nicht ungefragt neu an – „${fehler && fehler.message}"`);
  const a = post(p, { ...N.A, seq: 2 }).a;
  check(a.ok && a.geaendert === null && /einrichten/.test(a.hinweis) && /einrichten/.test(probe(p).hinweis), 'die App bekommt es beim Senden und beim „Verbinden" gesagt');
  const t = p.g.einrichten();
  check(/nicht mehr da/.test(t) && w.heisst('Workout').length === 1 && !abweichung(workout(w), N.A, '2026-10-08'), 'einrichten legt ihn neu an und gleicht gleich ab');
}
{
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  const a = post(p, N.A).a;
  check(a.ok && a.code === 'angekommen' && w.heisst('Workout').length === 1 && workout(w).zone === BERLIN && p.ausloeser.length === 1 && p.ausloeser[0].fn === 'stuendlich'
    && /Auslöser fehlte/.test(a.hinweis) && !abweichung(workout(w), N.A, '2026-10-08'),
  'nur bereitgestellt, nie „einrichten" ausgeführt: die erste Sendung legt Kalender und Auslöser selbst an');
}
{
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w, VORLAGE);
  const a = post(p, N.A).a;
  check(!a.ok && a.code === 'token' && /kein Kennwort/.test(a.hinweis) && probe(p).code === 'token' && JSON.parse(p.g.doGet().getContent()).kennwort === false,
    'die Vorlage unersetzt eingefügt: nimmt nichts an und sagt warum');
  let fehler = null;
  try { p.g.einrichten(); } catch (e) { fehler = e; }
  check(fehler && /Kennwort/.test(fehler.message) && w.heisst('Workout').length === 1 && p.ausloeser.length === 1,
    'einrichten richtet trotzdem ein und endet mit einem roten Fehler „Kennwort fehlt"');
}

/* ------------------------------------------------------------------ *
 * 7. Speicher
 * ------------------------------------------------------------------ */

{
  const { w, p, a } = neu('2026-10-08T10:00:00+02:00', N.Gross, '2026-10-08T12:00:05+02:00');
  const teileKeys = () => [...p.props.keys()].filter((x) => x.startsWith('workout.teil.'));
  const meta = JSON.parse(p.props.get('workout.meta'));
  const gelesen = JSON.parse(p.lauf('JSON.stringify(vorschauLesen_(PropertiesService.getScriptProperties(), metaLesen_(PropertiesService.getScriptProperties())))'));
  const gesamt = [...p.props].reduce((s, [x, y]) => s + bytes(x) + bytes(y), 0);
  check(a.ok && meta.teile >= 7 && teileKeys().length === meta.teile && p.maxWert <= 9000 && gleich(gelesen, ohneToken(N.Gross)),
    `fast 64 KiB mit Umlauten und 💪: ${meta.teile} Stücke, größtes ${p.maxWert} Byte, zusammen ${(gesamt / 1024).toFixed(1)} KiB – gelesen wie geschickt`);
  w.jetzt = um('2026-10-08T12:30:00+02:00');
  post(p, { ...N.A, seq: 4 });
  const meta2 = JSON.parse(p.props.get('workout.meta'));
  check(teileKeys().length === meta2.teile && teileKeys().every((x) => x.startsWith(`workout.teil.${meta2.gen}.`)), 'die nächste Sendung: die alten Stücke sind weg');
}
{
  // Ein Speicher, wie ihn Fassung 1 schreibt – wörtlich hier, damit jede
  // spätere Fassung ihn lesen muss: Die Web-App läuft auf der bereitgestellten
  // Fassung, der Auslöser auf der zuletzt gespeicherten.
  const w = new Welt('2026-10-08T12:30:00+02:00');
  const k = new Kal(w, 'Workout', { zone: BERLIN });
  k.beschreibung = 'Gepflegt vom Skript „Workout-Kalender" (Fassung 1).\nSkript-Kennung: wk-fixture1234';
  const p = mitWelt(w);
  const felder = ['v', 'geraet', 'seq', 'gesendet', 'app', 'minuten', 'erinnerung', 'ab', 'fenster', 'stand', 'texte', 'tage'];
  const text1 = JSON.stringify(Object.fromEntries(felder.map((f) => [f, N.A[f]])));
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
  const mitte = Math.floor(text1.length / 2);
  const setze = () => {
    p.props.clear();
    p.props.set('workout.kalender', k.id);
    p.props.set('workout.projekt', 'wk-fixture1234');
    p.props.set('workout.meta', JSON.stringify({
      format: 1, gen: 'g1', teile: 2, zeichen: text1.length, pruef: fnv(text1), geraet: 'handy-tobi', seq: 1, gesendet: N.A.gesendet,
      stand: N.A.stand, app: 'v245', ab: '2026-10-08', bis: '2026-11-18', empfangen: N.A.gesendet + 5000,
    }));
    p.props.set('workout.teil.g1.0', text1.slice(0, mitte));
    p.props.set('workout.teil.g1.1', text1.slice(mitte));
  };
  setze();
  p.ausloeser.push(ausloeser('stuendlich', 'stunden', 1));
  const r = feuern(p, '2026-10-08T12:30:00+02:00');
  check(r.tag === '2026-10-08' && !abweichung(k, N.A, '2026-10-08'), 'ein Speicher im Format 1 (wörtlich): gelesen und angeglichen');
  const bild = bildEigene(k);
  p.props.delete('workout.teil.g1.1');
  const t0 = w.terminSchreiben;
  let fehler = null;
  try { feuern(p, '2026-10-09T00:30:00+02:00'); } catch (e) { fehler = e; }
  check(fehler && /unvollständig/.test(fehler.message) && w.terminSchreiben === t0 && bildEigene(k) === bild,
    'ein Stück fehlt: der Auslöser wirft, der Kalender bleibt, wie er ist');
  setze();
  p.props.set('workout.meta', JSON.stringify({ ...JSON.parse(p.props.get('workout.meta')), format: 2 }));
  fehler = null;
  try { feuern(p, '2026-10-09T00:30:00+02:00'); } catch (e) { fehler = e; }
  check(fehler && /Speicherformat/.test(fehler.message) && w.terminSchreiben === t0, 'ein unbekanntes Format: ebenso – nichts angefasst');
  w.jetzt = um('2026-10-09T08:00:00+02:00');
  const a = post(p, { ...N.A, seq: 2 }).a;
  check(a.ok && a.code === 'angekommen' && !abweichung(k, N.A, '2026-10-09'), 'die nächste gültige Sendung heilt es');
}

/* ------------------------------------------------------------------ *
 * Die Sperre
 * ------------------------------------------------------------------ */

{
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  post(p, N.A);
  p.belegt = true; // ein anderer Lauf hält die Sperre
  const s = w.schreiben;
  const a = post(p, { ...N.A, seq: 2 }).a;
  let r = 'x';
  let fehlerS = null;
  try { r = feuern(p, '2026-10-08T13:00:00+02:00'); } catch (e) { fehlerS = e; }
  let fehlerE = null;
  try { p.g.einrichten(); } catch (e) { fehlerE = e; }
  check(!a.ok && a.code === 'fehler' && /beschäftigt/.test(a.hinweis) && r === null && !fehlerS && fehlerE && w.schreiben === s,
    'die Sperre ist belegt: doPost antwortet „beschäftigt", stündlich wartet still auf die nächste Stunde, einrichten bittet um eine Minute');
}

/* ------------------------------------------------------------------ *
 * 8. Was die Prüfung des Entwurfs fand
 * ------------------------------------------------------------------ */

const tageBis = (von, bis) => { const r = []; for (let t = von; t <= bis; t = addDays(t, 1)) r.push(t); return r; };
{
  // Eine gemerkte id (workout.offen), an der Google dauerhaft scheitert –
  // nicht, weil es bremst. Vorher hielt sie jeden Abgleich für immer an.
  const { p, k } = neu('2026-10-08T10:00:00+02:00', N.A, '2026-10-08T12:00:05+02:00');
  p.props.set('workout.offen', JSON.stringify({ 'kaputt@google.com': 'cut-1-99' }));
  const orig = Kal.prototype.getEventById;
  let wirft = 'Aktion nicht zulässig';
  Kal.prototype.getEventById = function getEventById(id) {
    if (id === 'kaputt@google.com') throw new Error(wirft);
    return orig.call(this, id);
  };
  try {
    wirft = DROSSEL;
    const r1 = feuern(p, '2026-10-09T00:30:00+02:00');
    check(r1.spaeter && p.props.has('workout.offen'), 'eine gemerkte id, an der Google bremst: behalten, die nächste Stunde versucht es wieder');
    wirft = 'Aktion nicht zulässig';
    let fehler = null;
    try { feuern(p, '2026-10-10T00:30:00+02:00'); } catch (e) { fehler = e; }
    check(!fehler && !p.props.has('workout.offen') && !abweichung(k, N.A, '2026-10-10'),
      `eine gemerkte id, an der Google sonst scheitert: aufgegeben, der Kalender verschiebt weiter${fehler ? ` – „${fehler.message}"` : ''}`);
  } finally {
    Kal.prototype.getEventById = orig;
  }
}
{
  // Mehr als zwölf Wochen ohne Sendung: Die Vorschau vom 08.10. reicht bis
  // 18.11., danach verschiebt das Skript nichts mehr. Kommt die nächste erst
  // im Februar, liegen die offenen Termine vom November weit vor dem Fenster
  // – sie müssen trotzdem wiedergefunden werden, sonst stehen sie doppelt da.
  for (const [name, wann] of [['Spaet30', '2026-12-18T12:00:05+01:00'], ['Spaet89', '2027-02-15T12:00:05+01:00']]) {
    const { w, p, k } = neu('2026-10-08T10:00:00+02:00', N.A, '2026-10-08T12:00:05+02:00');
    tageBis('2026-10-09', '2026-11-25').forEach((t) => feuern(p, `${t}T00:30:00+01:00`));
    w.jetzt = um(wann);
    const a = post(p, N[name]).a;
    const tag = wann.slice(0, 10);
    const ab = abweichung(k, N[name], tag);
    const geister = eigene(k).filter((t) => tagB(t.beginn) < addDays(tag, -N[name].fenster[0]) && !t.titel.startsWith('✓'));
    check(a.ok && !ab && !geister.length && !hinweise(k).length,
      `${name}: die nächste Sendung ${name.slice(5)} Tage nach dem Ende der Vorschau – nichts doppelt, kein offener Termin von früher und kein Hinweis „aufgebraucht" bleibt stehen${ab ? ` – ${ab}` : ''}${geister.length ? ` – ${geister.length} offen davor` : ''}${hinweise(k).length ? ` – Hinweis am ${tagB(hinweise(k)[0].beginn)}` : ''}`);
  }
}
{
  // doGet ist öffentlich („Zugriff: Jeder"): ohne Kennwort kein Zugriff auf den Speicher.
  const { p } = neu('2026-10-08T10:00:00+02:00', N.A, '2026-10-08T12:00:05+02:00');
  const store = p.g.PropertiesService.getScriptProperties();
  let zugriffe = 0;
  const echt = {};
  ['getProperty', 'setProperty', 'getProperties', 'setProperties', 'deleteProperty', 'getKeys'].forEach((f) => {
    echt[f] = store[f];
    store[f] = (...x) => { zugriffe += 1; return echt[f](...x); };
  });
  const st = JSON.parse(p.g.doGet({ parameter: {} }).getContent());
  Object.assign(store, echt);
  check(zugriffe === 0 && st.ok && st.code === 'status' && st.kennwort === true && st.version === FASSUNG,
    `doGet: Lebenszeichen ohne einen Zugriff auf die Skript-Eigenschaften (${zugriffe}) – wer nur die URL hat, leert damit kein Kontingent`);
}
{
  // Das Tageskontingent ist aufgebraucht: kein kurzes Bremsen, das die nächste
  // Stunde von selbst nachholt – der Auslöser wirft, und Google schickt die Mail.
  const { w, p } = neu('2026-10-08T10:00:00+02:00', N.A, '2026-10-08T12:00:05+02:00');
  w.drosselText = 'Service invoked too many times for one day: calendar.';
  w.drossel = 0;
  let fehler = null;
  try { feuern(p, '2026-10-09T00:30:00+02:00'); } catch (e) { fehler = e; }
  check(fehler && /Tageskontingent/.test(fehler.message),
    `das Tageskontingent ist aufgebraucht: der Auslöser wirft (Fehlermail von Google) – „${fehler && fehler.message}"`);
  w.drosselText = DROSSEL;
  let kurz2 = null;
  try { kurz2 = feuern(p, '2026-10-09T01:30:00+02:00'); } catch (e) { kurz2 = e; }
  check(kurz2 && kurz2.spaeter && !(kurz2 instanceof Error), 'nur kurz gebremst („in a short time"): kein Fehler, die nächste Stunde macht weiter');
  w.drossel = null;
}
{
  // Meldet Google die Voreinstellung des Kalenders nicht als Popup (eigener
  // Zustand useDefault), muss das Skript sie trotzdem ersetzen – an erledigten
  // Terminen, bei „keine Erinnerung" und am Hinweis-Termin.
  for (const [was, n] of [['30 Minuten', N.A], ['keine Erinnerung', { ...N.A, erinnerung: 0 }]]) {
    const w = new Welt('2026-10-08T10:00:00+02:00');
    w.voreinstellungVerdeckt = true;
    const p = mitWelt(w);
    p.g.einrichten();
    w.jetzt = um('2026-10-08T12:00:05+02:00');
    post(p, n);
    const k = workout(w);
    const mit = eigene(k).filter((t) => t.voreinstellung);
    const ab = abweichung(k, n, '2026-10-08');
    check(!mit.length && !ab, `verdeckte Voreinstellung, ${was}: kein eigener Termin behält sie (${mit.length} von ${eigene(k).length})${ab ? ` – ${ab}` : ''}`);
    if (n === N.A) {
      feuern(p, '2026-11-19T00:30:00+01:00');
      const h = hinweise(k);
      check(h.length === 1 && !h[0].voreinstellung && gleich(h[0].popup, [30]), 'und der Hinweis-Termin „aufgebraucht": genau seine 30 Minuten');
    }
  }
}
{
  // Tobi überspringt „einrichten" – naheliegend, er hat bei der Probe schon
  // eine Funktion dieses Namens ausgeführt. Die erste Vorschau räumt die
  // Probe dann selbst weg, statt „Workout-Probe" still stehen zu lassen.
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const probeK = new Kal(w, 'Workout-Probe', { zone: BERLIN });
  fremd(probeK, 'Probe', '2026-10-26T17:30:00+01:00', 30);
  const urlaubK = new Kal(w, 'Urlaub');
  const p = mitWelt(w);
  p.props.set('kal', probeK.id);
  p.ausloeser.push(ausloeser('stuendlich', 'stunden', 1));
  const pr = probe(p);
  check(pr.ok && /Probe/.test(pr.hinweis) && !/einrichten/.test(pr.hinweis),
    `„Verbinden" ohne einrichten: sagt, dass die erste Vorschau die Probe wegräumt – ohne um „einrichten" zu bitten („${pr.hinweis}")`);
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  const a = post(p, N.A).a;
  check(a.ok && !w.heisst('Workout-Probe').length && !p.props.has('kal') && w.heisst('Urlaub').length === 1 && !urlaubK.weg
    && p.ausloeser.length === 1 && w.heisst('Workout').length === 1 && !abweichung(workout(w), N.A, '2026-10-08'),
  'ohne einrichten: die erste Vorschau räumt die Probe weg („Workout-Probe" und „kal"), legt „Workout" an und gleicht an – „Urlaub" bleibt');
  check(/Probe/.test(a.hinweis || ''), `und sagt es in der Antwort („${a.hinweis}")`);
}

/* ------------------------------------------------------------------ *
 * 9. Fassung 2 – ein Jahr
 * ------------------------------------------------------------------ */

/** Eine ISO-Zeit `min` Minuten nach der Uhr der Welt. */
const spaeter = (w, min) => new Date(w.jetzt + min * 60000).toISOString();
/** Der einmalige Auslöser „weiter", bis keiner mehr wartet – nach jedem Lauf die Nähe geprüft. */
const auffuellen = (p, n, tag, { max = 20 } = {}) => {
  const laeufe = [];
  let nahFalsch = '';
  while (wartend(p).length && laeufe.length < max) {
    const r = weiterFeuern(p, spaeter(p.welt, 4));
    laeufe.push(r ? r.geaendert : null);
    const ab = abweichung(workout(p.welt), n, tag, { nah: true });
    if (ab && !nahFalsch) nahFalsch = `nach Lauf ${laeufe.length}: ${ab}`;
  }
  return { laeufe, nahFalsch };
};
const listeVon = (n, tag) => [...n.tage[tag], ...V.fernListe(n, tag)];

{
  // 9a. Die Regeln der Fassung 2 = Kern.
  const p = mitWelt(new Welt('2026-10-08T10:00:00+02:00'));
  const g = p.g;
  check(FASSUNG === 2 && p.lauf('VORSCHAU_V') === V.VORSCHAU_V && p.lauf('VORSCHAU_MAX_BYTES_2') === V.VORSCHAU_MAX_BYTES_2
    && p.lauf('FERNE_MAX') === V.FERNE_MAX, 'Fassung 2: Vertrag, Grenze 192 KiB und Reichweite wie im Kern');
  const n = N2.A;
  const mut = (f) => { const k = JSON.parse(JSON.stringify(n)); f(k); return k; };
  const faelle = [
    ...Object.values(N2), { ...N.A, v: 2 }, mut((k) => { delete k.ferne; }), mut((k) => { k.ferne.bis = 401; }), mut((k) => { k.ferne.bis = 27; }),
    mut((k) => { k.ferne.listen = []; }), mut((k) => { k.ferne.tage[2] = [0]; }), mut((k) => { k.ferne.tage[2] = [0, 1, []]; }),
    mut((k) => { k.ferne.tage[2] = [0, 1, ['cut-1-30'], []]; }), mut((k) => { k.ferne.tage[2] = [0, 1, ['Workout 30'], []]; }),
    mut((k) => { k.ferne.listen[0][0][1] = -1; }), mut((k) => { k.ferne.listen[0][0][3] = 'constructor'; }), mut((k) => { k.ferne.tage.pop(); }),
    mut((k) => { k.ferne.tage[5][1] = 1001; }), mut((k) => { k.v = 3; }), mut((k) => { for (let i = 0; i < 90; i++) k.texte[`g${i}`] = ['x', 'ü'.repeat(1100)]; }),
    mut((k) => { for (let i = 0; i < 40; i++) k.texte[`g${i}`] = ['x', 'ü'.repeat(1000)]; }),
    { v: 2, token: TOKEN, geraet: 'handy-tobi', seq: 1, gesendet: 1, probe: true },
  ];
  const anders = faelle.filter((x) => V.nutzlastPruefen(x) !== g.nutzlastPruefen_(x));
  check(!anders.length, `nutzlastPruefen_() = Kern auch für Fassung 2, in ${faelle.length} Fällen (${[...new Set(faelle.map((x) => V.nutzlastPruefen(x)))].map(String).join(', ')})`);
  const tage = [...Object.values(N2), N.A].flatMap((x) => Object.keys(x.tage).map((t) => [x, t]));
  check(tage.every(([x, t]) => JSON.stringify(V.fernListe(x, t)) === JSON.stringify(g.fernListe_(x, t))),
    `fernListe_() = Kern an ${tage.length} Tagen (mit Versatz, Flicken, gekürzt, Fassung 1 ohne Ferne)`);
  const stehen = [
    [{ kennung: 'cut-1-84', datum: '2026-10-29' }, N2.Rund2.tage['2026-10-29'], '2026-10-29'],
    [{ kennung: 'cut-2-5', datum: '2026-10-28' }, N.A.tage['2026-10-08'], '2026-10-29'],
    [{ kennung: 'cut-2-5', datum: '2026-10-29' }, listeVon(N2.A, '2026-10-08'), '2026-10-29'],
    [{ kennung: 'cut-3-1', datum: '2026-10-01' }, listeVon(N2.A, '2026-10-08'), '2026-10-08'],
  ];
  check(stehen.every(([t, l, h]) => V.bleibtStehen(t, l, h) === g.bleibtStehen_(t, l, h)),
    'bleibtStehen_() = Kern auch am Tag des Rundenwechsels und für eine Schätzung, die nicht eintraf');
}

{
  // 9b. Tobis Weg: Fassung 1 hat angelegt; er ersetzt im selben Projekt den
  // Code – ohne „einrichten" –, und die Fassung 2 übernimmt jeden Termin. Hier
  // hat „einrichten" den Auslöser im Editor angelegt, und der nimmt den
  // gespeicherten Code. Legte ihn doPost an, hängt er an der bereitgestellten
  // Version (Abschnitt 12) – darum gehört „einrichten" seit v247 zum Tausch.
  const w = new Welt('2026-10-26T10:00:00+01:00');
  const p = mitWelt(w, CODE1);
  p.fassung1 = true;
  p.g.einrichten();
  const k = workout(w);
  w.proSchreiben = 500; // ≈ Tobis drei Sekunden je angelegtem Termin (sechs Schreibzugriffe)
  w.jetzt = um('2026-10-26T19:00:05+01:00');
  const a1 = post(p, N.T).a;
  for (let h = 0; h < 3 && abweichung(k, N.T, '2026-10-26'); h++) feuern(p, spaeter(w, 60));
  feuern(p, '2026-10-27T00:30:00+01:00');
  check(a1.version === 1 && /Fassung 1/.test(k.beschreibung) && !abweichung(k, N.T, '2026-10-27'),
    `Fassung 1 läuft wie bei Tobi: ${eigene(k).length} Termine, die Liste vom 27.10.`);
  const vorher = new Map(eigene(k).map((t) => [t.tags.workout, t.id]));
  const angelegt = w.angelegt;
  const auslVorher = p.ausloeser.map((x) => x.getUniqueId()).join();
  const kalVorher = p.props.get('workout.kalender');
  p.ersetzen(CODE);
  p.fassung1 = false;
  check(p.ausloeser.map((x) => x.getUniqueId()).join() === auslVorher && p.ausloeser.length === 1 && p.ausloeser[0].fn === 'stuendlich'
    && p.props.get('workout.kalender') === kalVorher && JSON.parse(p.props.get('workout.meta')).format === 1,
  'Code ersetzt, ohne „einrichten": derselbe stündliche Auslöser, derselbe Kalender, der Speicher von Fassung 1');
  const r = feuern(p, '2026-10-27T01:30:00+01:00');
  check(r.tag === '2026-10-27' && r.geaendert === 0 && !abweichung(k, N.T, '2026-10-27') && /Fassung 2/.test(k.beschreibung),
    'die nächste Stunde läuft schon mit dem neuen Code: liest, was Fassung 1 gespeichert hat – 0 Änderungen');
  check(probe(p).version === 2, '„Verbinden"/Nachfragen der App: Fassung 2 – ab jetzt schickt die App das Jahr');
  w.jetzt = um('2026-10-27T17:00:05+01:00');
  const t0 = w.jetzt;
  const a2 = post(p, N2.T27).a;
  const dauer = (w.jetzt - t0) / 1000;
  const nachPost = new Map(eigene(k).map((t) => [t.tags.workout, t.id]));
  check(a2.ok && a2.code === 'angekommen' && a2.version === 2 && a2.offen > 100 && a2.bis === addDays('2026-10-27', 365) && dauer < 30
    && !abweichung(k, N2.T27, '2026-10-27', { nah: true }),
  `die erste Sendung mit Ferne: angekommen nach ${Math.round(dauer)} s – die Nähe stimmt, ${a2.geaendert} Termine dahinter schon da, noch ${a2.offen} offen`);
  check([...vorher].every(([kn, id]) => nachPost.get(kn) === id) && w.angelegt - angelegt === a2.geaendert,
    `alle ${vorher.size} Termine von Fassung 1 übernommen (dieselben ids) – angelegt wurde nur Neues (${w.angelegt - angelegt})`);
  const f = p.ausloeser.filter((x) => x.art === 'nach');
  check(f.length === 1 && f[0].fn === 'weiter' && f[0].wert === 3 * 60 * 1000 && /noch \d+ Änderungen offen, sie folgen in den nächsten Minuten/.test(k.beschreibung),
    `der Rest folgt in ein paar Minuten: genau ein einmaliger Auslöser „weiter" (3 min); die Beschreibung sagt es – „${k.beschreibung.split('\n')[2]}"`);
  // Was schon steht, sagt die Antwort eigens (stehen): Die App sagt damit
  // „Termine bis …", ohne das ganze Jahr zu versprechen, das erst kommt.
  check(a2.folge === true && a2.stehen && a2.stehen >= addDays('2026-10-27', 28) && a2.stehen < a2.bis && !/offen/.test(a2.hinweis || '')
    && a2.stehen === k.beschreibung.split('\n')[2].replace(/^Termine bis (\d\d)\.(\d\d)\.(\d{4}).*$/, '$3-$2-$1'),
  `die Antwort sagt, bis wann der Kalender schon steht (stehen ${a2.stehen}, bis ${a2.bis}) und dass der Rest in Minuten kommt – wie die Beschreibung`);
  const r1 = weiterFeuern(p, spaeter(w, 4));
  const pr = probe(p);
  check(pr.ok && pr.code === 'probe' && pr.offen === r1.offen && pr.offen < a2.offen && pr.stehen > a2.stehen && pr.bis === a2.bis && pr.folge === true,
    `eine Probe dazwischen sagt, wie weit es ist: noch ${pr.offen} statt ${a2.offen} offen, Termine schon bis ${pr.stehen} – so fragt die App nach`);
  const { laeufe: rest, nahFalsch } = auffuellen(p, N2.T27, '2026-10-27');
  const laeufe = [r1.geaendert, ...rest];
  // Bleibt nach dem letzten „weiter" nur wenig offen (unter zehn, nichts aus
  // den nächsten vier Wochen), macht das die nächste Stunde – und die
  // Beschreibung sagt genau das.
  const restText = k.beschreibung.split('\n')[2];
  const stunde = abweichung(k, N2.T27, '2026-10-27') ? feuern(p, spaeter(w, 40)) : null;
  const ab = abweichung(k, N2.T27, '2026-10-27');
  const soll = listeVon(N2.T27, '2026-10-27').length;
  zeige(`aufgefüllt in ${laeufe.length} Läufen „weiter" (${laeufe.join(' + ')} Änderungen)${stunde ? ` und der nächsten Stunde (${stunde.geaendert})` : ''}, `
    + `${soll} Termine, fertig um ${uhrB(w.jetzt)}`);
  check(!stunde || /noch \d Änderungen? offen, sie folgen mit dem nächsten stündlichen Abgleich/.test(restText),
    `ein kleiner Rest wartet auf die nächste Stunde, und die Beschreibung sagt es („${restText}")`);
  check(!ab && !nahFalsch && laeufe.length >= 2 && !p.ausloeser.some((x) => x.art === 'nach') && eigene(k).length === soll,
    `ein Jahr: nach ${laeufe.length} Läufen steht alles, die Nähe nach jedem Lauf, kein „weiter" mehr übrig${ab ? ` – ${ab}` : ''}${nahFalsch ? ` – ${nahFalsch}` : ''}`);
  check(w.angelegt - angelegt === soll - vorher.size && new Map(eigene(k).map((t) => [t.tags.workout, t.id])).size === soll,
    'nichts doppelt, kein Termin von Fassung 1 neu angelegt');
  check(new RegExp(`Termine bis ${addDays('2026-10-27', 365).split('-').reverse().join('.')}\\.`).test(k.beschreibung)
    && /verschiebt von selbst bis 07\.12\.2026/.test(k.beschreibung) && !/offen/.test(k.beschreibung),
  `die Beschreibung danach: „${k.beschreibung.split('\n').slice(1, 4).join(' / ')}"`);
  const fertigProbe = probe(p);
  check(fertigProbe.offen === 0 && fertigProbe.stehen === addDays('2026-10-27', 365) && fertigProbe.bis === fertigProbe.stehen && fertigProbe.folge === null,
    `danach sagt die Probe: nichts offen, Termine bis ${fertigProbe.stehen}`);
}

{
  // 9c. Von vorn mit Fassung 2: das Nächste zuerst, über mehrere Läufe.
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.proSchreiben = 500;
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  const a = post(p, N2.A).a;
  const da = eigene(k).map((t) => tagB(t.beginn)).sort();
  const zukunft = listeVon(N2.A, '2026-10-08').map((e) => e[1]).filter((d) => d >= '2026-10-08').sort();
  check(a.offen > 150 && da.length === a.geaendert && da.length > 3 && gleich(da, zukunft.slice(0, da.length)),
    `doPost legt in 25 s ${a.geaendert} Termine an – die nächsten zuerst (${da[0]} bis ${da[da.length - 1]}), noch ${a.offen} offen`);
  const r1 = weiterFeuern(p, spaeter(w, 3));
  check(!abweichung(k, N2.A, '2026-10-08', { nah: true }) && r1.offen > 0 && p.ausloeser.filter((x) => x.art === 'nach').length === 1,
    `nach dem ersten Lauf „weiter" (4,5 Minuten, ${r1.geaendert} Änderungen) stimmen die nächsten vier Wochen ganz, bevor die Ferne drankommt`);
  const { laeufe, nahFalsch } = auffuellen(p, N2.A, '2026-10-08');
  check(!abweichung(k, N2.A, '2026-10-08') && !nahFalsch && !p.ausloeser.some((x) => x.art === 'nach'),
    `danach in ${laeufe.length} weiteren Läufen das ganze Jahr (${laeufe.join(' + ')})`);
  const leseVoll = w.lesen;
  const f1 = feuern(p, '2026-10-08T14:07:00+02:00');
  const leseNah = w.lesen - leseVoll;
  // 9d. Ein verpasster Tag schiebt das ganze Jahr: kein Termin neu, je Termin ein Schreibzugriff.
  const vorher = new Map(eigene(k).map((t) => [t.id, { s: t.schreibzugriffe, b: t.beginn }]));
  const angelegt = w.angelegt;
  const l0 = w.lesen;
  const r = feuern(p, '2026-10-09T00:30:00+02:00');
  const leseVollTag = w.lesen - l0;
  const bewegt = eigene(k).filter((t) => vorher.has(t.id) && vorher.get(t.id).b !== t.beginn);
  const mehr = bewegt.map((t) => t.schreibzugriffe - vorher.get(t.id).s);
  check(!abweichung(k, N2.A, '2026-10-09') && w.angelegt === angelegt && bewegt.length > 150 && mehr.every((x) => x === 1) && !r.offen,
    `ein verpasster Tag: ${bewegt.length} Termine um einen Tag verschoben, kein einziger neu angelegt, je Termin genau ein Schreibzugriff – in einem Lauf (${r.geaendert} Änderungen)`);
  zeige(`gelesen: eine ruhige Stunde ${leseNah} Mal (nur die Nähe), die erste Stunde eines neuen Tages ${leseVollTag} Mal (das ganze Jahr)`);
  check(f1.geaendert === 0 && leseNah < leseVollTag / 3, 'eine ruhige Stunde liest nur die Nähe – sonst läse jede Stunde rund 200 Termine, von denen sich nichts bewegt hat');
  // Eine Hand im Kalender: in der Nähe gleicht die nächste Stunde zurück, in der Ferne der nächste Tag.
  const nahT = eigene(k).find((t) => t.tags.workout === 'cut-1-12');
  const fernT = eigene(k).find((t) => t.tags.workout === 'cut-2-40');
  nahT.beginn += 3600000; nahT.ende += 3600000;
  fernT.beginn += 3600000; fernT.ende += 3600000;
  feuern(p, '2026-10-09T01:30:00+02:00');
  const fernNoch = fernT.beginn !== berlin(tagB(fernT.beginn), 1050);
  check(uhrB(nahT.beginn) === '17:30' && fernNoch, 'von Hand verschoben: in der Nähe stellt die nächste Stunde zurück, in der Ferne noch nicht');
  feuern(p, '2026-10-10T00:30:00+02:00');
  check(uhrB(fernT.beginn) === '17:30' && !abweichung(k, N2.A, '2026-10-10'), '… dort die erste Stunde des nächsten Tags');
}

{
  // 9e. v 1 und v 2 an Fassung 2; eine gekürzte Ferne.
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.jetzt = um('2026-10-08T11:00:05+02:00');
  const a1 = post(p, N.A).a;
  check(a1.ok && a1.version === 2 && a1.bis === '2026-11-05' && !abweichung(k, N.A, '2026-10-08') && eigene(k).every((t) => tagB(t.beginn) <= '2026-11-05'),
    'Fassung 2 nimmt v 1 an: die Nähe wie bisher, bis heute + 28 – und sagt, dass sie Fassung 2 ist');
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  const a2 = post(p, N2.A).a;
  check(a2.ok && !a2.offen && !abweichung(k, N2.A, '2026-10-08') && eigene(k).some((t) => tagB(t.beginn) > '2027-09-01'),
    `danach v 2: das ganze Jahr (${eigene(k).length} Termine)`);
  w.jetzt = um('2026-10-08T13:00:05+02:00');
  const bis = addDays('2026-10-08', N2.Kurz.ferne.bis);
  // Fremdes in der Ferne, hinter der gekürzten Grenze: von Hand eingetragen,
  // und eine eingelesene Kalenderdatei mit derselben Einheit, aber ohne die
  // Markierung des Skripts. Das Aufräumen dahinter fasst nur Eigenes an.
  fremd(k, 'Urlaub', '2027-03-01T09:00:00+01:00', 600);
  fremd(k, 'Workout 30 · aus der Datei', '2027-03-02T18:00:00+01:00', 60, { workout: 'cut-2-30' });
  const fremdVorher = fremdBild(w);
  const a3 = post(p, N2.Kurz).a;
  check(a3.ok && a3.bis === bis && !abweichung(k, N2.Kurz, '2026-10-08') && eigene(k).every((t) => tagB(t.beginn) <= bis)
    && new RegExp(`Termine bis ${bis.split('-').reverse().join('.')}\\.`).test(k.beschreibung),
  `eine gekürzte Ferne (bis ${bis}): was dahinter stand, ist weg, und die Beschreibung sagt „Termine bis ${bis.split('-').reverse().join('.')}"`);
  check(fremdBild(w) === fremdVorher, '… fremde Termine dahinter bleiben, wie sie sind – auch eine eingelesene Einheit ohne die Markierung des Skripts');
  w.jetzt = um('2026-10-08T14:00:05+02:00');
  post(p, { ...N2.A, seq: 40, gesendet: um('2026-10-08T14:00:00+02:00') });
  const weit = eigene(k).filter((t) => tagB(t.beginn) > '2026-11-05').length;
  w.jetzt = um('2026-10-08T15:00:05+02:00');
  const a4 = post(p, { ...N.A, seq: 41, gesendet: um('2026-10-08T15:00:00+02:00') }).a;
  check(a4.ok && !abweichung(k, N.A, '2026-10-08') && eigene(k).filter((t) => tagB(t.beginn) > '2026-11-05').length === weit,
    `eine Sendung im alten Vertrag nach dem Jahr (etwa ein Gerät mit älterer App): die Nähe gilt, die ${weit} Termine dahinter bleiben stehen`);
}

{
  // 9f. Termine in der Ferne: Flicken im Skript wie im Kern, Tag für Tag.
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  post(p, N2.Termine);
  const tage = ['2026-10-08', '2026-10-09', '2026-10-10', '2026-10-13', '2026-10-30'];
  const falsch = tage.filter((t, i) => {
    if (i) feuern(p, `${t}T00:30:00+0${t < '2026-10-25' ? 2 : 1}:00`);
    return abweichung(k, N2.Termine, t);
  });
  check(!falsch.length && N2.Termine.ferne.tage.some((s) => s.length === 4) && !eigene(k).some((t) => tagB(t.beginn) === '2027-03-06'),
    `Termine in der Ferne (Flicken): an ${tage.length} Tagen genau die Liste – am Turnier keine Einheit${falsch.length ? ` – anders: ${falsch[0]} ${abweichung(k, N2.Termine, falsch[0])}` : ''}`);
}

{
  // 9g. Der Tag des Rundenwechsels: Workout 84 heute gemacht, die Runde rollt
  // im selben Start weiter. Die Schätzung der Runde 2 wird zur Nähe – dieselben
  // Termine –, und Workout 84 bleibt stehen.
  const w = new Welt('2026-10-29T10:00:00+01:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.jetzt = um('2026-10-29T18:05:05+01:00');
  post(p, N2.Rund1);
  const vorher = new Map(eigene(k).map((t) => [t.tags.workout, t.id]));
  const w84 = eigene(k).find((t) => t.tags.workout === 'cut-1-84');
  const angelegt = w.angelegt;
  w.jetzt = um('2026-10-29T18:55:05+01:00');
  const a = post(p, N2.Rund2).a;
  const r2 = eigene(k).filter((t) => t.tags.workout.startsWith('cut-2-'));
  check(a.ok && w84 && !w84.weg && tagB(w84.beginn) === '2026-10-29' && !abweichung(k, N2.Rund2, '2026-10-29'),
    'Workout 84 heute gemacht, die Runde rollt weiter: sein Termin bleibt stehen (bis Fassung 1 kam er weg, weil er „heute" lag)');
  check(r2.length > 80 && r2.every((t) => vorher.get(t.tags.workout) === t.id) && w.angelegt - angelegt < 30,
    `Runde 2: alle ${r2.length} Termine dieselben wie geschätzt (dieselben ids) – beim echten Rundenwechsel nichts gelöscht und neu angelegt (neu: ${w.angelegt - angelegt}, am Ende des Jahres)`);
}

{
  // 9h. Abschalten mit einem ganzen Jahr – über mehrere Läufe.
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  post(p, N2.A);
  w.proSchreiben = 500;
  w.jetzt = um('2026-10-08T20:00:05+02:00');
  const a = post(p, { v: 1, token: TOKEN, geraet: 'handy-tobi', seq: 50, gesendet: um('2026-10-08T20:00:00+02:00'), aus: true }).a;
  check(a.ok && a.code === 'aus' && a.offen > 100 && /offen/.test(a.hinweis || '') && p.ausloeser.some((x) => x.art === 'nach'),
    `„Abschalten" mit einem Jahr im Kalender: ${a.geaendert} in 25 s gelöscht, ${a.offen} offen – „weiter" macht den Rest`);
  const { laeufe } = auffuellen(p, N2.A, '2026-10-08', { max: 10 });
  check(!eigene(k).some((t) => tagB(t.beginn) >= '2026-10-08') && !p.ausloeser.some((x) => x.art === 'nach'),
    `… nach ${laeufe.length} Läufen ist ab heute kein eigener Termin mehr da`);
}

{
  // 9i. Google bremst („zu oft") mitten im Jahr: kein „weiter" in ein paar
  // Minuten – Google will eine Pause –, die nächste Stunde macht weiter.
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  w.drossel = 300;
  const a = post(p, N2.A).a;
  check(a.ok && /bremst/.test(a.hinweis) && a.offen > 0 && a.folge === false && !p.ausloeser.some((x) => x.art === 'nach'),
    `Google bremst nach 300 Schreibzugriffen: „${a.hinweis}" – ${a.offen} offen, kein Folge-Auslöser (folge false: die nächste Stunde)`);
  w.drossel = null;
  feuern(p, '2026-10-08T13:07:00+02:00');
  check(!abweichung(k, N2.A, '2026-10-08'), 'die nächste Stunde macht den Rest');
}

/* ------------------------------------------------------------------ *
 * 10. Was die Prüfung des Jahres fand
 * ------------------------------------------------------------------ */

const zeileB = (k, i) => k.beschreibung.split('\n')[i] || '';
/** Ein Jahr von Grund auf, langsam wie bei Tobi: doPost legt an, „weiter" wartet. */
const jahrBeginnt = () => {
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.proSchreiben = 500;
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  return { w, p, k, a: post(p, N2.A).a };
};
{
  // 10a. Der eigene, gefeuerte Auslöser „weiter" lässt sich einmal nicht
  // löschen (Google: „server error"). Er bleibt gelistet und feuert nie
  // wieder. Bis zur Prüfung zählte folgeSichern_() ihn als wartend: Kein
  // neuer kam, nie mehr, und die Beschreibung versprach Minuten.
  const { w, p, k, a } = jahrBeginnt();
  const SA = p.g.ScriptApp;
  const echt = SA.deleteTrigger;
  let einmal = true;
  SA.deleteTrigger = (t) => {
    if (einmal) { einmal = false; throw new Error('We\'re sorry, a server error occurred. Please wait a bit and try again.'); }
    return echt(t);
  };
  let r;
  try { r = weiterFeuern(p, spaeter(w, 4)); } finally { SA.deleteTrigger = echt; }
  check(a.folge === true && r.offen > 0 && r.folge === true && wartend(p).length === 1 && /sie folgen in den nächsten Minuten/.test(zeileB(k, 2)),
    `„weiter" ließ sich nicht löschen: trotzdem genau ein neuer, der wartet (gelistet ${p.ausloeser.filter((x) => x.art === 'nach').length}, `
      + `wartend ${wartend(p).length}) – „${zeileB(k, 2)}"`);
  const { laeufe, nahFalsch } = auffuellen(p, N2.A, '2026-10-08');
  check(!abweichung(k, N2.A, '2026-10-08') && !nahFalsch && !p.ausloeser.some((x) => x.art === 'nach'),
    `… nach ${laeufe.length} weiteren Läufen steht das Jahr, und kein Rest bleibt gelistet`);
}
{
  // 10b. Google bricht „weiter" ab, bevor seine erste Zeile läuft: Der
  // Auslöser ist verbraucht, gemerkt ist er noch. Eine halbe Stunde nach
  // seiner Zeit gilt er nicht mehr – der nächste Lauf legt einen neuen an.
  const { w, p, k } = jahrBeginnt();
  weiterFeuern(p, spaeter(w, 4), { abgebrochen: true });
  const r = feuern(p, spaeter(w, 55));
  check(r.offen > 0 && r.folge === true && wartend(p).length === 1 && /sie folgen in den nächsten Minuten/.test(zeileB(k, 2)),
    `„weiter" lief nie: die nächste Stunde legt einen neuen an (wartend ${wartend(p).length}, folge ${r.folge})`);
  const { nahFalsch } = auffuellen(p, N2.A, '2026-10-08');
  check(!abweichung(k, N2.A, '2026-10-08') && !nahFalsch, '… und das Jahr steht danach');
}
{
  // 10c. Lesen so langsam, dass ein ganzer Lauf nichts mehr ändern kann
  // (ungemessen bei Google – hier fünf Sekunden je Lesezugriff): kein neuer
  // „weiter" im Minutentakt, der nur die 90 Minuten Laufzeit am Tag aufzehrt.
  const { w, p, k } = jahrBeginnt();
  w.proLesen = 5000;
  const r = weiterFeuern(p, spaeter(w, 4));
  w.proLesen = 0;
  check(r.geaendert === 0 && r.offen > 0 && r.folge === false && !wartend(p).length && /sie folgen mit dem nächsten stündlichen Abgleich/.test(zeileB(k, 2)),
    `ein Lauf ohne Fortschritt (Lesen dauert länger als der Lauf): kein neuer „weiter" – „${zeileB(k, 2)}"`);
  const r2 = feuern(p, spaeter(w, 40));
  check(r2.geaendert > 0 && r2.folge === true && wartend(p).length === 1, `geht es wieder voran (${r2.geaendert} Änderungen), kommt „weiter" wieder`);
}
{
  // 10d. doPost wartet 28 s auf die Sperre (ein Lauf „weiter" hält sie). Die
  // App wartet 45 s auf die Antwort – die 25 s zählen ab Eingang. Bis zur
  // Prüfung begannen sie erst nach dem Warten: Antwort nach 56 s.
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.proSchreiben = 500;
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  p.sperreBis = w.jetzt + 28000;
  const t0 = w.jetzt;
  const a = post(p, N2.A).a;
  const dauer = (w.jetzt - t0) / 1000;
  check(a.ok && a.code === 'angekommen' && dauer <= 35 && a.offen > 0 && a.folge === true && wartend(p).length === 1,
    `28 s auf die Sperre gewartet: Antwort nach ${Math.round(dauer)} s – innerhalb der 45 s der App; noch ${a.offen} offen, „weiter" folgt`);
  const { nahFalsch } = auffuellen(p, N2.A, '2026-10-08');
  check(!abweichung(k, N2.A, '2026-10-08') && !nahFalsch, '… und das Jahr steht danach trotzdem');
}
{
  // 10e. Speicher: Nach dem Umschalten auf eine große Sendung (185 KiB)
  // scheitert das Löschen der alten Stücke mittendrin. Bis zur Prüfung blieben
  // die Reste für immer, doPost meldete „fehler", und jede weitere große
  // Sendung scheiterte am vollen Speicher (500 KB).
  const gross = (seq, kib) => {
    const g = JSON.parse(JSON.stringify(N2.A));
    g.seq = seq;
    g.gesendet = N2.A.gesendet + seq * 1000;
    for (let i = 0; V.nutzlastBytes(g) < kib * 1024; i++) g.texte[`zz${i}`] = [`Übung ${i}`, 'Kniebeuge – Satz für Satz '.repeat(60)];
    return g;
  };
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  const belegt = () => [...p.props].reduce((s, [x, y]) => s + bytes(x) + bytes(y), 0);
  const a1 = post(p, gross(101, 185)).a;
  const store = p.g.PropertiesService.getScriptProperties();
  const echt = store.deleteProperty;
  let n = 0;
  store.deleteProperty = (key) => {
    if (String(key).startsWith('workout.teil.') && ++n === 3) throw new Error('Service error: PropertiesService');
    return echt(key);
  };
  w.jetzt = um('2026-10-08T12:10:05+02:00');
  let a2;
  try { a2 = post(p, gross(102, 185)).a; } finally { store.deleteProperty = echt; }
  const mitResten = belegt();
  const codes = [];
  for (let i = 0; i < 3; i++) {
    w.jetzt = um(`2026-10-08T1${3 + i}:00:05+02:00`);
    codes.push(post(p, gross(103 + i, 185)).a.code);
  }
  const meta = JSON.parse(p.props.get('workout.meta'));
  check(a1.ok && a2.ok && a2.code === 'angekommen' && codes.every((c) => c === 'angekommen')
    && [...p.props.keys()].filter((x) => x.startsWith('workout.teil.')).every((x) => x.startsWith(`workout.teil.${meta.gen}.`)),
  `das Löschen alter Stücke scheiterte einmal (danach ${Math.round(mitResten / 1000)} KB belegt): die Sendung gilt trotzdem, `
    + `die nächsten großen kommen an (${codes.join(', ')}), und die Reste sind weg (${Math.round(belegt() / 1000)} KB)`);
}
{
  // 10f. Das Tageskontingent ist mitten im Jahr aufgebraucht (Google lässt nach
  // 30 Terminen keine neuen mehr zu): Die Beschreibung sagt „morgen" – nicht
  // zugleich „mit dem nächsten stündlichen Abgleich" und darunter „morgen".
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  const k = workout(w);
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  const orig = Kal.prototype.createEvent;
  let rest = 30;
  Kal.prototype.createEvent = function createEvent(...x) {
    if (rest <= 0) throw new Error('Service invoked too many times for one day: calendar.');
    rest -= 1;
    return orig.apply(this, x);
  };
  let a;
  try { a = post(p, N2.A).a; } finally { Kal.prototype.createEvent = orig; }
  const b = k.beschreibung;
  check(a.ok && a.offen > 0 && a.folge === false && a.morgen === true && /Tageskontingent/.test(a.hinweis || '') && /offen, sie folgen morgen\./.test(b)
    && !/stündlichen Abgleich/.test(b),
  `Tageskontingent aufgebraucht: „${zeileB(k, 2)}" – ohne „mit dem nächsten stündlichen Abgleich"; die Antwort sagt es auch (morgen ${a.morgen})`);
}

/* ------------------------------------------------------------------ *
 * 11. Was das Gegenlesen von v246 fand
 * ------------------------------------------------------------------ */

{
  // 11a. Das Tageskontingent geht nicht im doPost aus, sondern in einem Lauf
  // „weiter" – so trägt sich das Jahr gewöhnlich ein: doPost schafft in 25 s
  // ein paar Termine, den Rest machen die Läufe. Die Beschreibung sagt dann
  // „morgen", und die Probe, mit der die App nachfragt, muss es auch sagen.
  // Bis zum Gegenlesen von v246 sagte sie nur offen und folge false (morgen
  // kannte allein der Hinweis der Antwort auf die Sendung), und die Karte
  // versprach „mit dem nächsten stündlichen Abgleich" – die nächste Stunde
  // scheiterte wieder am Kontingent.
  const { w, p, k, a } = jahrBeginnt();
  const orig = Kal.prototype.createEvent;
  Kal.prototype.createEvent = function createEvent() { throw new Error('Service invoked too many times for one day: calendar.'); };
  let fehler = null;
  try { weiterFeuern(p, spaeter(w, 4)); } catch (e) { fehler = e; } finally { Kal.prototype.createEvent = orig; }
  const pr = probe(p);
  check(a.ok && a.offen > 0 && a.folge === true && a.morgen === false && !/Tageskontingent/.test(a.hinweis || ''),
    `die Sendung: noch ${a.offen} offen, der Rest in Minuten (folge ${a.folge}, morgen ${a.morgen}) – noch kein Wort vom Kontingent`);
  check(fehler && /Tageskontingent/.test(fehler.message) && /offen, sie folgen morgen\./.test(zeileB(k, 2)) && !wartend(p).length
    && pr.ok && pr.offen > 0 && pr.folge === false && pr.morgen === true,
  `das Kontingent geht im Lauf „weiter" aus: die Probe sagt morgen (offen ${pr.offen}, folge ${pr.folge}, morgen ${pr.morgen}) wie die Beschreibung („${zeileB(k, 2)}")`);
  // Am nächsten Tag ist das Kontingent wieder frei – die Probe sagt nicht mehr „morgen".
  let r = null;
  try { r = feuern(p, '2026-10-09T00:30:00+02:00'); } catch (e) { r = e; }
  const pr2 = probe(p);
  check(r && !(r instanceof Error) && r.geaendert > 0 && pr2.morgen === (pr2.offen ? false : null) && JSON.parse(p.props.get('workout.abgleich')).morgen === false,
    `am nächsten Tag trägt die erste Stunde weiter ein (${r && r.geaendert} Änderungen), und die Probe sagt morgen ${pr2.morgen} (offen ${pr2.offen}, folge ${pr2.folge})`);
}
{
  // 11b. Das Lesen der Meta-Zeile scheitert einmal (Google: „Service error:
  // PropertiesService", dieselbe Art wie in 10e) und danach noch ein Zugriff
  // beim Speichern. Bis zum Gegenlesen von v246 hielt doPost den Speicher dann
  // für leer: Das Aufräumen vor dem Speichern löschte die Stücke der Sendung,
  // die galt, das Speichern scheiterte, und die Meta-Zeile zeigte auf
  // gelöschte Stücke – jeder Lauf warf „unvollständig", und der Kalender
  // verschob nichts mehr, bis eine Sendung durchkam. Jetzt antwortet doPost
  // „fehler" (die App schickt es noch einmal), bevor etwas gelöscht ist.
  const { w, p, k } = neu('2026-10-08T10:00:00+02:00', N.A, '2026-10-08T12:00:05+02:00');
  const sendung = (seq) => ({ ...N.A, seq, gesendet: N.A.gesendet + seq * 1000 });
  w.jetzt = um('2026-10-08T12:30:05+02:00');
  post(p, sendung(2));
  const store = p.g.PropertiesService.getScriptProperties();
  const echt = { getProperty: store.getProperty, setProperties: store.setProperties };
  let lesen = 0;
  let schreiben = 0;
  store.getProperty = (key) => {
    if (String(key) === 'workout.meta' && lesen > 0) { lesen -= 1; throw new Error('Service error: PropertiesService'); }
    return echt.getProperty(key);
  };
  store.setProperties = (...x) => {
    if (schreiben > 0) { schreiben -= 1; throw new Error('Service error: PropertiesService'); }
    return echt.setProperties(...x);
  };
  const teile = () => [...p.props.keys()].filter((x) => x.startsWith('workout.teil.'));
  let a3;
  let fehler = null;
  let r = null;
  let alt;
  try {
    lesen = 1;
    schreiben = 1;
    w.jetzt = um('2026-10-08T13:00:05+02:00');
    a3 = post(p, sendung(3)).a;
    lesen = 0;
    schreiben = 0;
    const meta = JSON.parse(p.props.get('workout.meta'));
    check(!a3.ok && a3.code === 'fehler' && meta.seq === 2 && teile().length === meta.teile && teile().every((x) => x.startsWith(`workout.teil.${meta.gen}.`)),
      `Lesefehler und ein zweiter beim Speichern: „${a3.code}" („${a3.hinweis}") – die Sendung, die galt, ist ganz da (seq ${meta.seq}, ${teile().length} von ${meta.teile} Stücken)`);
    try { r = feuern(p, '2026-10-08T13:07:00+02:00'); } catch (e) { fehler = e; }
    check(!fehler && r && r.tag === '2026-10-08' && !abweichung(k, N.A, '2026-10-08'),
      `die nächste Stunde gleicht weiter an${fehler ? ` – „${fehler.message}"` : ''}`);
    // Eine ältere Sendung (eine verspätete Wiederholung derselben App) mit
    // demselben Lesefehler: Bis zum Gegenlesen galt sie als neu – „alt"
    // griff nicht, weil das Skript nicht wusste, was gilt.
    lesen = 1;
    w.jetzt = um('2026-10-08T13:10:05+02:00');
    alt = post(p, sendung(1)).a;
    lesen = 0;
  } finally {
    Object.assign(store, echt);
  }
  check(!alt.ok && alt.code === 'fehler' && JSON.parse(p.props.get('workout.meta')).seq === 2,
    `eine ältere Sendung mit demselben Lesefehler: „${alt.code}" – sie ersetzt die neuere nicht (gilt: seq ${JSON.parse(p.props.get('workout.meta')).seq})`);
  w.jetzt = um('2026-10-08T13:12:05+02:00');
  const a4 = post(p, sendung(3)).a;
  check(a4.ok && a4.code === 'angekommen' && JSON.parse(p.props.get('workout.meta')).seq === 3 && !abweichung(k, N.A, '2026-10-08'),
    'die App schickt dieselbe Sendung noch einmal: angekommen');
}
{
  // 11c. Tobi löscht „Workout"; Probe und Karte sagen „einrichten", und er
  // führt es noch am selben Tag aus. Der neue Kalender ist leer. Bis zum
  // Gegenlesen von v246 prüfte der Lauf trotzdem nur die Nähe – dieselbe
  // Sendung, derselbe Tag (workout.ferne) –, legte die vier Wochen an, und
  // Beschreibung, Antwort und Probe sagten „Termine bis <in einem Jahr>".
  const w = new Welt('2026-10-08T10:00:00+02:00');
  const p = mitWelt(w);
  p.g.einrichten();
  w.jetzt = um('2026-10-08T12:00:05+02:00');
  const a = post(p, N2.A).a;
  const vorher = workout(w);
  const soll = listeVon(N2.A, '2026-10-08').length;
  check(a.ok && !a.offen && !abweichung(vorher, N2.A, '2026-10-08') && eigene(vorher).length === soll,
    `vorher: das Jahr steht (${soll} Termine)`);
  vorher.weg = true;
  w.jetzt = um('2026-10-08T15:00:00+02:00');
  const t = p.g.einrichten();
  const k = workout(w);
  const ab = abweichung(k, N2.A, '2026-10-08');
  const pr = probe(p);
  const bis = addDays('2026-10-08', 365);
  check(k !== vorher && /nicht mehr da/.test(t) && !ab && eigene(k).length === soll && pr.stehen === bis && !pr.offen
    && new RegExp(`Termine bis ${bis.split('-').reverse().join('.')}\\.`).test(k.beschreibung),
  `„Workout" gelöscht und am selben Tag neu eingerichtet: wieder das ganze Jahr (${eigene(k).length} von ${soll} Terminen), `
    + `und erst dann „Termine bis ${bis.split('-').reverse().join('.')}"${ab ? ` – ${ab}` : ''}`);
}

/* ------------------------------------------------------------------ *
 * 12. Was am 28.10. bei Tobi lief (v247)
 * ------------------------------------------------------------------ */

{
  // Tobi verband die App mit Fassung 1, ohne je „einrichten" auszuführen –
  // den stündlichen Auslöser legte doPost an (ausloeserSichern_()). Nach „Neue
  // Version" meldete die Web-App Fassung 2, der stündliche Lauf schrieb aber
  // weiter „(Fassung 1)" in die Beschreibung: Ein Auslöser, den Code aus einer
  // bereitgestellten Version anlegt, hängt – so passt es zu dem, was Google bei
  // ihm tat – an dieser Version. Die Attrappe kennt keine Versionen; der Lauf
  // des Auslösers bekommt hier den Code von Fassung 1 (p.ersetzen()), die
  // Web-App den von Fassung 2. Geprüft wird, was die App daran sehen kann
  // (kalStockenMerken() in js/kalender-sync.js), und dass „einrichten" es
  // richtet. Das Skript ist dafür nicht angefasst – nur die Anleitung der App.
  const w = new Welt('2026-10-26T10:00:00+01:00');
  const p = mitWelt(w, CODE1);
  p.fassung1 = true;
  w.proSchreiben = 500;
  w.jetzt = um('2026-10-26T19:00:05+01:00');
  const a1 = post(p, N.T).a;
  check(a1.ok && a1.version === 1 && /Auslöser fehlte/.test(a1.hinweis || '') && p.ausloeser.length === 1 && p.ausloeser[0].fn === 'stuendlich',
    'Fassung 1, nie eingerichtet: die erste Sendung legt den stündlichen Auslöser selbst an – aus doPost, also aus der bereitgestellten Version');
  // „Neue Version": Die Web-App läuft mit Fassung 2, die App schickt das Jahr.
  p.ersetzen(CODE);
  p.fassung1 = false;
  w.jetzt = um('2026-10-27T17:00:05+01:00');
  const a2 = post(p, N2.T27).a;
  check(a2.ok && a2.code === 'angekommen' && a2.version === 2 && a2.offen > 100,
    `Fassung 2 nimmt das Jahr an: noch ${a2.offen} offen – das sah die App („Skript Fassung 2, … offen")`);
  // Die nächste Stunde: der Auslöser mit dem Code, an den er gebunden ist.
  const stunde = (zeit) => {
    p.ersetzen(CODE1);
    p.fassung1 = true;
    let f = null;
    try { feuern(p, zeit); } catch (e) { f = e; }
    p.ersetzen(CODE);
    p.fassung1 = false;
    return f;
  };
  const fehler = stunde('2026-10-27T18:14:00+01:00');
  const abgleich = JSON.parse(p.props.get('workout.abgleich') || '{}');
  check(!!fehler && /passt nicht zum Vertrag \(v\)/.test(fehler.message) && !('offen' in abgleich) && abgleich.tag === null && abgleich.fehler === true,
    `Fassung 1 liest die Sendung mit dem Jahr nicht und wirft (Google schickt die Mail „Summary of failures"): „${fehler && fehler.message}" – in workout.abgleich steht kein offen`);
  w.jetzt = um('2026-10-27T18:20:00+01:00');
  const pr = probe(p);
  check(pr.ok && pr.code === 'probe' && pr.version === 2 && pr.offen === null && pr.bis === null,
    'die Probe der Web-App danach: Fassung 2, aber nichts über offen – die App zählt sie als Probe ohne Fortschritt');
  stunde('2026-10-27T19:14:00+01:00');
  w.jetzt = um('2026-10-27T19:20:00+01:00');
  const pr2 = probe(p);
  check(pr2.offen === null && JSON.parse(p.props.get('workout.meta')).v === 2,
    'die Stunde danach genauso – die Sendung mit dem Jahr liegt da, der Auslöser kommt nicht an sie heran');
  // Tobi führt im Editor „einrichten" aus: alle Auslöser weg, einer neu – aus
  // dem Editor, also mit dem gespeicherten Code –, sofort abgeglichen.
  w.jetzt = um('2026-10-27T19:30:00+01:00');
  const alt = p.ausloeser.map((x) => x.getUniqueId());
  const t = p.g.einrichten();
  const neu = p.ausloeser.filter((x) => x.art === 'stunden');
  const pr3 = probe(p);
  check(neu.length === 1 && !alt.includes(neu[0].getUniqueId()) && /Genau ein Auslöser/.test(t)
    && Number.isInteger(pr3.offen) && pr3.offen < a2.offen && /einrichten", dann „Neue Version"/.test(t),
  `„einrichten": ein neuer stündlicher Auslöser, sofort abgeglichen – die Probe sagt wieder, wie viel offen ist (${pr3.offen} statt ${a2.offen}), und das Protokoll erinnert an die Reihenfolge`);
  const r = feuern(p, '2026-10-27T20:14:00+01:00');
  check(r && !r.fehler && Number.isInteger(r.offen) && r.offen <= pr3.offen && /Fassung 2/.test(workout(w).beschreibung),
    `die nächste Stunde läuft mit Fassung 2 weiter (noch ${r && r.offen} offen)`);
}
{
  // Aus der Prüfung von v247: was die App an der Probe nicht unterscheiden
  // kann. Scheitert ein Lauf von Fassung 2 vor dem Ende – hier am
  // Tageskontingent, das jeden Schreibzugriff trifft, auch die Beschreibung
  // (wie in Abschnitt 8) –, steht in workout.abgleich kein offen, und die Probe
  // sagt weder offen noch morgen: genau wie hinter dem Auslöser mit Fassung 1
  // oben. Die Karte rät dann bis zum nächsten Tag zu „einrichten" (README,
  // „Woran die App es merkt"); schaden kann es nicht. Ändern ließe es sich nur
  // im Skript – vorgemerkt für die nächste Fassung: probeAntwort_() gibt morgen
  // und fehler auch ohne offen weiter. Fassung 2 bleibt, wie sie ist.
  const { w, p, a } = jahrBeginnt();
  w.drosselText = 'Service invoked too many times for one day: calendar.';
  w.drossel = 0;
  let f = null;
  try { weiterFeuern(p, spaeter(w, 4)); } catch (e) { f = e; }
  const ab = JSON.parse(p.props.get('workout.abgleich') || '{}');
  const pr = probe(p);
  w.drossel = null;
  w.drosselText = DROSSEL;
  check(a.offen > 0 && !!f && /Tageskontingent/.test(f.message) && ab.offen === null && ab.morgen === true && ab.fehler === true
    && pr.ok && pr.version === 2 && pr.offen === null && pr.morgen === null && pr.tag === null,
  'Fassung 2, ein Lauf am Tageskontingent gescheitert (auch die Beschreibung): workout.abgleich weiß „morgen", die Probe sagt weder offen noch '
    + 'morgen – für die App sieht es aus wie der Auslöser mit Fassung 1');
}

/* ------------------------------------------------------------------ *
 * 13. Microsoft To Do
 * ------------------------------------------------------------------ */

const TEST_APP = '00001111-aaaa-2222-bbbb-3333cccc4444';
/** Der Code mit dieser App-ID – so, wie er mit Tobis ID in der Vorlage steht. */
const mitApp = (code, app) => {
  if (!/^const TODO_APP = '[^']*';$/m.test(code)) throw new Error('TODO_APP fehlt in der Vorlage');
  return code.replace(/^const TODO_APP = '[^']*';$/m, `const TODO_APP = '${app}';`);
};
const ANM = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/';
const GRAPH = 'https://graph.microsoft.com/v1.0/me/todo/';
/** Was an einem Tag offen ansteht: die Einträge der Liste dieses Tages, die an ihm liegen und nicht fertig sind. */
const faellig = (n, tag) => (n.tage[tag] || []).filter((e) => e[1] === tag && e[4] === 0);

/**
 * Microsoft, so weit das Skript es braucht: die Anmeldung mit Gerätecode, ein
 * Erneuerungs-Token gilt nur einmal (wer den neuen nicht aufhebt, ist beim
 * übernächsten Mal draußen), Zugänge laufen nach `gilt` Sekunden ab, und To Do
 * mit Listen und Aufgaben über Graph. `drossel`: so viele Aufrufe bei To Do
 * antworten 429. Jeder Aufruf steht in `aufrufe`, mit der Antwort.
 */
class Microsoft {
  constructor(welt, app) {
    Object.assign(this, {
      welt, app, aufrufe: [], codes: new Map(), erneuern: new Set(), zugaenge: new Map(), listen: [], nr: 0, drossel: 0, gilt: 3600,
      letzter: null, ausgegeben: [], erledigtGeloescht: 0, tokenStoerung: null,
      // Störungen, die bleiben (v258): Graph antwortet auf `methode` (oder auf
      // alles) mit { code, json }; die Anmeldung antwortet beim Erneuern so.
      stoerung: null, tokenAus: null,
      // Abschnitt 14: Eine Aufgabe, die To Do so nicht annimmt (400) – (body) => true.
      nimmtNicht: null,
    });
  }

  static antwort(code, json) {
    const text = json === undefined ? '' : JSON.stringify(json);
    return { getResponseCode: () => code, getContentText: () => text, getHeaders: () => ({}) };
  }

  fetch(url, o = {}) {
    const methode = String(o.method || 'get').toLowerCase();
    const aufruf = { url, methode, o, zeit: this.welt.jetzt, code: null };
    this.aufrufe.push(aufruf);
    if (o.muteHttpExceptions !== true) throw new Error('ohne muteHttpExceptions wirft UrlFetchApp bei jedem Fehler');
    let r;
    if (url === `${ANM}devicecode` && methode === 'post') r = this.devicecode(this.formular(o));
    else if (url === `${ANM}token` && methode === 'post') r = this.token(this.formular(o));
    else if (url.startsWith(GRAPH)) r = this.graph(methode, url.slice(GRAPH.length), o);
    else throw new Error(`unbekannte Adresse ${url}`);
    aufruf.code = r.getResponseCode();
    return r;
  }

  formular(o) {
    if (!o.payload || typeof o.payload !== 'object') throw new Error('die Anmeldung erwartet ein Formular');
    return Object.fromEntries(Object.entries(o.payload).map(([k, v]) => [k, String(v)]));
  }

  devicecode(f) {
    if (f.client_id !== this.app) return Microsoft.antwort(400, { error: 'unauthorized_client' });
    const rechte = String(f.scope || '').split(' ');
    if (!rechte.includes('Tasks.ReadWrite') || !rechte.includes('offline_access')) return Microsoft.antwort(400, { error: 'invalid_scope' });
    const c = { geraet: `GC${++this.nr}${'x'.repeat(60)}`, code: `B${this.nr}XK7QR2`, bis: this.welt.jetzt + 900 * 1000, stand: 'wartet' };
    this.codes.set(c.geraet, c);
    this.letzter = c;
    return Microsoft.antwort(200, {
      device_code: c.geraet, user_code: c.code, verification_uri: 'https://www.microsoft.com/link', expires_in: 900, interval: 5,
      message: `To sign in, use a web browser to open the page https://www.microsoft.com/link and enter the code ${c.code} to authenticate.`,
    });
  }

  token(f) {
    // Einmal eine Störung statt einer Antwort (Abschnitt 13: die Anmeldung hakt).
    if (this.tokenStoerung) {
      const st = this.tokenStoerung;
      this.tokenStoerung = null;
      return Microsoft.antwort(st.code, st.json);
    }
    if (this.tokenAus && f.grant_type === 'refresh_token') return Microsoft.antwort(this.tokenAus.code, this.tokenAus.json);
    if (f.client_id !== this.app) return Microsoft.antwort(400, { error: 'unauthorized_client' });
    if (f.grant_type === 'urn:ietf:params:oauth:grant-type:device_code') {
      const c = this.codes.get(f.device_code);
      if (!c) return Microsoft.antwort(400, { error: 'bad_verification_code' });
      if (this.welt.jetzt > c.bis) return Microsoft.antwort(400, { error: 'expired_token' });
      if (c.stand === 'wartet') return Microsoft.antwort(400, { error: 'authorization_pending' });
      if (c.stand === 'abgelehnt') return Microsoft.antwort(400, { error: 'authorization_declined' });
      if (c.stand !== 'erlaubt') return Microsoft.antwort(400, { error: 'invalid_grant' });
      c.stand = 'eingeloest';
      return this.ausgeben();
    }
    if (f.grant_type === 'refresh_token') {
      if (!this.erneuern.has(f.refresh_token)) {
        return Microsoft.antwort(400, { error: 'invalid_grant', error_description: `AADSTS70000: The provided grant has expired. Trace ID: ${randomUUID()}` });
      }
      if (!String(f.scope || '').split(' ').includes('Tasks.ReadWrite')) return Microsoft.antwort(400, { error: 'invalid_scope' });
      this.erneuern.delete(f.refresh_token);
      return this.ausgeben();
    }
    return Microsoft.antwort(400, { error: 'unsupported_grant_type' });
  }

  ausgeben() {
    const zugang = `EwBQA${++this.nr}${'z'.repeat(1800)}`;
    const erneuern = `M.C5${++this.nr}_BAY.0.U.${'r'.repeat(900)}`;
    this.zugaenge.set(zugang, this.welt.jetzt + this.gilt * 1000);
    this.erneuern.add(erneuern);
    this.ausgegeben.push(zugang, erneuern);
    return Microsoft.antwort(200, {
      token_type: 'Bearer', scope: 'Tasks.ReadWrite', expires_in: this.gilt, ext_expires_in: this.gilt, access_token: zugang, refresh_token: erneuern,
    });
  }

  /** Was Tobi auf der Seite von Microsoft tut. */
  erlauben() { this.letzter.stand = 'erlaubt'; }

  ablehnen() { this.letzter.stand = 'abgelehnt'; }

  neueListe(name, art = 'none') {
    const l = { id: `AQMkADAwATM${++this.nr}AAAA==`, name, art, aufgaben: [], weg: false };
    this.listen.push(l);
    return l;
  }

  graph(methode, pfad, o) {
    const m = /^Bearer (.+)$/.exec((o.headers || {}).Authorization || '');
    const bis = m ? this.zugaenge.get(m[1]) : undefined;
    if (!bis || this.welt.jetzt >= bis) {
      return Microsoft.antwort(401, { error: { code: 'InvalidAuthenticationToken', message: 'Access token has expired or is not yet valid.' } });
    }
    if (this.drossel > 0) {
      this.drossel -= 1;
      return Microsoft.antwort(429, { error: { code: 'TooManyRequests', message: 'Too many requests.' } });
    }
    if (this.stoerung && (!this.stoerung.methode || this.stoerung.methode === methode)) return Microsoft.antwort(this.stoerung.code, this.stoerung.json);
    if (o.payload !== undefined && o.contentType !== 'application/json') throw new Error('Graph nimmt hier nur JSON');
    const body = o.payload !== undefined ? JSON.parse(o.payload) : null;
    const nicht = () => Microsoft.antwort(404, { error: { code: 'ErrorItemNotFound', message: 'The specified object was not found in the store.' } });
    if (pfad === 'lists' && methode === 'get') {
      return Microsoft.antwort(200, { value: this.listen.filter((l) => !l.weg).map((l) => ({ id: l.id, displayName: l.name, wellknownListName: l.art })) });
    }
    if (pfad === 'lists' && methode === 'post') {
      const l = this.neueListe(body.displayName);
      return Microsoft.antwort(201, { id: l.id, displayName: l.name, wellknownListName: l.art });
    }
    // Offene Aufgaben einer Liste lesen (v292, das Abhaken über den Posteingang). Eine Adresse mit Leerzeichen
    // nähme UrlFetchApp nicht an – der Filter muss kodiert sein.
    const lesen = /^lists\/([^/?]+)\/tasks\?(.*)$/.exec(pfad);
    if (lesen && methode === 'get') {
      if (/\s/.test(pfad)) throw new Error('Ungültiges Argument: ' + pfad);
      const liste = this.listen.find((l) => !l.weg && l.id === decodeURIComponent(lesen[1]));
      if (!liste) return nicht();
      const offen = /\$filter=status%20ne%20'completed'/.test(lesen[2]);
      return Microsoft.antwort(200, {
        value: liste.aufgaben.filter((a) => !a.weg && (!offen || a.status !== 'completed')).map((a) => ({ id: a.id, title: a.title, status: a.status })),
      });
    }
    const t = /^lists\/([^/?]+)\/tasks(?:\/([^/?]+))?$/.exec(pfad);
    if (!t) return Microsoft.antwort(400, { error: { code: 'BadRequest' } });
    const liste = this.listen.find((l) => !l.weg && l.id === decodeURIComponent(t[1]));
    if (!liste) return nicht();
    if (!t[2]) {
      if (methode !== 'post') return Microsoft.antwort(405, { error: { code: 'MethodNotAllowed' } });
      if (typeof body.title !== 'string' || !body.title || (this.nimmtNicht && this.nimmtNicht(body))) {
        return Microsoft.antwort(400, { error: { code: 'BadRequest', message: 'Invalid request. Trace ID: ' + randomUUID() } });
      }
      const a = {
        id: `AAMkADAw${++this.nr}${'q'.repeat(120)}=`, title: body.title, body: body.body, dueDateTime: body.dueDateTime, status: body.status || 'notStarted',
        erinnerung: !!body.isReminderOn, reminderDateTime: body.reminderDateTime || null, weg: false, liste, aenderungen: 0,
      };
      liste.aufgaben.push(a);
      return Microsoft.antwort(201, { id: a.id, title: a.title, status: a.status });
    }
    const a = liste.aufgaben.find((x) => !x.weg && x.id === decodeURIComponent(t[2]));
    if (!a) return nicht();
    if (methode === 'patch') {
      ['title', 'body', 'dueDateTime', 'status'].forEach((k) => { if (body && k in body) a[k] = body[k]; });
      a.aenderungen += 1;
      return Microsoft.antwort(200, { id: a.id, title: a.title, status: a.status });
    }
    if (methode === 'delete') {
      if (a.status === 'completed') this.erledigtGeloescht += 1;
      a.weg = true;
      return Microsoft.antwort(204);
    }
    return Microsoft.antwort(405, { error: { code: 'MethodNotAllowed' } });
  }

  /** Was Tobi in To Do sieht: Aufgaben in Listen, die es noch gibt. */
  aufgaben() { return this.listen.filter((l) => !l.weg).flatMap((l) => l.aufgaben.filter((a) => !a.weg)); }

  offen() { return this.aufgaben().filter((a) => a.status !== 'completed'); }

  aufgabe(id) { return this.listen.flatMap((l) => l.aufgaben).find((a) => a.id === id) || null; }
}

{
  // Ohne App-ID im Code (so stand die Vorlage, bis Tobi seine Microsoft-App
  // angelegt hatte): To Do gibt es nicht, und nichts geht ins Netz.
  const w = new Welt('2026-10-26T10:00:00+01:00');
  const p = mitWelt(w, mitApp(CODE, ''));
  const ein = p.g.einrichten();
  let e = null;
  try { p.g.todoVerbinden(); } catch (x) { e = x; }
  w.jetzt = um('2026-10-26T12:00:05+01:00');
  post(p, N2.TodoVor);
  feuern(p, '2026-10-26T13:05:00+01:00');
  check(e && /App-ID/.test(e.message) && !/To Do/.test(ein) && w.netzAufrufe === 0 && probe(p).todo === null,
    'To Do ohne App-ID im Code: todoVerbinden sagt, was fehlt; einrichten erwähnt To Do nicht; kein Aufruf im Netz');
}

{
  const w = new Welt('2026-10-26T10:00:00+01:00');
  const p = mitWelt(w, mitApp(CODE, TEST_APP));
  const warten = () => p.ausloeser.filter((x) => x.fn === 'todoWarten');
  const ein = p.g.einrichten();
  check(/Microsoft To Do ist nicht verbunden/.test(ein) && /todoVerbinden/.test(ein), 'To Do: einrichten sagt, dass To Do nicht verbunden ist und wie es geht');
  w.jetzt = um('2026-10-26T12:00:05+01:00');
  const a0 = post(p, N2.TodoVor).a;
  feuern(p, '2026-10-26T13:05:00+01:00');
  check(a0.ok && a0.todo && a0.todo.verbunden === false && w.netzAufrufe === 0,
    'nicht verbunden: weder die Sendung noch der stündliche Lauf ruft etwas im Netz auf');

  // Verbinden.
  const ms = new Microsoft(w, TEST_APP);
  w.ms = ms;
  w.jetzt = um('2026-10-26T13:10:00+01:00');
  const v = p.g.todoVerbinden();
  const dc = ms.aufrufe.filter((x) => x.url === `${ANM}devicecode`);
  check(dc.length === 1 && dc[0].o.payload.client_id === TEST_APP && dc[0].o.payload.scope === 'Tasks.ReadWrite offline_access',
    'todoVerbinden: holt bei Microsoft (nur persönliche Konten) einen Gerätecode – mit der App-ID, Tasks.ReadWrite und offline_access');
  check(v.includes('https://www.microsoft.com/link') && v.includes(ms.letzter.code) && /gilt bis 13:25 Uhr/.test(v)
    && warten().length === 1 && warten()[0].art === 'minuten' && warten()[0].wert === 1,
  'todoVerbinden: das Protokoll nennt Adresse, Code und bis wann er gilt (Berliner Zeit); genau ein Auslöser „todoWarten" jede Minute');
  zeige(v.split('\n').join('\n     '));
  w.jetzt = um('2026-10-26T13:11:00+01:00');
  check(p.g.todoWarten() === null && warten().length === 1 && !p.props.has('workout.todo.erneuern'),
    'todoWarten vor der Anmeldung: fragt einmal, merkt sich nichts, wartet weiter');
  w.jetzt = um('2026-10-26T13:12:00+01:00');
  const ein2 = p.g.einrichten();
  check(warten().length === 1 && p.ausloeser.filter((x) => x.fn === 'stuendlich').length === 1 && /Anmeldung steht noch aus/.test(ein2),
    'einrichten mitten in der Anmeldung: „todoWarten" ist wieder da (einrichten räumt alle Auslöser weg), dazu genau einer für stündlich');
  ms.erlauben();
  w.jetzt = um('2026-10-26T13:13:00+01:00');
  const t1 = p.g.todoWarten();
  const [w9] = faellig(N2.TodoVor, '2026-10-26');
  const listen = ms.listen.filter((l) => !l.weg && l.name === 'Workout');
  const auf1 = ms.offen();
  check(faellig(N2.TodoVor, '2026-10-26').length === 1 && t1 && t1.gelaufen && !t1.fehler && warten().length === 0 && !p.props.has('workout.todo.code')
    && listen.length === 1 && auf1.length === 1 && auf1[0].liste === listen[0],
  `angemeldet: Zugang gemerkt, „todoWarten" weg, Liste „Workout" angelegt, darin genau eine Aufgabe für heute (${w9 && w9[0]})`);
  const text9 = N2.TodoVor.texte[w9[3]];
  check(auf1[0].title === text9[0] && auf1[0].body.content === text9[1] && auf1[0].body.contentType === 'text'
    && gleich(auf1[0].dueDateTime, { dateTime: '2026-10-26T00:00:00', timeZone: 'UTC' }) && auf1[0].status === 'notStarted' && !auf1[0].erinnerung,
  `die Aufgabe: Titel und Übungen wie im Termin, fällig Mo 26.10. (Mitternacht UTC), offen, ohne eigene Erinnerung – „${auf1[0].title}"`);
  const id9 = auf1[0].id;

  // Eine ruhige Stunde.
  const vorRuhe = ms.aufrufe.length;
  feuern(p, '2026-10-26T14:05:00+01:00');
  feuern(p, '2026-10-26T15:05:00+01:00');
  check(ms.aufrufe.length === vorRuhe, 'eine Stunde wie die davor: kein Aufruf bei Microsoft – auch kein neuer Zugang');

  // Verpasst.
  const vorM = ms.aufrufe.length;
  feuern(p, '2026-10-27T00:05:00+01:00');
  const neuM = ms.aufrufe.slice(vorM);
  const a9 = ms.aufgabe(id9);
  check(ms.offen().length === 1 && a9.status === 'notStarted' && a9.dueDateTime.dateTime === '2026-10-27T00:00:00'
    && neuM.filter((x) => x.methode === 'patch').length === 1 && !neuM.some((x) => x.methode === 'post' && x.url.startsWith(GRAPH)),
  'verpasst: dieselbe Aufgabe rückt auf Di 27.10. – ein Schreibzugriff, keine zweite Aufgabe');
  check(neuM.filter((x) => x.url === `${ANM}token`).length === 1 && neuM.filter((x) => x.url.startsWith(GRAPH)).every((x) => x.code === 200),
    'der Zugang war nach einer Stunde abgelaufen: genau ein neuer über den Erneuerungs-Token, vor dem ersten Aufruf');
  check(!abweichung(workout(w), N2.TodoVor, '2026-10-27', { nah: true }), 'der Kalender steht dabei wie immer – die Liste für Di 27.10.');

  // Das Training vom Montagabend kommt am Dienstag nach.
  w.jetzt = um('2026-10-27T17:00:05+01:00');
  const aS = post(p, N2.TodoSpaet).a;
  const heuteS = faellig(N2.TodoSpaet, '2026-10-27');
  check(aS.ok && aS.code === 'angekommen' && ms.aufgabe(id9).status === 'completed' && !ms.aufgabe(id9).weg && ms.offen().length === heuteS.length
    && aS.todo && aS.todo.verbunden === true && aS.todo.hinweis === null,
  'die App schickt das Training vom Mo nach: die Aufgabe hakt sich ab, gleich beim Senden (nicht gelöscht) – die Antwort sagt „verbunden"');

  // Die nächste Einheit an ihrem Tag.
  const naechster = Object.keys(N2.TodoSpaet.tage).sort().find((d) => d > '2026-10-27' && faellig(N2.TodoSpaet, d).length);
  const [w10] = faellig(N2.TodoSpaet, naechster);
  feuern(p, `${naechster}T00:05:00+01:00`);
  const auf10 = ms.offen();
  check(auf10.length === 1 && auf10[0].title === N2.TodoSpaet.texte[w10[3]][0] && auf10[0].dueDateTime.dateTime === `${naechster}T00:00:00`,
    `die nächste Einheit an ihrem Tag (${naechster}): eine neue Aufgabe – „${auf10[0] && auf10[0].title}"`);
  const id10 = auf10[0].id;

  // Tobi löscht sie in To Do.
  ms.aufgabe(id10).weg = true;
  const vorL = ms.aufrufe.length;
  feuern(p, `${naechster}T09:05:00+01:00`);
  check(ms.aufrufe.length === vorL && ms.offen().length === 0, 'in To Do gelöscht: heute legt das Skript sie nicht wieder an (und fragt nicht einmal)');
  const tag2 = addDays(naechster, 1);
  feuern(p, `${tag2}T00:05:00+01:00`);
  const auf10b = ms.offen();
  check(auf10b.length === 1 && auf10b[0].id !== id10 && auf10b[0].dueDateTime.dateTime === `${tag2}T00:00:00`,
    'am Tag danach – die Einheit steht verpasst noch an: wieder da, als neue Aufgabe');
  const id10b = auf10b[0].id;

  // Tobi hakt sie ab, ohne dass die App ein Training sieht.
  ms.aufgabe(id10b).status = 'completed';
  const vorH = ms.aufrufe.length;
  feuern(p, `${tag2}T10:05:00+01:00`);
  check(ms.aufrufe.length === vorH && ms.aufgabe(id10b).status === 'completed', 'in To Do abgehakt, ohne Training in der App: heute bleibt sie abgehakt');
  const tag3 = addDays(naechster, 2);
  feuern(p, `${tag3}T00:05:00+01:00`);
  check(ms.aufgabe(id10b).status === 'notStarted' && ms.aufgabe(id10b).dueDateTime.dateTime === `${tag3}T00:00:00` && ms.offen().length === 1,
    'am Tag danach wieder offen und weitergerückt – wie der Termin im Kalender: die App hat kein Training gesehen');

  // Tobi löscht die ganze Liste.
  ms.listen.find((l) => !l.weg && l.name === 'Workout').weg = true;
  const tag4 = addDays(naechster, 3);
  feuern(p, `${tag4}T00:05:00+01:00`);
  const wl = ms.listen.filter((l) => !l.weg && l.name === 'Workout');
  check(wl.length === 1 && ms.offen().length === 1 && ms.offen()[0].liste === wl[0] && ms.offen()[0].dueDateTime.dateTime === `${tag4}T00:00:00`,
    'die Liste „Workout" in To Do gelöscht: neu angelegt, die Aufgabe darin neu');

  // Microsoft bremst.
  const tag5 = addDays(naechster, 4);
  ms.drossel = 3;
  let wurf5 = null;
  try { feuern(p, `${tag5}T00:05:00+01:00`); } catch (e) { wurf5 = e; }
  check(!wurf5 && ms.offen()[0].dueDateTime.dateTime === `${tag4}T00:00:00` && ms.aufrufe.some((x) => x.code === 429),
    'Microsoft bremst (429): kein Fehler, keine Mail – die Aufgabe bleibt einen Moment, wie sie ist');
  ms.drossel = 0;
  feuern(p, `${tag5}T01:05:00+01:00`);
  check(ms.offen()[0].dueDateTime.dateTime === `${tag5}T00:00:00`, '… die nächste Stunde holt es nach');

  // Die Anmeldung hakt einmal, ohne zu sagen, dass der Token nicht mehr gilt.
  const tag6 = addDays(naechster, 5);
  ms.tokenStoerung = { code: 400, json: { error: 'temporarily_unavailable', error_description: 'AADSTS90033: A transient error has occurred.' } };
  p.props.delete('workout.todo.zugang');
  let wurf6 = null;
  try { feuern(p, `${tag6}T00:05:00+01:00`); } catch (e) { wurf6 = e; }
  check(!wurf6 && p.props.has('workout.todo.erneuern') && ms.offen()[0].dueDateTime.dateTime === `${tag5}T00:00:00`,
    'die Anmeldung hakt (400, aber nicht „gilt nicht mehr"): kein Fehler, der Erneuerungs-Token bleibt, die Aufgabe wartet');
  feuern(p, `${tag6}T01:05:00+01:00`);
  check(ms.offen()[0].dueDateTime.dateTime === `${tag6}T00:00:00`, '… eine Stunde später klappt es mit demselben Token');

  // Plan gewechselt – mit einem Zugang, den Microsoft vorzeitig ablehnt.
  const idAlt = ms.offen()[0].id;
  const fokus = /^([a-z0-9]+)-/.exec(w10[0])[1];
  const umbenannt = JSON.parse(JSON.stringify(N2.TodoSpaet).split(`"${fokus}-`).join('"aufbau-'));
  umbenannt.seq = 34;
  umbenannt.gesendet = um(`${tag6}T10:00:00+01:00`);
  p.props.set('workout.todo.zugang', JSON.stringify({ token: 'EwB-vorzeitig-abgelehnt', bis: um(`${tag6}T11:00:00+01:00`) }));
  w.jetzt = um(`${tag6}T10:00:05+01:00`);
  const vorP = ms.aufrufe.length;
  const aP = post(p, umbenannt).a;
  const neuP = ms.aufrufe.slice(vorP);
  const gemerkt = JSON.parse(p.props.get('workout.todo.aufgaben'));
  check(aP.ok && ms.offen().length === 1 && ms.offen()[0].id !== idAlt && ms.aufgabe(idAlt).weg
    && Object.keys(gemerkt).some((k) => k.startsWith('aufbau-')) && !Object.keys(gemerkt).some((k) => gemerkt[k].id === idAlt),
  `Plan gewechselt (${fokus} → aufbau): die offene Aufgabe der alten Einheit weg, die der neuen da`);
  check(neuP.filter((x) => x.url.startsWith(GRAPH))[0].code === 401 && neuP.filter((x) => x.url === `${ANM}token`).length === 1
    && neuP.filter((x) => x.url.startsWith(GRAPH)).slice(1).every((x) => x.code < 300),
  'ein Zugang, den Microsoft vor seiner Zeit ablehnt (401): einmal neu geholt, derselbe Aufruf noch einmal – kein Fehler');
  check(!abweichung(workout(w), umbenannt, tag6, { nah: true }), '… und der Kalender folgt dem neuen Plan wie immer');

  // Die Anmeldung gilt nicht mehr (Zugriff bei Microsoft entzogen).
  ms.erneuern.clear();
  ms.zugaenge.clear();
  p.props.delete('workout.todo.zugang');
  const tag7 = addDays(naechster, 6);
  let wurf7 = null;
  try { feuern(p, `${tag7}T00:05:00+01:00`); } catch (e) { wurf7 = e; }
  check(wurf7 && /Anmeldung bei Microsoft To Do gilt nicht mehr/.test(wurf7.message) && /todoVerbinden/.test(wurf7.message) && !/Trace|AADSTS/.test(wurf7.message)
    && !p.props.has('workout.todo.erneuern'),
  'die Anmeldung gilt nicht mehr: der stündliche Lauf wirft einmal – Google schickt eine Mail – und vergisst den Zugang');
  check(!abweichung(workout(w), umbenannt, tag7, { nah: true }), '… der Kalender ist trotzdem angeglichen');
  const vor8 = w.netzAufrufe;
  let wurf8 = null;
  try { feuern(p, `${tag7}T01:05:00+01:00`); } catch (e) { wurf8 = e; }
  const pr = probe(p);
  check(!wurf8 && w.netzAufrufe === vor8 && pr.todo && pr.todo.verbunden === false && /todoVerbinden/.test(pr.todo.hinweis || ''),
    'die Stunde danach still und ohne Aufruf bei Microsoft; „Verbinden" der App erfährt es: nicht verbunden, mit dem Hinweis');

  // Wieder verbinden.
  w.jetzt = um(`${tag7}T08:00:00+01:00`);
  p.g.todoVerbinden();
  ms.erlauben();
  w.jetzt = um(`${tag7}T08:01:00+01:00`);
  p.g.todoWarten();
  check(p.props.has('workout.todo.erneuern') && warten().length === 0 && ms.offen().length === 1
    && ms.offen()[0].dueDateTime.dateTime === `${tag7}T00:00:00` && ms.listen.filter((l) => !l.weg && l.name === 'Workout').length === 1,
  'wieder verbunden: dieselbe Liste wiedergefunden, die Aufgabe rückt auf heute – keine zweite');

  // In der App abgeschaltet, wieder eingeschaltet, dann getrennt.
  w.jetzt = um(`${tag7}T09:00:05+01:00`);
  const aAus = post(p, { v: 1, token: TOKEN, geraet: 'handy-tobi', seq: 35, gesendet: um(`${tag7}T09:00:00+01:00`), aus: true }).a;
  check(aAus.ok && aAus.code === 'aus' && ms.offen().length === 0 && ms.erledigtGeloescht === 0,
    'in der App abgeschaltet: die offene Aufgabe kommt weg – eine erledigte hat das Skript nie gelöscht');
  w.jetzt = um(`${tag7}T10:00:05+01:00`);
  post(p, { ...umbenannt, seq: 36, gesendet: um(`${tag7}T10:00:00+01:00`) });
  check(ms.offen().length === 1, 'wieder eingeschaltet: die Aufgabe für heute ist wieder da');
  const tr = p.g.todoTrennen();
  check(ms.offen().length === 0 && !p.props.has('workout.todo.erneuern') && !p.props.has('workout.todo.aufgaben') && /entfernt/.test(tr)
    && /account\.live\.com\/consent\/Manage/.test(tr),
  'todoTrennen: die offene Aufgabe weg, der Zugang vergessen – und wie man ihn bei Microsoft ganz entzieht');
  const vorT = w.netzAufrufe;
  feuern(p, `${addDays(tag7, 1)}T00:05:00+01:00`);
  check(w.netzAufrufe === vorT, 'getrennt: kein Lauf ruft Microsoft mehr auf');

  // Was wohin ging.
  check(ms.aufrufe.filter((x) => x.o.headers && x.o.headers.Authorization).every((x) => x.url.startsWith(GRAPH)),
    'der Zugang (Bearer) ging nur an To Do');
  check(ms.aufrufe.filter((x) => x.o.payload && typeof x.o.payload === 'object' && x.o.payload.refresh_token).every((x) => x.url === `${ANM}token`),
    'der Erneuerungs-Token ging nur an die Anmeldung von Microsoft');
  const geheim = ms.ausgegeben;
  const ueberall = [...p.protokoll, ...alleAntworten, ...w.kalender.map((k) => k.beschreibung), ...w.alle().map((t) => `${t.titel} ${t.beschreibung}`)];
  check(geheim.length >= 8 && !ueberall.some((z) => geheim.some((g) => z.includes(g.slice(0, 40)))),
    `kein Zugang und kein Erneuerungs-Token in Protokoll, Antworten oder Kalender (${geheim.length} ausgegebene geprüft)`);
  check(p.maxWert < 9000, `Skript-Eigenschaften mit Zugang: jeder Wert unter 9 KB (höchstens ${p.maxWert} Byte)`);
}

{
  // Am selben Tag mit einem anderen Microsoft-Konto neu verbunden: Die Aufgabe
  // für heute steht gleich dort, nicht erst morgen.
  const w = new Welt('2026-10-26T10:00:00+01:00');
  const p = mitWelt(w, mitApp(CODE, TEST_APP));
  p.g.einrichten();
  w.jetzt = um('2026-10-26T12:00:05+01:00');
  post(p, N2.TodoVor);
  const verbinden = (ms, jetzt) => {
    w.ms = ms;
    w.jetzt = um(jetzt);
    p.g.todoVerbinden();
    ms.erlauben();
    w.jetzt += 60000;
    return p.g.todoWarten();
  };
  const alt = new Microsoft(w, TEST_APP);
  verbinden(alt, '2026-10-26T13:00:00+01:00');
  const neuK = new Microsoft(w, TEST_APP);
  neuK.neueListe('Einkauf');
  const t = verbinden(neuK, '2026-10-26T15:00:00+01:00');
  check(alt.offen().length === 1 && t && !t.fehler && neuK.offen().length === 1 && neuK.offen()[0].liste.name === 'Workout'
    && neuK.offen()[0].dueDateTime.dateTime === '2026-10-26T00:00:00' && neuK.listen.find((l) => l.name === 'Einkauf').aufgaben.length === 0,
  'mit einem anderen Konto neu verbunden: dort gleich die Liste „Workout" mit der Aufgabe für heute – andere Listen bleiben unberührt');
}

{
  // Abgelehnt, abgelaufen, ein übrig gebliebener Auslöser.
  const w = new Welt('2026-10-26T10:00:00+01:00');
  const p = mitWelt(w, mitApp(CODE, TEST_APP));
  const warten = () => p.ausloeser.filter((x) => x.fn === 'todoWarten');
  p.g.einrichten();
  w.ms = new Microsoft(w, TEST_APP);
  p.g.todoVerbinden();
  w.ms.ablehnen();
  w.jetzt += 60000;
  let e1 = null;
  try { p.g.todoWarten(); } catch (e) { e1 = e; }
  check(e1 && /abgelehnt/.test(e1.message) && /todoVerbinden/.test(e1.message) && !warten().length && !p.props.has('workout.todo.erneuern'),
    'Anmeldung abgelehnt: der Lauf wirft (Google schickt eine Mail), „todoWarten" ist weg, nichts gemerkt');
  p.g.todoVerbinden();
  w.jetzt += 16 * 60000;
  const r2 = p.g.todoWarten();
  const ein = p.g.einrichten();
  check(r2 === null && !warten().length && !p.props.has('workout.todo.code') && /abgelaufen/.test(ein) && /todoVerbinden/.test(ein),
    'Code abgelaufen: „todoWarten" räumt sich weg, und einrichten sagt, was zu tun ist');
  p.ausloeser.push(ausloeser('todoWarten', 'minuten', 1));
  const vor = w.netzAufrufe;
  p.g.todoWarten();
  check(!warten().length && w.netzAufrufe === vor, 'ein übrig gebliebener „todoWarten" ohne Anmeldung räumt sich selbst weg, ohne Netz');
}

{
  // v258: Ein Ausfall bei Microsoft, der bleibt. Am 13.11.2026 kam To Do einen
  // halben Tag nicht durch – Lauf für Lauf „später", ohne Grund im Protokoll und
  // ohne Mail, und die Aufgabe von gestern stand weiter in To Do. Jetzt steht
  // der Grund im Protokoll, und nach drei Stunden „später" ist es ein Fehler:
  // einmal eine Mail, und die App erfährt ihn (todo.hinweis).
  const w = new Welt('2026-10-26T10:00:00+01:00');
  const p = mitWelt(w, mitApp(CODE, TEST_APP));
  p.g.einrichten();
  w.jetzt = um('2026-10-26T12:00:05+01:00');
  post(p, N2.TodoVor);
  const ms = new Microsoft(w, TEST_APP);
  w.ms = ms;
  w.jetzt = um('2026-10-26T13:10:00+01:00');
  p.g.todoVerbinden();
  ms.erlauben();
  w.jetzt = um('2026-10-26T13:11:00+01:00');
  p.g.todoWarten();
  const id = ms.offen()[0].id;
  const lauf = (uhr) => {
    const vor = p.protokoll.length;
    let wurf = null;
    try { feuern(p, uhr); } catch (e) { wurf = e; }
    return { wurf, todo: p.protokoll.slice(vor).filter((z) => /^To Do:/.test(z)).join(' | ') };
  };
  // Der Abend: ruhige Stunden, angeglichen.
  lauf('2026-10-26T22:05:00+01:00');
  lauf('2026-10-26T23:05:00+01:00');
  // Ab Mitternacht antwortet Graph auf das Ändern mit 500 – und bleibt dabei.
  ms.stoerung = { methode: 'patch', code: 500, json: { error: { code: 'InternalServerError', message: 'An internal server error occurred. Please retry later.' } } };
  const GRUND = 'Aufgabe ändern: HTTP 500, InternalServerError – An internal server error occurred.';
  const frueh = ['00:05', '01:05', '02:05', '03:05'].map((u) => lauf(`2026-10-27T${u}:00+01:00`));
  const pr1 = probe(p).todo;
  check(frueh.every((x) => !x.wurf && x.todo.includes(`der Rest folgt mit dem nächsten Lauf (${GRUND})`))
    && ms.aufgabe(id).dueDateTime.dateTime === '2026-10-26T00:00:00' && pr1.verbunden === true && pr1.hinweis === null,
  `Graph antwortet auf das Ändern mit 500, bis 03:05: noch kein Fehler, aber der Grund im Protokoll („${frueh[0].todo.slice(0, 140)}")`);
  const w4 = lauf('2026-10-27T04:05:00+01:00');
  const pr2 = probe(p).todo;
  const SATZ = `To Do kommt seit 27.10.2026 00:05 nicht mehr durch (${GRUND}) – der nächste Lauf versucht es wieder.`;
  check(!!w4.wurf && w4.wurf.message.includes(SATZ) && pr2.verbunden === true && pr2.hinweis === SATZ,
    `über drei Stunden „später": ein Fehler – der Lauf wirft einmal (Mail von Google), die App erfährt „${SATZ.slice(0, 70)}…"`);
  const w5 = lauf('2026-10-27T05:05:00+01:00');
  check(!w5.wurf && w5.todo.includes(`✗ ${SATZ}`), 'die Stunde danach: keine zweite Mail, das Protokoll sagt es weiter');
  ms.stoerung = null;
  const w6 = lauf('2026-10-27T06:05:00+01:00');
  const pr3 = probe(p).todo;
  check(!w6.wurf && ms.aufgabe(id).dueDateTime.dateTime === '2026-10-27T00:00:00' && ms.offen().length === 1 && pr3.hinweis === null
    && pr3.zuletzt === um('2026-10-27T06:05:00+01:00'),
  'Microsoft antwortet wieder: dieselbe Aufgabe rückt auf heute, der Fehler ist weg, angeglichen um 06:05');

  // Die Anmeldung antwortet mit 503: der Grund mit Microsofts Beschreibung,
  // ohne Trace ID; der Erneuerungs-Token bleibt.
  lauf('2026-10-27T23:05:00+01:00');
  ms.tokenAus = {
    code: 503,
    json: { error: 'temporarily_unavailable', error_description: 'AADSTS90033: A transient error has occurred. Please try again. Trace ID: 5f1c4e Correlation ID: 9e2a71' },
  };
  p.props.delete('workout.todo.zugang');
  const t1 = lauf('2026-10-28T00:05:00+01:00');
  check(!t1.wurf && t1.todo.includes('der Rest folgt mit dem nächsten Lauf (Anmeldung: HTTP 503, temporarily_unavailable – AADSTS90033: A transient error has occurred.)')
    && !/Trace|Correlation/.test(t1.todo) && p.props.has('workout.todo.erneuern'),
  `die Anmeldung antwortet mit 503: „später" mit Grund, ohne Trace ID, der Token bleibt („${t1.todo.slice(0, 120)}")`);
  ms.tokenAus = null;
  lauf('2026-10-28T01:05:00+01:00');
  check(ms.aufgabe(id).dueDateTime.dateTime === '2026-10-28T00:00:00', '… eine Stunde später klappt es, die Aufgabe rückt auf heute');

  // Ein Stand von vor v258 (ohne spaeterSeit), der letzte gelungene Abgleich
  // lange her – so stand es am 13.11. bei Tobi: Der erste Lauf des neuen Codes
  // meldet den Ausfall, der schon läuft, gleich.
  const st = JSON.parse(p.props.get('workout.todo'));
  delete st.spaeterSeit;
  p.props.set('workout.todo', JSON.stringify(st));
  ms.stoerung = { methode: 'patch', code: 500, json: { error: { code: 'InternalServerError', message: 'An internal server error occurred.' } } };
  const alt = lauf('2026-10-29T14:05:00+01:00');
  check(!!alt.wurf && alt.wurf.message.includes('To Do kommt seit 28.10.2026 01:05 nicht mehr durch (Aufgabe ändern: HTTP 500, InternalServerError'),
    `ein Stand von vor v258, zuletzt angeglichen vor 37 Std.: Der erste Lauf des neuen Codes meldet den Ausfall gleich („${alt.wurf ? alt.wurf.message.slice(0, 90) : '–'}…")`);
  ms.stoerung = null;
}

{
  // v278: „Hab heute Workout abgeschlossen. Müsste dann nicht nicht Instant
  // das todo abgehakt werden?" (Tobi, 5.12.2026). Workout 9 steht am Mo 26.10.
  // an, die Aufgabe ist offen, das Jahr steht im Kalender. Um 18:25 schickt die
  // App das fertige Training. (In diesem Stand liegt Tobi weit hinter dem Plan:
  // Die Vorschau stellt Workout 10 gleich mit auf heute – deshalb entsteht
  // beim Abhaken von Workout 9 die Aufgabe für Workout 10.)
  const NEUE = faellig(N2.TodoGleich, '2026-10-26').length;
  const zeileT = (w) => workout(w).beschreibung.split('\n').find((z) => /^Microsoft To Do:/.test(z)) || '';
  const los = () => {
    const w = new Welt('2026-10-26T10:00:00+01:00');
    const p = mitWelt(w, mitApp(CODE, TEST_APP));
    p.g.einrichten();
    w.jetzt = um('2026-10-26T12:00:05+01:00');
    post(p, N2.TodoVor);
    auffuellen(p, N2.TodoVor, '2026-10-26');
    const ohne = zeileT(w);
    const ms = new Microsoft(w, TEST_APP);
    w.ms = ms;
    w.jetzt = um('2026-10-26T13:10:00+01:00');
    p.g.todoVerbinden();
    ms.erlauben();
    w.jetzt = um('2026-10-26T13:11:00+01:00');
    p.g.todoWarten();
    return { w, p, ms, id: ms.offen()[0].id, ohne };
  };

  {
    // a) Der Kalender liest langsam: 25 ms je Lesezugriff, bei einer neuen
    // Sendung das ganze Jahr – das Lesen allein dauert länger als die 25 s
    // von doPost. Bis v277 kam To Do danach dran und fand keine Zeit mehr.
    const { w, p, ms, id, ohne } = los();
    check(!abweichung(workout(w), N2.TodoVor, '2026-10-26') && ms.aufgabe(id).status === 'notStarted' && ohne === '',
      'vor dem Training: das Jahr steht, die Aufgabe für heute ist offen – ohne To Do stand in der Beschreibung des Kalenders nichts dazu');
    feuern(p, '2026-10-26T14:05:00+01:00');
    check(zeileT(w) === 'Microsoft To Do: angeglichen 26.10.2026 14:05. Zuletzt etwas geändert: 26.10.2026 13:11.',
      `die Beschreibung des Kalenders sagt, wie es um To Do steht – „${zeileT(w)}"`);
    w.proLesen = 25;
    w.proEigenschaft = 20;
    w.proSchreiben = 500;
    w.jetzt = um('2026-10-26T18:25:05+01:00');
    const t0 = w.jetzt;
    const l0 = w.lesen;
    const a = post(p, N2.TodoGleich).a;
    const haken = ms.aufrufe.filter((x) => x.methode === 'patch' && x.zeit >= t0);
    zeige(`doPost: ${((w.jetzt - t0) / 1000).toFixed(1)} s, ${w.lesen - l0} Lesezugriffe im Kalender, geändert ${a.geaendert}, offen ${a.offen}; `
      + `To Do nach ${haken.length ? ((haken[0].zeit - t0) / 1000).toFixed(1) : '–'} s`);
    check(a.ok && a.code === 'angekommen' && ms.aufgabe(id).status === 'completed' && !ms.aufgabe(id).weg && ms.offen().length === NEUE,
      '★ das Training kommt an, der Kalender liest länger als 25 s: die Aufgabe ist mit dieser Sendung abgehakt – nicht erst mit der nächsten Stunde');
    check(haken.length === 1 && haken[0].zeit - t0 < 6000 && w.jetzt - t0 > 25000 && (w.lesen - l0) * w.proLesen > 25000,
      '… und zwar vor dem Kalender: in den ersten Sekunden nach Eingang, ein Schreibzugriff bei Microsoft');
    check(a.todo && a.todo.verbunden === true && a.todo.hinweis === null && a.todo.zuletzt >= t0 && a.todo.zuletzt - t0 < 6000,
      'die Antwort an die App sagt es: To Do verbunden, eben angeglichen');
    check(zeileT(w) === 'Microsoft To Do: angeglichen 26.10.2026 18:25. Zuletzt etwas geändert: 26.10.2026 18:25.',
      `die Beschreibung des Kalenders auch – „${zeileT(w)}"`);
    check(p.protokoll[p.protokoll.length - 1] === `To Do: ${NEUE + 1} Änderungen`,
      `im Protokoll der Sendung (Apps Script → Ausführungen) – „${p.protokoll[p.protokoll.length - 1]}"`);
    // Der Kalender selbst: Was doPost vor lauter Lesen nicht schaffte, macht „weiter".
    check(a.geaendert === 0 && a.offen > 0 && a.folge === true && wartend(p).length === 1,
      `der Kalender hat in dieser Sendung nichts geschafft (offen ${a.offen}) – „weiter" kommt`);
    auffuellen(p, N2.TodoGleich, '2026-10-26');
    const t9 = eigene(workout(w)).find((t) => t.tags.workout === faellig(N2.TodoVor, '2026-10-26')[0][0]);
    check(!abweichung(workout(w), N2.TodoGleich, '2026-10-26') && t9 && tagB(t9.beginn) === '2026-10-26' && t9.titel.startsWith('✓ '),
      `… und danach steht er: „${t9 && t9.titel}"`);
    w.proLesen = 0;
    w.proEigenschaft = 0;
    w.proSchreiben = 0;
  }

  {
    // b) Microsoft antwortet im Moment der Sendung nicht (503). Bis v277
    // versuchte es erst der nächste stündliche Lauf wieder – bis zu einer
    // Stunde später. Jetzt „weiter", in ein paar Minuten; antwortet Microsoft
    // dann immer noch nicht, übernimmt die Stunde (kein Minutentakt).
    const { w, p, ms, id } = los();
    const stoerung = { methode: 'patch', code: 503, json: { error: { code: 'ServiceUnavailable', message: 'The service is temporarily unavailable. Please retry.' } } };
    ms.stoerung = stoerung;
    w.jetzt = um('2026-10-26T18:25:05+01:00');
    const a = post(p, N2.TodoGleich).a;
    check(a.ok && ms.aufgabe(id).status === 'notStarted' && !abweichung(workout(w), N2.TodoGleich, '2026-10-26') && a.offen === 0 && ms.offen().length === NEUE + 1,
      'Microsoft antwortet beim Senden mit 503: die Aufgabe bleibt offen, der Kalender ist trotzdem angeglichen');
    check(wartend(p).length === 1 && wartend(p)[0].fn === 'weiter',
      '★ … und „weiter" versucht es in ein paar Minuten wieder – nicht erst die nächste Stunde');
    check(zeileT(w) === 'Microsoft To Do: seit 26.10.2026 18:25 nicht angeglichen (Aufgabe ändern: HTTP 503, ServiceUnavailable – The service is temporarily unavailable.) '
      + `– der nächste Lauf versucht es wieder. Zuletzt etwas geändert: 26.10.2026 ${NEUE ? '18:25' : '13:11'}.`,
    `die Beschreibung des Kalenders nennt den Grund – „${zeileT(w)}"`);
    weiterFeuern(p, '2026-10-26T18:29:00+01:00');
    check(ms.aufgabe(id).status === 'notStarted' && wartend(p).length === 0,
      'Microsoft antwortet auch vier Minuten später nicht: kein zweites „weiter" – kein Minutentakt');
    ms.stoerung = null;
    feuern(p, '2026-10-26T19:05:00+01:00');
    check(ms.aufgabe(id).status === 'completed' && zeileT(w) === 'Microsoft To Do: angeglichen 26.10.2026 19:05. Zuletzt etwas geändert: 26.10.2026 19:05.',
      `… die nächste Stunde hakt ab – „${zeileT(w)}"`);

    // Antwortet Microsoft beim zweiten Versuch wieder: abgehakt nach vier Minuten.
    const z = los();
    z.ms.stoerung = stoerung;
    z.w.jetzt = um('2026-10-26T18:25:05+01:00');
    post(z.p, N2.TodoGleich);
    z.ms.stoerung = null;
    weiterFeuern(z.p, '2026-10-26T18:29:00+01:00');
    check(z.ms.aufgabe(z.id).status === 'completed' && wartend(z.p).length === 0, 'antwortet Microsoft nach vier Minuten wieder: „weiter" hakt die Aufgabe ab');
  }

  {
    // c) Den Kalender pflegt inzwischen ein anderes Projekt: Dieses hier legt
    // sich schlafen, auch für To Do – obwohl To Do jetzt vor dem Kalender
    // drankäme (kalenderFremd_()).
    const { w, p, ms, id } = los();
    const p2 = mitWelt(w, mitApp(CODE, TEST_APP));
    w.jetzt = um('2026-10-26T15:00:00+01:00');
    p2.g.einrichten();
    w.jetzt = um('2026-10-26T18:25:05+01:00');
    const vor = ms.aufrufe.length;
    const a = post(p, N2.TodoGleich).a;
    check(/anderes Skript-Projekt/.test(a.hinweis || '') && ms.aufrufe.length === vor && ms.aufgabe(id).status === 'notStarted'
      && !p.ausloeser.some((x) => x.art === 'stunden'),
    'den Kalender pflegt ein anderes Projekt: dieses fasst auch To Do nicht an – kein Aufruf bei Microsoft');
  }
}

/* ------------------------------------------------------------------ *
 * 14. Der Posteingang „An To Do"
 * ------------------------------------------------------------------ */

{
  const NAME = 'An To Do';
  const eingang = (w) => w.heisst(NAME).filter((k) => /Skript-Kennung: /.test(k.beschreibung));
  const zeileE = (k) => k.beschreibung.split('\n')[1] || '';
  const kalAusloeser = (p) => p.ausloeser.filter((x) => x.art === 'kalender');
  /** Der Kalender-Auslöser feuert – über den Namen, den er trägt. */
  const kalFeuern = (p, jetzt) => {
    if (jetzt) p.welt.jetzt = um(jetzt);
    const t = kalAusloeser(p);
    if (t.length !== 1) throw new Error(`${t.length} Kalender-Auslöser`);
    return p.g[t[0].fn]();
  };
  /** Ein Termin, wie ihn Claude (oder Tobi) in den Posteingang legt. */
  const lege = (k, titel, iso, { min = 15, text = '', ganztag = null, serie = false } = {}) => {
    const t = new Termin(k, titel, um(iso), um(iso) + min * 60000, text);
    Object.assign(t, { popup: [], ganztag, serie });
    k.termine.push(t);
    return t;
  };
  const stuendlichMit = (p, jetzt) => {
    let wurf = null;
    try { feuern(p, jetzt); } catch (x) { wurf = x; }
    return wurf;
  };
  /** Verbunden wie bei Tobi: der Plan steht, To Do hat die Standardliste „Aufgaben" und die Liste „Workout". */
  const los = ({ vorher = null } = {}) => {
    const w = new Welt('2026-10-26T10:00:00+01:00');
    const p = mitWelt(w, mitApp(CODE, TEST_APP));
    const ein = p.g.einrichten();
    w.jetzt = um('2026-10-26T12:00:05+01:00');
    post(p, N2.TodoVor);
    auffuellen(p, N2.TodoVor, '2026-10-26');
    if (vorher) vorher(w, p);
    const ms = new Microsoft(w, TEST_APP);
    w.ms = ms;
    const aufgaben = ms.neueListe('Aufgaben', 'defaultList');
    ms.neueListe('Einkauf');
    w.jetzt = um('2026-10-26T13:10:00+01:00');
    p.g.todoVerbinden();
    ms.erlauben();
    w.jetzt = um('2026-10-26T13:11:00+01:00');
    p.g.todoWarten();
    const da = () => aufgaben.aufgaben.filter((a) => !a.weg);
    return { w, p, ms, ein, da, k: eingang(w)[0], workout: ms.offen().filter((a) => a.liste.name === 'Workout').length };
  };

  {
    // a) Ohne To Do kein Posteingang; mit dem Verbinden steht er.
    let eigener = null;
    let ohne = null;
    const { w, p, ms, ein, da, k, workout: wk } = los({
      vorher: (welt, pr) => {
        // Tobi hat selbst einen Kalender dieses Namens – der bleibt seiner.
        eigener = new Kal(welt, NAME, { zone: BERLIN });
        lege(eigener, 'Zahnarzt anrufen', '2026-10-27T10:00:00+01:00');
        ohne = { kalender: eingang(welt).length, ausloeser: kalAusloeser(pr).length };
      },
    });
    check(ohne.kalender === 0 && ohne.ausloeser === 0 && !ein.includes(NAME),
      'ohne To Do: „einrichten" legt keinen Kalender „An To Do" an, keinen Kalender-Auslöser, und erwähnt ihn nicht');
    check(eingang(w).length === 1 && k && k !== eigener && k.zone === BERLIN && k.gewaehlt === false && k.termine.length === 0,
      'mit To Do verbunden: genau ein eigener Kalender „An To Do" (Berliner Zeit, in der Ansicht abgewählt) – nicht der, den Tobi selbst so genannt hat');
    check(kalAusloeser(p).length === 1 && kalAusloeser(p)[0].fn === 'todoEingang' && kalAusloeser(p)[0].wert === k.id
      && p.ausloeser.filter((x) => x.art === 'stunden').length === 1,
    'genau ein Kalender-Auslöser „todoEingang" auf diesem Kalender – neben dem einen stündlichen');
    check(/^Posteingang für Microsoft To Do/.test(k.beschreibung) && zeileE(k) === 'Noch nichts übernommen.' && /\nSkript-Kennung: wk-[0-9a-f]{12}$/.test(k.beschreibung),
      `seine Beschreibung sagt, wofür er da ist – „${k.beschreibung.split('\n')[0].slice(0, 70)}…"`);
    check(p.protokoll.some((z) => z.startsWith('✓ Kalender „An To Do" angelegt') && /sobald er dort steht/.test(z)),
      'im Protokoll des Verbindens steht, dass es ihn gibt und wann er anspringt');

    // ★ Claude legt einen Termin hinein: morgen 9:00, mit Notiz.
    // Alles außerhalb des Posteingangs: jeder Termin, den nicht das Skript angelegt hat, und jede Beschreibung.
    const draussen = () => JSON.stringify(w.kalender.filter((x) => x !== k).map((x) => [x.name, x.weg, x === workout(w) ? '' : x.beschreibung,
      x.termine.filter((t) => !t.tags.workoutSkript).map((t) => [t.id, t.titel, t.beginn, t.ende, t.beschreibung, t.weg, t.tags])]));
    const fremdVor = draussen();
    w.jetzt = um('2026-10-26T18:40:00+01:00');
    const t1 = lege(k, 'Workout: Arbeits-To-Do testen', '2026-10-27T09:00:00+01:00', { text: '1) Azure öffnen\n2) Claude schreiben' });
    const vor = ms.aufrufe.length;
    const g = kalFeuern(p);
    const a = da()[0];
    check(g && g.angelegt === 1 && da().length === 1 && a.title === 'Workout: Arbeits-To-Do testen' && a.status === 'notStarted'
      && gleich(a.body, { content: '1) Azure öffnen\n2) Claude schreiben', contentType: 'text' }),
    `★ ein Termin im Posteingang: Der Kalender-Auslöser macht daraus eine Aufgabe in „Aufgaben" – „${a && a.title}", mit der Notiz`);
    check(a && gleich(a.dueDateTime, { dateTime: '2026-10-27T00:00:00', timeZone: 'UTC' }) && a.erinnerung === true
      && gleich(a.reminderDateTime, { dateTime: '2026-10-27T08:00:00', timeZone: 'UTC' }),
    'fällig Di 27.10., Erinnerung um 9:00 Berliner Zeit (08:00 UTC)');
    check(t1.weg && k.termine.filter((t) => !t.weg).length === 0 && zeileE(k) === 'Zuletzt übernommen: 26.10.2026 18:40 – „Workout: Arbeits-To-Do testen".',
      `der Termin ist danach weg, und die Beschreibung sagt, was geschah – „${zeileE(k)}"`);
    const neuA = ms.aufrufe.slice(vor).filter((x) => x.url.startsWith(GRAPH));
    check(neuA.filter((x) => x.methode === 'post').length === 1 && neuA.filter((x) => x.methode === 'get').length === 1
      && ms.offen().filter((x) => x.liste.name === 'Workout').length === wk && !ms.listen.find((l) => l.name === 'Einkauf').aufgaben.length,
    'bei Microsoft: einmal die Listen gelesen, eine Aufgabe angelegt – die Liste „Workout" und andere Listen bleiben, wie sie sind');
    check(p.protokoll[p.protokoll.length - 1] === 'Posteingang „An To Do": 1 Aufgabe angelegt („Workout: Arbeits-To-Do testen")',
      `im Protokoll – „${p.protokoll[p.protokoll.length - 1]}"`);
    // Das Löschen ändert den Kalender wieder: Der Auslöser feuert noch einmal.
    const vor2 = ms.aufrufe.length;
    const g2 = kalFeuern(p, '2026-10-26T18:40:20+01:00');
    check(g2.angelegt === 0 && ms.aufrufe.length === vor2 && da().length === 1, 'der Auslöser feuert durch das Löschen noch einmal: nichts zu tun, kein Aufruf bei Microsoft');
    check(eigener.termine.filter((t) => !t.weg).length === 1 && eigener.beschreibung === '' && draussen() === fremdVor,
    'Tobis eigener Kalender „An To Do" und alle anderen Kalender sind unberührt – sein Termin dort wird keine Aufgabe');

    // Ganztägig: ohne Erinnerung. Kurz nach Mitternacht: der Berliner Tag. HTML wird Text. Ohne Titel: „Aufgabe".
    lege(k, 'Steuer abgeben', '2026-10-30T00:00:00+01:00', { min: 1440, ganztag: '2026-10-30', text: '<p>Belege:</p><ul><li>Arzt &amp; Apotheke</li><li>Spenden</li></ul>' });
    lege(k, '  Nachtschicht  melden ', '2026-10-29T00:30:00+01:00');
    lege(k, '', '2026-10-31T12:00:00+01:00');
    const g3 = kalFeuern(p, '2026-10-26T19:00:00+01:00');
    const nach = (titel) => da().find((x) => x.title === titel);
    const st = nach('Steuer abgeben');
    const ns = nach('Nachtschicht melden');
    check(g3.angelegt === 3 && st && gleich(st.dueDateTime, { dateTime: '2026-10-30T00:00:00', timeZone: 'UTC' }) && st.erinnerung === false && st.reminderDateTime === null
      && st.body.content === 'Belege:\n– Arzt & Apotheke\n– Spenden',
    `ganztägig: fällig an dem Tag, ohne Erinnerung; die Notiz aus HTML wird Text („${st && st.body.content.replace(/\n/g, ' ⏎ ')}")`);
    check(ns && gleich(ns.dueDateTime, { dateTime: '2026-10-29T00:00:00', timeZone: 'UTC' }) && gleich(ns.reminderDateTime, { dateTime: '2026-10-28T23:30:00', timeZone: 'UTC' }),
      '0:30 Uhr in Berlin: fällig am Berliner Tag (Do 29.10.), nicht am Tag davor in UTC – der Titel ohne doppelte Leerzeichen');
    check(!!nach('Aufgabe') && !nach('Aufgabe').body && zeileE(k) === 'Zuletzt übernommen: 26.10.2026 19:00 – „Nachtschicht melden" und 2 weitere.',
      `ein Termin ohne Titel und ohne Notiz wird „Aufgabe" – „${zeileE(k)}"`);
    const alles = [k.beschreibung, ...p.protokoll].join('\n');
    check(!ms.ausgegeben.some((z) => alles.includes(z)), 'kein Zugang in der Beschreibung des Posteingangs oder im Protokoll');
  }

  {
    // b) Ohne Kalender-Auslöser (Google lässt ihn nicht zu): Der stündliche Lauf nimmt es mit.
    const w = new Welt('2026-10-26T10:00:00+01:00');
    const p = mitWelt(w, mitApp(CODE, TEST_APP));
    p.ohneKalenderAusloeser = true;
    p.g.einrichten();
    const ms = new Microsoft(w, TEST_APP);
    w.ms = ms;
    const aufgaben = ms.neueListe('Aufgaben', 'defaultList');
    p.g.todoVerbinden();
    ms.erlauben();
    w.jetzt = um('2026-10-26T10:01:00+01:00');
    p.g.todoWarten();
    const k = eingang(w)[0];
    check(!!k && kalAusloeser(p).length === 0 && p.protokoll.some((z) => /mit dem stündlichen Lauf \(einen Auslöser, der sofort anspringt, ließ Google nicht zu\)/.test(z)),
      'Google lässt den Kalender-Auslöser nicht zu: Der Kalender steht trotzdem, und das Protokoll sagt „mit dem stündlichen Lauf"');
    lege(k, 'Bänder einpacken', '2026-10-27T07:00:00+01:00');
    const wurf = stuendlichMit(p, '2026-10-26T10:30:00+01:00');
    check(!wurf && aufgaben.aufgaben.length === 1 && aufgaben.aufgaben[0].title === 'Bänder einpacken' && k.termine.every((t) => t.weg)
      && p.protokoll.includes('Posteingang „An To Do": 1 Aufgabe angelegt („Bänder einpacken")'),
    '★ der stündliche Lauf macht die Aufgabe daraus – auch ohne Vorschau der App und ohne Kalender-Auslöser');
    const vor = ms.aufrufe.length;
    const n = p.protokoll.length;
    stuendlichMit(p, '2026-10-26T11:30:00+01:00');
    check(ms.aufrufe.length === vor && !p.protokoll.slice(n).some((z) => /Posteingang/.test(z)), 'eine Stunde ohne Termin im Posteingang: kein Aufruf bei Microsoft, keine Zeile im Protokoll');

    // „einrichten" mit To Do: findet ihn wieder, kein zweiter – und ohne Sperre jetzt mit Auslöser.
    p.ohneKalenderAusloeser = false;
    w.jetzt = um('2026-10-26T12:00:00+01:00');
    const ein = p.g.einrichten();
    check(eingang(w).length === 1 && eingang(w)[0] === k && kalAusloeser(p).length === 1 && p.ausloeser.length === 2
      && /✓ Kalender „An To Do" wiedergefunden/.test(ein) && zeileE(k) === 'Zuletzt übernommen: 26.10.2026 10:30 – „Bänder einpacken".',
    '„einrichten" findet den Posteingang wieder – kein zweiter, genau ein Kalender-Auslöser neben dem stündlichen, die letzte Zeile bleibt');
    p.g.einrichten();
    check(eingang(w).length === 1 && kalAusloeser(p).length === 1 && p.ausloeser.length === 2, '„einrichten" noch einmal: nichts doppelt');

    // Ein neues Projekt (anderer Code-Stand im selben Konto) übernimmt ihn beim Verbinden.
    const p2 = mitWelt(w, mitApp(CODE, TEST_APP));
    p2.g.einrichten();
    p2.g.todoVerbinden();
    ms.erlauben();
    w.jetzt = um('2026-10-26T12:05:00+01:00');
    p2.g.todoWarten();
    lege(k, 'Nur einmal', '2026-10-28T08:00:00+01:00');
    const gAlt = kalFeuern(p, '2026-10-26T12:06:00+01:00');
    check(eingang(w).length === 1 && gAlt.gelaufen === false && aufgaben.aufgaben.length === 1,
      'ein zweites Skript-Projekt übernimmt denselben Kalender (kein zweiter) – das alte nimmt nichts mehr heraus');
    kalFeuern(p2, '2026-10-26T12:06:05+01:00');
    check(aufgaben.aufgaben.filter((a) => a.title === 'Nur einmal').length === 1, '… und das neue macht genau eine Aufgabe daraus');
  }

  {
    // c) Microsoft antwortet nicht: Der Termin bleibt liegen, später genau eine Aufgabe.
    const { p, ms, da, k } = los();
    ms.stoerung = { methode: 'post', code: 503, json: { error: { code: 'ServiceUnavailable', message: 'The service is temporarily unavailable. Please retry.' } } };
    const t = lege(k, 'Rezept abholen', '2026-10-27T16:00:00+01:00');
    const g = kalFeuern(p, '2026-10-26T18:40:00+01:00');
    check(g.angelegt === 0 && g.wartet === 1 && !g.fehler && !t.weg && da().length === 0
      && zeileE(k) === 'Wartet seit 26.10.2026 18:40: 1 Termin (Aufgabe anlegen: HTTP 503, ServiceUnavailable – The service is temporarily unavailable.) – der nächste Lauf versucht es wieder.',
    `Microsoft antwortet mit 503: keine Aufgabe, der Termin bleibt liegen – „${zeileE(k)}"`);
    const w1 = stuendlichMit(p, '2026-10-26T19:05:00+01:00');
    check(!w1 && !t.weg && da().length === 0 && /^Wartet seit 26\.10\.2026 18:40: /.test(zeileE(k)), 'die nächste Stunde, Microsoft antwortet immer noch nicht: weiter „wartet seit 18:40", kein Fehler, keine Mail');
    ms.stoerung = null;
    const w2 = stuendlichMit(p, '2026-10-26T20:05:00+01:00');
    check(!w2 && t.weg && da().length === 1 && da()[0].title === 'Rezept abholen' && zeileE(k) === 'Zuletzt übernommen: 26.10.2026 20:05 – „Rezept abholen".',
      '★ antwortet Microsoft wieder: genau eine Aufgabe, der Termin ist weg – nichts verloren, nichts doppelt');

    // Die Aufgabe steht, aber das Löschen des Termins scheitert: keine zweite Aufgabe.
    const t2 = lege(k, 'Paket zur Post', '2026-10-28T12:00:00+01:00');
    const echt = t2.deleteEvent.bind(t2);
    let gescheitert = 0;
    t2.deleteEvent = () => { gescheitert += 1; throw new Error('Service error: Calendar'); };
    const g2 = kalFeuern(p, '2026-10-26T20:10:00+01:00');
    check(gescheitert === 1 && da().filter((a) => a.title === 'Paket zur Post').length === 1 && !t2.weg && t2.tags.workoutAnToDo === da().find((a) => a.title === 'Paket zur Post').id
      && !!g2.fehler,
    'die Aufgabe steht, das Löschen des Termins scheitert: Der Termin trägt die Markierung mit der id der Aufgabe');
    t2.deleteEvent = echt;
    const vor = ms.aufrufe.length;
    const g3 = kalFeuern(p, '2026-10-26T20:11:00+01:00');
    check(t2.weg && g3.angelegt === 0 && ms.aufrufe.length === vor && da().filter((a) => a.title === 'Paket zur Post').length === 1 && /^Nichts offen/.test(zeileE(k)),
      `★ der nächste Lauf löscht nur noch den Termin – keine zweite Aufgabe, kein Aufruf bei Microsoft („${zeileE(k)}")`);
  }

  {
    // d) Ein Termin, den To Do so nicht annimmt, hält die anderen nicht auf.
    const { w, p, ms, da, k } = los();
    ms.nimmtNicht = (b) => /kaputt/.test(b.title);
    const schlecht = lege(k, 'kaputt', '2026-10-27T08:00:00+01:00');
    const gut = lege(k, 'Getränke kaufen', '2026-10-27T18:00:00+01:00');
    let wurf = null;
    let g = null;
    try { g = kalFeuern(p, '2026-10-26T18:40:00+01:00'); } catch (x) { wurf = x; }
    check(!wurf && g && g.angelegt === 1 && gut.weg && !schlecht.weg && da().length === 1 && da()[0].title === 'Getränke kaufen',
      'To Do nimmt einen Termin nicht an (HTTP 400): Der andere wird trotzdem zur Aufgabe, der abgelehnte bleibt liegen – der Auslöser wirft nicht');
    check(zeileE(k) === '✗ 26.10.2026 18:40: To Do: Aufgabe anlegen ging nicht (HTTP 400, BadRequest).',
      `die Beschreibung sagt, was nicht ging – „${zeileE(k)}"`);
    const w1 = stuendlichMit(p, '2026-10-26T19:05:00+01:00');
    const w2 = stuendlichMit(p, '2026-10-26T20:05:00+01:00');
    check(!!w1 && w1.message === 'To Do: Aufgabe anlegen ging nicht (HTTP 400, BadRequest).' && !w2 && !schlecht.weg && da().length === 1,
      `der stündliche Lauf meldet es einmal (Mail von Google), die Stunde danach nicht noch einmal – „${w1 && w1.message}"`);
    check(!abweichung(workout(w), N2.TodoVor, '2026-10-26', { nah: true }), 'der Kalender „Workout" steht dabei wie immer');
    // Tobi löscht den abgelehnten Termin: wieder still.
    schlecht.weg = true;
    const w3 = stuendlichMit(p, '2026-10-26T21:05:00+01:00');
    check(!w3 && /^Nichts offen \(26\.10\.2026 21:05\)\.$/.test(zeileE(k)), `der abgelehnte Termin ist gelöscht: „${zeileE(k)}"`);

    // Ein Serientermin bleibt liegen – sonst entstünde jeden Tag eine Aufgabe.
    const serie = lege(k, 'Jeden Tag', '2026-10-27T07:00:00+01:00', { serie: true });
    const vor = ms.aufrufe.length;
    const gS = kalFeuern(p, '2026-10-26T21:10:00+01:00');
    check(gS.angelegt === 0 && gS.serie === 1 && !serie.weg && ms.aufrufe.length === vor && / Serientermine übernimmt das Skript nicht\.$/.test(zeileE(k)),
      `ein Serientermin bleibt liegen, kein Aufruf bei Microsoft – „${zeileE(k)}"`);
    serie.weg = true;

    // 25 auf einmal: 20 in diesem Lauf, der Rest im nächsten.
    for (let i = 1; i <= 25; i++) lege(k, `Punkt ${String(i).padStart(2, '0')}`, `2026-11-${String(i).padStart(2, '0')}T09:00:00+01:00`);
    const vorher = da().length;
    const g25 = kalFeuern(p, '2026-10-26T21:20:00+01:00');
    check(g25.angelegt === 20 && g25.wartet === 5 && da().length === vorher + 20 && da().some((a) => a.title === 'Punkt 01') && !da().some((a) => a.title === 'Punkt 21')
      && / Noch 5 offen – der nächste Lauf macht weiter\.$/.test(zeileE(k)),
    '25 Termine auf einmal: 20 in diesem Lauf, die frühesten zuerst – „noch 5 offen"');
    kalFeuern(p, '2026-10-26T21:20:30+01:00');
    check(da().length === vorher + 25 && k.termine.every((t) => t.weg) && new Set(da().map((a) => a.title)).size === da().length,
      'der nächste Lauf nimmt den Rest – 25 Aufgaben, keine doppelt');
  }

  {
    // e) Die Anmeldung gilt nicht mehr; getrennt.
    const { w, p, ms, da, k } = los();
    ms.erneuern.clear();
    const t = lege(k, 'Später', '2026-10-28T09:00:00+01:00');
    // Der Zugang ist nach einer Stunde abgelaufen, der Erneuerungs-Token gilt nicht mehr.
    const g = kalFeuern(p, '2026-10-26T15:00:00+01:00');
    const stand = probe(p).todo;
    check(!!g.fehler && /todoVerbinden/.test(g.fehler) && !t.weg && da().length === 0 && stand && stand.verbunden === false && /todoVerbinden/.test(stand.hinweis || ''),
      'die Anmeldung bei Microsoft gilt nicht mehr: Der Termin bleibt liegen, und die App erfährt es („todoVerbinden")');
    const vor = ms.aufrufe.length;
    kalFeuern(p, '2026-10-26T15:01:00+01:00');
    check(ms.aufrufe.length === vor && !t.weg, 'danach fragt kein Lauf Microsoft mehr umsonst – der Termin wartet auf das neue Verbinden');
    p.g.todoVerbinden();
    ms.erlauben();
    w.jetzt = um('2026-10-26T15:05:00+01:00');
    p.g.todoWarten();
    kalFeuern(p, '2026-10-26T15:05:30+01:00');
    check(t.weg && da().length === 1 && da()[0].title === 'Später' && eingang(w).length === 1 && kalAusloeser(p).length === 1,
      'neu verbunden: Der wartende Termin wird zur Aufgabe – derselbe Kalender, genau ein Auslöser');

    const t2 = lege(k, 'Nach dem Trennen', '2026-10-29T09:00:00+01:00');
    w.jetzt = um('2026-10-26T16:00:00+01:00');
    const tr = p.g.todoTrennen();
    const vorT = ms.aufrufe.length;
    const wurf = stuendlichMit(p, '2026-10-26T16:30:00+01:00');
    check(kalAusloeser(p).length === 0 && /Der Kalender „An To Do" bleibt stehen/.test(tr) && !wurf && !t2.weg && ms.aufrufe.length === vorT && !k.weg,
      'getrennt: der Kalender-Auslöser ist weg, der Kalender bleibt, aus einem Termin wird keine Aufgabe – kein Aufruf bei Microsoft');
  }

  {
    // h) Abhaken (v292): „Workout Arbeits to do testen können wir ja abhaken" – ein Termin „✓ Titel" hakt die
    //    offene Aufgabe dieses Namens ab, statt eine anzulegen.
    const { p, ms, da, k, workout } = los();
    const einkauf = ms.listen.find((l) => l.name === 'Einkauf');
    const neu = (liste, title, status = 'notStarted') => {
      const a = { id: `AAMkHaken${++ms.nr}=`, title, status, weg: false, liste, aenderungen: 0 };
      liste.aufgaben.push(a);
      return a;
    };
    const aufgaben = ms.listen.find((l) => l.art === 'defaultList');
    const test = neu(aufgaben, 'Workout: Arbeits-To-Do testen');
    const upgrade = neu(aufgaben, 'Upgrade');
    const milch = neu(einkauf, 'Milch  kaufen');
    lege(k, '✓ Workout: Arbeits-To-Do testen', '2026-10-26T14:00:00+01:00', { ganztag: '2026-10-26' });
    const vor = ms.aufrufe.length;
    kalFeuern(p, '2026-10-26T14:00:00+01:00');
    const lesen = ms.aufrufe.slice(vor).map((x) => x.url).filter((x) => /\/tasks\?/.test(x));
    check(test.status === 'completed' && upgrade.status === 'notStarted' && da().length === 2 && k.termine.every((t) => t.weg),
      '★ „✓ Workout: Arbeits-To-Do testen" im Posteingang: Die Aufgabe ist abgehakt, keine neue angelegt, die anderen sind unberührt, der Termin ist weg');
    check(zeileE(k) === 'Zuletzt abgehakt: 26.10.2026 14:00 – „Workout: Arbeits-To-Do testen".'
      && p.protokoll[p.protokoll.length - 1] === 'Posteingang „An To Do": „Workout: Arbeits-To-Do testen" abgehakt',
    `die Beschreibung von „An To Do" und das Protokoll sagen es („${zeileE(k)}")`);
    check(lesen.length === 2 && lesen.every((x) => !/ /.test(x) && /\$filter=status%20ne%20'completed'&\$top=100$/.test(x))
      && !lesen.some((x) => x.includes(encodeURIComponent(ms.listen.find((l) => l.name === 'Workout').id))),
    `gelesen werden nur die offenen Aufgaben der Listen außer „Workout" (${lesen.length} Aufrufe), die Adresse ohne Leerzeichen`);
    check(ms.offen().filter((a) => a.liste.name === 'Workout').length === workout, 'die Liste „Workout" bleibt, wie sie ist');

    // Andere Schreibweise, andere Liste, Groß/Klein und Leerraum egal.
    lege(k, 'erledigt:  milch kaufen', '2026-10-26T14:10:00+01:00');
    kalFeuern(p, '2026-10-26T14:10:00+01:00');
    check(milch.status === 'completed' && zeileE(k) === 'Zuletzt abgehakt: 26.10.2026 14:10 – „milch kaufen".',
      '„erledigt: milch kaufen": auch in einer anderen Liste, ohne Groß/Klein und mit zusammengezogenem Leerraum');

    // Nicht offen (schon abgehakt, oder es gibt sie nicht): nichts geschieht, der Termin kommt trotzdem weg.
    lege(k, '✓ Upgrade machen', '2026-10-26T14:20:00+01:00');
    lege(k, '✓ Workout: Arbeits-To-Do testen', '2026-10-26T14:21:00+01:00');
    kalFeuern(p, '2026-10-26T14:20:00+01:00');
    check(upgrade.status === 'notStarted' && test.aenderungen === 1 && da().length === 2 && k.termine.every((t) => t.weg)
      && /^Nicht abgehakt: 26\.10\.2026 14:20 – „Upgrade machen" steht in To Do nicht offen\. Nicht abgehakt: .* – „Workout: Arbeits-To-Do testen" steht in To Do nicht offen\.$/.test(zeileE(k)),
    `eine Aufgabe, die es so nicht (mehr) offen gibt: nichts wird angefasst oder angelegt, und die Beschreibung sagt es („${zeileE(k)}")`);

    // Mehrdeutig: zwei offene Aufgaben heißen so – keine wird abgehakt.
    const u2 = neu(einkauf, 'upgrade');
    lege(k, '✓ Upgrade', '2026-10-26T14:30:00+01:00');
    kalFeuern(p, '2026-10-26T14:30:00+01:00');
    check(upgrade.status === 'notStarted' && u2.status === 'notStarted' && zeileE(k) === 'Nicht abgehakt: 26.10.2026 14:30 – „Upgrade" steht 2-mal offen in To Do.',
      `zwei offene Aufgaben mit dem Namen: keine abgehakt („${zeileE(k)}")`);

    // Eine Aufgabe der Liste „Workout" hakt der Posteingang nie ab – die gleicht das Skript selbst an.
    const eigene = ms.offen().find((a) => a.liste.name === 'Workout');
    lege(k, `✓ ${eigene.title}`, '2026-10-26T14:40:00+01:00');
    kalFeuern(p, '2026-10-26T14:40:00+01:00');
    check(eigene.status !== 'completed' && /steht in To Do nicht offen\.$/.test(zeileE(k)), 'eine Aufgabe der Liste „Workout": bleibt offen');

    // Anlegen und Abhaken im selben Lauf; ein gewöhnlicher Titel mit Haken mittendrin bleibt eine Aufgabe.
    lege(k, 'Neu ✓ geprüft', '2026-10-26T14:50:00+01:00');
    lege(k, '✓ upgrade', '2026-10-26T14:51:00+01:00');
    u2.status = 'completed';
    kalFeuern(p, '2026-10-26T14:50:00+01:00');
    check(da().some((a) => a.title === 'Neu ✓ geprüft') && upgrade.status === 'completed'
      && zeileE(k) === 'Zuletzt übernommen: 26.10.2026 14:50 – „Neu ✓ geprüft". Zuletzt abgehakt: 26.10.2026 14:50 – „upgrade".',
    `anlegen und abhaken in einem Lauf – beides steht in der Beschreibung („${zeileE(k)}")`);

    // Microsoft antwortet beim Lesen nicht: Der Termin bleibt liegen, nichts ist abgehakt, der nächste Lauf holt es nach.
    const spaeter = neu(aufgaben, 'Später abhaken');
    lege(k, '✓ Später abhaken', '2026-10-26T15:00:00+01:00');
    ms.stoerung = { code: 503, json: { error: { code: 'ServiceUnavailable', message: 'The service is temporarily unavailable.' } }, methode: 'get' };
    kalFeuern(p, '2026-10-26T15:00:00+01:00');
    const lag = k.termine.filter((t) => !t.weg).length;
    ms.stoerung = null;
    kalFeuern(p, '2026-10-26T15:10:00+01:00');
    check(lag === 1 && spaeter.status === 'completed' && k.termine.every((t) => t.weg) && /^Zuletzt abgehakt: 26\.10\.2026 15:10/.test(zeileE(k)),
      'Microsoft antwortet nicht: Der Termin bleibt liegen, und der nächste Lauf hakt ab');
    check(/hakt stattdessen die offene Aufgabe ab/.test(k.beschreibung), 'die Beschreibung des Kalenders erklärt den Haken');
  }
}

/* ------------------------------------------------------------------ *
 * 15. Das Büro-Workout als Mail (v285)
 *
 *     „Ich benutz bei der Arbeit ja meinen Outlook to Do Liste. Kann man das
 *      nicht connecten?" – „Mail mit Fähnchen ist doch gut, wir können die
 *      mails ja bestimmt automatisiert ausblenden oder in nen unterordner
 *      ablegen"
 *
 * Tobis Firma lässt keine fremde App an sein Arbeitskonto (16.12.2026:
 * „Administratorgenehmigung erforderlich"). Eine Mail kommt hinein, und die
 * Regel in seinem Outlook – Absender und „Büro-Workout" im Betreff → Ordner,
 * Fähnchen für heute – macht aus ihr eine Aufgabe. Hier: dass genau die eine
 * Mail hinausgeht, mit diesem Betreff, an diese Adresse, und sonst keine.
 * ------------------------------------------------------------------ */

{
  const ADR = 'buero@firma.example';
  const ZEILE = "const BUERO_MAIL = '';";
  check(VORLAGE.split(ZEILE).length === 2 && !/^const BUERO_MAIL = '[^']+';$/m.test(VORLAGE),
    'Vorlage: BUERO_MAIL steht in einer Zeile für sich und ist leer – keine Adresse im Repository');
  const mitMail = (code, adr) => code.replace(ZEILE, `const BUERO_MAIL = '${adr}';`);
  const stunde = (p, jetzt) => {
    let wurf = null;
    let r = null;
    try { r = feuern(p, jetzt); } catch (x) { wurf = x; }
    return { r, wurf };
  };
  const zeileM = (w) => workout(w).beschreibung.split('\n').find((z) => z.startsWith('Büro-Mail')) || null;
  const h = N2.BueroSo.buero.tage['2026-10-26'];
  const [titel, liste] = N2.BueroSo.texte[h];
  check(/^Büro-Workout · \d+ Übung(en)? · \d+ S(atz|ätze)$/.test(titel) && liste.split('\n').length >= 1 && liste.split('\n').every((z) => /^• \d+ × \S+ \S/.test(z)),
    `der Text, den die App mitschickt: „${titel}" und darunter die Übungen (${liste.split('\n').length})`);
  /** Sonntagabend eingerichtet, die Vorschau vom Sonntagabend liegt da. */
  const los = (code = mitMail(CODE, ADR)) => {
    const w = new Welt('2026-10-25T19:00:00+01:00');
    const p = mitWelt(w, code);
    const ein = p.g.einrichten();
    w.jetzt = um('2026-10-25T20:00:05+01:00');
    const a = post(p, N2.BueroSo).a;
    return { w, p, ein, a };
  };

  {
    // a) Ohne Adresse: nichts – auch nicht an eine Adresse, die mit der Sendung kommt.
    const w = new Welt('2026-10-26T11:00:00+01:00');
    const p = mitWelt(w, CODE);
    const ein = p.g.einrichten();
    w.jetzt = um('2026-10-26T12:00:05+01:00');
    const a = post(p, { ...N2.BueroMo, bueroMail: 'x@angreifer.example', buero: { ...N2.BueroMo.buero, an: 'x@angreifer.example' } }).a;
    const { wurf } = stunde(p, '2026-10-26T12:30:00+01:00');
    check(/– Büro-Workout als Mail: nicht eingerichtet/.test(ein) && a.ok && a.code === 'angekommen' && !wurf && w.mails.length === 0
      && !p.props.has('workout.mail.an') && zeileM(w) === null,
    'ohne Adresse im Code: „einrichten" sagt es, die Vorschau mit Büro-Workout wird angenommen, und keine Mail geht hinaus – auch nicht an eine Adresse aus der Sendung');
  }

  {
    // b) ★ Tobis Woche: Sonntagabend eingerichtet, Montag früh die Mail.
    const { w, p, ein, a } = los();
    check(new RegExp(`✓ Büro-Workout als Mail: an Bürotagen ab 6:00 Uhr an ${ADR.replace('.', '\\.')}\\. Abstellen`).test(ein)
      && p.props.get('workout.mail.an') === ADR && a.ok && w.mails.length === 0,
    '„einrichten" übernimmt die Adresse aus BUERO_MAIL und sagt es; am Sonntagabend geht keine Mail hinaus (sonntags steht kein Büro-Workout an)');
    stunde(p, '2026-10-25T23:30:00+01:00');
    stunde(p, '2026-10-26T05:30:00+01:00');
    check(w.mails.length === 0 && zeileM(w) === 'Büro-Mail: eingerichtet, noch keine gesendet.',
      `Montag 5:30: noch keine – vor 6 Uhr geht nichts hinaus („${zeileM(w)}")`);
    const { r, wurf } = stunde(p, '2026-10-26T06:30:00+01:00');
    const m = w.mails[0] || {};
    check(!wurf && r && r.tag === '2026-10-26' && w.mails.length === 1 && m.an === ADR && m.betreff === titel && m.betreff.startsWith('Büro-Workout')
      && m.text.startsWith(`${liste}\n\n`) && /bueroMailAus/.test(m.text) && uhrB(m.um) === '06:30',
    `★ Montag 6:30: genau eine Mail an die Adresse – Betreff „${m.betreff}", darin die Übungen und wie man sie abstellt`);
    check(zeileM(w) === `Büro-Mail: zuletzt gesendet 26.10.2026 06:30 – „${titel}".` && !workout(w).beschreibung.includes('@firma')
      && p.protokoll.some((z) => z === `✓ Büro-Mail gesendet: „${titel}".`),
    `im Kalender steht, wann sie hinausging – ohne die Adresse („${zeileM(w)}")`);
    stunde(p, '2026-10-26T07:30:00+01:00');
    stunde(p, '2026-10-26T08:30:00+01:00');
    w.jetzt = um('2026-10-26T12:00:05+01:00');
    const a2 = post(p, N2.BueroMo);
    stunde(p, '2026-10-26T12:30:00+01:00');
    check(w.mails.length === 1 && a2.a.ok && a2.a.code === 'angekommen' && !a2.roh.includes('@'),
      'die Stunden danach und eine neue Sendung der App am Mittag: keine zweite Mail – eine je Tag; die Antwort an die App nennt keine Adresse');
    stunde(p, '2026-10-27T05:30:00+01:00');
    const vorSechs = w.mails.length;
    stunde(p, '2026-10-27T06:30:00+01:00');
    check(vorSechs === 1 && w.mails.length === 2 && tagB(w.mails[1].um) === '2026-10-27' && w.mails[1].betreff.startsWith('Büro-Workout'),
      'Dienstag, das Training blieb liegen: um 6:30 die Mail für den neuen Tag');
    for (const tag of ['28', '29', '30']) stunde(p, `2026-10-${tag}T06:30:00+01:00`);
    const freitag = w.mails.length;
    stunde(p, '2026-10-31T06:30:00+01:00');
    stunde(p, '2026-10-31T10:30:00+01:00');
    stunde(p, '2026-11-01T06:30:00+01:00');
    const wochenende = w.mails.length;
    stunde(p, '2026-11-02T06:30:00+01:00');
    check(freitag === 5 && wochenende === 5 && w.mails.length === 6 && tagB(w.mails[5].um) === '2026-11-02'
      && w.mails.every((x) => x.an === ADR && uhrB(x.um) === '06:30'),
    'Mittwoch bis Freitag je eine, Samstag und Sonntag keine, Montag wieder – jede um 6:30 an dieselbe Adresse');
  }

  {
    // c) Die erste Vorschau kommt erst am Vormittag: sofort – und ab 16 Uhr nicht mehr.
    const vormittag = () => {
      const w = new Welt('2026-10-26T09:00:00+01:00');
      const p = mitWelt(w, mitMail(CODE, ADR));
      p.g.einrichten();
      return { w, p };
    };
    const { w, p } = vormittag();
    w.jetzt = um('2026-10-26T12:00:05+01:00');
    const a = post(p, N2.BueroMo).a;
    check(a.ok && a.code === 'angekommen' && w.mails.length === 1 && uhrB(w.mails[0].um) === '12:00' && w.mails[0].betreff === titel
      && /^Büro-Mail: zuletzt gesendet 26\.10\.2026 12:00/.test(zeileM(w) || ''),
    'die Sendung kommt um 12 Uhr an einem Bürotag: Die Mail geht gleich mit hinaus, nicht erst zur nächsten halben Stunde');
    const z = vormittag();
    z.w.jetzt = um('2026-10-26T16:00:05+01:00');
    const a2 = post(z.p, N2.BueroMo).a;
    stunde(z.p, '2026-10-26T16:30:00+01:00');
    stunde(z.p, '2026-10-26T23:30:00+01:00');
    check(a2.ok && z.w.mails.length === 0, 'dieselbe Sendung um 16 Uhr: keine Mail mehr – dann ist niemand mehr im Büro (buero.bis der App)');
    stunde(z.p, '2026-10-27T06:30:00+01:00');
    check(z.w.mails.length === 1, 'und am nächsten Morgen kommt die für Dienstag');
  }

  {
    // d) Die Einheit ist schon angefangen (zu Hause, vor der Arbeit): kein Büro-Workout, keine Mail.
    const w = new Welt('2026-10-26T05:00:00+01:00');
    const p = mitWelt(w, mitMail(CODE, ADR));
    p.g.einrichten();
    w.jetzt = um('2026-10-26T07:45:05+01:00');
    const a = post(p, N2.BueroAn).a;
    stunde(p, '2026-10-26T08:30:00+01:00');
    check(a.ok && w.mails.length === 0, 'die Einheit ist um 7:40 zu Hause angefangen: Für heute steht kein Büro-Workout mehr da, und keine Mail geht hinaus');
  }

  {
    // e) Google nimmt die Mail nicht an: nichts wirft, der Kalender läuft, die nächste Stunde versucht es wieder.
    const { w, p } = los();
    w.mailFehler = 'Service invoked too many times for one day: email.';
    const { r, wurf } = stunde(p, '2026-10-26T06:30:00+01:00');
    const gemeldet = () => p.protokoll.filter((z) => z.startsWith('✗ Büro-Mail')).length;
    check(!wurf && r && r.tag === '2026-10-26' && !r.fehler && w.mails.length === 0 && gemeldet() === 1
      && /^Büro-Mail: ✗ 26\.10\.2026 06:30 nicht gesendet \(Service invoked/.test(zeileM(w) || ''),
    `das Senden scheitert: Der Lauf wirft nicht, der Kalender ist angeglichen, und es steht da („${(zeileM(w) || '').slice(0, 70)}…")`);
    stunde(p, '2026-10-26T07:30:00+01:00');
    check(w.mails.length === 0 && gemeldet() === 1, 'die Stunde danach scheitert wieder – im Protokoll steht es nur einmal');
    w.mailFehler = null;
    stunde(p, '2026-10-26T08:30:00+01:00');
    check(w.mails.length === 1 && uhrB(w.mails[0].um) === '08:30' && zeileM(w) === `Büro-Mail: zuletzt gesendet 26.10.2026 08:30 – „${titel}".`,
      'sobald Google wieder annimmt, geht sie hinaus – einmal – und der Fehler ist aus der Beschreibung');
  }

  {
    // f) Neuer Code ohne Adresse: Sie gilt weiter. Abstellen. Und Unsinn in der Zeile.
    const { w, p } = los();
    p.ersetzen(CODE);
    const ein2 = p.g.einrichten();
    stunde(p, '2026-10-26T06:30:00+01:00');
    check(new RegExp(`an ${ADR.replace('.', '\\.')} \\(vom letzten Einrichten\\)`).test(ein2) && w.mails.length === 1 && w.mails[0].an === ADR,
      'neuer Code mit leerer Zeile: Die Adresse vom letzten Einrichten gilt weiter, und die Mail kommt');
    const aus = p.g.bueroMailAus();
    stunde(p, '2026-10-27T06:30:00+01:00');
    check(/✓ Die Büro-Mail ist abgestellt\./.test(aus) && !p.props.has('workout.mail.an') && !p.props.has('workout.mail')
      && w.mails.length === 1 && zeileM(w) === null && /war nicht eingerichtet/.test(p.g.bueroMailAus()),
    '„bueroMailAus": die Adresse ist aus dem Speicher, am nächsten Morgen keine Mail, und die Zeile im Kalender ist weg');
    p.ersetzen(mitMail(CODE, 'kein-at-zeichen'));
    const ein3 = p.g.einrichten();
    stunde(p, '2026-10-28T06:30:00+01:00');
    check(/✗ Büro-Mail: Was oben bei BUERO_MAIL steht, ist keine Mail-Adresse/.test(ein3) && !p.props.has('workout.mail.an') && w.mails.length === 1,
      'steht in der Zeile keine Adresse („kein-at-zeichen"): „einrichten" sagt es, und nichts geht hinaus');
    p.ersetzen(mitMail(CODE, ADR));
    p.g.einrichten();
    check(w.mails.length === 2 && tagB(w.mails[1].um) === '2026-10-28',
      'die Adresse wieder eingetragen, an einem Bürotag um halb sieben: „einrichten" schickt die Mail für heute gleich mit');
  }

  {
    // h) ★ Abhaken: Tobi trainiert am Montagvormittag im Büro.
    const erledigt = (w) => w.mails.filter((x) => x.betreff.startsWith('Workout erledigt'));
    const { w, p } = los();
    stunde(p, '2026-10-26T06:30:00+01:00');
    w.jetzt = um('2026-10-26T08:50:05+01:00');
    const a1 = post(p, N2.BueroMitten).a;
    stunde(p, '2026-10-26T09:00:00+01:00');
    check(a1.ok && a1.code === 'angekommen' && w.mails.length === 1 && erledigt(w).length === 0,
      'mitten im Büro-Workout (die Liegestütze sind gemacht, ein Satz fehlt noch): keine Meldung – die Aufgabe bleibt offen');
    w.jetzt = um('2026-10-26T09:15:05+01:00');
    const a2 = post(p, N2.BueroDurch);
    const e = erledigt(w)[0] || {};
    check(a2.a.ok && w.mails.length === 2 && erledigt(w).length === 1 && e.an === ADR && e.betreff === 'Workout erledigt · 2026-10-26'
      && !e.betreff.includes('Büro-Workout') && uhrB(e.um) === '09:15' && !a2.roh.includes('@'),
    `★ das Büro-Workout ist durch: Mit der Sendung geht gleich „${e.betreff}" hinaus – ohne „Büro-Workout" im Betreff, also ohne Fähnchen`);
    check(zeileM(w) === `Büro-Mail: zuletzt gesendet 26.10.2026 06:30 – „${titel}". Erledigt gemeldet 26.10.2026 09:15.`
      && p.protokoll.some((z) => z.includes('✓ Büro-Mail: „Workout erledigt" für 26.10.2026 gesendet.')),
    `im Kalender steht beides („${zeileM(w)}")`);
    for (const t of ['2026-10-26T09:30:00+01:00', '2026-10-26T12:30:00+01:00', '2026-10-26T18:30:00+01:00', '2026-10-27T05:30:00+01:00']) stunde(p, t);
    check(w.mails.length === 2, 'die Stunden danach, bis in den nächsten Morgen: keine weitere Mail – nicht noch einmal „erledigt", kein zweites Büro-Workout für Montag');
    // In diesem Stand rückt die nächste Einheit auf den Dienstag (der Plan hängt seit Wochen zurück).
    stunde(p, '2026-10-27T06:30:00+01:00');
    stunde(p, '2026-10-27T07:30:00+01:00');
    stunde(p, '2026-10-27T12:30:00+01:00');
    const neuer = N2.BueroDurch.texte[N2.BueroDurch.buero.tage['2026-10-27']][0];
    check(w.mails.length === 3 && w.mails[2].betreff === neuer && neuer !== titel && tagB(w.mails[2].um) === '2026-10-27' && erledigt(w).length === 1
      && zeileM(w) === `Büro-Mail: zuletzt gesendet 27.10.2026 06:30 – „${neuer}".`,
    `Dienstag, die nächste Einheit: wieder eine Mail („${neuer}") – und das „erledigt" vom Montag gilt für sie nicht (kein zweites, die Aufgabe bleibt offen)`);
  }

  {
    // i) Liegen geblieben, am Dienstagabend zu Hause nachgeholt: auch dann, auch nach 16 Uhr.
    const erledigt = (w) => w.mails.filter((x) => x.betreff.startsWith('Workout erledigt'));
    const { w, p } = los();
    stunde(p, '2026-10-26T06:30:00+01:00');
    stunde(p, '2026-10-27T06:30:00+01:00');
    w.jetzt = um('2026-10-27T18:25:05+01:00');
    const a = post(p, N2.BueroDiAbend).a;
    check(a.ok && w.mails.length === 3 && erledigt(w).length === 1 && erledigt(w)[0].betreff === 'Workout erledigt · 2026-10-27' && uhrB(erledigt(w)[0].um) === '18:25',
      'Montag liegen geblieben, Dienstagabend zu Hause gemacht: „Workout erledigt · 2026-10-27" geht um 18:25 hinaus – beide offenen Aufgaben sind damit gemeint');

    // Ohne offene Mail gibt es nichts abzuhaken – und für heute auch kein Büro-Workout mehr.
    const w2 = new Welt('2026-10-26T09:00:00+01:00');
    const p2 = mitWelt(w2, mitMail(CODE, ADR));
    p2.g.einrichten();
    w2.jetzt = um('2026-10-26T09:15:05+01:00');
    const b = post(p2, N2.BueroDurch).a;
    stunde(p2, '2026-10-26T09:30:00+01:00');
    check(b.ok && w2.mails.length === 0, 'erst nach dem Büro-Workout eingerichtet: keine Mail – nichts abzuhaken, und für heute steht keins mehr an');

    // Google nimmt die Meldung nicht an: Die nächste Stunde schickt sie nach, einmal.
    const z = los();
    stunde(z.p, '2026-10-26T06:30:00+01:00');
    z.w.mailFehler = 'Service error: Mail';
    z.w.jetzt = um('2026-10-26T09:15:05+01:00');
    const c = post(z.p, N2.BueroDurch).a;
    const gemeldet = () => z.p.protokoll.filter((x) => x.includes('✗ Büro-Mail: das Abhaken nicht gesendet')).length;
    const vorher = { mails: z.w.mails.length, gemeldet: gemeldet(), ok: c.ok };
    z.w.mailFehler = null;
    stunde(z.p, '2026-10-26T09:30:00+01:00');
    stunde(z.p, '2026-10-26T10:30:00+01:00');
    check(vorher.ok && vorher.mails === 1 && vorher.gemeldet === 1 && z.w.mails.length === 2 && erledigt(z.w).length === 1 && uhrB(erledigt(z.w)[0].um) === '09:30',
      'das Senden der Meldung scheitert: Die Sendung der App ist trotzdem angenommen, es steht im Protokoll, und die nächste Stunde schickt sie nach – einmal');
  }

  {
    // j) Das Skript für Tobis Arbeits-PC (kalender/outlook-haken.ps1): Es sucht genau die Betreffs, die dieses Skript schickt.
    const ps = readFileSync(path.join(ROOT, 'kalender', 'outlook-haken.ps1'), 'utf8');
    const helfer = (/@'\r?\n([\s\S]*?)\r?\n'@/.exec(ps) || [])[1] || '';
    const erledigt = (/^const MAIL_ERLEDIGT = '([^']+)';$/m.exec(VORLAGE) || [])[1];
    const betreff = (/^const MAIL_BETREFF = '([^']+)';$/m.exec(VORLAGE) || [])[1];
    check(erledigt === 'Workout erledigt' && betreff === 'Büro-Workout' && !erledigt.includes(betreff)
      && helfer.includes(`LIKE ''${erledigt}%'''`) && helfer.includes(`$erledigt = '${erledigt}'`)
      && helfer.includes("'B' + [char]0x00FC + 'ro-Workout'") && ps.includes(`foreach ($name in @($bueroName, '${erledigt}'))`),
    'Arbeits-PC: das Skript dort sucht „Workout erledigt…" und „Büro-Workout…" – dieselben Anfänge, die dieses Skript schickt');
    // Mehrere Absender (v288): Das Skript schickt von der Adresse seines Google-Kontos – bei Tobi nicht die Gmail-Adresse
    // der Testmail; die erste echte Mail blieb deshalb ohne Fähnchen im Posteingang.
    check(ps.includes("$absender = @('<<ABSENDER>>')") && helfer.includes('$absender = @(__ABSENDER__)')
      && helfer.includes('$absender -contains $m.SenderEmailAddress')
      && !/SenderEmailAddress -(eq|ne) \$absender/.test(ps) && ps.includes('.Address = [object[]]$absender')
      && ps.includes(`.Replace('__ABSENDER__', "'" + ($absender -join "', '") + "'")`),
    'Arbeits-PC: Regeln und haken.ps1 nehmen eine Liste von Absendern, nicht nur eine Adresse');
    // Kein Unterordner mehr (v289): Die Regeln legen beide Mails in „Gelöschte Elemente", haken.ps1 macht aus der von
    // heute eine echte Aufgabe (Ordner 13) und hakt sie später ab. Ein Fähnchen zählt im Papierkorb nicht als Aufgabe.
    check(ps.includes('$rule.Actions.Delete.Enabled = $true') && !/MoveToFolder|MarkAsTask/.test(ps)
      && helfer.includes('$ns.GetDefaultFolder(3)') && helfer.includes('$ns.GetDefaultFolder(13)')
      && helfer.includes('$ol.CreateItem(3)') && helfer.includes('$t.DueDate = $heute') && helfer.includes('$t.MarkComplete()')
      && helfer.includes('if ($m.ReceivedTime.Date -eq $heute -and $ersteHeute -and $bis -lt $heute)') && helfer.includes("[System.Threading.Mutex]::new($false, 'WorkoutHaken')")
      // v290: Kommt für heute eine geänderte Mail, wird die offene Aufgabe umgeschrieben statt verdoppelt.
      && helfer.includes('} elseif (-not $da.Complete) {') && helfer.includes('$da.Subject = $m.Subject') && helfer.includes('$da.Body = $text')
      // v293: Eine offene Aufgabe von einem früheren Tag wandert auf heute, statt dass eine zweite entsteht – und „erledigt" kommt zuerst.
      && helfer.includes('$alt.DueDate = $heute') && helfer.indexOf('$meldungen = @(Mails $fErledigt $erledigt)') < helfer.indexOf('foreach ($m in @(Mails $fBuero $buero')
      // v294: Statt der geplanten Aufgabe (bei Tobi über Nacht verschwunden) eine Schleife im Autostart, je Lauf ein eigener Prozess.
      && ps.includes("GetFolderPath('Startup')") && ps.includes("'WorkoutHaken.lnk'") && ps.includes("[System.Threading.Mutex]::new($false, 'WorkoutHakenSchleife')")
      && ps.includes('& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $skript') && !ps.includes('Register-ScheduledTask'),
    'Arbeits-PC: kein Unterordner – die Regeln löschen die Mails, haken.ps1 legt für die von heute eine echte Aufgabe an und hakt sie ab');
    check(ps.split('<<ABSENDER>>').length === 2 && !/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(ps)
      && ![...helfer].some((c) => c.charCodeAt(0) > 127) && helfer.includes('Get-Process -Name OUTLOOK') && !/Start-Process[^\n]*outlook/i.test(ps) && !/OUTLOOK\.EXE/i.test(ps)
      // Ordner kommen über .Item(), nie aus der Pipeline (16.12.2026 bei Tobi: „Fehler beim Ausführen der Operation").
      && !/Folders \| /.test(ps) && ps.includes("$inbox.Folders.Item('Workout')"),
    'Arbeits-PC: keine Adresse im Repository (nur der Platzhalter), der Teil, der dort als Datei liegt, ist reines ASCII, und Outlook startet es nie selbst');
    // Der Nachbau (kalender/outlook-nachbau.ps1) lässt haken.ps1 gegen Attrappen laufen – hier nur: Er gehört dazu und nennt keine echte Adresse.
    const nachbau = readFileSync(path.join(ROOT, 'kalender', 'outlook-nachbau.ps1'), 'utf8');
    check(nachbau.includes('kalender/outlook-haken.ps1') && (nachbau.match(/^Check /gm) || []).length >= 27
      && [...nachbau.matchAll(/[\w.+-]+@([\w-]+\.[a-z.]{2,})/gi)].every((m) => /example(\.org)?$/.test(m[1])),
    'Arbeits-PC: der Nachbau mit Attrappen liegt bei (mindestens 27 Prüfungen, nur Beispiel-Adressen)');
  }

  {
    // k) Geändert (v290): Tobi verlegt mittags eine Übung nach Hause – „Im ToDo steht aber noch „Drei Übungen"".
    const w = new Welt('2026-10-26T05:00:00+01:00');
    const p = mitWelt(w, mitMail(CODE, ADR));
    p.g.einrichten();
    w.jetzt = um('2026-10-25T20:00:05+01:00');
    post(p, N2.BueroSo);
    stunde(p, '2026-10-26T06:30:00+01:00');
    const vorher = w.mails.length;
    const erster = (w.mails[0] || {}).betreff;
    w.jetzt = um('2026-10-26T12:05:05+01:00');
    const a = post(p, N2.BueroVerlegt).a;
    const m = w.mails[1] || {};
    const hV = N2.BueroVerlegt.buero.tage['2026-10-26'];
    check(hV && hV !== N2.BueroMo.buero.tage['2026-10-26'] && N2.BueroVerlegt.texte[hV][0] !== erster
      && !N2.BueroVerlegt.texte[hV][1].includes('Reverse') && N2.BueroMo.texte[N2.BueroMo.buero.tage['2026-10-26']][1].includes('Reverse'),
    `die App: Nach „Heute zu Hause machen" hat das Büro-Workout von heute einen anderen Text („${N2.BueroVerlegt.texte[hV][0]}")`);
    check(a.ok && vorher === 1 && w.mails.length === 2 && m.betreff === N2.BueroVerlegt.texte[hV][0] && m.betreff.startsWith('Büro-Workout')
      && uhrB(m.um) === '12:05' && !m.text.includes('Reverse') && p.protokoll.some((z) => z === `✓ Büro-Mail neu gesendet (geändert): „${m.betreff}".`),
    `★ die geänderte Sendung um 12:05: gleich eine zweite Mail für heute mit dem neuen Betreff („${m.betreff}")`);
    check(zeileM(w) === `Büro-Mail: zuletzt gesendet 26.10.2026 12:05 – „${m.betreff}".`, `im Kalender steht die neue („${zeileM(w)}")`);
    stunde(p, '2026-10-26T12:30:00+01:00');
    w.jetzt = um('2026-10-26T13:00:05+01:00');
    post(p, { ...N2.BueroVerlegt, seq: N2.BueroVerlegt.seq + 1, gesendet: um('2026-10-26T13:00:00+01:00') });
    stunde(p, '2026-10-26T13:30:00+01:00');
    check(w.mails.length === 2, 'dieselbe Fassung noch einmal und die Stunden danach: keine dritte Mail');
    w.jetzt = um('2026-10-26T14:00:05+01:00');
    post(p, { ...N2.BueroMo, seq: N2.BueroVerlegt.seq + 2, gesendet: um('2026-10-26T14:00:00+01:00') });
    check(w.mails.length === 3 && w.mails[2].betreff === erster, 'zurückgeholt: wieder eine Mail, mit dem ersten Betreff');
    // Nach 16 Uhr ändert sich im Büro nichts mehr; und ist es durch, kommt „erledigt", keine Änderung.
    w.jetzt = um('2026-10-26T16:10:05+01:00');
    post(p, { ...N2.BueroVerlegt, seq: N2.BueroVerlegt.seq + 3, gesendet: um('2026-10-26T16:10:00+01:00') });
    check(w.mails.length === 3, 'eine Änderung nach 16 Uhr: keine Mail mehr');
    // Der Stand von vor v290 kennt nur den Titel: Auch dann geht die geänderte Fassung hinaus.
    const w2 = new Welt('2026-10-26T05:00:00+01:00');
    const p2 = mitWelt(w2, mitMail(CODE, ADR));
    p2.g.einrichten();
    w2.jetzt = um('2026-10-25T20:00:05+01:00');
    post(p2, N2.BueroSo);
    stunde(p2, '2026-10-26T06:30:00+01:00');
    const st = JSON.parse(p2.props.get('workout.mail'));
    const hatte = typeof st.hash === 'string' && st.hash === N2.BueroSo.buero.tage['2026-10-26'];
    delete st.hash;
    p2.props.set('workout.mail', JSON.stringify(st));
    stunde(p2, '2026-10-26T07:30:00+01:00');
    const still = w2.mails.length;
    w2.jetzt = um('2026-10-26T12:05:05+01:00');
    post(p2, N2.BueroVerlegt);
    check(hatte && still === 1 && w2.mails.length === 2 && w2.mails[1].betreff === N2.BueroVerlegt.texte[hV][0]
      && JSON.parse(p2.props.get('workout.mail')).hash === hV,
    'der Stand von vor v290 (nur der Titel gemerkt): unverändert keine Mail, geändert schon – und danach ist der Fingerabdruck gemerkt');
    // Schon abgehakt („Workout erledigt" ist draußen): Eine Änderung danach schickt nichts mehr.
    const w3 = new Welt('2026-10-26T05:00:00+01:00');
    const p3 = mitWelt(w3, mitMail(CODE, ADR));
    p3.g.einrichten();
    w3.jetzt = um('2026-10-25T20:00:05+01:00');
    post(p3, N2.BueroSo);
    stunde(p3, '2026-10-26T06:30:00+01:00');
    w3.jetzt = um('2026-10-26T09:15:05+01:00');
    post(p3, N2.BueroDurch);
    const nachDurch = w3.mails.length;
    w3.jetzt = um('2026-10-26T12:05:05+01:00');
    post(p3, { ...N2.BueroVerlegt, seq: 99 });
    check(nachDurch === 2 && w3.mails.length === 2, 'nach „Workout erledigt": eine geänderte Sendung schickt keine Büro-Mail mehr');
  }

  {
    // g) Der Vertrag: ein Feld, das nicht passt, wird abgewiesen; ein Skript der Fassung 1 nimmt die Sendung trotzdem.
    const w = new Welt('2026-10-26T11:00:00+01:00');
    const p = mitWelt(w, mitMail(CODE, ADR));
    p.g.einrichten();
    w.jetzt = um('2026-10-26T12:00:05+01:00');
    const kaputt = [
      { ...N2.BueroMo.buero, tage: { ...N2.BueroMo.buero.tage, '2030-01-01': h } },
      { ...N2.BueroMo.buero, tage: { '2026-10-26': 'gibtesnicht' } },
      { ...N2.BueroMo.buero, bis: 2000 },
      { ...N2.BueroMo.buero, durch: '2030-01-01' },
      { ...N2.BueroMo.buero, durch: true },
      { bis: 960, tage: [] },
      'ja',
    ].map((buero) => post(p, { ...N2.BueroMo, buero }).a);
    check(kaputt.every((a) => !a.ok && a.code === 'format' && /\(buero\)/.test(a.hinweis || '')) && w.mails.length === 0,
      'ein Büro-Feld, das nicht passt (ein Tag außerhalb der Vorschau, ein Text, den es nicht gibt, eine Uhrzeit über 24 Uhr): abgewiesen als „format", keine Mail');
    const w1 = new Welt('2026-10-26T11:00:00+01:00');
    const p1 = mitWelt(w1, CODE1);
    p1.fassung1 = true;
    p1.g.einrichten();
    w1.jetzt = um('2026-10-26T12:00:05+01:00');
    const a1 = post(p1, N.BueroV1).a;
    check(a1.ok && a1.code === 'angekommen' && a1.version === 1 && w1.mails.length === 0,
      'ein Skript der Fassung 1 nimmt dieselbe Vorschau an und übergeht das Feld – die App muss nicht wissen, welcher Code läuft');
  }
}

/* ------------------------------------------------------------------ *
 * Alle Antworten
 * ------------------------------------------------------------------ */

{
  const geparst = alleAntworten.map((x) => { try { return JSON.parse(x); } catch { return null; } });
  check(geparst.every((a) => a && typeof a.ok === 'boolean' && typeof a.code === 'string' && a.version === FASSUNG && a.kalender === 'Workout'
    && ['tag', 'geaendert', 'offen', 'bis', 'stehen', 'folge', 'morgen', 'stand', 'seq'].every((f) => f in a)),
  `alle ${geparst.length} Antworten: JSON mit ok, code, version, kalender, tag, geaendert, offen, bis, stehen, folge, morgen, stand, seq`);
  check(!alleAntworten.some((x) => x.includes(TOKEN) || /@group\.calendar|@google\.com|https?:/.test(x)), 'keine Antwort enthält das Kennwort, eine Kalender-ID oder eine Adresse');
  const codes = [...new Set(geparst.map((a) => a.code))].sort();
  check(gleich(codes, ['aelter', 'alt', 'angekommen', 'aus', 'fehler', 'format', 'gleich', 'probe', 'token']), `jede Antwort aus dem Vertrag kam vor (${codes.join(', ')})`);
}

console.log(fails ? `\n${fails} gescheitert` : '\nalles grün');
process.exit(fails ? 1 : 0);
