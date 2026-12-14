/*
 * Mahlzeit v41: Was im Ernährungsprotokoll als PDF steht – gerechnet, ohne
 * Bildschirm (läuft auch unter Node, tests/test-mz-bericht.mjs).
 *
 * Tobi, 14.12.2026: „wir können das was Uwe ihr gibt ja so geisteskrank geil
 * aufbereiten dass sie von selbst hellhörig wird“. „Ihr“ ist Uwes
 * Ernährungsberaterin. Darum rechnet die App vor, was eine Beraterin sonst
 * selbst aus einem Protokoll zieht: den Schnitt je Tag, woher die Energie
 * kommt, wann gegessen wird, wie sich das Essen über den Tag verteilt, was am
 * häufigsten vorkommt, die Messwerte im Zeitraum. Bewertet wird weiter nichts
 * (README „Werte werden bewusst nicht bewertet“) – keine Ampel, kein „zu
 * viel“; wo Uwe selbst „zu viel“ angetippt hat, steht das als seine
 * Einschätzung da.
 */
import {
  TAGESZEITEN, summe, kcalVon, khVon, eiVon, feVon, istHafertag, ZUCKER_WANN,
  druckText, dauerText, zahl, menge, abstand, plusTage, werteVon,
} from './rechnen.js';
import { minuten, uhrText, START as AUFGABEN_START, terminText } from './aufgaben.js';
import { tagPortionen } from './wochenblick.js';

/*
 * Ab v40 merkt sich ein neuer Eintrag die Uhrzeit (`uhr`). Sie zählt nur, wenn
 * sie zur Tageszeit passt – ein Frühstück, das abends nachgetragen wird, sagt
 * nichts darüber, wann gefrühstückt wurde (wie FENSTER in js/aufgaben.js, dazu
 * der Nachmittag und der Abend bis 4 Uhr).
 */
export const FENSTER = {
  morgens: [[4 * 60, 12 * 60]],
  mittags: [[10 * 60, 16 * 60 + 30]],
  nachmittags: [[13 * 60, 19 * 60]],
  abends: [[16 * 60, 24 * 60], [0, 4 * 60]],
};

/** Die Uhrzeit eines Eintrags in Minuten, wenn sie zu seiner Tageszeit passt – sonst null. */
export function passendeUhr(e) {
  const m = minuten(e.uhr);
  if (m === null) return null;
  const z = e.z || 'mittags';
  return (FENSTER[z] || []).some(([von, bis]) => m >= von && m < bis) ? m : null;
}

export const SPORT_NAMEN = { beweglich: 'Beweglichkeit', kraft: 'Kraft', studio: 'Studio', rad: 'Heimtrainer' };
const PORTION_NAMEN = { passt: 'passte', zuviel: 'zu viel', zuwenig: 'zu wenig' };
const HAUPT = [['morgens', 'Frühstück'], ['mittags', 'Mittag'], ['abends', 'Abendessen']];

/** Kohlenhydrateinheiten (1 KE = 10 g), auf halbe gerundet – „21,5“. */
export function keText(kh) {
  return String(Math.round(kh / 5) / 2).replace('.', ',');
}

/** 1,25 → „1,3“, 98 → „98“ */
const komma = (n, stellen = 1) => String(Math.round(n * 10 ** stellen) / 10 ** stellen).replace('.', ',');

const hat = (e, feld) => Number.isFinite(e[feld]);

/** Ein Eintrag als Zeile: „2 × Brötchen, 1 Stück (55 g)“. */
export function eintragText(e) {
  return `${e.m !== 1 && e.m ? `${menge(e.m)} × ` : ''}${e.n}${e.p ? `, ${e.p}` : ''}`;
}

function zuckerText(w) {
  const wann = ZUCKER_WANN.find((z) => z.id === w.wann)?.n;
  return `Blutzucker ${zahl(w.wert)} mg/dl${wann ? ` ${wann}` : ''}`;
}

/** Die Messungen eines Tages, nach Uhrzeit: Gewicht, Blutzucker, Blutdruck, HbA1c. */
function messungenAm(stand, tag) {
  return (stand.werte || []).filter((w) => w.tag === tag && ['gewicht', 'zucker', 'druck', 'hba1c'].includes(w.art))
    .sort((a, b) => (a.uhr || '99').localeCompare(b.uhr || '99'))
    .map((w) => ({
      uhr: minuten(w.uhr) === null ? '' : uhrText(minuten(w.uhr)),
      art: w.art,
      text: w.art === 'gewicht' ? `Gewicht ${komma(w.wert)} kg`
        : w.art === 'druck' ? `Blutdruck ${druckText(w)}`
        : w.art === 'hba1c' ? `HbA1c ${komma(w.wert)} %`
        : zuckerText(w),
    }));
}

/** Bewegung, Schritte und Schlaf eines Tages. */
function bewegungAm(stand, tag) {
  const aus = [];
  const schritte = (stand.werte || []).filter((w) => w.tag === tag && w.art === 'schritte').pop();
  if (schritte) aus.push(`${zahl(schritte.wert)} Schritte`);
  (stand.sport?.log || []).filter((l) => l.tag === tag).forEach((l) => {
    aus.push(`${SPORT_NAMEN[l.art] || 'Sport'}${l.min ? ` ${zahl(l.min)} Min` : ''}`);
  });
  const schlaf = (stand.werte || []).filter((w) => w.tag === tag && w.art === 'schlaf').pop();
  if (schlaf) aus.push(`Schlaf ${dauerText(schlaf.wert)}`);
  return aus;
}

/** Ein Tag des Protokolls: Tageszeiten mit Einträgen (nach Uhrzeit), Summen, Messungen, Bewegung. */
export function berichtTag(stand, tag) {
  const liste = stand.tage?.[tag] || [];
  const portion = stand.aufgaben?.portion?.[tag] || {};
  const zeiten = TAGESZEITEN.map((z) => {
    const eintraege = liste.map((e, i) => ({ e, i })).filter(({ e }) => (e.z || 'mittags') === z.id)
      .map(({ e, i }) => ({ e, i, uhr: passendeUhr(e) }))
      .sort((a, b) => (a.uhr ?? 9999) - (b.uhr ?? 9999) || a.i - b.i)
      .map(({ e, uhr }) => ({
        uhr: uhr === null ? '' : uhrText(uhr),
        text: eintragText(e),
        kcal: kcalVon(e), kh: khVon(e), ei: eiVon(e), fe: hat(e, 'fe') ? feVon(e) : null,
      }));
    return { id: z.id, n: z.n, eintraege, kcal: eintraege.reduce((s, x) => s + x.kcal, 0), portion: PORTION_NAMEN[portion[z.id]] || '' };
  }).filter((z) => z.eintraege.length);
  const s = summe(liste);
  return {
    tag,
    hafer: istHafertag(stand, tag),
    zeiten,
    summe: s,
    ke: keText(s.kh),
    // Was nicht bei allen Einträgen erfasst ist, steht für den Tag nicht in der Summe.
    fehlt: { fe: liste.some((e) => !hat(e, 'fe')), zu: liste.some((e) => !hat(e, 'zu')), ba: liste.some((e) => !hat(e, 'ba')) },
    messungen: messungenAm(stand, tag),
    bewegung: bewegungAm(stand, tag),
    obstGemuese: tagPortionen(liste),
  };
}

const schnittVon = (zahlen) => (zahlen.length ? zahlen.reduce((a, b) => a + b, 0) / zahlen.length : null);

/*
 * Fett und Ballaststoffe zählt die App erst seit v36 (14.12.), Zucker seit
 * v29. Fehlt ein Nährstoff bei mehr als einem Fünftel der Energie, wäre ein
 * Schnitt zu niedrig – dann steht dort nichts statt einer falschen Zahl.
 */
function abgedeckt(eintraege, feld) {
  const alle = eintraege.reduce((s, e) => s + kcalVon(e), 0);
  if (!alle) return false;
  return eintraege.filter((e) => hat(e, feld)).reduce((s, e) => s + kcalVon(e), 0) / alle >= 0.8;
}

function zuckerSchnitte(werte) {
  return ZUCKER_WANN.map((z) => {
    const liste = werte.filter((w) => (w.wann || 'sonst') === z.id).map((w) => w.wert);
    if (!liste.length) return null;
    return { id: z.id, n: z.n, anzahl: liste.length, schnitt: Math.round(schnittVon(liste)), min: Math.min(...liste), max: Math.max(...liste) };
  }).filter(Boolean);
}

/** Die Messwerte im Zeitraum – Verlauf und Schnitt, ohne Urteil. */
function messwerte(stand, von, bis) {
  const im = (art) => werteVon(stand, art).filter((w) => w.tag >= von && w.tag <= bis);
  const aus = {};
  const gewicht = im('gewicht');
  if (gewicht.length) {
    const erster = gewicht[0];
    const letzter = gewicht[gewicht.length - 1];
    aus.gewicht = { erster, letzter, diff: Math.round((letzter.wert - erster.wert) * 10) / 10, anzahl: gewicht.length, punkte: gewicht.map((w) => ({ tag: w.tag, wert: w.wert })) };
  }
  const zucker = zuckerSchnitte(im('zucker'));
  if (zucker.length) aus.zucker = zucker;
  const druck = im('druck');
  if (druck.length) aus.druck = { sys: Math.round(schnittVon(druck.map((w) => w.wert))), dia: Math.round(schnittVon(druck.map((w) => w.dia))), anzahl: druck.length };
  const hba1c = im('hba1c');
  if (hba1c.length) aus.hba1c = hba1c[hba1c.length - 1];
  // Schlaf und Schritte: je Tag der letzte Wert (die Uhr schickt mehrmals).
  const jeTag = (liste) => [...new Map(liste.map((w) => [w.tag, w.wert])).values()];
  const schlaf = jeTag(im('schlaf'));
  if (schlaf.length) aus.schlaf = { schnitt: Math.round(schnittVon(schlaf)), anzahl: schlaf.length };
  const schritte = jeTag(im('schritte'));
  if (schritte.length) aus.schritte = { schnitt: Math.round(schnittVon(schritte)), anzahl: schritte.length };
  const log = (stand.sport?.log || []).filter((l) => l.tag >= von && l.tag <= bis);
  if (log.length) {
    const arten = {};
    log.forEach((l) => { arten[l.art] = (arten[l.art] || 0) + 1; });
    aus.bewegung = {
      tage: new Set(log.map((l) => l.tag)).size,
      minuten: log.reduce((s, l) => s + (Number(l.min) || 0), 0),
      arten: Object.entries(arten).sort((a, b) => b[1] - a[1]).map(([art, n]) => ({ n: SPORT_NAMEN[art] || art, mal: n })),
    };
  }
  return aus;
}

/** Wann gegessen wurde: je Tag die Punkte für die Grafik und der Schnitt der Hauptmahlzeiten. */
function essenszeiten(stand, tage) {
  const reihen = tage.map((tag) => {
    const liste = stand.tage?.[tag] || [];
    const punkte = liste.map((e) => ({ min: passendeUhr(e), z: e.z || 'mittags', kcal: kcalVon(e) })).filter((p) => p.min !== null);
    const zucker = (stand.werte || []).filter((w) => w.tag === tag && w.art === 'zucker' && minuten(w.uhr) !== null)
      .map((w) => ({ min: minuten(w.uhr), wert: w.wert }));
    return { tag, punkte, zucker };
  });
  const tageMitUhr = reihen.filter((r) => r.punkte.length).length;
  const haupt = HAUPT.map(([z, n]) => {
    const fruehste = reihen.map((r) => r.punkte.filter((p) => p.z === z).map((p) => p.min)).filter((l) => l.length).map((l) => Math.min(...l));
    return { z, n, schnitt: fruehste.length ? Math.round(schnittVon(fruehste)) : null, tage: fruehste.length };
  });
  const abstaende = reihen.flatMap((r) => {
    const da = HAUPT.map(([z]) => r.punkte.filter((p) => p.z === z).map((p) => p.min)).filter((l) => l.length).map((l) => Math.min(...l));
    return da.slice(1).map((x, i) => x - da[i]).filter((x) => x > 0);
  });
  return {
    reihen,
    tageMitUhr,
    haupt,
    abstand: abstaende.length ? Math.round(schnittVon(abstaende)) : null,
  };
}

/**
 * Das ganze Protokoll für den Zeitraum von–bis (beide eingeschlossen).
 * `heute` braucht es nur für die Hausaufgaben (js/aufgaben.js terminText).
 */
export function bericht(stand, von, bis, { heute = bis, aufgaben = true } = {}) {
  const alleTage = [];
  for (let t = von; t <= bis; t = plusTage(t, 1)) alleTage.push(t);
  const tage = alleTage.filter((t) => (stand.tage?.[t] || []).length);
  const eintraege = tage.flatMap((t) => stand.tage[t]);
  const n = tage.length;
  const gesamt = summe(eintraege);
  const je = (wert) => (n ? Math.round(wert / n) : 0);
  const schnitt = {
    kcal: je(gesamt.kcal),
    kh: je(gesamt.kh),
    ei: je(gesamt.ei),
    fe: abgedeckt(eintraege, 'fe') ? je(gesamt.fe) : null,
    zu: abgedeckt(eintraege, 'zu') ? je(gesamt.zu) : null,
    ba: abgedeckt(eintraege, 'ba') ? je(gesamt.ba) : null,
  };
  // Woher die Energie kommt: 4 kcal je g Kohlenhydrate und Eiweiß, 9 je g Fett.
  let energie = null;
  if (schnitt.fe !== null && abgedeckt(eintraege, 'kh') && abgedeckt(eintraege, 'ei')) {
    const kh = gesamt.kh * 4;
    const ei = gesamt.ei * 4;
    const fe = gesamt.fe * 9;
    const alle = kh + ei + fe;
    if (alle > 0) {
      const kp = Math.round((kh / alle) * 100);
      const ep = Math.round((ei / alle) * 100);
      energie = { kh: kp, ei: ep, fe: 100 - kp - ep };
    }
  }
  const tageszeit = TAGESZEITEN.map((z) => {
    const kcal = eintraege.filter((e) => (e.z || 'mittags') === z.id).reduce((s, e) => s + kcalVon(e), 0);
    return { id: z.id, n: z.n, kcal: je(kcal), anteil: gesamt.kcal ? Math.round((kcal / gesamt.kcal) * 100) : 0 };
  });
  const mal = new Map();
  const energieVon = new Map();
  eintraege.forEach((e) => {
    mal.set(e.n, (mal.get(e.n) || 0) + 1);
    energieVon.set(e.n, (energieVon.get(e.n) || 0) + kcalVon(e));
  });
  const haeufig = [...mal.entries()].filter(([, m]) => m >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de')).slice(0, 8).map(([name, m]) => ({ n: name, mal: m }));
  const quellen = [...energieVon.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([name, kcal]) => ({ n: name, kcal, anteil: gesamt.kcal ? Math.round((kcal / gesamt.kcal) * 100) : 0 }));
  const portion = { passte: 0, 'zu viel': 0, 'zu wenig': 0 };
  tage.forEach((t) => Object.values(stand.aufgaben?.portion?.[t] || {}).forEach((w) => { if (PORTION_NAMEN[w]) portion[PORTION_NAMEN[w]] += 1; }));
  const obst = tage.map((t) => tagPortionen(stand.tage[t]));
  const hausaufgaben = aufgaben && heute >= AUFGABEN_START ? terminText(stand, heute).split('\n').slice(1).filter((z, i, a) => z.trim() || (i > 0 && a[i - 1].trim())) : [];
  return {
    von,
    bis,
    name: typeof stand.protokollName === 'string' ? stand.protokollName : '',
    tageGesamt: abstand(von, bis) + 1,
    tageMit: n,
    schnitt,
    energie,
    tageszeit,
    kcalJeTag: alleTage.map((t) => ({ tag: t, kcal: (stand.tage?.[t] || []).length ? summe(stand.tage[t]).kcal : null, hafer: istHafertag(stand, t) })),
    zeiten: essenszeiten(stand, tage),
    obstGemuese: obst.length ? Math.round(schnittVon(obst) * 10) / 10 : null,
    haeufig,
    quellen,
    portion: Object.values(portion).some(Boolean) ? portion : null,
    messwerte: messwerte(stand, von, bis),
    tage: tage.map((t) => berichtTag(stand, t)),
    hausaufgaben: hausaufgaben.some((z) => z.trim()) ? hausaufgaben : [],
  };
}

/** „1. bis 14. Dezember 2026“, „28. November bis 4. Dezember 2026“. */
export function spanneText(von, bis) {
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const [vj, vm, vt] = von.split('-').map(Number);
  const [bj, bm, bt] = bis.split('-').map(Number);
  if (vj === bj && vm === bm) return `${vt}. bis ${bt}. ${MONATE[bm - 1]} ${bj}`;
  if (vj === bj) return `${vt}. ${MONATE[vm - 1]} bis ${bt}. ${MONATE[bm - 1]} ${bj}`;
  return `${vt}. ${MONATE[vm - 1]} ${vj} bis ${bt}. ${MONATE[bm - 1]} ${bj}`;
}

/** Ein Dateiname, der überall durchgeht: „Ernaehrungsprotokoll-Uwe-2026-12-01-bis-2026-12-14.pdf“. */
export function dateiname(b) {
  const name = String(b.name || '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
  return `Ernaehrungsprotokoll-${name ? `${name}-` : ''}${b.von}-bis-${b.bis}.pdf`;
}

export { komma };
