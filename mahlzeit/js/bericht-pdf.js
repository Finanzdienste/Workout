/*
 * Mahlzeit v41: das Ernährungsprotokoll als PDF – Seite 1 ein Überblick mit
 * Grafiken, danach jeder Tag als Tabelle, am Ende die Hausaufgaben.
 *
 * Tobi, 14.12.2026: „wir können das was Uwe ihr gibt ja so geisteskrank geil
 * aufbereiten dass sie von selbst hellhörig wird“. Die Zahlen kommen aus
 * js/bericht.js, das Zeichnen aus js/pdf.js. Nichts wird bewertet: keine
 * Ampel, keine Ziellinie, kein „zu viel“ – außer Uwe hat es selbst angetippt.
 * Unten auf jeder Seite steht klein „erstellt mit der App Mahlzeit“.
 */
import { Pdf, A4 } from './pdf.js';
import { spanneText, komma, SPORT_NAMEN } from './bericht.js';
import { datumLang, wochentag, zahl, dauerText } from './rechnen.js';
import { uhrText } from './aufgaben.js';

const F = {
  text: '#1f2a24', leise: '#5b6960', linie: '#e3ddd1', haupt: '#2e7d4f', dunkel: '#1d5735', hell: '#e4f2e8', flaeche: '#f4f6f3',
  hafer: '#b8901c', haferHell: '#fbf3d9', kh: '#e0a43a', ei: '#3f7fbf', fe: '#c75b7a', zu: '#d9822b', ba: '#6a8f3a',
  zucker: '#c0392b', weiss: '#ffffff', kopfLeise: '#cfe8d8',
};
const TAGESZEIT_FARBE = { morgens: '#e8a33d', mittags: '#2e7d4f', nachmittags: '#4a90c2', abends: '#7a5bb5' };

const M = 42;
const IW = A4.b - 2 * M;
const OBEN = 48;
const UNTEN = A4.h - 58;

/** „1.–14.12.2026“, „28.11.–4.12.2026“ */
export function spanneKurz(von, bis) {
  const [vj, vm, vt] = von.split('-').map(Number);
  const [bj, bm, bt] = bis.split('-').map(Number);
  if (vj === bj && vm === bm) return `${vt}.–${bt}.${bm}.${bj}`;
  if (vj === bj) return `${vt}.${vm}.–${bt}.${bm}.${bj}`;
  return `${vt}.${vm}.${vj}–${bt}.${bm}.${bj}`;
}

const wt = (tag) => wochentag(tag).slice(0, 2);
const kurzDatum = (tag) => `${Number(tag.slice(8, 10))}.${Number(tag.slice(5, 7))}.`;

class Satz {
  constructor(pdf) {
    this.pdf = pdf;
    this.y = OBEN;
  }

  seite() {
    this.pdf.neueSeite();
    this.y = OBEN;
  }

  /** Reicht der Platz nicht für h, geht es auf einer neuen Seite weiter. */
  platz(h) {
    if (this.y + h > UNTEN) { this.seite(); return true; }
    return false;
  }

  ueberschrift(text, unter = '') {
    this.platz(48);
    if (this.y > OBEN + 1) this.y += 8;
    const p = this.pdf;
    p.rechteck(M, this.y - 10, 3, 13, { fuellung: F.haupt, radius: 1.5 });
    const w = p.text(M + 9, this.y, text, { groesse: 12.5, fett: true });
    if (unter) p.text(M + 9 + w + 8, this.y, unter, { groesse: 8.5, farbe: F.leise });
    this.y += 16;
  }
}

/* --- Seite 1: Kopf ------------------------------------------------------------ */

function kopf(s, b) {
  const p = s.pdf;
  const h = 100;
  p.rechteck(0, 0, A4.b, h, { fuellung: F.haupt });
  p.ausschnitt(0, 0, A4.b, h, 0, () => {
    p.kreis(A4.b - 40, 18, 78, { fuellung: '#3a8a5b' });
    p.kreis(A4.b - 118, 102, 46, { fuellung: '#358455' });
  });
  p.text(M, 40, 'Ernährungsprotokoll', { groesse: 24, fett: true, farbe: F.weiss });
  const zeile = [b.name, spanneText(b.von, b.bis)].filter(Boolean).join('  ·  ');
  p.text(M, 62, zeile, { groesse: 11.5, farbe: F.weiss, fett: !!b.name });
  const eintraege = b.tage.reduce((n, t) => n + t.zeiten.reduce((m, z) => m + z.eintraege.length, 0), 0);
  p.text(M, 80, `${b.tageMit} von ${b.tageGesamt} Tagen eingetragen  ·  ${zahl(eintraege)} Einträge`, { groesse: 9, farbe: F.kopfLeise });
  const marke = 'Mahlzeit';
  const mw = p.breite(marke, 8, true) + 16;
  p.rechteck(A4.b - M - mw, 26, mw, 16, { fuellung: '#246b42', radius: 8 });
  p.text(A4.b - M - mw / 2, 37, marke, { groesse: 8, fett: true, farbe: F.weiss, ausrichtung: 'mitte' });
  s.y = h + 30;
}

/* --- Seite 1: Kacheln „im Schnitt pro Tag“ ---------------------------------- */

function kacheln(s, b) {
  const p = s.pdf;
  s.ueberschrift('Im Schnitt pro Tag', `aus ${b.tageMit} ${b.tageMit === 1 ? 'Tag' : 'Tagen'} mit Einträgen`);
  const k = [
    { wert: b.schnitt.kcal, einheit: 'kcal', n: 'Energie', f: F.haupt },
    { wert: b.schnitt.ei, einheit: 'g', n: 'Eiweiß', f: F.ei },
    { wert: b.schnitt.kh, einheit: 'g', n: 'Kohlenhydrate', f: F.kh, dazu: b.schnitt.kh ? `ca. ${komma(Math.round(b.schnitt.kh / 5) / 2)} KE` : '' },
    { wert: b.schnitt.fe, einheit: 'g', n: 'Fett', f: F.fe },
    { wert: b.schnitt.zu, einheit: 'g', n: 'Zucker', f: F.zu },
    { wert: b.schnitt.ba, einheit: 'g', n: 'Ballaststoffe', f: F.ba },
  ];
  const luecke = 8;
  const kb = (IW - luecke * (k.length - 1)) / k.length;
  const kh = 58;
  let fehlt = false;
  k.forEach((x, i) => {
    const x0 = M + i * (kb + luecke);
    p.rechteck(x0, s.y, kb, kh, { fuellung: F.flaeche, radius: 6 });
    p.rechteck(x0 + 9, s.y + 8, 18, 2.5, { fuellung: x.f, radius: 1.2 });
    if (x.wert === null) {
      fehlt = true;
      p.text(x0 + 9, s.y + 31, '–', { groesse: 17, fett: true, farbe: F.leise });
      p.text(x0 + 9, s.y + 47, `${x.n} *`, { groesse: 7.5, farbe: F.leise });
      return;
    }
    const w = p.text(x0 + 9, s.y + 31, zahl(x.wert), { groesse: 17, fett: true });
    p.text(x0 + 9 + w + 2.5, s.y + 31, x.einheit, { groesse: 8, farbe: F.leise });
    p.text(x0 + 9, s.y + 46, x.n, { groesse: 7.5, farbe: F.leise });
    if (x.dazu) p.text(x0 + 9, s.y + 54, x.dazu, { groesse: 6.5, farbe: F.leise });
  });
  s.y += kh + 12;
  if (fehlt) {
    p.text(M, s.y, '* nicht bei allen Einträgen erfasst – die App zählt Fett und Ballaststoffe erst seit dem 14.12.2026, Zucker seit dem 2.12.2026', { groesse: 6.5, farbe: F.leise, kursiv: true });
    s.y += 12;
  }
}

/* --- Woher die Energie kommt --------------------------------------------------- */

function energie(s, b) {
  if (!b.energie) return;
  const p = s.pdf;
  s.platz(52);
  p.text(M, s.y, 'Woher die Energie kommt', { groesse: 8.5, fett: true, farbe: F.leise });
  s.y += 6;
  const teile = [
    { n: 'Kohlenhydrate', w: b.energie.kh, f: F.kh },
    { n: 'Eiweiß', w: b.energie.ei, f: F.ei },
    { n: 'Fett', w: b.energie.fe, f: F.fe },
  ];
  const h = 18;
  p.ausschnitt(M, s.y, IW, h, 5, () => {
    let x = M;
    teile.forEach((t) => {
      const w = (IW * t.w) / 100;
      p.rechteck(x, s.y, w + 0.5, h, { fuellung: t.f });
      const beschr = `${t.n} ${t.w} %`;
      if (p.breite(beschr, 8, true) + 12 < w) p.text(x + 7, s.y + 12.3, beschr, { groesse: 8, fett: true, farbe: F.weiss });
      else if (p.breite(`${t.w} %`, 8, true) + 8 < w) p.text(x + 4, s.y + 12.3, `${t.w} %`, { groesse: 8, fett: true, farbe: F.weiss });
      x += w;
    });
  });
  s.y += h + 11;
  p.text(M, s.y, 'Anteil an der Energie aus Kohlenhydraten, Eiweiß und Fett (4, 4 und 9 kcal je Gramm)', { groesse: 6.8, farbe: F.leise });
  s.y += 16;
}

/* --- Kalorien je Tag ------------------------------------------------------------ */

function schritt(max) {
  for (const st of [100, 200, 250, 500, 1000, 2000]) if (max / st <= 5) return st;
  return 5000;
}

function kalorienJeTag(s, b) {
  const p = s.pdf;
  const tage = b.kcalJeTag;
  if (!tage.some((t) => t.kcal)) return;
  const hoehe = 112;
  s.platz(hoehe + 70);
  s.ueberschrift('Kalorien je Tag');
  const x0 = M + 32;
  const cb = IW - 32 - 40;
  const top = s.y + 8;
  const basis = top + hoehe;
  const werte = tage.map((t) => t.kcal || 0);
  const st = schritt(Math.max(1000, ...werte));
  const max = Math.ceil(Math.max(1000, ...werte) / st) * st;
  const yVon = (kcal) => basis - (kcal / max) * hoehe;
  for (let v = 0; v <= max; v += st) {
    const y = yVon(v);
    p.linie(x0, y, x0 + cb, y, { farbe: v ? '#ebe6dc' : '#c9c2b4', breite: v ? 0.5 : 0.8, strich: v ? [2, 2] : null });
    p.text(x0 - 6, y + 2.5, zahl(v), { groesse: 6.5, farbe: F.leise, ausrichtung: 'rechts' });
  }
  const slot = cb / tage.length;
  const bb = Math.min(24, slot * 0.64);
  const viele = tage.length > 16;
  // Die Ø-Linie zuerst: Balken und Zahlen liegen darüber, nichts wird durchgestrichen.
  if (b.schnitt.kcal) {
    const y = yVon(b.schnitt.kcal);
    p.linie(x0, y, x0 + cb, y, { farbe: F.text, breite: 0.7, strich: [4, 2.5] });
  }
  tage.forEach((t, i) => {
    const mx = x0 + slot * i + slot / 2;
    if (t.kcal) {
      const y = yVon(t.kcal);
      p.rechteck(mx - bb / 2, y, bb, basis - y, { fuellung: t.hafer ? F.hafer : F.haupt, radius: Math.min(3, bb / 3) });
      if (!viele) {
        const zb = p.breite(zahl(t.kcal), 6.3) + 4;
        p.rechteck(mx - zb / 2, y - 10, zb, 8.5, { fuellung: F.weiss, radius: 2 });
        p.text(mx, y - 3.5, zahl(t.kcal), { groesse: 6.3, farbe: F.text, ausrichtung: 'mitte' });
      }
    } else {
      p.text(mx, basis - 3, '–', { groesse: 7, farbe: F.leise, ausrichtung: 'mitte' });
    }
    const tagNr = Number(t.tag.slice(8, 10));
    if (!viele) {
      p.text(mx, basis + 10, wt(t.tag), { groesse: 6.5, farbe: F.leise, ausrichtung: 'mitte' });
      p.text(mx, basis + 18, `${tagNr}.`, { groesse: 6.5, farbe: F.leise, ausrichtung: 'mitte' });
    } else if (i % 2 === 0 || i === tage.length - 1) {
      p.text(mx, basis + 10, `${tagNr}.`, { groesse: 6, farbe: F.leise, ausrichtung: 'mitte' });
    }
  });
  if (b.schnitt.kcal) {
    const y = yVon(b.schnitt.kcal);
    const marke = `Ø ${zahl(b.schnitt.kcal)}`;
    const mw = p.breite(marke, 6.8, true) + 8;
    p.rechteck(x0 + cb + 4, y - 5.5, mw, 11, { fuellung: F.text, radius: 3 });
    p.text(x0 + cb + 4 + mw / 2, y + 2.4, marke, { groesse: 6.8, fett: true, farbe: F.weiss, ausrichtung: 'mitte' });
  }
  s.y = basis + (viele ? 22 : 30);
  if (tage.some((t) => t.hafer && t.kcal)) {
    let x = x0;
    [[F.haupt, 'Tag mit Einträgen'], [F.hafer, 'Hafertag']].forEach(([f, n]) => {
      p.rechteck(x, s.y - 6.5, 8, 8, { fuellung: f, radius: 2 });
      x += 12 + p.text(x + 12, s.y, n, { groesse: 7, farbe: F.leise }) + 14;
    });
    s.y += 14;
  }
  s.y += 6;
}

/* --- Wann gegessen wurde --------------------------------------------------------- */

function essenszeiten(s, b) {
  const z = b.zeiten;
  if (!z.tageMitUhr) return;
  const p = s.pdf;
  const reihen = z.reihen;
  const rh = reihen.length > 14 ? 9 : 13;
  const nachMitternacht = reihen.some((r) => r.punkte.some((pt) => pt.min < 5 * 60));
  const vonStd = 5;
  const bisStd = nachMitternacht ? 26 : 24;
  const hoehe = reihen.length * rh;
  s.platz(hoehe + 92);
  s.ueberschrift('Wann gegessen wurde', `Uhrzeit beim Eintragen – an ${z.tageMitUhr} von ${b.tageMit} Tagen`);
  const x0 = M + 50;
  const cb = IW - 50;
  const top = s.y + 10;
  const xVon = (min) => {
    const m = min < 5 * 60 ? min + 24 * 60 : min;
    return x0 + ((Math.min(m, bisStd * 60) - vonStd * 60) / ((bisStd - vonStd) * 60)) * cb;
  };
  reihen.forEach((r, i) => {
    if (i % 2 === 0) p.rechteck(x0, top + i * rh, cb, rh, { fuellung: '#f7f5f0' });
  });
  for (let h = vonStd + 1; h <= bisStd; h++) {
    const gx = x0 + ((h - vonStd) / (bisStd - vonStd)) * cb;
    p.linie(gx, top, gx, top + hoehe, { farbe: h % 3 === 0 ? '#ddd6c9' : '#efeae1', breite: 0.5 });
    if (h === bisStd) p.text(gx, top - 3, `${h > 24 ? h - 24 : h} Uhr`, { groesse: 6.5, farbe: F.leise, ausrichtung: 'rechts' });
    else if (h % 3 === 0) p.text(gx, top - 3, `${h > 24 ? h - 24 : h}`, { groesse: 6.5, farbe: F.leise, ausrichtung: 'mitte' });
  }
  reihen.forEach((r, i) => {
    const y = top + i * rh + rh / 2;
    p.text(x0 - 6, y + 2.3, `${wt(r.tag)} ${kurzDatum(r.tag)}`, { groesse: rh > 10 ? 7 : 6, farbe: F.leise, ausrichtung: 'rechts' });
    [...r.punkte].sort((a, c) => c.kcal - a.kcal).forEach((pt) => {
      const rad = Math.min(rh / 2 - 0.5, 1.8 + Math.min(4.2, pt.kcal / 170));
      p.kreis(xVon(pt.min), y, rad, { fuellung: TAGESZEIT_FARBE[pt.z] || F.haupt, rand: F.weiss, linie: 0.6 });
    });
    r.zucker.forEach((zk) => {
      const x = xVon(zk.min);
      p.raute(x, y, rh > 10 ? 3.4 : 2.6, { fuellung: F.zucker });
      if (rh > 10) p.text(x - 5, y + 2, zahl(zk.wert), { groesse: 5.6, fett: true, farbe: F.zucker, ausrichtung: 'rechts' });
    });
  });
  s.y = top + hoehe + 13;
  let x = x0;
  [['morgens', 'morgens'], ['mittags', 'mittags'], ['nachmittags', 'nachmittags'], ['abends', 'abends']].forEach(([id, n]) => {
    p.kreis(x + 3.5, s.y - 2.5, 3.5, { fuellung: TAGESZEIT_FARBE[id] });
    x += 10 + p.text(x + 10, s.y, n, { groesse: 7, farbe: F.leise }) + 12;
  });
  if (reihen.some((r) => r.zucker.length)) {
    p.raute(x + 3.5, s.y - 2.5, 3.4, { fuellung: F.zucker });
    x += 10 + p.text(x + 10, s.y, 'Blutzucker (mg/dl)', { groesse: 7, farbe: F.leise }) + 12;
  }
  p.text(x, s.y, 'Kreis größer = mehr kcal', { groesse: 7, farbe: F.leise, kursiv: true });
  s.y += 14;
  const teile = z.haupt.filter((h) => h.schnitt !== null).map((h) => `${h.n} ${uhrText(h.schnitt)}`);
  if (teile.length) {
    let zeile = `Im Schnitt: ${teile.join('  ·  ')}`;
    if (z.abstand) zeile += `  ·  zwischen den Hauptmahlzeiten ${uhrText(z.abstand)} Std`;
    p.text(M, s.y, zeile, { groesse: 8.5, fett: true });
    s.y += 18;
  }
}

/* --- Über den Tag verteilt · Obst und Gemüse ----------------------------------- */

function verteilung(s, b) {
  const p = s.pdf;
  const sp = (IW - 22) / 2;
  const hoehe = 92;
  s.platz(hoehe + 10);
  const y0 = s.y;
  // links
  p.text(M, y0, 'Über den Tag verteilt', { groesse: 10.5, fett: true });
  let y = y0 + 16;
  const max = Math.max(1, ...b.tageszeit.map((t) => t.anteil));
  b.tageszeit.forEach((t) => {
    p.kreis(M + 3.5, y - 2.7, 3.5, { fuellung: TAGESZEIT_FARBE[t.id] });
    p.text(M + 11, y, t.n, { groesse: 8.5 });
    const bx = M + 82;
    const bw = sp - 82 - 78;
    p.rechteck(bx, y - 7, bw, 7, { fuellung: '#efebe3', radius: 3.5 });
    if (t.anteil) p.rechteck(bx, y - 7, Math.max(7, (bw * t.anteil) / max), 7, { fuellung: TAGESZEIT_FARBE[t.id], radius: 3.5 });
    p.text(M + sp, y, `${t.anteil} %  ·  Ø ${zahl(t.kcal)} kcal`, { groesse: 8, farbe: F.leise, ausrichtung: 'rechts' });
    y += 15;
  });
  // rechts
  const xr = M + sp + 22;
  p.text(xr, y0, 'Obst und Gemüse', { groesse: 10.5, fett: true });
  if (b.obstGemuese !== null) {
    const w = p.text(xr, y0 + 30, komma(b.obstGemuese), { groesse: 24, fett: true, farbe: F.ba });
    p.text(xr + w + 6, y0 + 22, 'Portionen am Tag', { groesse: 8.5 });
    p.text(xr + w + 6, y0 + 32, 'im Schnitt (eine Portion = eine Hand voll)', { groesse: 7, farbe: F.leise });
    for (let i = 0; i < 5; i++) {
      const cx = xr + 7 + i * 19;
      const anteil = Math.max(0, Math.min(1, b.obstGemuese - i));
      p.kreis(cx, y0 + 50, 6.5, { fuellung: '#eef2e6', rand: '#c9d6b4', linie: 0.6 });
      if (anteil > 0) p.ausschnitt(cx - 6.5, y0 + 43.5, 13 * anteil, 13, 0, () => p.kreis(cx, y0 + 50, 6.5, { fuellung: F.ba }));
    }
    p.text(xr + 7 + 5 * 19 - 2, y0 + 52.5, '„5 am Tag“', { groesse: 7, farbe: F.leise });
  }
  if (b.portion) {
    const pt = b.portion;
    p.text(xr, y0 + 72, 'Portion selbst eingeschätzt', { groesse: 7.5, fett: true, farbe: F.leise });
    p.text(xr, y0 + 83, `${pt.passte}× passte  ·  ${pt['zu viel']}× zu viel  ·  ${pt['zu wenig']}× zu wenig`, { groesse: 8.5 });
  }
  s.y = Math.max(y, y0 + hoehe) + 6;
}

/* --- Messwerte ------------------------------------------------------------------- */

function messwerte(s, b) {
  const m = b.messwerte;
  const zeilen = [];
  if (m.gewicht) {
    const g = m.gewicht;
    const diff = g.anzahl > 1 ? `  (${g.diff > 0 ? '+' : g.diff < 0 ? '−' : '±'}${komma(Math.abs(g.diff))} kg)` : '';
    zeilen.push({ n: 'Gewicht', t: g.anzahl > 1 ? `${komma(g.erster.wert)} kg (${kurzDatum(g.erster.tag)}) bis ${komma(g.letzter.wert)} kg (${kurzDatum(g.letzter.tag)})${diff}` : `${komma(g.letzter.wert)} kg am ${kurzDatum(g.letzter.tag)}`, z: `${g.anzahl} ${g.anzahl === 1 ? 'Messung' : 'Messungen'}`, linie: g.punkte.length > 2 ? g.punkte : null });
  }
  (m.zucker || []).forEach((z) => {
    zeilen.push({ n: `Blutzucker ${z.n === 'sonst' ? '(sonst)' : z.n}`, t: z.anzahl > 1 ? `Ø ${zahl(z.schnitt)} mg/dl  ·  ${zahl(z.min)} bis ${zahl(z.max)}` : `${zahl(z.schnitt)} mg/dl`, z: `${z.anzahl} ${z.anzahl === 1 ? 'Messung' : 'Messungen'}` });
  });
  if (m.druck) zeilen.push({ n: 'Blutdruck', t: `Ø ${zahl(m.druck.sys)}/${zahl(m.druck.dia)} mmHg`, z: `${m.druck.anzahl} ${m.druck.anzahl === 1 ? 'Messung' : 'Messungen'}` });
  if (m.hba1c) zeilen.push({ n: 'HbA1c', t: `${komma(m.hba1c.wert)} % am ${kurzDatum(m.hba1c.tag)}`, z: '' });
  if (m.schlaf) zeilen.push({ n: 'Schlaf', t: `Ø ${dauerText(m.schlaf.schnitt)}`, z: `${m.schlaf.anzahl} ${m.schlaf.anzahl === 1 ? 'Nacht' : 'Nächte'}` });
  if (m.schritte) zeilen.push({ n: 'Schritte', t: `Ø ${zahl(m.schritte.schnitt)} am Tag`, z: `${m.schritte.anzahl} ${m.schritte.anzahl === 1 ? 'Tag' : 'Tage'}` });
  if (m.bewegung) {
    const bw = m.bewegung;
    zeilen.push({ n: 'Sport', t: `an ${bw.tage} ${bw.tage === 1 ? 'Tag' : 'Tagen'}: ${bw.arten.map((a) => `${a.mal}× ${a.n}`).join(', ')}`, z: bw.minuten ? `zusammen ${zahl(bw.minuten)} Min` : '' });
  }
  if (!zeilen.length) return;
  const p = s.pdf;
  s.platz(30 + zeilen.length * 17);
  s.ueberschrift('Gemessen im Zeitraum', 'so eingetragen, ohne Bewertung');
  zeilen.forEach((z, i) => {
    const y = s.y + 4;
    if (i % 2 === 0) p.rechteck(M, y - 11, IW, 17, { fuellung: '#f7f5f0', radius: 3 });
    p.text(M + 8, y, z.n, { groesse: 8.5, fett: true, farbe: F.leise });
    const tw = p.text(M + 132, y, z.t, { groesse: 9 });
    const lx = M + IW - 150;
    if (z.linie && M + 132 + tw + 14 < lx) {
      const lb = 64;
      const ws = z.linie.map((x) => x.wert);
      const lo = Math.min(...ws);
      const hi = Math.max(...ws);
      const pts = z.linie.map((x, j) => [lx + (j / (z.linie.length - 1)) * lb, y - 1 - (hi > lo ? ((x.wert - lo) / (hi - lo)) * 9 : 4.5)]);
      p.zug(pts, { farbe: F.haupt, breite: 1.1 });
      p.kreis(pts[pts.length - 1][0], pts[pts.length - 1][1], 1.8, { fuellung: F.haupt });
    }
    if (z.z) p.text(M + IW - 8, y, z.z, { groesse: 7.5, farbe: F.leise, ausrichtung: 'rechts' });
    s.y += 17;
  });
  s.y += 12;
}

/* --- Häufig und die meisten Kalorien ------------------------------------------- */

function haeufig(s, b) {
  if (!b.haeufig.length && !b.quellen.length) return;
  const p = s.pdf;
  const zeilen = Math.max(b.haeufig.length, b.quellen.length);
  s.platz(34 + zeilen * 13);
  const sp = (IW - 22) / 2;
  const y0 = s.y;
  const xr = M + sp + 22;
  p.text(M, y0, 'Am häufigsten eingetragen', { groesse: 10.5, fett: true });
  p.text(xr, y0, 'Die meisten Kalorien kamen von', { groesse: 10.5, fett: true });
  let y = y0 + 16;
  b.haeufig.forEach((h) => {
    const w = p.text(M, y, `${h.mal}×`, { groesse: 8.5, fett: true, farbe: F.haupt });
    p.text(M + Math.max(w, 18) + 6, y, p.kuerzen(h.n, sp - 30, 8.5), { groesse: 8.5 });
    y += 13;
  });
  let y2 = y0 + 16;
  const max = Math.max(1, ...b.quellen.map((q) => q.anteil));
  b.quellen.forEach((q) => {
    p.rechteck(xr, y2 - 7.5, Math.max(3, (40 * q.anteil) / max), 8, { fuellung: F.haupt, radius: 2 });
    p.text(xr + 46, y2, p.kuerzen(q.n, sp - 46 - 82, 8.5), { groesse: 8.5 });
    p.text(xr + sp, y2, `${q.anteil} %  ·  ${zahl(q.kcal)} kcal`, { groesse: 8, farbe: F.leise, ausrichtung: 'rechts' });
    y2 += 13;
  });
  s.y = Math.max(y, y2) + 10;
}

/* --- Tag für Tag ----------------------------------------------------------------- */

const SP = { uhr: M + 4, text: M + 40 };
const RECHTS = { fe: M + IW - 4, ei: M + IW - 44, kh: M + IW - 86, kcal: M + IW - 128 };
const TEXT_BREITE = RECHTS.kcal - 34 - SP.text;

function tagBlock(p, t, y, zeichnen) {
  const start = y;
  const tx = (...a) => (zeichnen ? p.text(...a) : p.breite(a[2], a[3]?.groesse, a[3]?.fett));
  if (zeichnen) p.rechteck(M, y, IW, 24, { fuellung: F.hell, radius: 5 });
  const w = tx(M + 10, y + 16, datumLang(t.tag), { groesse: 11, fett: true });
  if (t.hafer && zeichnen) {
    const hw = p.breite('Hafertag', 7.5, true) + 12;
    p.rechteck(M + 10 + w + 8, y + 6, hw, 12, { fuellung: F.haferHell, rand: F.hafer, linie: 0.6, radius: 6 });
    p.text(M + 10 + w + 8 + hw / 2, y + 14.6, 'Hafertag', { groesse: 7.5, fett: true, farbe: F.hafer, ausrichtung: 'mitte' });
  }
  if (zeichnen) p.text(M + IW - 10, y + 16, `${zahl(t.summe.kcal)} kcal`, { groesse: 11, fett: true, ausrichtung: 'rechts' });
  y += 24 + 12;
  const naehr = [
    `Kohlenhydrate ${zahl(t.summe.kh)} g (ca. ${t.ke} KE)`,
    `Eiweiß ${zahl(t.summe.ei)} g`,
    t.fehlt.fe ? '' : `Fett ${zahl(t.summe.fe)} g`,
    t.fehlt.zu ? '' : `Zucker ${zahl(t.summe.zu)} g`,
    t.fehlt.ba ? '' : `Ballaststoffe ${zahl(t.summe.ba)} g`,
    t.obstGemuese ? `Obst/Gemüse ${t.obstGemuese} ${t.obstGemuese === 1 ? 'Portion' : 'Portionen'}` : '',
  ].filter(Boolean).join('  ·  ');
  tx(M + 4, y, naehr, { groesse: 7.8, farbe: F.leise });
  y += 12;
  const zusatz = [
    t.messungen.length ? ['Gemessen', t.messungen.map((m) => `${m.uhr ? `${m.uhr} ` : ''}${m.text}`).join('  ·  ')] : null,
    t.bewegung.length ? ['Bewegung', t.bewegung.join('  ·  ')] : null,
  ].filter(Boolean);
  zusatz.forEach(([n, text]) => {
    const lw = p.breite(`${n}:`, 7.8, true) + 4;
    const zeilen = p.umbrechen(text, IW - 8 - lw, 7.8);
    if (zeichnen) p.text(M + 4, y, `${n}:`, { groesse: 7.8, fett: true, farbe: n === 'Gemessen' ? F.zucker : F.ba });
    zeilen.forEach((z, i) => { if (zeichnen) p.text(M + 4 + lw, y + i * 10, z, { groesse: 7.8 }); });
    y += zeilen.length * 10 + 2;
  });
  y += 6;
  // Tabellenkopf
  if (zeichnen) {
    const kopfZ = { groesse: 6.8, fett: true, farbe: F.leise };
    p.text(SP.uhr, y, 'Uhrzeit', kopfZ);
    p.text(SP.text, y, 'Was und wie viel', kopfZ);
    p.text(RECHTS.kcal, y, 'kcal', { ...kopfZ, ausrichtung: 'rechts' });
    p.text(RECHTS.kh, y, 'KH g', { ...kopfZ, ausrichtung: 'rechts' });
    p.text(RECHTS.ei, y, 'Eiweiß g', { ...kopfZ, ausrichtung: 'rechts' });
    p.text(RECHTS.fe, y, 'Fett g', { ...kopfZ, ausrichtung: 'rechts' });
    p.linie(M, y + 4, M + IW, y + 4, { farbe: '#cfc8ba', breite: 0.6 });
  }
  y += 6;
  t.zeiten.forEach((z) => {
    y += 12;
    if (zeichnen) {
      p.kreis(SP.uhr + 3, y - 2.8, 3, { fuellung: TAGESZEIT_FARBE[z.id] });
      const zw = p.text(SP.uhr + 10, y, z.n, { groesse: 8.3, fett: true });
      if (z.portion) p.text(SP.uhr + 10 + zw + 8, y, `Portion selbst eingeschätzt: ${z.portion}`, { groesse: 7.3, kursiv: true, farbe: F.leise });
      p.text(RECHTS.kcal, y, `${zahl(z.kcal)}`, { groesse: 7.3, fett: true, farbe: F.leise, ausrichtung: 'rechts' });
    }
    y += 3;
    z.eintraege.forEach((e) => {
      const zeilen = p.umbrechen(e.text, TEXT_BREITE, 8.6);
      const h = 4 + zeilen.length * 10.6;
      const yb = y + 10.2;
      if (zeichnen) {
        if (e.uhr) p.text(SP.uhr, yb, e.uhr, { groesse: 7.8, farbe: F.leise });
        zeilen.forEach((zl, i) => p.text(SP.text, yb + i * 10.6, zl, { groesse: 8.6 }));
        const r = { groesse: 8.6, farbe: F.leise, ausrichtung: 'rechts' };
        p.text(RECHTS.kcal, yb, zahl(e.kcal), { ...r, farbe: F.text });
        p.text(RECHTS.kh, yb, zahl(e.kh), r);
        p.text(RECHTS.ei, yb, zahl(e.ei), r);
        p.text(RECHTS.fe, yb, e.fe === null ? '–' : zahl(e.fe), r);
        p.linie(SP.text, y + h + 0.5, M + IW, y + h + 0.5, { farbe: '#efeae1', breite: 0.4 });
      }
      y += h;
    });
  });
  y += 16;
  return y - start;
}

function tageSeiten(s, b) {
  if (!b.tage.length) return;
  s.seite();
  s.ueberschrift('Tag für Tag', 'Uhrzeit = wann eingetragen wurde, wenn es zur Tageszeit passt');
  s.y += 4;
  b.tage.forEach((t) => {
    const h = tagBlock(s.pdf, t, 0, false);
    if (s.y + h > UNTEN && h <= UNTEN - OBEN) s.seite();
    tagBlockGeteilt(s, t, h);
  });
}

/* Ein Tag, der länger ist als eine Seite (sehr viele Einträge): einfach weiterzeichnen,
   die Einträge laufen dann über den Seitenrand – das passiert ab etwa 45 Einträgen am Tag. */
function tagBlockGeteilt(s, t, h) {
  tagBlock(s.pdf, t, s.y, true);
  s.y += h;
  if (s.y > UNTEN) s.y = UNTEN;
}

/* --- Hausaufgaben ---------------------------------------------------------------- */

function hausaufgaben(s, b) {
  if (!b.hausaufgaben.length) return;
  const p = s.pdf;
  s.platz(80);
  s.ueberschrift('Zu den Hausaufgaben', 'wie in der App „Für den nächsten Termin“');
  s.y += 2;
  b.hausaufgaben.forEach((zeile) => {
    if (!zeile.trim()) { s.y += 5; return; }
    const titel = /^\d+\. /.test(zeile);
    const text = zeile.trim();
    const zeilen = p.umbrechen(text, IW - (titel ? 0 : 14), titel ? 9.5 : 8.5, titel);
    s.platz(zeilen.length * 11.5 + 2);
    zeilen.forEach((z) => {
      p.text(M + (titel ? 0 : 14), s.y, z, { groesse: titel ? 9.5 : 8.5, fett: titel });
      s.y += titel ? 12.5 : 11;
    });
  });
  s.y += 8;
}

/* --- Fußzeile ---------------------------------------------------------------------- */

function schluss(s, b) {
  const p = s.pdf;
  const text = `Nährwerte sind Richtwerte aus der App „Mahlzeit“ (Packungsangaben, Open Food Facts, eigene Angaben). Eingetragen und gemessen hat ${b.name || 'die Person'} selbst; die App bewertet nichts.`;
  const zeilen = p.umbrechen(text, IW, 7);
  s.platz(zeilen.length * 9 + 6);
  zeilen.forEach((z) => { p.text(M, s.y, z, { groesse: 7, kursiv: true, farbe: F.leise }); s.y += 9; });
}

function fusszeilen(pdf, b) {
  const links = ['Ernährungsprotokoll', b.name, spanneKurz(b.von, b.bis)].filter(Boolean).join('  ·  ');
  for (let i = 0; i < pdf.anzahl; i++) {
    pdf.aufSeite(i);
    pdf.linie(M, A4.h - 40, M + IW, A4.h - 40, { farbe: F.linie, breite: 0.5 });
    pdf.text(M, A4.h - 28, links, { groesse: 7, farbe: F.leise });
    pdf.text(A4.b / 2, A4.h - 28, 'erstellt mit der App Mahlzeit', { groesse: 7, farbe: F.haupt, fett: true, ausrichtung: 'mitte' });
    pdf.text(M + IW, A4.h - 28, `Seite ${i + 1} von ${pdf.anzahl}`, { groesse: 7, farbe: F.leise, ausrichtung: 'rechts' });
  }
}

/** Das Protokoll als PDF-Datei (Bytes). */
export function berichtPdf(b, { datum = new Date() } = {}) {
  const pdf = new Pdf({ titel: `Ernährungsprotokoll ${spanneKurz(b.von, b.bis)}`, autor: b.name || '', datum });
  const s = new Satz(pdf);
  pdf.neueSeite();
  kopf(s, b);
  if (!b.tageMit) {
    pdf.text(M, s.y + 10, 'In dieser Zeit ist nichts eingetragen.', { groesse: 11, farbe: F.leise });
  } else {
    kacheln(s, b);
    energie(s, b);
    kalorienJeTag(s, b);
    verteilung(s, b);
    messwerte(s, b);
    essenszeiten(s, b);
    haeufig(s, b);
    tageSeiten(s, b);
    hausaufgaben(s, b);
    s.y += 4;
    schluss(s, b);
  }
  fusszeilen(pdf, b);
  return pdf.bytes();
}

export { SPORT_NAMEN };
