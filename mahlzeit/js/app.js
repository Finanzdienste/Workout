/*
 * Mahlzeit – die Oberfläche.
 *
 * Kein Willkommen mit Fragen, keine Anmeldung: Beim ersten Öffnen steht
 * „Heute" da, mit dem großen Knopf „Essen eintragen". Alles Weitere
 * (Tagesziel, Hafertage, Werte) ist freiwillig und wartet unter seinem
 * Reiter. Der Grund steht in README.md: Eine Kalorien-App mit 30 Fragen am
 * Anfang hat der, für den diese App ist, nach den Fragen wieder gelöscht.
 *
 * Gerechnet wird in rechnen.js, gespeichert in speicher.js. Hier wird nur
 * angezeigt und auf Tipps reagiert – über ein einziges data-tun je Knopf.
 */
import { BEREICHE, LEBENSMITTEL, BELIEBT, NACH_ID } from './lebensmittel.js';
import * as R from './rechnen.js';
import { lesen, aendern, allesLoeschen, neueId, SCHLUESSEL } from './speicher.js';
import * as S from './strichcode.js';
import * as K from './ki.js';
import * as SP from './sport.js';
import { figur } from './figuren.js';
import * as LZ from './lebenszeichen.js';
import * as UHR from './uhr.js';
import * as E from './erinnerung.js';
import * as VK from './vorkochen.js';
import * as EK from './einkauf.js';
import * as W from './wochenblick.js';
import * as WE from './wette.js';
import * as VR from './vorrat.js';
import * as AU from './aufgaben.js';
import * as FU from './fuehrung.js';
import * as B from './bericht.js';
import { berichtPdf } from './bericht-pdf.js';

export const FASSUNG = 'v45';

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const heute = () => R.tagVon(new Date());

const zustand = {
  seite: 'heute',
  tag: null,          // angezeigter Tag unter „Heute"; null = heute
  monat: 0,           // Hafer-Kalender: Monate ab dem laufenden
  zuckerWann: null,
  ekSicht: 'liste',   // Reiter Einkauf: 'liste' oder 'vorrat' (v37)
};

/** Die offene Ebene über der Seite (Essen eintragen, Eintrag ändern) oder null. */
let ebene = null;

// --- Nachschlagen ----------------------------------------------------------

function alleSachen(stand) {
  return [...stand.eigene.map((e) => ({ ...e, k: 'eigen' })), ...LEBENSMITTEL, ...VK.VK_SACHEN];
}

function sucheSache(stand, id) {
  if (NACH_ID.has(id)) return NACH_ID.get(id);
  if (VK.VK_NACH_ID.has(id)) return VK.VK_NACH_ID.get(id);
  const e = stand.eigene.find((x) => x.id === id);
  return e ? { ...e, k: 'eigen' } : null;
}

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// --- Meldung mit Rückgängig ------------------------------------------------

let meldungUhr = null;
let rueckgaengig = null;

function meldung(text, zurueck = null) {
  const el = $('#meldung');
  rueckgaengig = zurueck;
  el.innerHTML = `<span>${esc(text)}</span>${zurueck ? '<button type="button" data-tun="rueckgaengig">Rückgängig</button>' : ''}`;
  el.classList.add('sichtbar');
  clearTimeout(meldungUhr);
  meldungUhr = setTimeout(() => { el.classList.remove('sichtbar'); rueckgaengig = null; }, zurueck ? 6000 : 3500);
}

// --- Seiten ----------------------------------------------------------------

function zeige() {
  const main = $('#ansicht');
  const stand = lesen();
  if (zustand.seite === 'hafer') main.innerHTML = seiteHafer(stand);
  else if (zustand.seite === 'werte') main.innerHTML = seiteWerte(stand);
  else if (zustand.seite === 'sport') main.innerHTML = seiteSport(stand);
  else if (zustand.seite === 'mehr') main.innerHTML = seiteMehr(stand);
  else if (zustand.seite === 'einkauf') main.innerHTML = seiteEinkauf(stand);
  else main.innerHTML = seiteHeute(stand);
  document.querySelectorAll('.leiste [data-seite]').forEach((b) => {
    if (b.dataset.seite === zustand.seite) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  if (ebene) zeigeEbene();
}

function wechsle(seite) {
  zustand.seite = seite;
  if (seite === 'heute') zustand.tag = null;
  zeige();
  window.scrollTo(0, 0);
}

// --- Heute -----------------------------------------------------------------

function seiteHeute(stand) {
  const h = heute();
  const tag = zustand.tag || h;
  const liste = stand.tage[tag] || [];
  const summe = R.summe(liste);
  const istHeute = tag === h;
  let html = `
    <div class="tagnav">
      <button type="button" class="rund" data-tun="tag" data-schritt="-1" aria-label="Tag davor">‹</button>
      <div class="tagnav-mitte">
        <h2 id="tag-titel">${esc(R.tagName(tag, h))}</h2>
        ${Math.abs(R.abstand(h, tag)) <= 1 ? `<p class="leise">${esc(R.datumLang(tag))}</p>` : ''}
      </div>
      <button type="button" class="rund" data-tun="tag" data-schritt="1" aria-label="Tag danach" ${istHeute ? 'disabled' : ''}>›</button>
    </div>
    ${istHeute ? fuehrungWeiterKarte(stand) : ''}
    <section class="karte summe" aria-live="polite">
      <p class="gross"><span id="summe-kcal">${R.zahl(summe.kcal)}</span> <span class="einheit">kcal</span></p>
      ${zielZeile(stand, summe.kcal)}
      ${summe.kh || summe.ei || summe.fe ? `<p class="leise klein" id="summe-naehr">davon etwa ${R.zahl(summe.kh)} g Kohlenhydrate · ${R.zahl(summe.ei)} g Eiweiß · ${R.zahl(summe.zu)} g Zucker · ${R.zahl(summe.fe)} g Fett · ${R.zahl(summe.ba)} g Ballaststoffe</p>` : ''}
      ${zuckerZeile(stand, summe.zu)}
    </section>
    <button type="button" class="knopf haupt gross-knopf" data-tun="essen" id="essen-knopf">＋ Essen eintragen</button>`;

  // Oben, was jetzt zählt (Willkommen, der heutige Hafertag), dann die
  // Einträge, darunter, was warten kann.
  html += kartenOben(stand, tag, h);
  html += wieVorherHtml(stand, tag, h);
  html += wetteKarte(stand, tag, h);
  html += fuenfKarte(stand, tag, h);
  html += aufgabeKarte(stand, tag, h);
  html += vorschlagKarte(stand, tag, h);
  html += snackKarte(stand, tag, h);
  html += eintragsListe(liste);
  html += kartenUnten(stand, tag, h);
  html += wochenKarte(stand, h);
  if (Object.keys(stand.tage).length) html += '<button type="button" class="knopf leise breit" data-tun="wochenblick" id="wochenblick-knopf">📊 Wochenblick mit Tipps</button>';
  if (Object.keys(stand.tage).length) html += '<button type="button" class="knopf leise breit" data-tun="protokoll" id="protokoll-knopf">📋 Ernährungsprotokoll (zum Teilen oder Drucken)</button>';
  return html;
}

/** „etwa 27 g Kohlenhydrate · 5 g Eiweiß · 3 g Zucker · 2 g Fett · 2 g Ballaststoffe" */
const naehrText = (w) => `etwa ${R.zahl(w.kh || 0)} g Kohlenhydrate${w.ei ? ` · ${R.zahl(w.ei)} g Eiweiß` : ''}${w.zu ? ` · ${R.zahl(w.zu)} g Zucker` : ''}${w.fe ? ` · ${R.zahl(w.fe)} g Fett` : ''}${w.ba ? ` · ${R.zahl(w.ba)} g Ballaststoffe` : ''}`;

/** Zucker heute gegen das Tagesziel (v29) – wie bei den kcal: ein Balken und „noch …“, ohne Urteil. */
function zuckerZeile(stand, zu) {
  const ziel = R.zuckerZiel(stand);
  if (!ziel) return '';
  const anteil = Math.min(100, Math.round((zu / ziel) * 100));
  const rest = ziel - zu;
  return `<div class="zucker-ziel" id="zucker-ziel"><span class="klein">🍬 Zucker ${R.zahl(zu)} g von ${R.zahl(ziel)} g · ${rest >= 0 ? `noch ${R.zahl(rest)} g` : `${R.zahl(-rest)} g drüber`}</span>
    <div class="balken klein-balken${rest < 0 ? ' drueber' : ''}" role="img" aria-label="${anteil} Prozent vom Zucker-Tagesziel"><span style="width:${anteil}%"></span></div></div>`;
}

function zielZeile(stand, kcal) {
  if (!stand.ziel) return '';
  const anteil = Math.min(100, Math.round((kcal / stand.ziel) * 100));
  const rest = stand.ziel - kcal;
  const text = rest >= 0 ? `noch ${R.zahl(rest)}` : `${R.zahl(-rest)} drüber`;
  return `<div class="balken${rest < 0 ? ' drueber' : ''}" role="img" aria-label="${anteil} Prozent vom Tagesziel"><span style="width:${anteil}%"></span></div>
    <p class="klein" id="ziel-text">von ${R.zahl(stand.ziel)} · ${text}</p>`;
}

function kartenOben(stand, tag, h) {
  let html = '';
  if (!stand.hinweise.willkommen && tag === h) {
    html += `<section class="karte hinweis" id="willkommen">
      <p><strong>Hallo!</strong> Keine Fragen, kein Konto. Tipp auf „Essen eintragen“ und such, was du gegessen hast – die App sagt dir die Kalorien. Alles bleibt auf deinem Handy.</p>
      <p class="klein">Tobi erfährt, ob du die App nutzt, und sieht deine Werte (Gewicht, Blutzucker, Schlaf …)${stand.essenTeilen === true ? ' und, weil du es erlaubt hast, was du isst' : ' – nicht, was du isst'}. Abschaltbar unter „Mehr“.</p>
      <button type="button" class="knopf leise" data-tun="hinweis-weg" data-hinweis="willkommen">Alles klar</button>
    </section>`;
  }
  if (tag === h) html += einnahmeHtml(stand, h);
  if (tag === h) html += mediHinweis(stand, h);
  // v14: Tobi möchte auch das Essen sehen. Bis v13 stand hier „nicht, was du
  // isst“ – also wird Uwe einmal gefragt, statt still mehr zu schicken. Nur
  // auf „Heute“, nur wenn schon etwas eingetragen ist, nicht gleich neben dem
  // Hallo; nach einer Antwort nie wieder (umstellen unter „Mehr“).
  if (tag === h && stand.meldung !== false && stand.essenTeilen === undefined
      && stand.hinweise.willkommen && Object.keys(stand.tage || {}).length) {
    html += `<section class="karte hinweis" id="essen-frage">
      <h3>🍽 Darf Tobi auch sehen, was du isst?</h3>
      <p>Bisher sieht Tobi nur deine Werte und wie oft du etwas einträgst. Wenn du zustimmst, gehen auch deine Einträge an ihn: was, wie viel, die Kalorien, die letzten 60 Tage.</p>
      <p class="klein">Bis du „Ja“ tippst, geht davon nichts weg. Unter „Mehr“ kannst du es jederzeit wieder abstellen – dann ist es bei Tobi auch wieder weg.</p>
      <div class="reihe">
        <button type="button" class="knopf" data-tun="essen-teilen" data-an="1">Ja, darf er</button>
        <button type="button" class="knopf leise" data-tun="essen-teilen" data-an="">Lieber nicht</button>
      </div>
    </section>`;
  }
  // v18: einmal anbieten, wenn die App schon ein paar Tage benutzt wird und
  // das Handy Mitteilungen kann (iPhone: nur vom Home-Bildschirm).
  if (tag === h && stand.hinweise.willkommen && !stand.hinweise.erinnerung && !E.zustand().an
      && Object.keys(stand.tage || {}).length >= 2 && !E.hindernis().grund) {
    html += `<section class="karte hinweis" id="erinnerung-frage">
      <p>🔔 <strong>Soll ich dich abends erinnern?</strong> Nur wenn um 20 Uhr noch nichts fürs Abendessen eingetragen ist – sonst bleibt es still.</p>
      <div class="reihe"><button type="button" class="knopf" data-tun="erinnerung-an" data-uhr="${E.STANDARD_UHR}">Ja, erinnern</button>
      <button type="button" class="knopf leise" data-tun="hinweis-weg" data-hinweis="erinnerung">Nein danke</button></div>
    </section>`;
  }
  if (tag === h && installierenZeigen(stand, h)) {
    html += `<section class="karte hinweis" id="installieren">
      <h3>📲 Als App auf den Startbildschirm</h3>
      ${installierenHtml()}
      <button type="button" class="knopf leise" data-tun="install-spaeter">Später</button>
    </section>`;
  }
  if (tag === h && geraet() === 'ios' && !stand.uhr && !stand.hinweise.uhrSpaeter) {
    html += `<section class="karte hinweis" id="uhr-hinweis">
      <p>⌚ <strong>Schlaf und Schritte von deiner Uhr</strong> können von selbst hier landen. Dafür muss <strong>Tobi</strong> einmal etwas an deinem Handy einrichten – etwa zehn Minuten.</p>
      <p class="klein">Gib ihm dein Handy und tipp auf „Tobi richtet ein“.</p>
      <div class="reihe"><button type="button" class="knopf" data-tun="uhr-einrichten">Tobi richtet ein</button>
      <button type="button" class="knopf leise" data-tun="hinweis-weg" data-hinweis="uhrSpaeter">Später</button></div>
    </section>`;
  }
  if (R.istHafertag(stand, tag)) html += haferHeute(stand, tag);
  return html;
}

/*
 * Auf den Startbildschirm – so, wie es auf diesem Handy geht. Chrome auf
 * Android bietet das Installieren selbst an (beforeinstallprompt), dann
 * reicht ein Knopf. Sonst, und auf dem iPhone immer, die Schritte. Auf dem
 * iPhone mit Grund: Safari löscht die Daten einer Seite, die ein paar Wochen
 * nicht geöffnet wurde – eine App auf dem Home-Bildschirm nicht.
 */
let installAngebot = null;
window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  installAngebot = ev;
  if (!ebene) zeige();
});
window.addEventListener('appinstalled', () => {
  installAngebot = null;
  aendern((s) => { s.hinweise.installiert = heute(); });
  if (!ebene) zeige();
  meldung('Installiert – ab jetzt über das Symbol auf dem Startbildschirm öffnen.');
});

const geraet = () => R.geraet(navigator.userAgent, navigator.maxTouchPoints || 0);

function installierenZeigen(stand, h) {
  if (standalone() || stand.hinweise.installiert) return false;
  if (!installAngebot && geraet() === 'andere') return false;
  const spaeter = stand.hinweise.installSpaeter;
  return !(spaeter && R.abstand(spaeter, h) < 7);
}

/*
 * Die Symbole, wie sie auf dem Handy aussehen – „Teilen" allein sagt
 * niemandem, wo er tippen soll (Tobi, 17.11.: „Wie genau kann man bei nem
 * iphone teilen?").
 */
const SYMBOL = {
  teilen: '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 9.5H7a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 17 9.5h-1.5"/><path d="M12 14V3.5"/><path d="M8.8 6.7 12 3.5l3.2 3.2"/></svg>',
  mehr: '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle class="voll" cx="7.6" cy="12" r="1.3"/><circle class="voll" cx="12" cy="12" r="1.3"/><circle class="voll" cx="16.4" cy="12" r="1.3"/></svg>',
  plus: '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
  punkte: '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><circle class="voll" cx="12" cy="5.5" r="1.8"/><circle class="voll" cx="12" cy="12" r="1.8"/><circle class="voll" cx="12" cy="18.5" r="1.8"/></svg>',
  kompass: '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path class="voll" d="M15.5 8.5 13 13l-4.5 2.5L11 11z"/></svg>',
  strich: '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7V4.5h3M20.5 7V4.5h-3M3.5 17v2.5h3M20.5 17v2.5h-3"/><path d="M7 8v8M9.5 8v8M12 8v8M15.5 8v8M17.5 8v8" stroke-width="1.6"/></svg>',
};

function installierenHtml() {
  if (standalone()) return '<p>✓ Läuft schon als App vom Startbildschirm.</p>';
  if (installAngebot) {
    return `<p>Dann öffnest du sie mit einem Tipp wie jede andere App – auch ohne Netz.</p>
      <button type="button" class="knopf haupt" data-tun="installieren" id="install-knopf">Jetzt installieren</button>`;
  }
  const danach = '<p class="klein">Danach liegt <strong>„Mahlzeit“</strong> mit der grünen Schüssel auf dem Home-Bildschirm – ab jetzt die App immer darüber öffnen.</p>';
  if (geraet() === 'ios') {
    const safari = R.safariFassung(navigator.userAgent);
    const wichtig = '<p class="klein"><strong>Wichtig auf dem iPhone:</strong> Sonst löscht Safari deine Einträge, wenn du die Seite ein paar Wochen nicht öffnest. Vom Home-Bildschirm aus nicht.</p>';
    if (!safari) {
      // Chrome, Firefox & Co. auf dem iPhone: am sichersten über Safari.
      return `<p id="install-schritte">Am einfachsten geht es in <strong>Safari</strong>: Link kopieren, Safari öffnen, oben ins Adressfeld tippen und einfügen. Dann zeigt die App dort, wie es weitergeht.</p>
        <button type="button" class="knopf haupt" data-tun="link-kopieren" id="link-kopieren">Link kopieren</button>
        <p class="klein">Im Browser, in dem du gerade bist, geht es oft auch: ${SYMBOL.teilen} <strong>Teilen</strong> (in der Adresszeile) → <strong>„Zum Home-Bildschirm“</strong>.</p>
        ${wichtig}`;
    }
    const neu = safari >= 26;
    const code = K.kiAn() ? K.kiCode() : null;
    const codeZeile = code
      ? `<p class="klein" id="install-code">Dein KI-Code: <strong>${esc(code)}</strong> <button type="button" class="link" data-tun="code-kopieren">kopieren</button> – das iPhone gibt der App vom Home-Bildschirm einen eigenen Speicher. Nach dem Hinzufügen dort einmal unter „Mehr“ einfügen.</p>`
      : '';
    return `<ol class="schritte" id="install-schritte">
        ${neu
    ? `<li>Unten rechts auf ${SYMBOL.mehr} <strong>„⋯“</strong> tippen, dann auf ${SYMBOL.teilen} <strong>„Teilen“</strong>.<small>Siehst du unten gleich ${SYMBOL.teilen} „Teilen“? Dann direkt das antippen.</small></li>`
    : `<li>Unten in der Mitte auf ${SYMBOL.teilen} <strong>„Teilen“</strong> tippen – das Quadrat mit dem Pfeil nach oben.<small>Ist die Leiste unten verschwunden: ganz unten auf den Rand tippen, dann kommt sie wieder.</small></li>`}
        <li>In der Liste, die aufgeht, nach unten scrollen bis ${SYMBOL.plus} <strong>„Zum Home-Bildschirm“</strong> – antippen.<small>Fehlt der Eintrag: ganz unten „Aktionen bearbeiten“ und ihn dazunehmen.</small></li>
        ${neu ? '<li>Den Schalter <strong>„Als Web-App öffnen“</strong> anlassen.</li>' : ''}
        <li>Oben rechts auf <strong>„Hinzufügen“</strong>.</li>
      </ol>
      ${danach}
      <p class="klein">Aus WhatsApp geöffnet? Dann erst unten rechts auf ${SYMBOL.kompass} (in Safari öffnen) – dort geht es weiter.</p>
      ${codeZeile}
      ${wichtig}`;
  }
  return `<ol class="schritte" id="install-schritte">
      <li>In <strong>Chrome</strong> oben rechts auf ${SYMBOL.punkte} <strong>„⋮“</strong> tippen.</li>
      <li>${SYMBOL.plus} <strong>„Zum Startbildschirm hinzufügen“</strong> oder <strong>„App installieren“</strong> tippen.</li>
      <li><strong>„Installieren“</strong> bzw. <strong>„Hinzufügen“</strong> bestätigen.</li>
    </ol>
    ${danach}
    <p class="klein">Aus WhatsApp geöffnet? Dann erst oben rechts ${SYMBOL.punkte} → <strong>„In Chrome öffnen“</strong> – dort geht es weiter.</p>`;
}

function kartenUnten(stand, tag, h) {
  let html = '';
  if (tag === h) html += sportKarte(stand, h);
  html += vorratKarte(stand, tag, h);
  if (tag === h && !stand.hinweise.vorkochenAus) html += vorkochenKarte(stand, tag);
  if (tag === h && !R.istHafertag(stand, tag)) html += haferVorschau(stand, h);
  if (tag === h && sicherungFaellig(stand, h)) {
    html += `<section class="karte hinweis" id="sicherung-hinweis">
      <p>💾 <strong>Sicherung:</strong> Deine Einträge liegen nur auf diesem Handy. Speicher ab und zu eine Sicherung – bei einem neuen Handy ist sonst alles weg.</p>
      <div class="reihe"><button type="button" class="knopf" data-tun="sichern">Jetzt sichern</button>
      <button type="button" class="knopf leise" data-tun="sicherung-spaeter">Später</button></div>
    </section>`;
  }
  return html;
}

function sicherungFaellig(stand, h) {
  if (R.tageMitEintraegen(stand) < 7) return false;
  const spaeter = stand.hinweise.sicherungSpaeter;
  if (spaeter && R.abstand(spaeter, h) < 14) return false;
  return !stand.sicherung || R.abstand(stand.sicherung, h) > 30;
}

function haferHeute(stand, tag) {
  const gegessen = R.haferGegessen(stand, tag);
  const block = R.haferBlock(stand, tag);
  const fertig = gegessen.every(Boolean);
  const zeilen = R.HAFER_MAHLZEITEN.map((m) => `
    <li><button type="button" class="hafer-mahlzeit${gegessen[m.i] ? ' ja' : ''}" data-tun="hafer-mahlzeit" data-i="${m.i}" aria-pressed="${gegessen[m.i]}">
      <span class="haken" aria-hidden="true">${gegessen[m.i] ? '✓' : ''}</span>
      <span><strong>${m.n}</strong><small>75 g Haferflocken, ${m.i === 0 ? 'süß mit Wasser' : 'herzhaft mit Gemüsebrühe'}</small></span>
    </button></li>`).join('');
  return `<section class="karte hafer-heute" id="hafertag">
    <h3>🌾 Hafertag${block && block.von > 1 ? ` – Tag ${block.nr} von ${block.von}` : ''}</h3>
    <p>${fertig ? '<strong>Geschafft – alle drei Mahlzeiten.</strong> 💪' : 'Heute nur Haferbrei: drei Mahlzeiten, jede aus 75 g Haferflocken. Tipp an, was du gegessen hast.'}</p>
    <ul class="hafer-liste">${zeilen}</ul>
    <p class="klein">Rund 2 Liter trinken (Wasser, ungesüßter Tee) · mindestens 4 Stunden Abstand · nichts dazwischen. Wird dir zittrig oder schwummrig: Traubenzucker essen und die Praxis anrufen.</p>
    <button type="button" class="knopf leise" data-tun="seite" data-seite="hafer">Rezepte und Hinweise</button>
  </section>`;
}

function haferVorschau(stand, h) {
  const { art } = stand.hafer;
  if (art === 'aus') return '';
  const karte = (text, knopf, haupt = false) => `<section class="karte hafer-klein" id="hafer-vorschau"><p>🌾 ${text}</p>
    <button type="button" class="knopf${haupt ? '' : ' leise'}" data-tun="seite" data-seite="hafer">${knopf}</button></section>`;
  const naechster = R.naechsterHafertag(stand, h);
  if (naechster) {
    const n = R.abstand(h, naechster);
    const block = R.haferBlock(stand, naechster);
    const dazu = block && block.von > 1 ? ` – ${block.von} Tage am Stück` : '';
    const text = n === 1
      ? `<strong>Morgen ist Hafertag${dazu}.</strong> Haferflocken (${R.zahl(R.haferEinkauf(block ? block.von : 1).gramm)} g) und Gemüsebrühe im Haus?`
      : `${block && block.von > 1 ? 'Nächste Hafertage' : 'Nächster Hafertag'}: <strong>${esc(R.datumLang(naechster))}</strong> (in ${n} Tagen)${dazu}`;
    return karte(text, 'Hafertage');
  }
  if (art === null) {
    return karte('<strong>Hafertage:</strong> Wie oft hat dein Arzt gesagt? Eine Frage, dann planst du die Tage.', 'Hafertage einrichten', true);
  }
  if (art === 'verteilt') {
    const monat = h.slice(0, 7);
    const geplant = R.haferImMonat(stand, monat).length;
    if (geplant >= stand.hafer.proMonat) return '';
    const name = R.monatsname(Number(monat.slice(5)) - 1);
    return karte(`Hafertage im ${esc(name)}: ${geplant ? `${geplant} von ${stand.hafer.proMonat}` : 'noch keiner geplant'}.`, 'Hafertage planen', true);
  }
  if (art === 'amStueck') {
    const runde = R.naechsteRunde(stand, h);
    if (!runde) return karte(`Noch keine Hafertage geplant – ${stand.hafer.amStueck} Tage am Stück.`, 'Hafertage planen', true);
    if (R.abstand(h, runde) <= 7) return karte(`Zeit für die nächsten Hafertage – ${stand.hafer.amStueck} Tage am Stück, ab ${esc(R.datumKurz(runde))}.`, 'Hafertage planen', true);
  }
  return '';
}

/* „Wie gestern“ (v17): die Tageszeiten vom letzten Tag mit Einträgen, mit einem Tipp. */
function wieVorherHtml(stand, tag, h) {
  const v = R.wieVorher(stand, tag);
  if (!v) return '';
  const wann = R.abstand(v.quelle, tag) === 1 ? 'wie gestern' : `wie am ${R.wochentag(v.quelle)}`;
  return `<section class="wie-vorher" id="wie-vorher" aria-label="Wiederholen">
    ${v.zeiten.map((z) => `<button type="button" class="knopf leise" data-tun="wie-vorher" data-z="${z.z}" data-quelle="${v.quelle}">↻ ${esc(z.n)} ${esc(wann)} <small>${R.zahl(z.kcal)} kcal</small></button>`).join('')}
  </section>`;
}

function wieVorherEintragen(z, quelle) {
  const tag = zustand.tag || heute();
  const stand = lesen();
  const alt = (stand.tage[quelle] || []).filter((e) => (e.z || 'mittags') === z);
  if (!alt.length) return;
  const neu = R.wiederholen(alt, () => neueId('e'));
  aendern((s) => { s.tage[tag] = [...(s.tage[tag] || []), ...neu]; });
  zeige();
  const name = R.TAGESZEITEN.find((t) => t.id === z)?.n || '';
  const ids = new Set(neu.map((e) => e.id));
  meldung(`${name}: ${neu.length === 1 ? neu[0].n : `${neu.length} Sachen`} eingetragen (${R.zahl(R.summe(neu).kcal)} kcal).`, () => {
    aendern((s) => { s.tage[tag] = (s.tage[tag] || []).filter((e) => !ids.has(e.id)); });
    zeige();
  });
}

function eintragsListe(liste) {
  if (!liste.length) return '<p class="leer leise" id="leer">Noch nichts eingetragen.</p>';
  return `<section class="eintraege" id="eintraege">${R.TAGESZEITEN.map((z) => {
    const teil = liste.filter((e) => (e.z || 'mittags') === z.id);
    if (!teil.length) return '';
    return `<h3>${z.n} <span class="leise">${R.zahl(R.summe(teil).kcal)} kcal</span></h3>
      <ul>${teil.map((e) => `<li><button type="button" class="eintrag" data-tun="bearbeiten" data-id="${esc(e.id)}">
        <span class="eintrag-name">${e.m !== 1 ? `${R.menge(e.m)} × ` : ''}${esc(e.n)}<small>${esc(e.p || '')}</small></span>
        <span class="eintrag-kcal">${R.zahl(R.kcalVon(e))}</span></button></li>`).join('')}</ul>`;
  }).join('')}</section>`;
}

function wochenKarte(stand, h) {
  const tage = R.woche(stand, h);
  if (tage.filter((t) => !t.leer).length < 2) return '';
  const groesste = Math.max(stand.ziel || 0, ...tage.map((t) => t.kcal), 1);
  const schnitt = R.schnitt(stand, h);
  return `<section class="karte woche" id="woche">
    <h3>Die letzten 7 Tage</h3>
    <div class="saeulen">${tage.map((t) => `
      <div class="saeule${t.tag === h ? ' heute' : ''}" title="${esc(R.datumKurz(t.tag))}: ${R.zahl(t.kcal)} kcal">
        <span class="wert">${t.leer ? '' : R.zahl(t.kcal)}</span>
        <span class="stab${t.hafer ? ' hafer' : ''}" style="height:${Math.round((t.kcal / groesste) * 100)}%"></span>
        <span class="wtag">${t.hafer ? '🌾' : esc(R.wochentag(t.tag).slice(0, 2))}</span>
      </div>`).join('')}</div>
    ${schnitt ? `<p class="klein" id="schnitt">Im Schnitt ${R.zahl(schnitt.kcal)} kcal am Tag (${schnitt.tage} Tage mit Einträgen, ohne heute).</p>` : ''}
  </section>`;
}

// --- Hafertage -------------------------------------------------------------

function seiteHafer(stand) {
  const h = heute();
  const basis = new Date(`${h}T12:00:00`);
  const d = new Date(basis.getFullYear(), basis.getMonth() + zustand.monat, 1, 12);
  const jahr = d.getFullYear();
  const monat = d.getMonth();
  const monatKey = `${jahr}-${String(monat + 1).padStart(2, '0')}`;
  const geplant = R.haferImMonat(stand, monatKey).length;
  const kommende = stand.hafer.tage.filter((t) => t >= h);
  const einkaufTage = Math.min(kommende.length, 4);
  const einkauf = R.haferEinkauf(einkaufTage);
  const wochen = R.monatsblatt(jahr, monat).map((w) => `<tr>${w.map((t) => {
    if (!t) return '<td></td>';
    const hafer = R.istHafertag(stand, t);
    const fertig = hafer && R.haferFertig(stand, t);
    const kl = ['tag', hafer ? 'hafer' : '', fertig ? 'fertig' : '', t === h ? 'heute' : ''].filter(Boolean).join(' ');
    return `<td><button type="button" class="${kl}" data-tun="hafer-tag" data-tag="${t}" aria-pressed="${hafer}" aria-label="${esc(R.datumLang(t))}${hafer ? ', Hafertag' : ''}">${Number(t.slice(8))}${fertig ? '<small>✓</small>' : ''}</button></td>`;
  }).join('')}</tr>`).join('');

  return `
  <h2 class="seitentitel">Hafertage 🌾</h2>
  <section class="karte">
    <p>An einem Hafertag isst du nur Haferbrei – dreimal, je 75 g Haferflocken. Bei vielen sinkt danach der Blutzucker, und der Körper nutzt sein Insulin wieder besser, oft über Wochen.</p>
  </section>
  <section class="karte achtung" id="hafer-achtung">
    <h3>Vorher mit dem Arzt</h3>
    <p>Spritzt du Insulin oder nimmst du Tabletten gegen Zucker? Dann besprich vor dem ersten Hafertag mit deinem Arzt, ob du daran etwas änderst – an Hafertagen kann der Zucker sonst zu tief fallen. Mit Insulin an Hafertagen oft messen; das Infoblatt der Diabetes-Hilfe nennt mindestens 7-mal am Tag.</p>
    <p>Wird dir zittrig oder schwummrig, oder du schwitzt kalt: Traubenzucker essen und die Praxis anrufen.</p>
  </section>
  <section class="karte" id="hafer-plan">
    <h3>Planen</h3>
    ${haferPlanKopf(stand)}
    <h4>Welche Tage?</h4>
    <p class="klein">${stand.hafer.art === 'amStueck'
    ? `Tipp auf den ersten Tag – die App trägt ${stand.hafer.amStueck} Tage am Stück ein. Ein Tipp auf einen davon nimmt alle ${stand.hafer.amStueck} wieder heraus.`
    : 'Tipp auf einen Tag, um ihn als Hafertag einzutragen – noch einmal tippen nimmt ihn wieder heraus.'}</p>
    <div class="monat-kopf">
      <button type="button" class="rund" data-tun="monat" data-schritt="-1" aria-label="Monat davor" ${zustand.monat <= -6 ? 'disabled' : ''}>‹</button>
      <strong id="monat-name">${esc(R.monatsname(monat))} ${jahr}</strong>
      <button type="button" class="rund" data-tun="monat" data-schritt="1" aria-label="Monat danach" ${zustand.monat >= 12 ? 'disabled' : ''}>›</button>
    </div>
    <table class="monat"><thead><tr>${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) => `<th>${w}</th>`).join('')}</tr></thead><tbody>${wochen}</tbody></table>
    <p id="hafer-zahl">${esc(R.monatsname(monat))}: ${stand.hafer.art === 'verteilt'
    ? `${geplant} von ${stand.hafer.proMonat} geplant`
    : `${geplant} ${geplant === 1 ? 'Hafertag' : 'Hafertage'} geplant`}.</p>
    ${stand.hafer.art === 'amStueck' && !kommende.length && R.naechsteRunde(stand, h)
    ? `<p class="klein" id="hafer-runde">Nächste Runde: ab ${esc(R.datumLang(R.naechsteRunde(stand, h)))}.</p>` : ''}
    ${kommende.length ? `
      <button type="button" class="knopf" data-tun="ics" id="ics-knopf">📅 In den Kalender – mit Erinnerung am Abend davor</button>
      <h4>${einkaufTage === 1 ? 'Einkaufen für den nächsten Hafertag' : `Einkaufen für die nächsten ${einkaufTage} Hafertage`}</h4>
      <ul class="einkauf" id="einkauf">
        <li>${R.zahl(einkauf.gramm)} g Haferflocken (zart oder kernig) – ${einkauf.packungen} Packung${einkauf.packungen > 1 ? 'en' : ''} à 500 g</li>
        <li>${einkauf.bruehe} Liter Gemüsebrühe, möglichst fettfrei (oder Brühpulver)</li>
        <li>Etwas Gemüse: Lauch, Brokkoli, Kirschtomaten</li>
        <li>Beeren (frisch oder TK ohne Zucker), eine Kiwi, eine Zitrone</li>
        <li>Kräuter, Zimt, nach Wunsch Süßstoff</li>
      </ul>` : ''}
  </section>
  <section class="karte">
    <h3>So geht ein Hafertag</h3>
    <ul class="punkte">
      <li><strong>Drei Mahlzeiten:</strong> je 75 g Haferflocken in rund 500 ml Wasser (süß) oder Gemüsebrühe (herzhaft) aufkochen und quellen lassen.</li>
      <li><strong>Dazu nur wenig:</strong> eine Handvoll Gemüse (50 g) oder ein paar Beeren (25 g). Würzen mit Kräutern, Zimt, Zitronensaft – nicht salzen, die Brühe reicht.</li>
      <li><strong>Mindestens 4 Stunden</strong> zwischen den Mahlzeiten, nichts dazwischen.</li>
      <li><strong>Rund 2 Liter trinken:</strong> Wasser oder ungesüßter Tee.</li>
      <li><strong>Bewegung</strong> tut gut: spazieren gehen, Rad fahren.</li>
      <li><strong>Danach</strong> langsam wieder normal essen – nicht gleich das große Festessen.</li>
    </ul>
    <p class="klein leise">Zusammen etwa 830 kcal und 130 g Kohlenhydrate am Tag.</p>
  </section>
  <section class="karte" id="hafer-rezepte">
    <h3>Rezepte</h3>
    <h4>Süß – morgens</h4>
    <ul class="punkte">
      <li>500 ml Wasser aufkochen, 75 g Haferflocken einrühren, quellen lassen. Mit 25 g Beeren.</li>
      <li>Das Wasser mit etwas Zimt aufkochen, 10 g gehobelte Mandeln unterrühren.</li>
      <li>Mit 25 g Kiwi, klein geschnitten. Nach Wunsch etwas Zitronensaft.</li>
    </ul>
    <h4>Herzhaft – mittags und abends</h4>
    <ul class="punkte">
      <li>500 ml Gemüsebrühe aufkochen, 75 g Haferflocken einrühren, quellen lassen. 50 g Lauch klein schneiden und dazu – roh oder ohne Fett kurz angedünstet. Kräuter nach Belieben.</li>
      <li>Mit 50 g Brokkoli, 4–6 Minuten in der Brühe gegart.</li>
      <li>Mit 50 g geviertelten Kirschtomaten und Kräutern.</li>
    </ul>
    <p class="klein leise">Abends geht süß oder herzhaft. Süßstoff so wenig wie möglich.</p>
  </section>
  <p class="quelle klein leise">Nach dem Infoblatt „Intensive Hafertage“ der Deutschen Diabetes-Hilfe (diabetesDE, 2017). Ersetzt nicht das Gespräch mit dem Arzt.</p>`;
}

/*
 * Tobi: „Er soll drei mal im Monat nur Hafer essen oder so" – ob verteilt
 * oder am Stück, weiß nur der Kollege (bzw. sein Arzt). Deshalb fragt die
 * App ihn selbst, aber erst hier, wo es um Hafertage geht, nicht beim Start.
 */
function haferPlanKopf(stand) {
  const { art, proMonat, amStueck, alleMonate } = stand.hafer;
  const anders = '<button type="button" class="link" data-tun="hafer-art" data-art="">ändern</button>';
  if (art === null) {
    const antwort = (wert, titel, text) => `<button type="button" class="antwort" data-tun="hafer-art" data-art="${wert}"><strong>${titel}</strong><small>${text}</small></button>`;
    return `<div class="frage" id="hafer-frage">
      <h4>Was hat dein Arzt gesagt?</h4>
      ${antwort('verteilt', 'Ein paar Tage im Monat', 'einzelne Hafertage, über den Monat verteilt')}
      ${antwort('amStueck', 'Mehrere Tage am Stück', '2 oder 3 Tage hintereinander, dann eine Weile nicht')}
      ${antwort('unklar', 'Weiß ich nicht genau', 'dann steht hier, was du beim nächsten Termin fragen kannst')}
      ${antwort('aus', 'Ich mache keine Hafertage', 'die App erinnert dann nicht daran')}
      <p class="klein leise">Beide Wege beschreibt die Diabetes-Hilfe. Was für dich gilt, sagt dein Arzt.</p>
    </div>`;
  }
  if (art === 'verteilt') {
    return `<p id="hafer-art"><strong>Dein Plan:</strong> ${proMonat} Hafertag${proMonat > 1 ? 'e' : ''} im Monat, verteilt. ${anders}</p>
      <h4>Wie viele im Monat?</h4>
      <div class="chips" role="group" aria-label="Hafertage im Monat">
        ${[1, 2, 3, 4].map((n) => `<button type="button" class="chip" data-tun="hafer-oft" data-n="${n}" aria-pressed="${proMonat === n}">${n}×</button>`).join('')}
      </div>`;
  }
  if (art === 'amStueck') {
    const alle = (m) => (m === 1 ? 'jeden Monat' : `alle ${m} Monate`);
    return `<p id="hafer-art"><strong>Dein Plan:</strong> ${amStueck} Tage am Stück, ${alle(alleMonate)}. ${anders}</p>
      <h4>Wie viele Tage am Stück?</h4>
      <div class="chips" role="group" aria-label="Tage am Stück">
        ${[2, 3].map((n) => `<button type="button" class="chip" data-tun="hafer-stueck" data-n="${n}" aria-pressed="${amStueck === n}">${n} Tage</button>`).join('')}
      </div>
      <h4>Wie oft?</h4>
      <div class="chips" role="group" aria-label="Wie oft">
        ${[1, 2, 3, 4].map((m) => `<button type="button" class="chip" data-tun="hafer-alle" data-n="${m}" aria-pressed="${alleMonate === m}">${alle(m)}</button>`).join('')}
      </div>`;
  }
  if (art === 'unklar') {
    return `<div class="frage" id="hafer-frage">
      <p><strong>Noch offen.</strong> Frag beim nächsten Arzttermin:</p>
      <ul class="punkte" id="arzt-fragen">
        <li>Hafertage einzeln über den Monat verteilt oder mehrere am Stück – und wie oft?</li>
        <li>Muss ich an Hafertagen etwas an meinen Tabletten oder am Insulin ändern?</li>
        <li>Wie viele Kalorien am Tag sind für mich gut?</li>
      </ul>
      <button type="button" class="knopf" data-tun="hafer-art" data-art="">Jetzt beantworten</button>
    </div>`;
  }
  return `<p id="hafer-art"><strong>Keine Hafertage.</strong> Die Startseite erinnert nicht daran. <button type="button" class="link" data-tun="hafer-art" data-art="">doch einrichten</button></p>`;
}

// --- Werte -----------------------------------------------------------------

/*
 * v25: oben Reiter statt aller Karten untereinander. Tobi, 2.12.2026:
 * „Außerdem ist das User interface noch immer ziemlich unübersichtlich. Vllt
 * oben Reiter "Schlaf", "Schritte" usw?“ – mit Blutdruck und Medikamenten
 * waren es sieben Karten. Jetzt steht immer eine da; welche zuletzt offen
 * war, merkt sich das Handy (nicht der Stand – das zieht nicht mit um).
 */
const WERTE_REITER = [
  { id: 'gewicht', z: '⚖️', n: 'Gewicht' },
  { id: 'zucker', z: '🩸', n: 'Zucker' },
  { id: 'druck', z: '❤️', n: 'Blutdruck' },
  { id: 'medis', z: '💊', n: 'Medizin' },
  { id: 'schlaf', z: '😴', n: 'Schlaf' },
  { id: 'schritte', z: '👟', n: 'Schritte' },
  { id: 'hba1c', z: '🧪', n: 'HbA1c' },
];
const WERTE_REITER_MERKEN = 'mahlzeit.wertereiter.v1';
function werteReiter() {
  if (!zustand.werteReiter) {
    try { zustand.werteReiter = localStorage.getItem(WERTE_REITER_MERKEN); } catch { /* egal */ }
  }
  if (!WERTE_REITER.some((x) => x.id === zustand.werteReiter)) zustand.werteReiter = 'gewicht';
  return zustand.werteReiter;
}

function seiteWerte(stand) {
  const h = heute();
  const gewicht = R.werteVon(stand, 'gewicht');
  const zucker = R.werteVon(stand, 'zucker');
  const hba1c = R.werteVon(stand, 'hba1c');
  const schlaf = R.werteVon(stand, 'schlaf');
  const schritte = R.werteVon(stand, 'schritte');
  const druck = R.werteVon(stand, 'druck');
  const druckSchnitt = R.druckSchnitt(stand);
  const schlafSchnitt = R.werteSchnitt(stand, 'schlaf');
  const schritteSchnitt = R.werteSchnitt(stand, 'schritte');
  const verlauf = R.gewichtVerlauf(stand);
  const wann = zustand.zuckerWann || (new Date().getHours() < 10 ? 'nuechtern' : 'sonst');
  const komma = (n) => String(n).replace('.', ',');
  const liste = (werte, fn) => (werte.length ? `<ul class="werteliste">${werte.slice(-6).reverse().map((w) => `
    <li><span>${esc(R.datumKurz(w.tag))}${w.uhr ? ` · ${esc(w.uhr)}` : ''}</span><span class="wert">${fn(w)}</span>
    <button type="button" class="weg" data-tun="wert-weg" data-id="${esc(w.id)}" aria-label="Eintrag vom ${esc(R.datumKurz(w.tag))} löschen">✕</button></li>`).join('')}</ul>` : '');

  const karten = {
    gewicht: () => `
  <section class="karte" id="karte-gewicht">
    <h3>⚖️ Gewicht</h3>
    <form class="werteform" data-form="gewicht">
      <label class="feld"><span class="unsichtbar">Gewicht in kg</span><input id="w-gewicht" inputmode="decimal" autocomplete="off" placeholder="z. B. 98,4"><span class="einheit">kg</span></label>
      <button type="submit" class="knopf haupt">Eintragen</button>
    </form>
    ${gewicht.length >= 2 ? linie(gewicht) : ''}
    ${verlauf ? `<p id="gewicht-diff">Seit ${esc(R.datumKurz(verlauf.erster.tag))}: <strong>${verlauf.diff > 0 ? '+' : verlauf.diff < 0 ? '−' : '±'}${komma(Math.abs(verlauf.diff))} kg</strong></p>` : ''}
    ${liste(gewicht, (w) => `${komma(w.wert)} kg`)}
    <p class="klein leise">Am besten einmal die Woche, morgens vor dem Frühstück. Ein Wert je Tag – ein zweiter ersetzt den ersten.</p>
  </section>`,
    zucker: () => `
  <section class="karte" id="karte-zucker">
    <h3>🩸 Blutzucker</h3>
    <p class="klein">Wenn du misst – in mg/dl, wie auf dem Messgerät.</p>
    <div class="chips" role="group" aria-label="Wann gemessen">${R.ZUCKER_WANN.map((z) => `<button type="button" class="chip" data-tun="zucker-wann" data-wann="${z.id}" aria-pressed="${wann === z.id}">${z.n}</button>`).join('')}</div>
    <form class="werteform" data-form="zucker">
      <label class="feld"><span class="unsichtbar">Blutzucker in mg/dl</span><input id="w-zucker" inputmode="decimal" autocomplete="off" placeholder="z. B. 120"><span class="einheit">mg/dl</span></label>
      <button type="submit" class="knopf haupt">Eintragen</button>
    </form>
    ${liste(zucker, (w) => `${R.zahl(w.wert)} mg/dl <small>${esc(R.ZUCKER_WANN.find((z) => z.id === w.wann)?.n || '')}${R.istHafertag(stand, w.tag) ? ' · 🌾' : ''}</small>`)}
    <p class="klein leise">Was die Werte für dich heißen, sagt dein Arzt. Unterzucker merkt man an Zittern, Schwitzen, Heißhunger oder Schwindel – dann Traubenzucker.</p>
  </section>`,
    druck: () => `
  <section class="karte" id="karte-druck">
    <h3>❤️ Blutdruck</h3>
    <p class="klein">So, wie es auf dem Messgerät steht: oben der größere Wert, unten der kleinere.</p>
    <form class="werteform" data-form="druck">
      <label class="feld schmal"><span class="unsichtbar">Oberer Wert (systolisch)</span><input id="w-druck" inputmode="numeric" autocomplete="off" placeholder="oben, z. B. 135"></label>
      <label class="feld schmal"><span class="unsichtbar">Unterer Wert (diastolisch)</span><input id="w-druck-dia" inputmode="numeric" autocomplete="off" placeholder="unten, z. B. 85"></label>
      <label class="feld schmal"><span class="unsichtbar">Puls, wenn du magst</span><input id="w-druck-puls" inputmode="numeric" autocomplete="off" placeholder="Puls (wenn du magst)"></label>
      <button type="submit" class="knopf haupt">Eintragen</button>
    </form>
    ${druckSchnitt ? `<p id="druck-schnitt">Schnitt der letzten ${druckSchnitt.anzahl} Messungen: <strong>${druckSchnitt.sys}/${druckSchnitt.dia}</strong></p>` : ''}
    ${liste(druck, (w) => esc(R.druckText(w)))}
    <form class="werteform druck-uhr" data-form="druck-uhr">
      <label class="feld schmal">Täglich messen um<input type="time" id="druck-uhr" value="${esc(stand.druckUhr || '')}"></label>
      <button type="submit" class="knopf leise">${stand.druckUhr ? 'Ändern' : 'Erinnern'}</button>
      ${stand.druckUhr ? '<button type="button" class="knopf leise" data-tun="druck-uhr-aus" id="druck-uhr-aus">Keine Erinnerung</button>' : ''}
    </form>
    ${stand.druckUhr ? `<p class="klein">Steht um ${esc(stand.druckUhr)} auf „Heute“ zum Abhaken.</p>${rezeptHtmlTeil()}` : ''}
    <p class="klein leise">Am besten im Sitzen, nach ein paar Minuten Ruhe. Was die Werte für dich heißen, sagt dein Arzt.${stand.meldung !== false ? ' Geht wie deine anderen Werte an Tobi.' : ''}</p>
  </section>`,
    medis: () => `
  ${medisHtml(stand, h)}`,
    schlaf: () => `
  <section class="karte" id="karte-schlaf">
    <h3>😴 Schlaf</h3>
    <p class="klein">Was deine Uhr für letzte Nacht anzeigt – in ihrer App oder in Apple Health unter „Schlaf“.</p>
    <form class="werteform" data-form="schlaf">
      <label class="feld"><span class="unsichtbar">Schlaf in Stunden</span><input id="w-schlaf" inputmode="decimal" autocomplete="off" placeholder="z. B. 7:30"><span class="einheit">Std</span></label>
      <button type="submit" class="knopf haupt">Eintragen</button>
    </form>
    ${schlafSchnitt ? `<p id="schlaf-schnitt">Schnitt der letzten ${schlafSchnitt.anzahl} Nächte: <strong>${R.dauerText(schlafSchnitt.wert)}</strong></p>` : ''}
    ${liste(schlaf, (w) => `${R.dauerText(w.wert)}${w.quelle === 'uhr' ? ' <small title="von der Uhr">⌚</small>' : ''}`)}
    <p class="klein leise">${stand.uhr ? 'Kommt von der Uhr (⌚). Was du selbst einträgst, bleibt stehen.' : 'Morgens eintragen, ein Wert je Nacht – ein zweiter ersetzt den ersten.'}</p>
  </section>`,
    schritte: () => `
  <section class="karte" id="karte-schritte">
    <h3>👟 Schritte</h3>
    <form class="werteform" data-form="schritte">
      <label class="feld"><span class="unsichtbar">Schritte heute</span><input id="w-schritte" inputmode="numeric" autocomplete="off" placeholder="z. B. 6.500"><span class="einheit">Schritte</span></label>
      <button type="submit" class="knopf haupt">Eintragen</button>
    </form>
    ${schritteSchnitt ? `<p id="schritte-schnitt">Schnitt der letzten ${schritteSchnitt.anzahl} Tage: <strong>${R.zahl(schritteSchnitt.wert)}</strong></p>` : ''}
    ${liste(schritte, (w) => `${R.zahl(w.wert)}${w.quelle === 'uhr' ? ' <small title="von der Uhr">⌚</small>' : ''}`)}
    <p class="klein leise">${stand.uhr ? 'Kommt von der Uhr (⌚), zweimal am Tag.' : 'Abends, was die Uhr für heute zählt. Ein Wert je Tag – ein späterer ersetzt den früheren.'}</p>
  </section>`,
    hba1c: () => `
  <section class="karte" id="karte-hba1c">
    <h3>🧪 Langzeitwert (HbA1c)</h3>
    <p class="klein">Steht im Befund vom Arzt, meist alle drei Monate.</p>
    <form class="werteform" data-form="hba1c">
      <label class="feld"><span class="unsichtbar">HbA1c in Prozent</span><input id="w-hba1c" inputmode="decimal" autocomplete="off" placeholder="z. B. 7,2"><span class="einheit">%</span></label>
      <label class="feld klein-feld"><span class="unsichtbar">Datum</span><input id="w-hba1c-tag" type="date" value="${h}" max="${h}"></label>
      <button type="submit" class="knopf haupt">Eintragen</button>
    </form>
    ${liste(hba1c, (w) => `${komma(w.wert)} %`)}
  </section>`,
  };
  const r = werteReiter();
  return `
  <h2 class="seitentitel">Werte</h2>
  <nav class="werte-reiter" role="tablist" aria-label="Werte">
    ${WERTE_REITER.map((x) => `<button type="button" role="tab" data-tun="werte-reiter" data-r="${x.id}" aria-selected="${x.id === r}">
      <span aria-hidden="true">${x.z}</span>${x.n}${x.id === 'medis' && R.medisFaellig(stand, h).length ? ' <b class="punkt" aria-label="– neues Rezept holen">●</b>' : ''}</button>`).join('')}
  </nav>
${karten[r]()}`;
}

// --- Medikamente und Ärzte (v20) -----------------------------------------------

/*
 * Tobi, 1.12.2026: „Blutdruck, welcher arzt, medikamente und benachrichtung,
 * wann die pillen wieder abgeholt werden müssen also fast leer sind. Bei jedem
 * Medikament Arzt“. Gerechnet wird in rechnen.js (mediStand): Vorrat und wie
 * viele am Tag ergeben, wie lange es reicht; eine Woche vorher steht es auf
 * „Heute“ und – wenn eingeschaltet – kommt morgens eine Mitteilung
 * (erinnerung.js, rezept…). Bleibt alles auf dem Handy; für die Mitteilung
 * geht nur ein Datum an den Server.
 */
let rezeptText = '';
let rezeptLaeuft = false;

const arztVon = (stand, id) => stand.aerzte.find((a) => a.id === id) || null;
const anrufen = (arzt, text) => (arzt?.tel ? `<a class="knopf leise" href="tel:${esc(R.telLink(arzt.tel))}">📞 ${esc(text || arzt.n)}</a>` : '');

function mediZeile(stand, m, h) {
  const st = R.mediStand(m, h);
  const arzt = arztVon(stand, m.arzt);
  const reicht = R.mediReichtText(st);
  return `<li class="medi${st.faellig ? ' knapp' : ''}" data-medi="${esc(m.id)}">
    <button type="button" class="medi-kopf" data-tun="medi" data-id="${esc(m.id)}" aria-label="${esc(m.n)} bearbeiten">
      <span class="medi-name"><strong>${esc(m.n)}</strong> <small>${esc([m.dosis, R.proTagText(m.proTag), m.zeiten?.length && m.proTag > 0 ? `um ${m.zeiten.join(', ')}` : ''].filter(Boolean).join(' · '))}</small></span>
      <span class="medi-stand">${st.faellig ? '<strong>Neues Rezept holen:</strong> ' : ''}noch ${R.stueckText(st.rest)} Stück${reicht ? ` · ${esc(reicht)}` : ''}</span>
      <span class="medi-arzt">${arzt ? `🩺 ${esc(arzt.n)}${arzt.fach ? ` · ${esc(arzt.fach)}` : ''}` : '🩺 kein Arzt eingetragen'}</span>
    </button>
    <div class="reihe">
      <button type="button" class="knopf leise" data-tun="medi-voll" data-id="${esc(m.id)}">＋ Neue Packung</button>
      ${st.faellig ? anrufen(arzt, `${arzt?.n} anrufen`) : ''}
    </div>
  </li>`;
}

function rezeptHtmlTeil() {
  const an = E.rezeptZustand().an;
  const hi = E.hindernis({ ios: geraet() === 'ios' });
  const kann = !hi.grund;
  return `<h4>🔔 Mitteilungen zu Medikamenten und Blutdruck</h4>
    <p class="klein">Zur Uhrzeit meldet sich Mahlzeit – und nach einer Stunde noch einmal, wenn noch nicht abgehakt ist. Und eine Woche, bevor ein Medikament leer ist, morgens an Werktagen. Auf „Heute“ steht alles auch ohne Mitteilung.</p>
    <div class="chips" role="group" aria-label="Mitteilungen zu Medikamenten und Blutdruck">
      <button type="button" class="chip" data-tun="rezept-aus" aria-pressed="${!an}">aus</button>
      <button type="button" class="chip" data-tun="rezept-an" aria-pressed="${an}" ${kann && !rezeptLaeuft ? '' : 'disabled'}>an</button>
    </div>
    ${kann ? '' : `<p class="klein" id="rezept-hindernis">${esc(hi.text)}</p>`}
    <p class="klein" id="rezept-status" role="status">${esc(rezeptText)}</p>
    <p class="klein leise">Dafür gehen nur Uhrzeiten und Zahlen an Tobis Server – um 19:00 drei Tabletten, ab wann ein Rezept fällig ist. Nicht, welche Medikamente du nimmst.</p>`;
}

function medisHtml(stand, h) {
  const rechnet = stand.medis.some((m) => m.proTag > 0) || !!stand.druckUhr;
  return `<section class="karte" id="karte-medis">
    <h3>💊 Medikamente</h3>
    ${stand.medis.length
    ? `<ul class="medis">${stand.medis.map((m) => mediZeile(stand, m, h)).join('')}</ul>`
    : '<p class="klein">Trag ein, was du nimmst und wie viele du noch hast. Die App rechnet aus, wie lange es reicht, und sagt Bescheid, bevor es leer ist.</p>'}
    <button type="button" class="knopf" data-tun="medi-neu" id="medi-neu">＋ Medikament</button>
    ${stand.aerzte.length ? `<h4>Ärzte</h4>
    <ul class="aerzte">${stand.aerzte.map((a) => `<li>
      <button type="button" class="arzt-kopf" data-tun="arzt" data-id="${esc(a.id)}" aria-label="${esc(a.n)} bearbeiten"><strong>${esc(a.n)}</strong>${a.fach ? ` <small>${esc(a.fach)}</small>` : ''}${a.tel ? ` <small>${esc(a.tel)}</small>` : ''}</button>
      ${a.tel ? `<a class="rund" href="tel:${esc(R.telLink(a.tel))}" aria-label="${esc(a.n)} anrufen">📞</a>` : ''}
    </li>`).join('')}</ul>` : ''}
    ${stand.medis.length ? '<button type="button" class="knopf leise" data-tun="arzt-neu" id="arzt-neu">＋ Arzt</button>' : ''}
    ${rechnet ? rezeptHtmlTeil() : ''}
    <p class="klein leise">Die App nimmt an, dass du sie nimmst wie verschrieben. Stimmt die Zahl nicht mehr: antippen und neu zählen. Medikamente und Ärzte bleiben auf deinem Handy.</p>
  </section>`;
}

/** Auf „Heute“: was heute dran ist, nach Uhrzeit, zum Abhaken (v28). */
function einnahmeHtml(stand, h) {
  const plan = R.einnahmePlan(stand, h);
  if (!plan.length) return '';
  const alles = plan.every((p) => p.fertig);
  const zeile = (e) => {
    const titel = e.art === 'druck' ? 'Blutdruck messen' : e.m.n;
    const unter = e.art === 'druck' ? (e.erledigt ? 'gemessen' : 'Tippen und eintragen') : [e.m.dosis, R.tablettenText(e.stueck)].filter(Boolean).join(' · ');
    const tun = e.art === 'druck' && !e.erledigt ? 'druck-messen' : 'genommen';
    return `<li class="${e.erledigt ? 'erledigt' : ''}"><span class="einnahme-text"><strong>${esc(titel)}</strong><small>${esc(unter)}${e.um && e.art === 'medi' ? ` · ✓ ${esc(e.um)}` : ''}</small></span>
      <button type="button" class="haken" data-tun="${tun}" data-key="${esc(e.key)}" aria-pressed="${e.erledigt}" aria-label="${esc(titel)}: ${e.erledigt ? 'erledigt – antippen zum Zurücknehmen' : 'abhaken'}">${e.erledigt ? '✓' : ''}</button></li>`;
  };
  return `<section class="karte" id="einnahme">
    <h3>💊 Heute ${alles ? '– alles erledigt ✓' : 'einnehmen'}</h3>
    ${plan.map((p) => {
    const offen = p.eintraege.filter((e) => e.art === 'medi' && !e.erledigt).length;
    return `<div class="einnahme-zeit" data-uhr="${esc(p.uhr)}">
      <div class="einnahme-kopf"><strong>${esc(p.uhr)}</strong>${offen > 1 ? `<button type="button" class="knopf leise klein-knopf" data-tun="alle-genommen" data-uhr="${esc(p.uhr)}">Alle bestätigen</button>` : ''}</div>
      <ul class="einnahme-liste">${p.eintraege.map(zeile).join('')}</ul>
    </div>`;
  }).join('')}
  </section>`;
}

/** Abhaken oder zurücknehmen – merkt die Uhrzeit, meldet den Stand für die Mitteilung nach (ohne Netz später). */
function genommen(keys, an) {
  const h = heute();
  const jetzt = new Date();
  const um = `${String(jetzt.getHours()).padStart(2, '0')}:${String(jetzt.getMinutes()).padStart(2, '0')}`;
  aendern((s) => {
    const tag = (s.genommen[h] ||= {});
    keys.forEach((k) => { if (an) tag[k] = um; else delete tag[k]; });
    if (!Object.keys(tag).length) delete s.genommen[h];
  });
  zeige();
  E.statusMelden(lesen(), { tag: h });
}

/** Auf „Heute“: was zur Neige geht – bis die neue Packung da ist (oder „Später“ für heute). */
function mediHinweis(stand, h) {
  if (stand.hinweise.mediSpaeter === h) return '';
  const faellig = R.medisFaellig(stand, h);
  if (!faellig.length) return '';
  return `<section class="karte hinweis" id="medi-hinweis">
    <h3>💊 Neues Rezept holen</h3>
    <ul class="medis">${faellig.map(({ m, st, arzt }) => `<li class="medi knapp" data-medi="${esc(m.id)}">
      <p><strong>${esc(m.n)}</strong> ${esc(R.mediReichtText(st))}${arzt ? ` – verschreibt ${esc(arzt.n)}` : ''}.</p>
      <div class="reihe">
        ${anrufen(arzt, 'Praxis anrufen')}
        <button type="button" class="knopf leise" data-tun="medi-voll" data-id="${esc(m.id)}">Neue Packung geholt</button>
      </div>
    </li>`).join('')}</ul>
    <div class="reihe">
      <button type="button" class="knopf leise" data-tun="zu-medis">Alle Medikamente</button>
      <button type="button" class="knopf leise" data-tun="hinweis-weg" data-hinweis="mediSpaeter">Später</button>
    </div>
  </section>`;
}

const zeitFeld = (z = '') => `<label class="zeit-feld"><span class="unsichtbar">Uhrzeit</span><input type="time" class="medi-uhr" value="${esc(z)}"></label>`;

function mediHtml(stand) {
  const m = ebene.id ? stand.medis.find((x) => x.id === ebene.id) : null;
  if (ebene.id && !m) return '';
  const wert = (v) => (v === undefined || v === null || v === '' ? '' : esc(R.stueckText(v)));
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>${m ? esc(m.n) : 'Medikament'}</h2>
    </div>
    <form class="ebene-inhalt formular" data-form="medi">
      <label>Wie heißt es?<input id="medi-name" autocomplete="off" maxlength="60" placeholder="steht auf der Packung" value="${esc(m?.n || '')}"></label>
      <label>Stärke (wenn du magst)<input id="medi-dosis" autocomplete="off" maxlength="40" placeholder="z. B. 500 mg" value="${esc(m?.dosis || '')}"></label>
      <label>Wie viele am Tag?<input id="medi-protag" inputmode="decimal" autocomplete="off" placeholder="z. B. 2 – eine halbe ist 0,5" value="${m ? wert(m.proTag) : ''}"></label>
      <p class="klein leise">Nur bei Bedarf? Dann 0 – dann rechnet die App nicht aus, wie lange es reicht.</p>
      <h3>Um wie viel Uhr?</h3>
      <div id="medi-zeiten" class="zeiten">${(m?.zeiten?.length ? m.zeiten : ['']).map((z) => zeitFeld(z)).join('')}</div>
      <button type="button" class="knopf leise" data-tun="medi-zeit-dazu" id="medi-zeit-dazu">＋ noch eine Uhrzeit</button>
      <p class="klein leise">Zur Uhrzeit steht es auf „Heute“ zum Abhaken – und kommt als Mitteilung, wenn sie an ist. Leer lassen: keine Erinnerung.</p>
      <label>Wie viele hast du noch?<span class="mit-einheit"><input id="medi-vorrat" inputmode="decimal" autocomplete="off" placeholder="z. B. 48" value="${m ? wert(R.mediRest(m, heute())) : ''}"><span class="einheit">Stück</span></span></label>
      <label>Wie viele sind in einer Packung? (wenn du magst)<span class="mit-einheit"><input id="medi-packung" inputmode="numeric" autocomplete="off" placeholder="z. B. 100" value="${wert(m?.packung)}"><span class="einheit">Stück</span></span></label>
      <h3>Welcher Arzt verschreibt es?</h3>
      ${stand.aerzte.length ? `<div class="chips" role="group" aria-label="Arzt" id="medi-aerzte">
        ${stand.aerzte.map((a) => `<button type="button" class="chip" data-tun="medi-arzt" data-id="${esc(a.id)}" aria-pressed="${ebene.arzt === a.id}">${esc(a.n)}</button>`).join('')}
        <button type="button" class="chip" data-tun="medi-arzt" data-id="" aria-pressed="${!ebene.arzt}">keiner</button>
      </div>` : ''}
      <label>${stand.aerzte.length ? 'Oder ein neuer Arzt' : 'Name'}<input id="medi-arzt-name" autocomplete="off" maxlength="60" placeholder="z. B. Dr. Müller"></label>
      <label>Telefon der Praxis (wenn du magst)<input id="medi-arzt-tel" type="tel" inputmode="tel" autocomplete="off" maxlength="30" placeholder="zum Anrufen für das Rezept"></label>
      <p class="fehler" id="medi-fehler" role="alert"></p>
      <button type="submit" class="knopf haupt gross-knopf">Speichern</button>
      ${m ? '<button type="button" class="knopf gefahr" data-tun="medi-weg" id="medi-weg">Löschen</button>' : ''}
    </form>`;
}

function mediSpeichern() {
  const fehler = (t, feld) => { $('#medi-fehler').textContent = t; $(feld)?.focus(); };
  const n = $('#medi-name').value.replace(/\s+/g, ' ').trim();
  if (!n) return fehler('Wie heißt das Medikament?', '#medi-name');
  const proTag = R.leseZahl($('#medi-protag').value);
  if (!Number.isFinite(proTag) || proTag > 20) return fehler('Wie viele am Tag? Eine Zahl, z. B. 2 – oder 0 für „bei Bedarf“.', '#medi-protag');
  const vorrat = R.leseZahl($('#medi-vorrat').value);
  if (!Number.isFinite(vorrat) || vorrat > 5000) return fehler('Wie viele hast du noch? Einmal nachzählen, z. B. 48.', '#medi-vorrat');
  const zeiten = R.zeitenOrdnen([...document.querySelectorAll('#medi-zeiten .medi-uhr')].map((i) => i.value));
  if (zeiten.length && !(proTag > 0)) return fehler('Bei Bedarf (0 am Tag) gibt es keine feste Uhrzeit – trag ein, wie viele am Tag, oder lass die Uhrzeit leer.', '#medi-protag');
  const packungText = $('#medi-packung').value.trim();
  const packung = packungText ? R.leseZahl(packungText) : null;
  if (packungText && (!Number.isFinite(packung) || packung < 1 || packung > 1000)) return fehler('Die Packung bitte als Zahl, z. B. 100 – oder leer lassen.', '#medi-packung');
  const arztName = $('#medi-arzt-name').value.replace(/\s+/g, ' ').trim();
  const telText = $('#medi-arzt-tel').value.trim();
  if (telText && !arztName) return fehler('Zu der Telefonnummer fehlt der Name des Arztes.', '#medi-arzt-name');
  if (telText && !R.telOrdnen(telText)) return fehler('Die Telefonnummer bitte nur mit Ziffern, z. B. 0123 456789.', '#medi-arzt-tel');
  const h = heute();
  const id = ebene.id || neueId('m');
  let arzt = ebene.arzt || '';
  aendern((s) => {
    if (arztName) {
      const schon = s.aerzte.find((a) => a.n.toLowerCase() === arztName.toLowerCase());
      if (schon) {
        arzt = schon.id;
        if (telText) schon.tel = R.telOrdnen(telText);
      } else {
        arzt = neueId('a');
        s.aerzte.push({ id: arzt, n: arztName.slice(0, 60), ...(telText ? { tel: R.telOrdnen(telText) } : {}) });
      }
    }
    const dosis = $('#medi-dosis').value.replace(/\s+/g, ' ').trim().slice(0, 40);
    const neu = { id, n: n.slice(0, 60), ...(dosis ? { dosis } : {}), arzt, proTag, vorrat, vorratTag: h, ...(packung ? { packung } : {}), ...(zeiten.length ? { zeiten } : {}) };
    const stelle = s.medis.findIndex((x) => x.id === id);
    if (stelle >= 0) s.medis[stelle] = neu; else s.medis.push(neu);
  });
  schliesseEbene();
  meldung('Gespeichert.');
  rezeptNachmelden();
  return null;
}

function mediWeg(id) {
  let alt = null;
  let stelle = -1;
  aendern((s) => {
    stelle = s.medis.findIndex((x) => x.id === id);
    if (stelle >= 0) [alt] = s.medis.splice(stelle, 1);
  });
  schliesseEbene();
  if (alt) meldung(`${alt.n} gelöscht.`, () => { aendern((s) => { s.medis.splice(stelle, 0, alt); }); zeige(); rezeptNachmelden(); });
  rezeptNachmelden();
}

/** „Neue Packung“: ein Tipp, wenn die App die Packungsgröße kennt – sonst fragt sie einmal. */
function mediVoll(id) {
  const m = lesen().medis.find((x) => x.id === id);
  if (!m) return;
  let anzahl = m.packung;
  if (!anzahl) {
    const antwort = prompt(`Wie viele Stück sind in der neuen Packung ${m.n}?`, '');
    if (antwort === null) return;
    anzahl = R.leseZahl(antwort);
    if (!Number.isFinite(anzahl) || anzahl < 1 || anzahl > 1000) { meldung('Bitte eine Zahl, z. B. 100.'); return; }
  }
  const h = heute();
  const neu = { ...R.mediNachfuellen(m, anzahl, h), packung: anzahl };
  aendern((s) => { s.medis = s.medis.map((x) => (x.id === id ? neu : x)); });
  zeige();
  const reicht = R.mediReichtText(R.mediStand(neu, h));
  meldung(`${R.stueckText(anzahl)} dazu${reicht ? ` – ${reicht}` : ''}.`, () => { aendern((s) => { s.medis = s.medis.map((x) => (x.id === id ? m : x)); }); zeige(); rezeptNachmelden(); });
  rezeptNachmelden();
}

function arztHtml(stand) {
  const a = ebene.id ? arztVon(stand, ebene.id) : null;
  if (ebene.id && !a) return '';
  const seine = a ? stand.medis.filter((m) => m.arzt === a.id) : [];
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>${a ? esc(a.n) : 'Arzt'}</h2>
    </div>
    <form class="ebene-inhalt formular" data-form="arzt">
      <label>Name<input id="arzt-name" autocomplete="off" maxlength="60" placeholder="z. B. Dr. Müller" value="${esc(a?.n || '')}"></label>
      <label>Was für ein Arzt? (wenn du magst)<input id="arzt-fach" autocomplete="off" maxlength="40" placeholder="z. B. Hausarzt, Diabetologe" value="${esc(a?.fach || '')}"></label>
      <label>Telefon der Praxis (wenn du magst)<input id="arzt-tel" type="tel" inputmode="tel" autocomplete="off" maxlength="30" value="${esc(a?.tel || '')}"></label>
      ${seine.length ? `<p class="klein" id="arzt-medis">Verschreibt: ${esc(seine.map((m) => m.n).join(', '))}</p>` : ''}
      <p class="fehler" id="arzt-fehler" role="alert"></p>
      <button type="submit" class="knopf haupt gross-knopf">Speichern</button>
      ${a ? '<button type="button" class="knopf gefahr" data-tun="arzt-weg" id="arzt-weg">Löschen</button>' : ''}
    </form>`;
}

function arztSpeichern() {
  const fehler = (t, feld) => { $('#arzt-fehler').textContent = t; $(feld)?.focus(); };
  const n = $('#arzt-name').value.replace(/\s+/g, ' ').trim();
  if (!n) return fehler('Wie heißt der Arzt?', '#arzt-name');
  const telText = $('#arzt-tel').value.trim();
  if (telText && !R.telOrdnen(telText)) return fehler('Die Telefonnummer bitte nur mit Ziffern, z. B. 0123 456789.', '#arzt-tel');
  const fach = $('#arzt-fach').value.replace(/\s+/g, ' ').trim().slice(0, 40);
  const id = ebene.id || neueId('a');
  aendern((s) => {
    const neu = { id, n: n.slice(0, 60), ...(fach ? { fach } : {}), ...(telText ? { tel: R.telOrdnen(telText) } : {}) };
    const stelle = s.aerzte.findIndex((x) => x.id === id);
    if (stelle >= 0) s.aerzte[stelle] = neu; else s.aerzte.push(neu);
  });
  schliesseEbene();
  meldung('Gespeichert.');
  return null;
}

function arztWeg(id) {
  let alt = null;
  let stelle = -1;
  let seine = [];
  aendern((s) => {
    stelle = s.aerzte.findIndex((x) => x.id === id);
    if (stelle < 0) return;
    [alt] = s.aerzte.splice(stelle, 1);
    seine = s.medis.filter((m) => m.arzt === id).map((m) => m.id);
    s.medis.forEach((m) => { if (m.arzt === id) m.arzt = ''; });
  });
  schliesseEbene();
  if (alt) {
    meldung(`${alt.n} gelöscht.`, () => {
      aendern((s) => { s.aerzte.splice(stelle, 0, alt); s.medis.forEach((m) => { if (seine.includes(m.id)) m.arzt = id; }); });
      zeige();
    });
  }
}

/** Der Server kennt nur einen Tag – nach jeder Änderung am Vorrat neu melden (ohne Netz später). */
function rezeptNachmelden() {
  E.statusMelden(lesen(), { tag: heute() });
}

async function rezeptAn() {
  if (rezeptLaeuft || E.rezeptZustand().an) return;
  rezeptLaeuft = true;
  rezeptText = 'Einen Moment …';
  zeige();
  try {
    await E.rezeptEinschalten(lesen(), { ios: geraet() === 'ios', tag: heute() });
    rezeptText = 'Eingeschaltet – zur Uhrzeit und eine Woche, bevor ein Medikament leer ist.';
    meldung('Mitteilung an 🔔');
  } catch (e) {
    rezeptText = e.message;
    meldung(e.message);
  }
  rezeptLaeuft = false;
  if (!ebene) zeige();
}

async function rezeptAus() {
  if (!E.rezeptZustand().an) return;
  rezeptText = 'Ausgeschaltet.';
  const fertig = E.rezeptAusschalten();
  zeige();
  await fertig;
}

function druckEintragen() {
  const d = R.leseDruck($('#w-druck').value, $('#w-druck-dia').value, $('#w-druck-puls').value);
  if (d.fehler) {
    meldung(d.fehler);
    $('#w-druck').focus();
    return;
  }
  const jetzt = new Date();
  const w = { id: neueId('w'), art: 'druck', tag: heute(), uhr: `${String(jetzt.getHours()).padStart(2, '0')}:${String(jetzt.getMinutes()).padStart(2, '0')}`, wert: d.sys, dia: d.dia, ...(d.puls ? { puls: d.puls } : {}) };
  aendern((s) => { s.werte.push(w); });
  zeige();
  meldung('Eingetragen.');
}

/** Ein schlichter Verlauf als Linie – ohne Bibliothek. */
function linie(werte) {
  const letzte = werte.slice(-30);
  const zahlen = letzte.map((w) => w.wert);
  let min = Math.min(...zahlen);
  let max = Math.max(...zahlen);
  if (max - min < 2) { min -= 1; max += 1; }
  const b = 300;
  const hoch = 80;
  const x = (i) => (letzte.length === 1 ? b / 2 : 8 + (i * (b - 16)) / (letzte.length - 1));
  const y = (v) => 8 + ((max - v) * (hoch - 16)) / (max - min);
  const punkte = letzte.map((w, i) => `${x(i).toFixed(1)},${y(w.wert).toFixed(1)}`).join(' ');
  return `<svg class="linie" viewBox="0 0 ${b} ${hoch}" role="img" aria-label="Gewichtsverlauf">
    <polyline points="${punkte}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${letzte.map((w, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(w.wert).toFixed(1)}" r="3.5" fill="currentColor"/>`).join('')}
  </svg>`;
}

// --- Mehr ------------------------------------------------------------------

function seiteMehr(stand) {
  const h = heute();
  const schnitt = R.schnitt(stand, h);
  const ziele = [null, 1800, 2000, 2200, 2500];
  const eigenesZiel = stand.ziel && !ziele.includes(stand.ziel);
  return `
  <h2 class="seitentitel">Mehr</h2>
  <section class="karte" id="karte-ziel">
    <h3>🎯 Tagesziel</h3>
    <p>Wie viele kcal am Tag? Musst du nicht festlegen – ohne Ziel zählt die App einfach mit.</p>
    <div class="chips" role="group" aria-label="Tagesziel">
      ${ziele.map((z) => `<button type="button" class="chip" data-tun="ziel" data-ziel="${z || ''}" aria-pressed="${stand.ziel === z}">${z ? R.zahl(z) : 'kein Ziel'}</button>`).join('')}
      <button type="button" class="chip" data-tun="ziel-eigen" aria-pressed="${!!eigenesZiel}">${eigenesZiel ? `${R.zahl(stand.ziel)} ✎` : 'eigene Zahl'}</button>
    </div>
    <p class="klein leise">Hat dein Arzt eine Zahl genannt, nimm die. Sonst sind 1.800 bis 2.200 kcal für die meisten Männer, die abnehmen wollen, ein guter Anfang.${schnitt ? ` Du isst im Schnitt ${R.zahl(schnitt.kcal)} kcal am Tag.` : ''}</p>
    <h4>🍬 Zucker am Tag</h4>
    <div class="chips" role="group" aria-label="Zucker-Tagesziel">
      ${[0, ...R.ZUCKER_ZIELE].map((z) => `<button type="button" class="chip" data-tun="zucker-ziel" data-ziel="${z}" aria-pressed="${R.zuckerZiel(stand) === z}">${z ? `${z} g` : 'kein Ziel'}</button>`).join('')}
    </div>
    <p class="klein leise" id="zucker-hinweis">Steht auf „Heute“ unter den Kalorien. WHO und DGE nennen höchstens 50 g zugesetzten Zucker am Tag, besser 25 g. Die App zählt allen Zucker – auch den aus Obst und Milch –, darum ist 50 g eher knapp gerechnet. Hat dein Arzt etwas anderes gesagt, nimm das.</p>
    <p class="klein" id="eiweiss-hinweis"><strong>Eiweiß:</strong> Die App zählt es mit (auf „Heute“ unter den Kalorien). Viel Eiweiß, wie es Pläne zum Muskelaufbau oft vorsehen, bitte vorher mit dem Arzt besprechen – bei Blutzuckerproblemen sollten die Nieren einmal angeschaut sein.</p>
  </section>
  <section class="karte" id="karte-eigene">
    <h3>⭐ Meine eigenen Sachen</h3>
    ${stand.eigene.length ? `<ul class="werteliste">${stand.eigene.map((e) => `<li><span>${esc(e.n)}${e.p ? ` <small>${esc(e.p)}</small>` : ''}</span><span class="wert">${R.zahl(e.kcal)} kcal</span>
      <button type="button" class="weg" data-tun="eigen-weg" data-id="${esc(e.id)}" aria-label="${esc(e.n)} vergessen">✕</button></li>`).join('')}</ul>`
    : '<p class="klein leise">Noch keine. Unter „Essen eintragen“ → „Selbst eintragen“ merkt sich die App, was du dort einträgst.</p>'}
  </section>
  ${K.kiAn() ? `<section class="karte" id="karte-ki">
    <h3>✨ KI und Strichcode</h3>
    ${K.kiCode()
    ? `<p id="ki-status">Freigeschaltet (Code ${esc(K.kiCode().slice(0, 5))}-•••••). Rezepte, Kochbuchseiten und Nährwerttabellen rechnet die KI aus – unter „Essen eintragen“ → „Rezept oder Foto“.</p>
      <button type="button" class="knopf leise" data-tun="ki-code-weg">Code entfernen</button>`
    : freischaltenHtml()}
    <p class="klein leise">Was dabei das Handy verlässt: beim Strichcode nur die Nummer – an Open Food Facts, eine freie Datenbank für Lebensmittel. Beim Rezept der Text bzw. die Fotos, bei „Im Internet nachsehen“ das Suchwort – an die KI Gemini von Google (und die Suche Tavily), über Tobis Zugang. Google darf solche Anfragen zum Verbessern nutzen; etwas über dich geht nicht mit. Sonst nichts.</p>
  </section>` : ''}
  <section class="karte" id="karte-uhr">
    <h3>⌚ Uhr: Schlaf und Schritte</h3>
    ${uhrStatusHtml(stand)}
  </section>
  <section class="karte" id="karte-erinnerung">
    <h3>🔔 Erinnerung am Abend</h3>
    ${erinnerungHtml()}
  </section>
  <section class="karte" id="karte-lebenszeichen">
    <h3>📶 Lebenszeichen an Tobi</h3>
    <p>Damit Tobi weiß, ob dir die App etwas bringt, meldet sie höchstens alle drei Stunden, wie viele Einträge, Hafer-Mahlzeiten und Sporteinheiten du hast. Dazu gehen deine <strong>Werte</strong> an Tobi – Gewicht, Blutzucker, Blutdruck, HbA1c, Schlaf und Schritte mit Datum, die letzten 60 Tage. ${stand.essenTeilen === true && stand.meldung !== false ? 'Und, weil du es erlaubt hast, <strong>was du isst</strong> – was, wie viel, die Kalorien, die letzten 60 Tage.' : 'Was du isst, geht nicht mit.'} Medikamente und Ärzte bleiben auf deinem Handy.</p>
    <div class="chips" role="group" aria-label="Lebenszeichen">
      <button type="button" class="chip" data-tun="meldung" data-an="1" aria-pressed="${stand.meldung !== false}">an</button>
      <button type="button" class="chip" data-tun="meldung" data-an="" aria-pressed="${stand.meldung === false}">aus</button>
    </div>
    ${stand.meldung !== false ? `<p class="klein">Was du isst, an Tobi:</p>
    <div class="chips" role="group" aria-label="Essen an Tobi">
      <button type="button" class="chip" data-tun="essen-teilen" data-an="1" aria-pressed="${stand.essenTeilen === true}">ja</button>
      <button type="button" class="chip" data-tun="essen-teilen" data-an="" aria-pressed="${stand.essenTeilen !== true}">nein</button>
    </div>` : ''}
  </section>
  <section class="karte" id="karte-fuehrung">
    <h3>🧭 Neu in der App</h3>
    <p>Eine kurze Führung durch das, was dazugekommen ist – mit der Frage zu deinem Ingwershot.</p>
    <div class="reihe"><button type="button" class="knopf" data-tun="fu-neu" id="fu-neu">Führung starten</button></div>
  </section>
  <section class="karte" id="karte-aufgaben">
    <h3>📝 Aufgaben aus der Ernährungsberatung</h3>
    <p>Sechs Aufgaben, eine je Woche – mit dem, was in deinen Einträgen dazu steht.</p>
    <div class="reihe"><button type="button" class="knopf" data-tun="aufgabe-zeigen" data-w="${AU.woche(heute())}" id="aufgaben-mehr">Ansehen</button>
    <button type="button" class="knopf" data-tun="aufgaben-termin" id="aufgaben-termin-mehr">📋 Für den nächsten Termin</button>
    ${stand.hinweise.aufgabenAus ? '<button type="button" class="knopf leise" data-tun="aufgaben-wieder" id="aufgaben-wieder">Wieder auf „Heute“ zeigen</button>' : ''}</div>
  </section>
  <section class="karte" id="karte-protokoll">
    <h3>📋 Ernährungsprotokoll</h3>
    <p>Für die Ernährungsberatung: alles, was du eingetragen hast, Tag für Tag – als PDF mit Überblick und Grafiken, als Text oder zum Drucken. Nichts doppelt aufschreiben.</p>
    <button type="button" class="knopf" data-tun="protokoll">Protokoll ansehen</button>
  </section>
  <section class="karte" id="karte-sicherung">
    <h3>💾 Sicherung</h3>
    <p>Alles liegt nur auf diesem Handy. Mit einer Sicherung kommst du auf einem neuen Handy wieder dran.</p>
    <div class="reihe">
      <button type="button" class="knopf" data-tun="sichern" id="sichern">Sicherung speichern</button>
      <label class="knopf leise">Sicherung einlesen<input type="file" id="einlesen" accept=".json,application/json" class="unsichtbar"></label>
    </div>
    <p class="klein leise" id="sicherung-stand">${stand.sicherung ? `Zuletzt gesichert: ${esc(R.datumLang(stand.sicherung))}.` : 'Noch nie gesichert.'}</p>
  </section>
  <section class="karte" id="karte-installieren">
    <h3>📲 Auf den Startbildschirm</h3>
    ${installierenHtml()}
  </section>
  <section class="karte" id="karte-ueber">
    <h3>ℹ️ Über die App</h3>
    <p>Mahlzeit fragt nichts: kein Konto, keine Werbung. Deine Einträge bleiben auf deinem Handy. Hinaus geht nur das Lebenszeichen an Tobi mit deinen Werten${stand.essenTeilen === true && stand.meldung !== false ? ' und deinem Essen' : ''} (abschaltbar, siehe oben)${E.zustand().an ? ', für die Erinnerung am Abend die Uhrzeit und wie viele Einträge heute da sind' : ''} ${stand.uhr ? 'Schlaf und Schritte von der Uhr (die liegen dann auch bei Tobi) ' : ''}und, wenn du einen Strichcode nachschlägst, ${K.kiAn() ? 'oder die KI fragst, genau das (siehe „KI und Strichcode“)' : 'die Nummer – an Open Food Facts, eine freie Datenbank für Lebensmittel'}.</p>
    <p>Die Kalorien sind Richtwerte für übliche Portionen – ein Döner vom Imbiss nebenan kann 100 kcal mehr oder weniger haben. Für den Überblick reicht das; genauer wird es mit der Packung in der Hand („Selbst eintragen“).</p>
    <p>Die App ersetzt keine ärztliche Beratung. Was die Hafertage angeht, steht die Quelle unter „Hafer“.</p>
    <p class="klein leise">Fassung ${FASSUNG}</p>
  </section>
  <section class="karte">
    <button type="button" class="knopf gefahr" data-tun="alles-loeschen">Alles löschen</button>
  </section>`;
}

// --- Ebene: Essen eintragen ------------------------------------------------

const wannJetzt = (tag) => (tag === heute() ? R.tageszeitZu(new Date().getHours()) : 'mittags');

function oeffneEssen() {
  const tag = zustand.tag || heute();
  oeffneEbene({ art: 'suche', tag, z: wannJetzt(tag), q: '', bereich: null, zuletzt: null });
}

function oeffneEbene(neu) {
  const warZu = !ebene;
  ebene = neu;
  if (warZu) history.pushState({ mahlzeitEbene: true }, '');
  document.body.classList.add('ebene-offen');
  zeigeEbene();
}

function schliesseEbene({ ausVerlauf = false } = {}) {
  if (!ebene) return;
  uhrAus();
  wachBleibenAus();
  ebene = null;
  const el = $('#ebene');
  el.hidden = true;
  el.innerHTML = '';
  document.body.classList.remove('ebene-offen');
  kameraAus();
  if (!ausVerlauf && history.state?.mahlzeitEbene) history.back();
  zeige();
  if (neuLaden) location.reload();
}

function zeigeEbene() {
  const el = $('#ebene');
  el.hidden = false;
  kameraAus();
  const stand = lesen();
  if (ebene.art === 'suche') {
    el.innerHTML = `
      <div class="ebene-kopf">
        <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
        <h2>${ebene.fuerListe ? 'Rezept zum Vorkochen' : 'Was hast du gegessen?'}</h2>
      </div>
      <div class="ebene-inhalt">
        ${ebene.zuletzt ? `<div class="eingetragen" id="eingetragen"><span>✓ ${esc(ebene.zuletzt)}</span><button type="button" class="knopf haupt" data-tun="ebene-zu">Fertig</button></div>` : ''}
        <label class="suchfeld"><span class="unsichtbar">Suchen</span>
          <input type="search" id="suche" value="${esc(ebene.q)}" placeholder="z. B. Brötchen, Döner, Cola" autocomplete="off" autocapitalize="off" enterkeyhint="search">
        </label>
        <div class="werkzeuge">
          <button type="button" class="knopf leise" data-tun="scan" id="scan-knopf">${SYMBOL.strich} Strichcode</button>
          ${K.kiAn() ? '<button type="button" class="knopf leise" data-tun="rezept" id="rezept-knopf">✨ Rezept oder Foto</button>' : '<button type="button" class="knopf leise" data-tun="eigen" id="eigen-knopf">✎ Selbst eintragen</button>'}
        </div>
        <div id="treffer">${trefferHtml(stand)}</div>
      </div>`;
    const feld = $('#suche');
    if (!ebene.zuletzt && !ebene.bereich) feld.focus({ preventScroll: true });
  } else if (ebene.art === 'scan') {
    el.innerHTML = scanHtml();
    if (S.kannLive() && !ebene.nichtGefunden) kameraAn();
  } else if (ebene.art === 'rezept') {
    el.innerHTML = rezeptHtml();
  } else if (ebene.art === 'protokoll') {
    el.innerHTML = protokollHtml(stand);
  } else if (ebene.art === 'wette') {
    el.innerHTML = wetteHtml();
  } else if (ebene.art === 'fuehrung') {
    el.innerHTML = fuehrungHtml(stand);
  } else if (ebene.art === 'wochenblick') {
    el.innerHTML = wochenblickHtml();
  } else if (ebene.art === 'luecke') {
    el.innerHTML = lueckeHtml();
  } else if (ebene.art === 'aufgabe') {
    el.innerHTML = aufgabeHtml(stand);
  } else if (ebene.art === 'termin') {
    el.innerHTML = terminHtml(stand);
  } else if (ebene.art === 'vorrat') {
    el.innerHTML = vorratEbeneHtml(stand);
    if (!el.innerHTML) { schliesseEbene(); return; }
  } else if (ebene.art === 'einkauf') {
    el.innerHTML = einkaufZeileHtml(stand);
    if (!el.innerHTML) { schliesseEbene(); return; }
  } else if (ebene.art === 'uhr') {
    el.innerHTML = uhrHtml(stand);
  } else if (ebene.art === 'training') {
    el.innerHTML = trainingHtml();
  } else if (ebene.art === 'ki-ergebnis') {
    el.innerHTML = ergebnisHtml();
  } else if (ebene.art === 'sache') {
    el.innerHTML = sacheHtml(stand);
  } else if (ebene.art === 'eigen') {
    el.innerHTML = eigenHtml();
    $('#eigen-name').focus({ preventScroll: true });
  } else if (ebene.art === 'bearbeiten') {
    el.innerHTML = bearbeitenHtml(stand);
  } else if (ebene.art === 'medi') {
    el.innerHTML = mediHtml(stand);
    if (!ebene.id) $('#medi-name')?.focus({ preventScroll: true });
  } else if (ebene.art === 'arzt') {
    el.innerHTML = arztHtml(stand);
    if (!ebene.id) $('#arzt-name')?.focus({ preventScroll: true });
  }
}

// --- Vorkochen (v30): die Rezepte aus Boxenstopp ---------------------------

const vkBild = (r, klasse) => (r.bild ? `<img class="vk-bild ${klasse}" src="${esc(VK.BILD_BASIS + r.bild)}" alt="" loading="lazy" decoding="async">` : '');
const vkWerte = (l) => `${R.zahl(l.kcal)} kcal · ${R.zahl(l.zu)} g Zucker · ${R.zahl(l.ei)} g Eiweiß · ${R.zahl(l.fe || 0)} g Fett · ${R.zahl(l.ba || 0)} g Ballaststoffe`;

function vkZeile(l, f) {
  const p = VK.passt(l, f);
  const zuViel = p.kcal === false || p.zu === false;
  return `<li><button type="button" class="sache vk-sache" data-tun="sache" data-id="${esc(l.id)}">
    ${vkBild(l.vk, 'klein')}
    <span class="sache-name">${esc(l.n)}<small>${vkWerte(l)}${zuViel ? ' · heute zu viel' : ''}</small></span></button></li>`;
}

function zielSatz(stand) {
  const zz = R.zuckerZiel(stand);
  if (!stand.ziel && !zz) return 'Sortiert nach wenig Zucker und viel Eiweiß.';
  return `Nach deinen Zielen sortiert (${[stand.ziel ? `${R.zahl(stand.ziel)} kcal` : '', zz ? `${R.zahl(zz)} g Zucker` : ''].filter(Boolean).join(', ')} am Tag): was heute noch passt, zuerst – dann wenig Zucker, viel Eiweiß.`;
}

function vorkochenListe(stand) {
  const f = VK.frei(stand, ebene.tag);
  const liste = VK.vorschlaege(stand, ebene.tag, { art: ebene.vkArt || null });
  return `<div class="bereich-kopf"><button type="button" class="knopf leise" data-tun="bereich" data-bereich="">‹ Alle Bereiche</button><h3>🍱 Vorkochen</h3></div>
    <p class="klein leise" id="vk-ziel">Rezepte aus Boxenstopp: ein Topf für 8 Boxen, Werte je Box. ${esc(zielSatz(stand))}</p>
    <div class="chips" role="group" aria-label="Fleisch">${[null, ...VK.ARTEN].map((a) => `<button type="button" class="chip" data-tun="vk-art" data-art="${a || ''}" aria-pressed="${(ebene.vkArt || null) === a}">${a || 'Alle'}</button>`).join('')}</div>
    <ul class="sachen" id="vk-liste">${liste.map((l) => vkZeile(l, f)).join('')}</ul>`;
}

function vorkochenKarte(stand, tag) {
  const f = VK.frei(stand, tag);
  const ideen = VK.ideen(stand, tag);
  if (!ideen.length) return '';
  return `<section class="karte" id="vk-karte">
    <h3>🍱 Ideen zum Vorkochen</h3>
    <p class="klein leise">Aus Boxenstopp, passend zu deinen Zielen – ein Topf gibt 8 Boxen.</p>
    <ul class="sachen">${ideen.map((l) => vkZeile(l, f).replace('data-tun="sache"', 'data-tun="vk-idee"')).join('')}</ul>
    <div class="reihe"><button type="button" class="knopf leise" data-tun="vk-alle" id="vk-alle">Alle ${VK.VK_SACHEN.length} Rezepte</button>
    <button type="button" class="knopf leise" data-tun="hinweis-weg" data-hinweis="vorkochenAus">Ausblenden</button></div>
  </section>`;
}

function vorkochenRezept(stand, l, m) {
  const r = l.vk;
  const f = VK.frei(stand, ebene.tag);
  const heuteSatz = ebene.tag === heute() ? VK.heuteText(l, f, m) : '';
  const halt = [r.kuehl ? `Kühlschrank ${r.kuehl}` : '', r.tk ? `Gefrierfach ${r.tk}` : ''].filter(Boolean).join(' · ');
  return `
    ${vkBild(r, 'gross')}
    ${r.text ? `<p id="vk-text">${esc(r.text)}</p>` : ''}
    ${heuteSatz ? `<p class="klein" id="vk-heute">${esc(heuteSatz)}</p>` : ''}
    <p class="klein leise" id="vk-meta">${esc([VK.dauer(r.min) ? `⏱ ${VK.dauer(r.min)} für 8 Boxen` : '', halt].filter(Boolean).join(' · '))}</p>
    ${einkaufKnopf(stand, r)}
    <details class="rechnung" id="vk-zutaten"><summary>🛒 Einkaufen (für 8 Boxen)</summary>
      <ul class="punkte">${r.zutaten.map((z) => `<li>${esc(z)}</li>`).join('')}</ul>
      ${r.gewuerze.length ? `<p class="klein"><strong>Gewürze:</strong> ${esc(r.gewuerze.join(', '))}</p>` : ''}
    </details>
    <details class="rechnung" id="vk-schritte"><summary>👩‍🍳 So geht’s</summary>
      ${r.schritte.map((a) => `<h4>${esc(a.t)}</h4><ol class="punkte">${a.s.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`).join('')}
      ${r.tipps.length ? `<h4>Tipps</h4><ul class="punkte">${r.tipps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    </details>
    <p class="klein leise">Zucker und Ballaststoffe aus den Zutaten geschätzt. Eintragen: eine Box – oder unten mehr oder weniger.</p>`;
}

function sacheZeile(l) {
  return `<li><button type="button" class="sache" data-tun="sache" data-id="${esc(l.id)}">
    <span class="sache-name">${esc(l.n)}${l.k === 'eigen' ? ' <span class="abzeichen">eigenes</span>' : ''}<small>${esc(l.p || '')}</small></span>
    <span class="sache-kcal">${R.zahl(l.kcal)}<small>kcal</small></span></button></li>`;
}

function trefferHtml(stand) {
  const alle = alleSachen(stand);
  const netz = ebene.q.trim().length >= 2 && K.sucheAn()
    ? `<button type="button" class="knopf breit" data-tun="netz-suche" id="netz-knopf">🔎 Im Internet nachsehen: „${esc(ebene.q.trim())}“</button>`
    : '';
  const selbst = `${netz}<button type="button" class="knopf leise breit" data-tun="eigen">✎ Nicht dabei? Selbst eintragen</button>`;
  if (ebene.q.trim()) {
    const treffer = R.suche(ebene.q, alle, R.haeufigkeit(stand));
    if (!treffer.length) {
      return `<p class="leise" id="nichts">Nichts gefunden für „${esc(ebene.q)}“. Versuch ein anderes Wort – oder trag es selbst ein.</p>${selbst}`;
    }
    return `<ul class="sachen" id="trefferliste">${treffer.map(sacheZeile).join('')}</ul>${selbst}`;
  }
  if (ebene.bereich === 'vorkochen') return vorkochenListe(stand) + selbst;
  if (ebene.bereich) {
    const b = BEREICHE.find((x) => x.id === ebene.bereich);
    const teil = ebene.bereich === 'eigen' ? alle.filter((l) => l.k === 'eigen') : LEBENSMITTEL.filter((l) => l.k === ebene.bereich);
    return `<div class="bereich-kopf"><button type="button" class="knopf leise" data-tun="bereich" data-bereich="">‹ Alle Bereiche</button><h3>${b ? `${b.z} ${esc(b.n)}` : '⭐ Eigene'}</h3></div>
      <ul class="sachen" id="trefferliste">${teil.map(sacheZeile).join('')}</ul>${selbst}`;
  }
  const oft = R.haeufigste(stand, (id) => sucheSache(stand, id), 8);
  const bereiche = [...BEREICHE.map((b) => ({ ...b })), ...(stand.eigene.length ? [{ id: 'eigen', n: 'Eigene', z: '⭐' }] : [])];
  return `
    ${oft.length ? `<h3>Oft bei dir</h3><ul class="sachen" id="oft">${oft.map(sacheZeile).join('')}</ul>` : ''}
    <h3>Bereiche</h3>
    <div class="bereiche">${bereiche.map((b) => `<button type="button" class="bereich" data-tun="bereich" data-bereich="${b.id}"><span aria-hidden="true">${b.z}</span>${esc(b.n)}</button>`).join('')}</div>
    ${oft.length < 4 ? `<h3>Beliebt</h3><ul class="sachen" id="beliebt">${BELIEBT.map((id) => NACH_ID.get(id)).filter(Boolean).map(sacheZeile).join('')}</ul>` : ''}
    ${selbst}`;
}

function mengenChips(m) {
  return `<div class="chips" role="group" aria-label="Wie viel">${R.MENGEN.map((x) => `<button type="button" class="chip" data-tun="menge" data-m="${x}" aria-pressed="${m === x}">${R.menge(x)}</button>`).join('')}</div>`;
}

function zeitChips(z) {
  return `<div class="chips" role="group" aria-label="Wann">${R.TAGESZEITEN.map((t) => `<button type="button" class="chip" data-tun="zeit" data-z="${t.id}" aria-pressed="${z === t.id}">${t.n}</button>`).join('')}</div>`;
}

function sacheHtml(stand) {
  const l = sucheSache(stand, ebene.id);
  if (!l) return '';
  const e = { kcal: l.kcal, kh: l.kh, ei: l.ei, zu: l.zu, fe: l.fe, ba: l.ba, m: ebene.m };
  const hat100 = Number.isFinite(l.kcal100) && l.kcal100 !== null;
  const g = R.leseZahl(ebene.gramm || '');
  const inGramm = hat100 && Number.isFinite(g) && g > 0 && g <= 5000;
  const werte = inGramm ? R.fuerGramm(l, g) : { kcal: R.kcalVon(e), kh: R.khVon(e), ei: R.eiVon(e), zu: R.zuVon(e), fe: R.feVon(e), ba: R.baVon(e) };
  const herkunft = { off: 'aus Open Food Facts', ki: 'von der KI ausgerechnet' }[l.quelle] || '';
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="zurueck-suche" aria-label="Zurück">‹</button>
      <h2>${esc(l.n)}</h2>
    </div>
    <div class="ebene-inhalt">
      <p class="leise">${esc(l.p || '')}${ebene.m !== 1 && !inGramm ? ` · ${R.menge(ebene.m)} ×` : ''}</p>
      <p class="gross"><span id="sache-kcal">${R.zahl(werte.kcal)}</span> <span class="einheit">kcal</span></p>
      ${l.kh || l.ei || l.zu || l.fe || l.ba ? `<p class="leise klein" id="sache-kh">${naehrText(werte)}</p>` : ''}
      ${hat100 ? `<p class="klein leise" id="sache-100">${R.zahl(l.kcal100)} kcal je 100 g${herkunft ? ` · ${herkunft}` : ''}</p>` : ''}
      ${l.t ? `<p class="tipp" id="tipp">💡 ${esc(l.t)}</p>` : ''}
      ${l.vk ? vorkochenRezept(stand, l, inGramm ? 1 : ebene.m) : ''}
      <h3>Wie viel?</h3>
      ${mengenChips(inGramm ? null : ebene.m)}
      ${hat100 ? `<label class="feld gramm-feld"><span>oder genau</span><input id="gramm" inputmode="decimal" autocomplete="off" placeholder="Gramm" value="${esc(ebene.gramm || '')}"><span class="einheit">g</span></label>` : ''}
      ${l.zutaten?.length ? `<details class="rechnung"><summary>So hat die KI gerechnet</summary><ul class="punkte">${l.zutaten.map((z) => `<li>${esc(z.menge)} ${esc(z.name)} – ${R.zahl(z.kcal)} kcal</li>`).join('')}</ul>${l.hinweis ? `<p class="klein leise">${esc(l.hinweis)}</p>` : ''}</details>` : ''}
      <h3>Wann?</h3>
      ${zeitChips(ebene.z)}
      <button type="button" class="knopf haupt gross-knopf" data-tun="eintragen" id="eintragen">Eintragen</button>
    </div>`;
}

function eigenHtml() {
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="zurueck-suche" aria-label="Zurück">‹</button>
      <h2>Selbst eintragen</h2>
    </div>
    <form class="ebene-inhalt formular" data-form="eigen">
      <label>Was?<input id="eigen-name" autocomplete="off" maxlength="60" placeholder="z. B. Kantine: Gulasch mit Reis" value="${esc(ebene.q || '')}"></label>
      <label>Kalorien<span class="mit-einheit"><input id="eigen-kcal" inputmode="numeric" autocomplete="off" placeholder="z. B. 650"><span class="einheit">kcal</span></span></label>
      <details class="umrechnen">
        <summary>Auf der Packung steht nur „pro 100 g“?</summary>
        <label>kcal pro 100 g<input id="eigen-100" inputmode="decimal" autocomplete="off"></label>
        <label>Wie viel Gramm hast du gegessen?<input id="eigen-g" inputmode="decimal" autocomplete="off"></label>
        <p class="klein leise" id="eigen-rechnung"></p>
      </details>
      <label>Kohlenhydrate (wenn bekannt)<span class="mit-einheit"><input id="eigen-kh" inputmode="decimal" autocomplete="off"><span class="einheit">g</span></span></label>
      <label>Eiweiß (wenn bekannt)<span class="mit-einheit"><input id="eigen-ei" inputmode="decimal" autocomplete="off"><span class="einheit">g</span></span></label>
      <label>davon Zucker (wenn bekannt)<span class="mit-einheit"><input id="eigen-zu" inputmode="decimal" autocomplete="off"><span class="einheit">g</span></span></label>
      <label>Fett (wenn bekannt)<span class="mit-einheit"><input id="eigen-fe" inputmode="decimal" autocomplete="off"><span class="einheit">g</span></span></label>
      <label>Ballaststoffe (wenn bekannt)<span class="mit-einheit"><input id="eigen-ba" inputmode="decimal" autocomplete="off"><span class="einheit">g</span></span></label>
      <label class="haken-zeile"><input type="checkbox" id="eigen-merken" checked> Für später merken</label>
      <h3>Wann?</h3>
      ${zeitChips(ebene.z)}
      <p class="fehler" id="eigen-fehler" role="alert"></p>
      <button type="submit" class="knopf haupt gross-knopf">Eintragen</button>
    </form>`;
}

function bearbeitenHtml(stand) {
  const e = (stand.tage[ebene.tag] || []).find((x) => x.id === ebene.id);
  if (!e) return '';
  const probe = { ...e, m: ebene.m };
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>${esc(e.n)}</h2>
    </div>
    <div class="ebene-inhalt">
      <p class="leise">${esc(e.p || '')} · ${esc(R.tagName(ebene.tag, heute()))}</p>
      <p class="gross"><span id="sache-kcal">${R.zahl(R.kcalVon(probe))}</span> <span class="einheit">kcal</span></p>
      <h3>Wie viel?</h3>
      ${mengenChips(ebene.m)}
      <h3>Wann?</h3>
      ${zeitChips(ebene.z)}
      <div class="reihe">
        <button type="button" class="knopf haupt" data-tun="speichern" id="speichern">Speichern</button>
        <button type="button" class="knopf gefahr" data-tun="loeschen" id="loeschen">Löschen</button>
      </div>
    </div>`;
}

// --- Sport (v4) ------------------------------------------------------------

/*
 * Tobi: „Lass noch nen Sportmodus einbauen. Uwe brauch auch bewerglichkeit
 * und so …" – „er meint er ist sehr steif". Beweglichkeit jeden Tag, Kraft
 * und Ausdauer zwei- oder dreimal die Woche mit dem, was er zu Hause hat.
 * Übungen, Auswahl und Gewichte in sport.js; hier nur Anzeige und Uhr.
 */

const profilVon = (sport) => ({ geraete: sport.geraete, beschwerden: sport.beschwerden });

function sportKarte(stand, h) {
  const sp = stand.sport;
  if (!sp.eingerichtet) {
    if (stand.hinweise.sportNeu) return '';
    return `<section class="karte hinweis" id="sport-neu">
      <p>🤸 <strong>Neu: Sport.</strong> Jeden Tag zehn Minuten Beweglichkeit und zwei-, dreimal die Woche Training mit dem, was du zu Hause hast.</p>
      <div class="reihe"><button type="button" class="knopf" data-tun="seite" data-seite="sport">Ansehen</button>
      <button type="button" class="knopf leise" data-tun="hinweis-weg" data-hinweis="sportNeu">Später</button></div>
    </section>`;
  }
  const d = SP.heuteDran(sp, h);
  if (!d.beweglich && !d.kraft) return '';
  const min = SP.minuten(SP.einheit('beweglich', profilVon(sp)));
  return `<section class="karte sport-klein" id="sport-heute-karte">
    <p>🤸 ${d.beweglich ? `<strong>Beweglichkeit:</strong> ${min} Minuten – heute noch nicht.` : '<strong>Beweglichkeit</strong> ✓'}${d.kraft ? (d.vorschlag === 'studio' ? ' Diese Woche ist noch Studio dran.' : ' Kraft und Ausdauer ist auch dran.') : ''}</p>
    <div class="reihe">
      ${d.beweglich ? '<button type="button" class="knopf haupt" data-tun="training" data-typ="beweglich">Los geht’s</button>' : ''}
      ${d.kraft ? `<button type="button" class="knopf" data-tun="training" data-typ="${d.vorschlag}">${d.vorschlag === 'studio' ? 'Studio' : 'Kraft &amp; Ausdauer'}</button>` : ''}
    </div>
  </section>`;
}

function seiteSport(stand) {
  const sp = stand.sport;
  const h = heute();
  if (!sp.eingerichtet || zustand.sportEinrichten) return `<h2 class="seitentitel">Sport 🤸</h2>${sportEinrichtenHtml(sp)}`;
  const d = SP.heuteDran(sp, h);
  const beweglich = SP.einheit('beweglich', profilVon(sp));
  const kraft = SP.einheit('kraft', profilVon(sp));
  const studio = sp.geraete.includes('studio') ? SP.einheit('studio', profilVon(sp)) : [];
  const studioWoche = sp.log.some((l) => l.art === 'studio' && l.tag >= SP.wochenanfang(h));
  const hafertag = R.istHafertag(stand, h);
  const radHeute = sp.log.filter((l) => l.art === 'rad' && l.tag === h).reduce((s, l) => s + (l.min || 0), 0);
  const gewicht = R.werteVon(stand, 'gewicht').at(-1)?.wert;
  const woche = Array.from({ length: 7 }, (_, i) => R.plusTage(h, i - 6));
  const zeichen = (tag) => {
    const an = sp.log.filter((l) => l.tag === tag);
    return [an.some((l) => l.art === 'beweglich') ? '🤸' : '', an.some((l) => l.art === 'kraft') ? '💪' : '', an.some((l) => l.art === 'studio') ? '🏢' : '', an.some((l) => l.art === 'rad') ? '🚲' : ''].join('');
  };
  return `
  <h2 class="seitentitel">Sport 🤸</h2>
  <section class="karte" id="sport-heute">
    <h3>Heute</h3>
    <div class="einheit-zeile">
      <div><strong>Beweglichkeit</strong><small>${SP.minuten(beweglich)} Minuten · ${beweglich.length} Übungen · jeden Tag</small></div>
      ${d.beweglichHeute ? '<span class="erledigt">✓ gemacht</span>' : '<button type="button" class="knopf haupt" data-tun="training" data-typ="beweglich" id="los-beweglich">Los</button>'}
    </div>
    <div class="einheit-zeile">
      <div><strong>Kraft &amp; Ausdauer</strong><small>${SP.minuten(kraft)} Minuten · ${kraft.length} Übungen · diese Woche ${d.kraftWoche} von ${sp.kraftProWoche}</small></div>
      ${d.kraftHeute ? '<span class="erledigt">✓ gemacht</span>'
    : `<button type="button" class="knopf${d.kraft && !hafertag ? ' haupt' : ''}" data-tun="training" data-typ="kraft" id="los-kraft">${d.kraft ? 'Los' : 'Trotzdem'}</button>`}
    </div>
    ${studio.length ? `<div class="einheit-zeile">
      <div><strong>Studio (Maschinen)</strong><small>${SP.minuten(studio)} Minuten · ${studio.length} Übungen · 1× die Woche${studioWoche ? ' · ✓ diese Woche' : ''}</small></div>
      ${d.kraftHeute ? '' : `<button type="button" class="knopf${d.kraft && d.vorschlag === 'studio' && !hafertag ? ' haupt' : ''}" data-tun="training" data-typ="studio" id="los-studio">Los</button>`}
    </div>` : ''}
    <p class="klein leise" id="sport-hinweis">${hafertag ? '🌾 Heute ist Hafertag – lieber nur Beweglichkeit oder locker Rad fahren.'
    : d.kraft ? (d.vorschlag === 'studio' ? 'Heute wäre ein guter Tag fürs Studio – diese Woche warst du noch nicht.' : 'Heute ist Kraft dran.') : d.kraftHeute || d.kraftWoche < sp.kraftProWoche ? 'Kraft wieder übermorgen – die Muskeln brauchen einen Tag Pause.' : 'Kraft für diese Woche geschafft.'}</p>
    ${d.serie >= 2 ? `<p id="sport-serie">🔥 ${d.serie} Tage am Stück beweglich</p>` : ''}
  </section>
  ${sp.geraete.includes('rad') ? `<section class="karte" id="sport-rad">
    <h3>🚲 Heimtrainer</h3>
    <form class="werteform" data-form="rad">
      <label class="feld"><span class="unsichtbar">Minuten</span><input id="rad-min" inputmode="numeric" autocomplete="off" placeholder="z. B. 30"><span class="einheit">Min</span></label>
      <button type="submit" class="knopf haupt">Eintragen</button>
    </form>
    <div class="chips" role="group" aria-label="Wie anstrengend">${[['locker', 'locker'], ['mittel', 'mittel'], ['zuegig', 'zügig']].map(([id, n]) => `<button type="button" class="chip" data-tun="rad-stufe" data-stufe="${id}" aria-pressed="${(zustand.radStufe || 'mittel') === id}">${n}</button>`).join('')}</div>
    ${radHeute ? `<p id="rad-heute">Heute: ${radHeute} Minuten${gewicht ? ` · etwa ${R.zahl(SP.radKcal(radHeute, 'mittel', gewicht))} kcal verbraucht` : ''}</p>` : ''}
  </section>` : ''}
  <section class="karte" id="sport-woche">
    <h3>Die letzten 7 Tage</h3>
    <div class="sport-woche">${woche.map((t) => `<div class="${t === h ? 'heute' : ''}"><span>${zeichen(t) || '·'}</span><small>${esc(R.wochentag(t).slice(0, 2))}</small></div>`).join('')}</div>
    <p class="klein leise">🤸 Beweglichkeit · 💪 Kraft &amp; Ausdauer · 🏢 Studio · 🚲 Heimtrainer</p>
  </section>
  <section class="karte achtung" id="sport-zucker">
    <p><strong>Sport senkt den Blutzucker.</strong> Nimmst du Insulin oder Tabletten, die Unterzucker machen können: Traubenzucker in Reichweite. Wird dir zittrig oder schwummrig: aufhören, Traubenzucker essen.</p>
    <p class="klein">Tut etwas weh (stechend, nicht nur ziehen): die Übung auslassen. Dehnen soll ziehen, nicht schmerzen.</p>
  </section>
  <section class="karte" id="sport-geraete">
    <h3>Deine Sachen</h3>
    <p>${sp.geraete.length ? sp.geraete.map((g) => esc(SP.GERAETE.find((x) => x.id === g)?.n || g)).join(', ') : 'Keine Geräte – alles mit dem eigenen Körper.'}</p>
    ${sp.hanteln.length ? `<p class="klein">Hanteln: ${sp.hanteln.map((kg) => `${String(kg).replace('.', ',')} kg`).join(', ')}</p>` : ''}
    ${sp.beschwerden.length ? `<p class="klein">Schont: ${sp.beschwerden.map((b) => esc(SP.BESCHWERDEN.find((x) => x.id === b)?.n || b)).join(', ')}</p>` : ''}
    <button type="button" class="knopf leise" data-tun="sport-aendern">Ändern</button>
  </section>`;
}

function sportEinrichtenHtml(sp) {
  const chip = (tun, wert, an, text) => `<button type="button" class="chip" data-tun="${tun}" data-wert="${wert}" aria-pressed="${an}">${text}</button>`;
  return `<section class="karte" id="sport-einrichten">
    <p>Jeden Tag zehn Minuten Beweglichkeit – gerade wer steif ist, gewinnt mehr durch „jeden Tag ein bisschen“ als durch eine lange Einheit. Dazu zwei-, dreimal die Woche Kraft und Ausdauer mit dem, was du hast.</p>
    <h3>Was hast du zu Hause?</h3>
    <div class="chips" role="group" aria-label="Geräte">${SP.GERAETE.map((g) => chip('sport-geraet', g.id, sp.geraete.includes(g.id), `${g.z} ${g.n}`)).join('')}</div>
    ${sp.geraete.includes('hanteln') ? `<h4>Welche Hanteln? (Gewicht je Hantel)</h4>
      <div class="chips" role="group" aria-label="Hanteln" id="sport-hanteln">${SP.HANTEL_KG.map((kg) => chip('sport-kg', kg, sp.hanteln.includes(kg), `${kg} kg`)).join('')}</div>
      <p class="klein leise">Alle antippen, die du hast. Verstellbare Hanteln: die Gewichte, die du einstellen kannst.</p>` : ''}
    <h3>Zwickt etwas?</h3>
    <div class="chips" role="group" aria-label="Beschwerden">${SP.BESCHWERDEN.map((b) => chip('sport-beschwerde', b.id, sp.beschwerden.includes(b.id), b.n)).join('')}</div>
    <p class="klein leise">Was dafür nicht gut ist, lässt die App weg oder nimmt etwas Sanfteres.</p>
    <h3>Wie oft Kraft und Ausdauer?</h3>
    <div class="chips" role="group" aria-label="Wie oft">${[2, 3].map((n) => chip('sport-oft', n, sp.kraftProWoche === n, `${n}× die Woche`)).join('')}</div>
    <p class="fehler" id="sport-fehler" role="alert"></p>
    <button type="button" class="knopf haupt gross-knopf" data-tun="sport-fertig" id="sport-fertig">Fertig</button>
  </section>`;
}

// --- Die Einheit ------------------------------------------------------------

let uhr = null;
let wachBleiben = null;

function uhrAus() {
  if (uhr) { clearInterval(uhr.id); uhr = null; }
}

function wachBleibenAus() {
  if (wachBleiben) { wachBleiben.release?.().catch(() => {}); wachBleiben = null; }
}

/** Abschnitte der Uhr: je Seite zweimal, Runden mit Pausen dazwischen. */
function phasen(u) {
  if (u.d.runden) {
    const p = [];
    for (let r = 1; r <= u.d.runden; r++) {
      p.push({ sek: u.d.sek, text: `Runde ${r} von ${u.d.runden} – los!` });
      if (r < u.d.runden) p.push({ sek: u.d.pause, text: 'Pause' });
    }
    return p;
  }
  if (u.je) return [{ sek: u.d.sek, text: 'Erste Seite' }, { sek: u.d.sek, text: 'Andere Seite' }];
  return [{ sek: u.d.sek, text: '' }];
}

const mmss = (sek) => `${Math.floor(sek / 60)}:${String(Math.max(0, Math.ceil(sek) % 60)).padStart(2, '0')}`;

function piep() {
  navigator.vibrate?.(150);
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    piep.ctx ||= new Ctx();
    const o = piep.ctx.createOscillator();
    const g = piep.ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.25, piep.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, piep.ctx.currentTime + 0.25);
    o.connect(g).connect(piep.ctx.destination);
    o.start();
    o.stop(piep.ctx.currentTime + 0.26);
  } catch { /* ohne Ton */ }
}

function uhrStarten() {
  const u = SP.NACH_ID.get(ebene.liste[ebene.i]);
  const ph = phasen(u);
  if (uhr) { // Pause / weiter
    uhr.laeuft = !uhr.laeuft;
    uhr.basis = performance.now() - uhr.vergangen * 1000;
    zeichneUhr();
    return;
  }
  uhr = { ph, idx: 0, laeuft: true, basis: performance.now(), vergangen: 0, fertig: false };
  uhr.id = setInterval(ticken, 200);
  zeichneUhr();
}

function ticken() {
  if (!uhr || !uhr.laeuft || uhr.fertig) return;
  uhr.vergangen = (performance.now() - uhr.basis) / 1000;
  let rest = uhr.vergangen;
  let idx = 0;
  while (idx < uhr.ph.length && rest >= uhr.ph[idx].sek) { rest -= uhr.ph[idx].sek; idx++; }
  if (idx !== uhr.idx) { uhr.idx = idx; piep(); }
  if (idx >= uhr.ph.length) { uhr.fertig = true; clearInterval(uhr.id); }
  uhr.rest = idx < uhr.ph.length ? uhr.ph[idx].sek - rest : 0;
  zeichneUhr();
}

function zeichneUhr() {
  const anzeige = $('#uhr');
  if (!anzeige || !uhr) return;
  const p = uhr.ph[Math.min(uhr.idx, uhr.ph.length - 1)];
  anzeige.textContent = uhr.fertig ? '✓' : mmss(uhr.rest ?? p.sek);
  $('#uhr-text').textContent = uhr.fertig ? 'Geschafft – weiter zur nächsten.' : (p.text || '');
  $('#uhr-knopf').textContent = uhr.fertig ? 'Noch einmal' : uhr.laeuft ? 'Pause' : 'Weiter';
}

async function trainingStarten(typ) {
  const sp = lesen().sport;
  const liste = SP.einheit(typ, profilVon(sp)).map((u) => u.id);
  if (!liste.length) return;
  const kg = {};
  liste.forEach((id) => { const g = SP.gewichtFuer(SP.NACH_ID.get(id), sp.hanteln, sp.gewichte); if (g) kg[id] = g; });
  const maschine = {};
  liste.forEach((id) => { if (SP.NACH_ID.get(id).m && sp.gewichte[id]) maschine[id] = sp.gewichte[id]; });
  oeffneEbene({ art: 'training', typ, liste, i: 0, kg, urteil: {}, maschine, fertig: false, gemacht: 0 });
  try { wachBleiben = await navigator.wakeLock?.request('screen'); } catch { wachBleiben = null; }
}

function trainingHtml() {
  const titel = { kraft: 'Kraft & Ausdauer', studio: 'Studio', beweglich: 'Beweglichkeit' }[ebene.typ];
  const kopf = `<div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Beenden">✕</button>
      <h2>${titel}</h2>
    </div>`;
  if (ebene.fertig) {
    return `${kopf}<div class="ebene-inhalt training-ende" id="training-ende">
      <p class="gross">💪</p>
      <h2>Geschafft!</h2>
      <p>${ebene.gemacht} von ${ebene.liste.length} Übungen, etwa ${ebene.min} Minuten.</p>
      ${Object.keys(ebene.urteil).length ? '<p class="klein leise">Die Gewichte fürs nächste Mal sind angepasst.</p>' : ''}
      <button type="button" class="knopf haupt gross-knopf" data-tun="ebene-zu">Fertig</button>
    </div>`;
  }
  const u = SP.NACH_ID.get(ebene.liste[ebene.i]);
  const kg = ebene.kg[u.id];
  const zeit = !!u.d.sek;
  return `${kopf}
    <div class="ebene-inhalt training">
      <div class="fortschritt" role="progressbar" aria-valuemin="0" aria-valuemax="${ebene.liste.length}" aria-valuenow="${ebene.i}"><span style="width:${Math.round((ebene.i / ebene.liste.length) * 100)}%"></span></div>
      <p class="klein leise" id="training-stand">Übung ${ebene.i + 1} von ${ebene.liste.length}</p>
      ${figur(u.id, { ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches })}
      <h2 class="uebung-name" id="uebung-name">${esc(u.n)}</h2>
      <p class="dosis" id="uebung-dosis">${esc(SP.dosis(u))}${kg ? ` · <strong>${String(kg).replace('.', ',')} kg</strong> ${u.eine ? '(eine Hantel)' : 'je Hand'}` : ''}</p>
      <p id="uebung-text">${esc(u.t)}</p>
      ${zeit ? `<div class="uhr-block">
          <p class="uhr" id="uhr" aria-live="off">${mmss(phasen(u)[0].sek)}</p>
          <p class="klein" id="uhr-text">${esc(phasen(u)[0].text || '')}</p>
          <button type="button" class="knopf" data-tun="uhr" id="uhr-knopf">Start</button>
        </div>` : ''}
      ${u.m ? `<label class="feld gramm-feld"><span>Gewicht an der Maschine</span><input id="maschine-kg" inputmode="decimal" autocomplete="off" placeholder="kg" value="${ebene.maschine[u.id] ?? ''}"><span class="einheit">kg</span></label>
        <p class="klein leise">${ebene.maschine[u.id] ? 'Wie letztes Mal – fällt es leicht (noch 2 Wiederholungen übrig nach 12), beim nächsten Mal eine Stufe mehr.' : 'Ein Gewicht, mit dem 10 saubere Wiederholungen gehen; trag es ein, dann steht es beim nächsten Mal hier.'}</p>` : ''}
      ${kg ? `<h3>Wie war das Gewicht?</h3>
        <div class="chips" role="group" aria-label="Gewicht">${[['leicht', 'zu leicht'], ['passt', 'passt'], ['schwer', 'zu schwer']].map(([id, n]) => `<button type="button" class="chip" data-tun="urteil" data-urteil="${id}" aria-pressed="${ebene.urteil[u.id] === id}">${n}</button>`).join('')}</div>` : ''}
      <div class="reihe training-knoepfe">
        <button type="button" class="knopf haupt" data-tun="training-weiter" id="training-weiter">${ebene.i + 1 < ebene.liste.length ? 'Geschafft – weiter' : 'Geschafft – fertig'}</button>
        <button type="button" class="knopf leise" data-tun="training-weiter" data-auslassen="1" id="training-auslassen">Auslassen</button>
      </div>
    </div>`;
}

function trainingWeiter(ausgelassen) {
  uhrAus();
  const feld = $('#maschine-kg');
  if (feld) {
    const w = R.leseZahl(feld.value);
    if (Number.isFinite(w) && w > 0 && w <= 400) ebene.maschine[ebene.liste[ebene.i]] = w;
  }
  if (!ausgelassen) ebene.gemacht++;
  if (ebene.i + 1 < ebene.liste.length) {
    ebene.i++;
    zeigeEbene();
    $('#ebene').scrollTo(0, 0);
    return;
  }
  // Ende: festhalten, Gewichte fürs nächste Mal
  const h = heute();
  const min = SP.minuten(ebene.liste.map((id) => SP.NACH_ID.get(id)));
  const { typ, urteil, kg, gemacht, maschine } = ebene;
  aendern((s) => {
    s.sport.log.push({ tag: h, art: typ, min, n: gemacht });
    Object.entries(maschine).forEach(([id, w]) => { s.sport.gewichte[id] = w; });
    Object.entries(urteil).forEach(([id, wert]) => {
      if (kg[id]) s.sport.gewichte[id] = SP.naechstesGewicht(kg[id], s.sport.hanteln, wert);
    });
  });
  ebene = { ...ebene, fertig: true, min };
  wachBleibenAus();
  zeigeEbene();
}

// --- Strichcode, Rezept und Foto (v3) --------------------------------------

/*
 * Tobi: „ihm fehlen viele rezepte und zutaten. Lass doch per Api ne ki
 * einbauen …" und „und barcode scanner". Drei Wege zu einer eigenen Sache,
 * alle mit kcal je 100 g, damit man auch in Gramm eintragen kann:
 *
 *   Strichcode   live (Android) oder Nummer eintippen → Open Food Facts;
 *                auf dem iPhone ein Foto, die KI liest die Nummer ab.
 *   Rezept       Text oder Foto der Kochbuchseite → die KI rechnet.
 *   Packung      Foto der Nährwerttabelle → die KI liest ab.
 */

let kamera = null;
function kameraAus() {
  if (kamera) { kamera(); kamera = null; }
}

async function kameraAn() {
  const video = $('#scan-video');
  if (!video) return;
  const meine = ebene;
  try {
    const stopp = await S.liveLesen(video, { gefunden: (code) => { kamera = null; strichcodeGefunden(code); } });
    if (ebene !== meine || ebene?.art !== 'scan') { stopp(); return; }
    kamera = stopp;
  } catch (e) {
    scanStatus(e?.name === 'NotAllowedError'
      ? 'Die Kamera ist nicht erlaubt. Tipp die Nummer unten ein – oder erlaube die Kamera in den Einstellungen des Browsers.'
      : 'Die Kamera startet nicht. Tipp die Nummer unten ein.');
  }
}

const scanStatus = (text) => { const el = $('#scan-status'); if (el) el.textContent = text; };

/*
 * Noch nicht freigeschaltet (v12). Tobi, 21.11.2026: „Statt ihn nach einem
 * freischalt Code zu fragen soll in solchen Situationen dort stehen dass er
 * tobi bitten soll den freischalt Code zu schicken. Er selbst soll generell so
 * wenig wie möglich machen.“ Darum: ein Knopf, der die Bitte an Tobi
 * vorbereitet, und einer, der den Code aus Tobis kopierter Nachricht holt –
 * Link oder Code, egal. Eintippen nur noch versteckt (für Tobi am Handy).
 */
function freischaltenHtml() {
  return `<div class="karte hinweis ki-freischalten">
    <p><strong>Die KI ist bei dir noch nicht freigeschaltet.</strong> Bitte Tobi, dir den Freischalt-Code zu schicken.</p>
    <button type="button" class="knopf haupt" data-tun="tobi-fragen" id="tobi-fragen">📨 Tobi um den Code bitten</button>
    <p class="klein">Ist seine Nachricht da: sie gedrückt halten → <strong>„Kopieren“</strong>, dann hier tippen:</p>
    <button type="button" class="knopf" data-tun="code-einfuegen" id="code-einfuegen">📋 Code von Tobi einfügen</button>
    <details class="code-von-hand"><summary>Code eintippen</summary>
      <form class="werteform" data-form="ki-code">
        <label class="feld"><span class="unsichtbar">Freischalt-Code</span><input class="ki-code-feld" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-FGHJK"></label>
        <button type="submit" class="knopf haupt">Freischalten</button>
      </form>
    </details>
    <p class="fehler" role="alert"></p>
  </div>`;
}

function scanHtml() {
  const live = S.kannLive();
  const code = K.kiAn() && K.kiCode();
  const ng = ebene.nichtGefunden;
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="${ebene.fuer === 'vorrat' ? 'ebene-zu' : 'zurueck-suche'}" aria-label="Zurück">‹</button>
      <h2>${ebene.fuer === 'vorrat' ? 'Strichcode – Vorrat' : 'Strichcode'}</h2>
    </div>
    <div class="ebene-inhalt">
      ${ng ? `<div class="karte hinweis" id="nicht-gefunden">
          <p><strong>${esc(ng.code)}</strong>${ng.name ? ` (${esc(ng.name)})` : ''}: ${ng.name ? 'Open Food Facts kennt das Produkt, aber ohne Kalorien.' : 'Diese Nummer kennt Open Food Facts nicht.'}</p>
          <div class="reihe">
            ${code ? '<button type="button" class="knopf haupt" data-tun="packung-foto">🧾 Nährwerttabelle fotografieren</button>' : ''}
            <button type="button" class="knopf leise" data-tun="eigen">✎ Selbst eintragen</button>
            <button type="button" class="knopf leise" data-tun="scan-neu">Anderen Strichcode</button>
          </div>
        </div>`
    : live ? `<div class="scan-bild"><video id="scan-video" playsinline muted autoplay></video><div class="scan-rahmen" aria-hidden="true"></div></div>
        <p class="klein" id="scan-hilfe">Halte den Strichcode in den Rahmen – die App liest ihn von selbst.</p>`
      : `<p id="scan-hilfe">${geraet() === 'ios' ? 'Das iPhone lässt Webseiten Strichcodes nicht selbst lesen.' : 'Dieser Browser kann Strichcodes nicht selbst lesen.'} ${code ? 'Fotografier ihn – die KI liest die Nummer ab.' : 'Tipp die Nummer unter den Strichen ein.'}</p>
        ${code ? `<label class="knopf haupt breit">📷 Strichcode fotografieren<input type="file" id="scan-foto" accept="image/*" class="unsichtbar"></label>` : ''}`}
      <p id="scan-status" class="scan-status" role="status"></p>
      <form class="werteform" data-form="ean">
        <label class="feld"><span class="unsichtbar">Nummer unter dem Strichcode</span><input id="ean" inputmode="numeric" autocomplete="off" placeholder="Nummer, z. B. 4001234567891" maxlength="16"></label>
        <button type="submit" class="knopf">Nachschlagen</button>
      </form>
      <p class="klein leise">Die Nummer geht an Open Food Facts, eine freie Datenbank für Lebensmittel. Einmal gefunden, kennt die App das Produkt auch ohne Netz.</p>
    </div>`;
}

function zeigeSache(id) {
  kameraAus();
  ebene = { ...ebene, art: 'sache', id, m: 1, gramm: '', nichtGefunden: null };
  zeigeEbene();
  $('#ebene').scrollTo(0, 0);
}

async function strichcodeGefunden(roh) {
  const code = S.eanOrdnen(roh);
  if (!S.eanOk(code)) {
    scanStatus(`${code || 'Die Nummer'} stimmt so nicht – bitte noch einmal genau abtippen (meist 13 Ziffern).`);
    return;
  }
  if (ebene?.fuer === 'vorrat') { vorratGescannt(code); return; }
  const da = R.eigeneMitEan(lesen(), code);
  if (da) { zeigeSache(da.id); return; }
  const meine = ebene;
  scanStatus(`Suche ${code} …`);
  let produkt;
  try {
    produkt = await S.nachschlagen(code);
  } catch {
    if (ebene === meine) scanStatus('Keine Verbindung zu Open Food Facts. Ist das Handy online?');
    return;
  }
  if (ebene !== meine || ebene.art !== 'scan') return;
  if (!produkt || produkt.ohneWerte) {
    kameraAus();
    ebene.nichtGefunden = { code, name: produkt?.name || '' };
    zeigeEbene();
    return;
  }
  const sache = S.sacheAusProdukt(produkt, neueId('eigen'));
  aendern((s) => { s.eigene.unshift(sache); });
  zeigeSache(sache.id);
}

async function strichcodeFoto(datei) {
  const meine = ebene;
  scanStatus('Die KI liest die Nummer …');
  try {
    const bild = await K.fotoVorbereiten(datei, 1280);
    URL.revokeObjectURL(bild.url);
    const { ergebnis: e } = await K.kiFragen({ art: 'auswerten', text: '', bilder: [{ typ: bild.typ, daten: bild.daten }], portionen: null, hinweis: 'strichcode' });
    if (ebene !== meine) return;
    if (e.ean) { strichcodeGefunden(e.ean); return; }
    if (e.art === 'packung' && e.kcal_100g > 0 && ebene.fuer !== 'vorrat') { kiErgebnisZeigen(e, null); return; }
    scanStatus(`Auf dem Foto war keine Nummer zu lesen.${e.hinweis ? ` (${e.hinweis})` : ''} Noch einmal näher und gerade – oder die Nummer eintippen.`);
  } catch (err) {
    if (ebene === meine) scanStatus(err.message);
  }
}

function rezeptHtml() {
  if (ebene.hinweis === 'suche') return sucheHtml();
  const packung = ebene.hinweis === 'packung';
  const kopf = `<div class="ebene-kopf">
      <button type="button" class="rund" data-tun="zurueck-suche" aria-label="Zurück">‹</button>
      <h2>${packung ? 'Packung auswerten' : 'Rezept ausrechnen'}</h2>
    </div>`;
  if (!K.kiCode()) return `${kopf}<div class="ebene-inhalt">${freischaltenHtml()}</div>`;
  return `${kopf}
    <div class="ebene-inhalt">
      <div class="chips" role="group" aria-label="Was ist es?">
        <button type="button" class="chip" data-tun="rezept-art" data-art="rezept" aria-pressed="${!packung}">Rezept</button>
        <button type="button" class="chip" data-tun="rezept-art" data-art="packung" aria-pressed="${packung}">Packung, Nährwerte</button>
      </div>
      <p>${packung
    ? 'Fotografier die Nährwerttabelle auf der Packung – die KI liest die Werte je 100 g ab.'
    : 'Schreib dein Rezept hier rein oder fotografier die Seite aus dem Kochbuch – die KI rechnet die Kalorien aus, je 100 g und je Portion.'}</p>
      ${packung ? '' : `<label class="textfeld"><span class="unsichtbar">Rezept</span><textarea id="rezept-text" rows="6" maxlength="6000" placeholder="z. B. 500 g Rinderhack, 1 Zwiebel, 1 Dose Tomaten, 250 g Spaghetti, 50 g Parmesan – für 4 Personen">${esc(ebene.text)}</textarea></label>`}
      ${ebene.bilder.length ? `<div class="fotos" id="fotos">${ebene.bilder.map((b, i) => `<figure><img src="${b.url}" alt="Foto ${i + 1}"><button type="button" class="weg" data-tun="foto-weg" data-i="${i}" aria-label="Foto ${i + 1} entfernen">✕</button></figure>`).join('')}</div>` : ''}
      ${ebene.bilder.length < 3 ? `<label class="knopf breit" id="foto-knopf">📷 ${ebene.bilder.length ? 'Noch ein Foto' : packung ? 'Nährwerttabelle fotografieren' : 'Kochbuchseite fotografieren'}<input type="file" id="rezept-foto" accept="image/*" class="unsichtbar"></label>` : ''}
      ${packung ? '' : `<h3>Für wie viele Portionen?</h3>
        <div class="chips" role="group" aria-label="Portionen">${[0, 1, 2, 3, 4, 6, 8].map((n) => `<button type="button" class="chip" data-tun="rezept-portionen" data-n="${n}" aria-pressed="${(ebene.portionen || 0) === n}">${n || 'weiß nicht'}</button>`).join('')}</div>`}
      <p class="fehler" id="ki-fehler" role="alert">${esc(ebene.fehler || '')}</p>
      <button type="button" class="knopf haupt gross-knopf" data-tun="ausrechnen" id="ausrechnen" ${ebene.laeuft ? 'disabled' : ''}>${ebene.laeuft ? 'Die KI rechnet … (bis zu einer Minute)' : 'Ausrechnen'}</button>
      <p class="klein leise">Text und Fotos gehen dafür an die KI Gemini von Google – sonst nichts von dir.</p>
    </div>`;
}

/* Im Internet nachsehen (v11): ein Gericht oder Produkt, das die Liste nicht kennt. */
function sucheHtml() {
  const kopf = `<div class="ebene-kopf">
      <button type="button" class="rund" data-tun="zurueck-suche" aria-label="Zurück">‹</button>
      <h2>Im Internet nachsehen</h2>
    </div>`;
  if (!K.kiCode()) return `${kopf}<div class="ebene-inhalt">${freischaltenHtml()}</div>`;
  return `${kopf}
    <div class="ebene-inhalt">
      <p>Was suchst du? Ein Gericht oder Produkt – die App sucht die Nährwerte im Internet und rechnet je 100 g und je Portion.</p>
      <label class="textfeld"><span class="unsichtbar">Suchwort</span><input id="netz-text" maxlength="200" autocomplete="off" value="${esc(ebene.text)}" placeholder="z. B. Leberkäsbrötchen, Snickers, Döner"></label>
      <p class="fehler" id="ki-fehler" role="alert">${esc(ebene.fehler || '')}</p>
      <button type="button" class="knopf haupt gross-knopf" data-tun="ausrechnen" id="ausrechnen" ${ebene.laeuft ? 'disabled' : ''}>${ebene.laeuft ? 'Sucht und rechnet … (bis zu einer halben Minute)' : 'Nachsehen'}</button>
      <p class="klein leise">Das Suchwort geht an die Suche Tavily und die KI Gemini von Google – sonst nichts von dir.</p>
    </div>`;
}

function oeffneRezept(hinweis = 'rezept', mehr = {}) {
  kameraAus();
  ebene = { ...ebene, art: 'rezept', hinweis, text: ebene.text || '', bilder: [], portionen: null, laeuft: false, fehler: '', nichtGefunden: null, ...mehr };
  zeigeEbene();
  $('#ebene').scrollTo(0, 0);
}

async function ausrechnen() {
  if (ebene.hinweis === 'suche') { netzSuchen(); return; }
  const text = (ebene.hinweis === 'packung' ? '' : ($('#rezept-text')?.value ?? ebene.text)).trim();
  ebene.text = text;
  if (!text && !ebene.bilder.length) {
    ebene.fehler = ebene.hinweis === 'packung' ? 'Bitte erst die Nährwerttabelle fotografieren.' : 'Bitte das Rezept hineinschreiben oder ein Foto machen.';
    zeigeEbene();
    return;
  }
  const meine = ebene;
  ebene.laeuft = true;
  ebene.fehler = '';
  zeigeEbene();
  try {
    const { ergebnis: e } = await K.kiFragen({
      art: 'auswerten', text, bilder: meine.bilder.map(({ typ, daten }) => ({ typ, daten })), portionen: meine.portionen || null, hinweis: meine.hinweis,
    });
    if (ebene !== meine) return;
    meine.laeuft = false;
    if (e.art === 'unklar' || !(e.kcal_100g > 0 || e.gesamt_kcal > 0)) {
      if (e.ean) { oeffneScan(); strichcodeGefunden(e.ean); return; }
      meine.fehler = `Daraus ließ sich nichts ausrechnen.${e.hinweis ? ` ${e.hinweis}` : ''}`;
      zeigeEbene();
      return;
    }
    kiErgebnisZeigen(e, meine.portionen);
  } catch (err) {
    if (ebene !== meine) return;
    meine.laeuft = false;
    if (err.status === 401) {
      // Code gesperrt oder vergessen: wieder der Kasten „Bitte Tobi …“ (v12)
      K.kiCodeWeg();
      meldung('Der Freischalt-Code gilt nicht mehr – bitte Tobi um einen neuen.');
    } else meine.fehler = err.message;
    zeigeEbene();
  }
}

async function netzSuchen() {
  const text = ($('#netz-text')?.value ?? ebene.text).replace(/\s+/g, ' ').trim();
  ebene.text = text;
  if (text.length < 2) { ebene.fehler = 'Bitte ein Wort eingeben, z. B. „Leberkäsbrötchen“.'; zeigeEbene(); return; }
  const meine = ebene;
  ebene.laeuft = true;
  ebene.fehler = '';
  zeigeEbene();
  try {
    const { ergebnis: e } = await K.kiFragen({ art: 'suchen', text });
    if (ebene !== meine) return;
    meine.laeuft = false;
    if (e.art === 'unklar' || !(e.kcal_100g > 0)) {
      meine.fehler = `Dazu ließ sich nichts finden.${e.hinweis ? ` ${e.hinweis}` : ''}`;
      zeigeEbene();
      return;
    }
    kiErgebnisZeigen(e, null);
  } catch (err) {
    if (ebene !== meine) return;
    meine.laeuft = false;
    if (err.status === 401) {
      // Code gesperrt oder vergessen: wieder der Kasten „Bitte Tobi …“ (v12)
      K.kiCodeWeg();
      meldung('Der Freischalt-Code gilt nicht mehr – bitte Tobi um einen neuen.');
    } else meine.fehler = err.message;
    zeigeEbene();
  }
}

function kiErgebnisZeigen(e, portionen) {
  kameraAus();
  ebene = { ...ebene, art: 'ki-ergebnis', e, portionen: portionen || e.portionen || 1, name: e.name, laeuft: false };
  zeigeEbene();
  $('#ebene').scrollTo(0, 0);
}

/** „https://www.fddb.info/db/…“ → „fddb.info“ */
function quelleName(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'Internet'; }
}

function ergebnisHtml() {
  const { e } = ebene;
  const packung = e.art === 'packung';
  const vorschau = R.sacheAusKi({ ...e, name: ebene.name }, ebene.portionen, 'vorschau');
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="zurueck-rezept" aria-label="Zurück">‹</button>
      <h2>${e.quelle ? 'Gefunden' : 'Ausgerechnet'}</h2>
    </div>
    <div class="ebene-inhalt">
      <label class="textfeld">Name<input id="erg-name" maxlength="60" autocomplete="off" value="${esc(ebene.name)}"></label>
      <p class="gross"><span id="erg-100">${R.zahl(e.kcal_100g)}</span> <span class="einheit">kcal je 100 g</span></p>
      <p class="leise klein">${String(e.kh_100g).replace('.', ',')} g Kohlenhydrate${e.ei_100g ? ` · ${String(e.ei_100g).replace('.', ',')} g Eiweiß` : ''}${e.zucker_100g ? ` · ${String(e.zucker_100g).replace('.', ',')} g Zucker` : ''}${e.fett_100g ? ` · ${String(e.fett_100g).replace('.', ',')} g Fett` : ''}${e.ballast_100g ? ` · ${String(e.ballast_100g).replace('.', ',')} g Ballaststoffe` : ''} je 100 g</p>
      ${e.quelle ? `<p class="klein" id="erg-quelle">Laut <a href="${esc(e.quelle)}" target="_blank" rel="noopener noreferrer">${esc(quelleName(e.quelle))}</a></p>` : ''}
      ${packung
    ? `<p id="erg-portion">${esc(vorschau.p)}: <strong>${R.zahl(vorschau.kcal)} kcal</strong></p>`
    : `<div class="karte">
          <p id="erg-gesamt">Ganzes Rezept: <strong>${R.zahl(e.gesamt_kcal)} kcal</strong>${e.gesamt_gramm ? ` · etwa ${R.zahl(e.gesamt_gramm)} g fertig` : ''}</p>
          <h3>In wie viele Portionen teilst du es?</h3>
          <div class="chips" role="group" aria-label="Portionen">${[1, 2, 3, 4, 5, 6, 8].map((n) => `<button type="button" class="chip" data-tun="erg-portionen" data-n="${n}" aria-pressed="${ebene.portionen === n}">${n}</button>`).join('')}</div>
          <p id="erg-portion">1 Portion: <strong>${R.zahl(vorschau.kcal)} kcal</strong>${vorschau.g ? ` (${R.zahl(vorschau.g)} g)` : ''}</p>
        </div>
        ${e.zutaten.length ? `<details class="rechnung"><summary>So hat die KI gerechnet</summary><ul class="punkte">${e.zutaten.map((z) => `<li>${esc(z.menge)} ${esc(z.name)} – ${R.zahl(z.kcal)} kcal</li>`).join('')}</ul></details>` : ''}`}
      ${e.hinweis ? `<p class="klein leise" id="erg-hinweis">ℹ️ ${esc(e.hinweis)}</p>` : ''}
      <p class="klein leise">${e.quelle ? 'Werte aus dem Internet, von der KI zusammengefasst – für den Überblick reicht es.' : 'Die KI schätzt – so gut wie das Rezept genau ist. Für den Überblick reicht es.'}</p>
      <button type="button" class="knopf haupt gross-knopf" data-tun="erg-speichern" data-eintragen="1" id="erg-eintragen">Speichern und eintragen</button>
      <button type="button" class="knopf leise breit" data-tun="erg-speichern" data-eintragen="" id="erg-merken">Nur speichern</button>
    </div>`;
}

function ergebnisSpeichern(dannEintragen) {
  const name = ($('#erg-name')?.value || ebene.name || '').trim() || ebene.e.name;
  const sache = R.sacheAusKi({ ...ebene.e, name }, ebene.portionen, neueId('eigen'));
  if (ebene.ean && !sache.ean) sache.ean = ebene.ean;
  aendern((s) => { s.eigene.unshift(sache); });
  if (dannEintragen) { zeigeSache(sache.id); return; }
  ebene = { art: 'suche', tag: ebene.tag, z: ebene.z, q: '', bereich: null, zuletzt: `${sache.n} gespeichert – du findest es unter „⭐ Eigene“ und in der Suche.` };
  zeigeEbene();
}

function oeffneScan() {
  ebene = { ...ebene, art: 'scan', nichtGefunden: null };
  zeigeEbene();
}

async function freischalten(form) {
  const code = K.codeAusText(form.querySelector('input').value);
  const fehler = form.closest('.ki-freischalten')?.querySelector('.fehler') || form.parentElement.querySelector('.fehler');
  if (!code) { fehler.textContent = 'So sieht der Code nicht aus – zehn Zeichen, etwa ABCDE-FGHJK.'; return; }
  await mitCodeFreischalten(code, fehler);
}

/** Den Code aus der Zwischenablage (Tobis kopierte Nachricht) – Uwe tippt nur den Knopf. */
async function codeEinfuegen(knopf) {
  const fehler = knopf.closest('.ki-freischalten')?.querySelector('.fehler');
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch { /* nicht erlaubt */ }
  const code = K.codeAusText(text);
  if (!code) {
    if (fehler) fehler.textContent = 'Da ist noch kein Code. Tobis Nachricht gedrückt halten → „Kopieren“, dann noch einmal tippen.';
    return;
  }
  await mitCodeFreischalten(code, fehler);
}

function tobiFragen() {
  const text = 'Hallo Tobi, kannst du mir den Freischalt-Code für die KI in Mahlzeit schicken? 🙂';
  if (navigator.share) {
    navigator.share({ text }).catch(() => {});
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }
}

async function mitCodeFreischalten(code, fehler) {
  fehler.textContent = 'Prüfe …';
  try {
    await K.codePruefen(code);
  } catch (e) {
    fehler.textContent = e.message;
    return;
  }
  K.kiCodeSetzen(code);
  meldung('KI freigeschaltet ✨');
  zeige();
}

// --- Handlungen ------------------------------------------------------------

function eintragen() {
  const stand = lesen();
  const l = sucheSache(stand, ebene.id);
  if (!l) return;
  const id = neueId('e');
  const tag = ebene.tag;
  const g = R.leseZahl(ebene.gramm || '');
  if (Number.isFinite(l.kcal100) && l.kcal100 !== null && Number.isFinite(g) && g > 0 && g <= 5000) {
    const w = R.fuerGramm(l, g);
    aendern((s) => {
      (s.tage[tag] ||= []).push({ id, f: l.id, n: l.n, p: `${R.zahl(g)} g`, m: 1, kcal: w.kcal, kh: Math.round(w.kh), ei: Math.round(w.ei), zu: Math.round(w.zu || 0), fe: Math.round(w.fe || 0), ba: Math.round(w.ba || 0), z: ebene.z });
    });
    ebene = { art: 'suche', tag, z: ebene.z, q: '', bereich: null, zuletzt: `${R.zahl(g)} g ${l.n} (${R.zahl(w.kcal)} kcal) eingetragen – noch etwas?` };
    zeige();
    return;
  }
  aendern((s) => {
    (s.tage[tag] ||= []).push({ id, f: l.id, n: l.n, p: l.p || '', m: ebene.m, kcal: l.kcal, kh: l.kh || 0, ei: l.ei || 0, zu: l.zu || 0, fe: l.fe || 0, ba: l.ba || 0, z: ebene.z });
  });
  const text = `${ebene.m !== 1 ? `${R.menge(ebene.m)} × ` : ''}${l.n} (${R.zahl(R.kcalVon({ kcal: l.kcal, m: ebene.m }))} kcal) eingetragen – noch etwas?`;
  ebene = { art: 'suche', tag, z: ebene.z, q: '', bereich: null, zuletzt: text };
  zeige();
}

function eigenEintragen() {
  const name = $('#eigen-name').value.trim() || 'Eigenes Essen';
  const kcal = R.leseZahl($('#eigen-kcal').value);
  const khText = $('#eigen-kh').value.trim();
  const eiText = $('#eigen-ei')?.value.trim() || '';
  const ei = eiText ? R.leseZahl(eiText) : 0;
  if (!Number.isFinite(ei) || ei < 0 || ei > 500) {
    $('#eigen-fehler').textContent = 'Eiweiß bitte als Zahl – oder leer lassen.';
    return;
  }
  const zuText = $('#eigen-zu')?.value.trim() || '';
  const zu = zuText ? R.leseZahl(zuText) : 0;
  if (!Number.isFinite(zu) || zu < 0 || zu > 500) {
    $('#eigen-fehler').textContent = 'Zucker bitte als Zahl – oder leer lassen.';
    return;
  }
  const feText = $('#eigen-fe')?.value.trim() || '';
  const fe = feText ? R.leseZahl(feText) : 0;
  if (!Number.isFinite(fe) || fe < 0 || fe > 500) {
    $('#eigen-fehler').textContent = 'Fett bitte als Zahl – oder leer lassen.';
    return;
  }
  const baText = $('#eigen-ba')?.value.trim() || '';
  const ba = baText ? R.leseZahl(baText) : 0;
  if (!Number.isFinite(ba) || ba < 0 || ba > 200) {
    $('#eigen-fehler').textContent = 'Ballaststoffe bitte als Zahl – oder leer lassen.';
    return;
  }
  const kh = khText ? R.leseZahl(khText) : 0;
  const fehler = $('#eigen-fehler');
  if (!Number.isFinite(kcal) || kcal < 0 || kcal > 6000) {
    fehler.textContent = 'Bitte die Kalorien als Zahl eintragen (z. B. 650).';
    $('#eigen-kcal').focus();
    return;
  }
  if (!Number.isFinite(kh) || kh < 0 || kh > 1000) {
    fehler.textContent = 'Kohlenhydrate bitte als Zahl – oder leer lassen.';
    return;
  }
  const merken = $('#eigen-merken').checked;
  const tag = ebene.tag;
  const z = ebene.z;
  const sacheId = merken ? neueId('eigen') : null;
  const pro100 = R.leseZahl($('#eigen-100')?.value || '');
  const gramm = R.leseZahl($('#eigen-g')?.value || '');
  const mit100 = Number.isFinite(pro100) && pro100 >= 0 && pro100 <= 950 && Number.isFinite(gramm) && gramm > 0;
  aendern((s) => {
    if (merken) {
      s.eigene.unshift({
        id: sacheId, n: name, p: mit100 ? `${R.zahl(gramm)} g` : '', kcal: Math.round(kcal), kh: Math.round(kh), ei: Math.round(ei), zu: Math.round(zu), fe: Math.round(fe), ba: Math.round(ba),
        ...(mit100 ? { kcal100: Math.round(pro100), kh100: Math.round((kh / gramm) * 1000) / 10, ei100: Math.round((ei / gramm) * 1000) / 10, zu100: Math.round((zu / gramm) * 1000) / 10, fe100: Math.round((fe / gramm) * 1000) / 10, ba100: Math.round((ba / gramm) * 1000) / 10, g: Math.round(gramm) } : {}),
      });
    }
    (s.tage[tag] ||= []).push({ id: neueId('e'), f: sacheId, n: name, p: '', m: 1, kcal: Math.round(kcal), kh: Math.round(kh), ei: Math.round(ei), zu: Math.round(zu), fe: Math.round(fe), ba: Math.round(ba), z });
  });
  ebene = { art: 'suche', tag, z, q: '', bereich: null, zuletzt: `${name} (${R.zahl(kcal)} kcal) eingetragen – noch etwas?` };
  zeige();
}

function umrechnen() {
  const pro100 = R.leseZahl($('#eigen-100').value);
  const g = R.leseZahl($('#eigen-g').value);
  const ziel = $('#eigen-rechnung');
  if (Number.isFinite(pro100) && Number.isFinite(g) && g > 0) {
    const kcal = Math.round((pro100 * g) / 100);
    $('#eigen-kcal').value = String(kcal);
    ziel.textContent = `${String(pro100).replace('.', ',')} kcal × ${String(g).replace('.', ',')} g ÷ 100 = ${R.zahl(kcal)} kcal – oben eingetragen.`;
  } else {
    ziel.textContent = '';
  }
}

function haferMahlzeit(i) {
  const tag = zustand.tag || heute();
  const m = R.HAFER_MAHLZEITEN[i];
  const l = NACH_ID.get(m.f);
  let weg = null;
  aendern((s) => {
    const liste = s.tage[tag] || [];
    const da = liste.find((e) => e.h === i);
    if (da) {
      weg = da;
      s.tage[tag] = liste.filter((e) => e !== da);
      if (!s.tage[tag].length) delete s.tage[tag];
    } else {
      (s.tage[tag] ||= []).push({ id: neueId('h'), f: l.id, n: l.n, p: l.p, m: 1, kcal: l.kcal, kh: l.kh, ei: l.ei || 0, zu: l.zu || 0, fe: l.fe || 0, ba: l.ba || 0, z: m.z, h: i });
    }
  });
  zeige();
  if (!weg && R.haferFertig(lesen(), tag)) meldung('Hafertag geschafft – stark! 🌾');
}

function haferTag(tag) {
  const vorher = lesen().hafer;
  const spanne = (a, b) => (a === b ? R.datumKurz(a) : `${R.datumKurz(a)} bis ${R.datumKurz(b)}`);
  const zurueck = () => { aendern((s) => { s.hafer.tage = vorher.tage; }); zeige(); };
  if (vorher.art === 'amStueck') {
    // Am Stück: ein Tipp trägt die ganze Runde ein – und nimmt sie ganz heraus.
    const block = R.haferBloecke(vorher.tage).find((b) => b.anfang <= tag && tag <= b.ende);
    const neu = block ? R.blockAb(block.anfang, block.laenge) : R.blockAb(tag, vorher.amStueck);
    aendern((s) => {
      s.hafer.tage = block
        ? s.hafer.tage.filter((t) => !neu.includes(t))
        : [...new Set([...s.hafer.tage, ...neu])].sort();
    });
    zeige();
    meldung(block
      ? `Hafertage ${spanne(neu[0], neu[neu.length - 1])} herausgenommen.`
      : `Hafertage ${spanne(neu[0], neu[neu.length - 1])} eingetragen.`, zurueck);
    return;
  }
  let jetzt = false;
  aendern((s) => {
    if (s.hafer.tage.includes(tag)) s.hafer.tage = s.hafer.tage.filter((t) => t !== tag);
    else { s.hafer.tage = [...s.hafer.tage, tag].sort(); jetzt = true; }
  });
  zeige();
  meldung(jetzt ? `${R.datumKurz(tag)} ist Hafertag.` : `${R.datumKurz(tag)} ist kein Hafertag mehr.`, zurueck);
}

function herunterladen(name, text, typ) {
  const blob = new Blob([text], { type: typ });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function sichern() {
  const h = heute();
  const stand = aendern((s) => { s.sicherung = h; delete s.hinweise.sicherungSpaeter; });
  herunterladen(`mahlzeit-sicherung-${h}.json`, R.sicherungText(stand, h), 'application/json');
  zeige();
  meldung('Sicherung gespeichert – sie liegt bei deinen Downloads.');
}

function einlesen(datei) {
  const leser = new FileReader();
  leser.onload = () => {
    try {
      const neu = R.sicherungLesen(String(leser.result));
      const tage = R.tageMitEintraegen(neu);
      if (!confirm(`Sicherung einlesen (${tage} Tage mit Einträgen)? Was jetzt in der App steht, wird ersetzt.`)) return;
      aendern((s) => { Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, neu); });
      zeige();
      meldung('Sicherung eingelesen.');
    } catch (e) {
      alert(e.message);
    }
  };
  leser.readAsText(datei);
}

function wertEintragen(art) {
  const h = heute();
  const feld = $(`#w-${art}`);
  const lesen = { schlaf: R.leseSchlaf, schritte: R.leseSchritte }[art] || R.leseZahl;
  let wert = lesen(feld.value);
  const grenzen = {
    gewicht: [30, 300, 'Gewicht bitte in kg, z. B. 98,4'],
    zucker: [20, 600, 'Blutzucker bitte in mg/dl, z. B. 120'],
    hba1c: [3, 20, 'HbA1c bitte in Prozent, z. B. 7,2'],
    schlaf: [30, 1200, 'Schlaf bitte so, wie die Uhr ihn zeigt, z. B. 7:30 oder 7,5'],
    schritte: [1, 150000, 'Schritte bitte als Zahl, z. B. 6.500'],
  };
  if (art === 'zucker' && Number.isFinite(wert)) {
    const mgdl = R.vielleichtMmol(wert);
    if (mgdl) {
      if (!confirm(`${String(wert).replace('.', ',')} sieht nach mmol/l aus. In mg/dl sind das ${mgdl}. Als ${mgdl} mg/dl speichern?`)) return;
      wert = mgdl;
    }
  }
  const [min, max, text] = grenzen[art];
  if (!Number.isFinite(wert) || wert < min || wert > max) {
    meldung(text);
    feld.focus();
    return;
  }
  const tag = art === 'hba1c' ? ($('#w-hba1c-tag').value || h) : h;
  const d = new Date();
  const uhr = art === 'zucker' ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '';
  aendern((s) => {
    if (['gewicht', 'schlaf', 'schritte'].includes(art)) s.werte = s.werte.filter((w) => !(w.art === art && w.tag === tag));
    const w = { id: neueId('w'), art, tag, wert: ['schlaf', 'schritte'].includes(art) ? Math.round(wert) : Math.round(wert * 10) / 10 };
    if (uhr) w.uhr = uhr;
    if (art === 'zucker') w.wann = zustand.zuckerWann || (d.getHours() < 10 ? 'nuechtern' : 'sonst');
    s.werte.push(w);
  });
  zeige();
  meldung('Eingetragen.');
}

function radEintragen() {
  const min = R.leseZahl($('#rad-min').value);
  if (!Number.isInteger(min) || min < 1 || min > 300) {
    meldung('Bitte die Minuten als ganze Zahl, z. B. 30.');
    return;
  }
  const stufe = zustand.radStufe || 'mittel';
  aendern((s) => { s.sport.log.push({ tag: heute(), art: 'rad', min, stufe }); });
  zeige();
  meldung(`${min} Minuten Rad eingetragen. 🚲`);
}

function wertWeg(id) {
  let alt = null;
  aendern((s) => {
    alt = s.werte.find((w) => w.id === id) || null;
    s.werte = s.werte.filter((w) => w.id !== id);
  });
  zeige();
  if (alt) meldung('Gelöscht.', () => { aendern((s) => { s.werte.push(alt); }); zeige(); });
}

// --- Ernährungsprotokoll (v16) -----------------------------------------------

/*
 * Uwe: „Gibt es eine Möglichkeit das ich die eingetragenen Lebensmittel pro
 * Tag irgendwie auslesen kann? … für die Ernährungsberatung“. Die Ebene zeigt
 * das Protokoll, „Teilen“ gibt es als Text weiter (WhatsApp, Mail), „Drucken /
 * PDF“ druckt nur das Protokoll (styles.css, @media print). Geht ohne Netz.
 */
const PROTOKOLL_ZEITRAUM = [{ z: '7', n: 'Letzte 7 Tage', tage: 7 }, { z: '14', n: '14 Tage', tage: 14 }, { z: '30', n: '30 Tage', tage: 30 }];

function protokollSpanne() {
  const h = heute();
  const tage = PROTOKOLL_ZEITRAUM.find((x) => x.z === ebene.zeitraum)?.tage || 7;
  return { von: R.plusTage(h, -(tage - 1)), bis: h };
}

function protokollHtml(stand) {
  const { von, bis } = protokollSpanne();
  const tage = R.protokollTage(stand, von, bis);
  const b = B.bericht(stand, von, bis, { heute: heute(), aufgaben: false });
  const mitAufgaben = heute() >= AU.START;
  const kachel = (wert, einheit, n) => `<div class="pk-kachel"><strong>${wert === null ? '–' : R.zahl(wert)}</strong> <small>${einheit}</small><span>${n}</span></div>`;
  const zeitenTeile = b.zeiten.haupt.filter((h) => h.schnitt !== null).map((h) => `${h.n} ${AU.uhrText(h.schnitt)}`);
  const ueberblick = tage.length ? `
        <section class="pk-ueberblick" id="protokoll-ueberblick">
          <h3>Im Schnitt pro Tag <small class="leise">(${b.tageMit} ${b.tageMit === 1 ? 'Tag' : 'Tage'} mit Einträgen)</small></h3>
          <div class="pk-kacheln">${kachel(b.schnitt.kcal, 'kcal', 'Energie')}${kachel(b.schnitt.ei, 'g', 'Eiweiß')}${kachel(b.schnitt.kh, 'g', 'Kohlenhydrate')}${kachel(b.schnitt.fe, 'g', 'Fett')}</div>
          ${b.energie ? `<div class="pk-energie" aria-label="Woher die Energie kommt"><span style="flex:${b.energie.kh}" class="pk-kh">KH ${b.energie.kh} %</span><span style="flex:${b.energie.ei}" class="pk-ei">Eiweiß ${b.energie.ei} %</span><span style="flex:${b.energie.fe}" class="pk-fe">Fett ${b.energie.fe} %</span></div>` : ''}
          <div class="pk-balken" aria-hidden="true">${b.kcalJeTag.map((t) => `<span class="${t.hafer ? 'hafer' : ''}" style="height:${t.kcal ? Math.max(4, Math.round((t.kcal / Math.max(...b.kcalJeTag.map((x) => x.kcal || 0), 1)) * 100)) : 0}%" title="${esc(R.datumKurz(t.tag))}"></span>`).join('')}</div>
          ${zeitenTeile.length ? `<p class="klein">Gegessen im Schnitt: ${esc(zeitenTeile.join(' · '))}</p>` : ''}
        </section>` : '';
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>Ernährungsprotokoll</h2>
    </div>
    <div class="ebene-inhalt protokoll">
      <div class="chips nicht-drucken" role="group" aria-label="Zeitraum">${PROTOKOLL_ZEITRAUM.map((x) => `<button type="button" class="chip" data-tun="protokoll-zeitraum" data-z="${x.z}" aria-pressed="${ebene.zeitraum === x.z}">${x.n}</button>`).join('')}</div>
      <label class="pk-name nicht-drucken" for="protokoll-name">Name auf dem Protokoll <small class="leise">(freiwillig)</small>
        <input type="text" id="protokoll-name" maxlength="60" autocomplete="name" value="${esc(stand.protokollName || '')}" placeholder="z. B. dein Vor- und Nachname"></label>
      ${mitAufgaben ? `<label class="haken-zeile nicht-drucken"><input type="checkbox" id="protokoll-aufgaben" ${ebene.aufgaben === false ? '' : 'checked'}> Hausaufgaben mit ins PDF</label>` : ''}
      <div class="reihe nicht-drucken">
        <button type="button" class="knopf haupt" data-tun="protokoll-pdf" id="protokoll-pdf" ${tage.length ? '' : 'disabled'}>📄 Als PDF schicken</button>
        <button type="button" class="knopf" data-tun="protokoll-teilen" id="protokoll-teilen" ${tage.length ? '' : 'disabled'}>📤 Als Text</button>
        <button type="button" class="knopf leise" data-tun="protokoll-drucken" id="protokoll-drucken" ${tage.length ? '' : 'disabled'}>🖨️ Drucken</button>
      </div>
      <p class="klein leise nicht-drucken">Das PDF hat vorne einen Überblick mit Grafiken – Schnitt je Tag, Kalorien je Tag, wann gegessen wurde, deine Messwerte – und danach jeden Tag als Tabelle. Es geht direkt per WhatsApp oder Mail raus, auch ohne Netz.</p>
      <div class="druck" id="protokoll">
        <h2 class="nur-drucken">Ernährungsprotokoll${stand.protokollName ? ` · ${esc(stand.protokollName)}` : ''}</h2>
        <p class="leise" id="protokoll-spanne">${esc(R.datumLang(von))} bis ${esc(R.datumLang(bis))}</p>
        ${ueberblick}
        ${tage.length ? tage.map((t) => `<section class="protokoll-tag">
          <h3>${esc(R.datumLang(t.tag))}${t.hafer ? ' · 🌾 Hafertag' : ''}</h3>
          ${t.zeiten.map((z) => `<h4>${esc(z.n)}</h4><ul>${z.eintraege.map((e) => `<li><span>${esc(e.text)}</span><span class="wert">${R.zahl(e.kcal)} kcal</span></li>`).join('')}</ul>`).join('')}
          <p class="protokoll-summe"><strong>${R.zahl(t.summe.kcal)} kcal</strong> · ${R.zahl(t.summe.kh)} g Kohlenhydrate · ${R.zahl(t.summe.ei)} g Eiweiß · ${R.zahl(t.summe.zu)} g Zucker · ${R.zahl(t.summe.fe)} g Fett · ${R.zahl(t.summe.ba)} g Ballaststoffe</p>
          ${t.werte.length ? `<p class="klein">${esc(t.werte.join(' · '))}</p>` : ''}
        </section>`).join('') : '<p id="protokoll-leer">In dieser Zeit ist nichts eingetragen.</p>'}
        <p class="klein leise">Die kcal sind Richtwerte aus der App „Mahlzeit“.</p>
      </div>
    </div>`;
}

/*
 * v41: das Protokoll als PDF-Datei (js/bericht.js rechnet, js/bericht-pdf.js
 * zeichnet). Alles läuft ohne Netz und ohne await vor navigator.share – iOS
 * teilt eine Datei nur direkt nach dem Tippen. Wo Teilen mit Datei nicht geht
 * (Computer), lädt die App die Datei herunter.
 */
function protokollPdf() {
  const { von, bis } = protokollSpanne();
  const b = B.bericht(lesen(), von, bis, { heute: heute(), aufgaben: ebene?.aufgaben !== false });
  const datei = new File([berichtPdf(b, { datum: new Date() })], B.dateiname(b), { type: 'application/pdf' });
  if (navigator.share && navigator.canShare?.({ files: [datei] })) {
    navigator.share({ files: [datei], title: 'Ernährungsprotokoll' }).catch((e) => {
      if (e?.name !== 'AbortError') pdfHerunterladen(datei);
    });
    return;
  }
  pdfHerunterladen(datei);
}

function pdfHerunterladen(datei) {
  const url = URL.createObjectURL(datei);
  const a = document.createElement('a');
  a.href = url;
  a.download = datei.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  meldung('PDF gespeichert – es liegt bei den Downloads.');
}

async function protokollTeilen() {
  const { von, bis } = protokollSpanne();
  const text = R.protokollText(lesen(), von, bis);
  if (navigator.share) {
    try { await navigator.share({ title: 'Ernährungsprotokoll', text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    meldung('Kopiert – jetzt in WhatsApp oder in eine Mail einfügen.');
  } catch {
    meldung('Teilen geht hier nicht – „Drucken / PDF“ nehmen.');
  }
}

// --- Passt das Eingetragene zur Waage? (v32) --------------------------------------

/*
 * Tobi: „Mach im n entsprechenden Hinweis also Pop up in die App dass iwas mit
 * seinen Gerichten nicht sein kann“. Gerechnet in R.luecke(); hier das
 * Fenster beim Öffnen – höchstens alle 14 Tage, „Nicht mehr zeigen“ für immer.
 */
const LUECKE_ABSTAND = 14;

function lueckeFaellig(stand, h) {
  if (stand.hinweise.lueckeAus || !stand.hinweise.willkommen) return null;
  if (stand.hinweise.luecke && R.abstand(stand.hinweise.luecke, h) < LUECKE_ABSTAND) return null;
  return R.luecke(stand, h);
}

const kg = (x) => x.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function lueckeHtml() {
  const l = ebene.l;
  const waage = l.veraendert > 0.2 ? `zeigt sogar ${kg(l.veraendert)} kg mehr`
    : l.veraendert < -0.2 ? `zeigt nur ${kg(-l.veraendert)} kg weniger` : 'ist gleich geblieben';
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="luecke-ok" aria-label="Schließen">✕</button>
      <h2>🤔 Da fehlt wohl etwas</h2>
    </div>
    <div class="ebene-inhalt" id="luecke">
      <p>Seit dem ${Number(l.von.slice(8))}.${Number(l.von.slice(5, 7))}. trägst du im Schnitt <strong>${R.zahl(l.kcal)} kcal</strong> am Tag ein. Bei deinem Gewicht und deinen Schritten müsstest du damit in diesen ${l.tage} Tagen <strong>mindestens ${kg(l.erwartet)} kg</strong> abgenommen haben – die Waage ${waage}.</p>
      <p>Das kann so nicht ganz stimmen: Fast immer fehlen in der App ein paar Sachen. Das geht fast jedem so, der Kalorien zählt. Am häufigsten:</p>
      <ul class="punkte">
        <li><strong>Getränke</strong> – Saft, Limo, Cola, Bier, Milch und Zucker im Kaffee</li>
        <li><strong>Fett beim Kochen und aufs Brot</strong> – Öl, Butter, Margarine (1 EL Öl ≈ 90 kcal)</li>
        <li><strong>Soßen</strong> – Dressing, Ketchup, Mayo, Grillsoße</li>
        <li><strong>Kleinigkeiten</strong> – Kekse im Büro, Nüsse, Süßes, Probieren beim Kochen, Reste vom Teller</li>
        <li><strong>Portionen</strong> – geschätzt sind sie meist zu klein: ab und zu wiegen oder die größere Menge wählen</li>
      </ul>
      <p>Trag ein paar Tage wirklich alles ein, auch die Kleinigkeiten – dann sieht man, woran es liegt.</p>
      <button type="button" class="knopf haupt gross-knopf" data-tun="luecke-ok" id="luecke-ok">Verstanden</button>
      <button type="button" class="knopf leise breit" data-tun="luecke-aus" id="luecke-aus">Nicht mehr zeigen</button>
    </div>`;
}

// --- 5 am Tag und Wochenblick (v33) ------------------------------------------------

/*
 * Tobi: „Dann mach ihm doch mal ein analyse Pop up mit Tipps oder so. Oder
 * können wir irgendwas in der app ergänzen um ihn zu motivieren? Ein
 * belohnungssystem oder so?" – Rechnungen in js/wochenblick.js. Auf „Heute"
 * die Karte „5 am Tag" (Punkte, Stern, Serie, Obst und Gemüse mit einem
 * Tipp), einmal die Woche beim Öffnen der Wochenblick.
 */
const SCHNELL_ZEICHEN = { apfel: '🍎', mandarine: '🍊', banane: '🍌', paprika: '🫑', gurke: '🥒', moehre: '🥕', tomate: '🍅', rohkost: '🥗' };
const WOCHENBLICK_ABSTAND = 7;

function fuenfKarte(stand, tag, h) {
  const p = W.tagPortionen(stand.tage[tag]);
  const st = W.sterne(stand, h);
  const voll = p >= W.ZIEL;
  const punkte = Array.from({ length: W.ZIEL }, (_, i) => `<span class="${i < p ? 'an' : ''}"></span>`).join('');
  const text = voll ? `<strong>⭐ Geschafft!</strong> ${R.zahl(p)} Portionen Obst und Gemüse.`
    : `${R.zahl(p)} von ${W.ZIEL} Portionen Obst und Gemüse – noch ${W.ZIEL - p} bis zum ⭐`;
  const serie = st.serie >= 2 ? ` · ${st.serie} Tage in Folge 🔥` : '';
  return `<section class="karte fuenf${voll ? ' voll' : ''}" id="fuenf">
    <div class="fuenf-kopf"><h3>🍎 5 am Tag</h3><span class="fuenf-punkte" role="img" aria-label="${p} von ${W.ZIEL} Portionen">${punkte}</span></div>
    <p class="klein" id="fuenf-text">${text}</p>
    ${st.woche ? `<p class="klein leise" id="fuenf-sterne">Die letzten 7 Tage: ${'⭐'.repeat(st.woche)}${serie}</p>` : ''}
    ${tag === h ? `<div class="fuenf-schnell" aria-label="Schnell eintragen">${W.SCHNELL.map((id) => `<button type="button" class="chip" data-tun="fuenf-dazu" data-f="${id}">${SCHNELL_ZEICHEN[id]} ${esc(NACH_ID.get(id).n.split(' /')[0])}</button>`).join('')}</div>` : ''}
  </section>`;
}

/** Eine Sache aus der Liste mit einem Tipp für heute eintragen – mit Rückgängig und Stern-Meldung. */
function schnellEintragen(fid, z = null) {
  const l = NACH_ID.get(fid);
  if (!l) return;
  const tag = heute();
  const vorher = W.tagPortionen(lesen().tage[tag]);
  const id = neueId('e');
  aendern((s) => { (s.tage[tag] ||= []).push({ id, f: l.id, n: l.n, p: l.p || '', m: 1, kcal: l.kcal, kh: l.kh || 0, ei: l.ei || 0, zu: l.zu || 0, fe: l.fe || 0, ba: l.ba || 0, z: z || wannJetzt(tag) }); });
  zeige();
  const nachher = W.tagPortionen(lesen().tage[tag]);
  const st = W.sterne(lesen(), tag);
  const text = vorher < W.ZIEL && nachher >= W.ZIEL
    ? `⭐ 5 am Tag geschafft!${st.serie >= 2 ? ` ${st.serie} Tage in Folge.` : ''}`
    : `${l.n} eingetragen (${R.zahl(l.kcal)} kcal).`;
  meldung(text, () => {
    aendern((s) => { s.tage[tag] = (s.tage[tag] || []).filter((e) => e.id !== id); });
    zeige();
  });
}

/*
 * Vorschlag für Frühstück und Mittag (v34). Tobi: „Er soll mal zb zum
 * Frühstück einfach Sone bowl essen wie ich sie ess und zum Mittag einfach
 * chicken mit Gemüse“. Morgens bis 11 Uhr, solange kein Frühstück
 * eingetragen ist, Tobis Bowl (eintragen, Zutaten für 7 Tage auf die
 * Einkaufsliste); bis 14 Uhr ohne Mittagessen zwei Hähnchen-Rezepte mit
 * Gemüse aus „Vorkochen“, jeden Tag zwei andere.
 */
function vorschlagKarte(stand, tag, h) {
  if (tag !== h || stand.hinweise.vorschlagAus || !stand.hinweise.willkommen) return '';
  const stunde = new Date().getHours();
  const liste = stand.tage[h] || [];
  const zeiten = new Set(liste.map((e) => e.z || 'mittags'));
  const frueh = stunde < 11 && !zeiten.has('morgens');
  const mittag = stunde < 14 && !zeiten.has('mittags');
  if (!frueh && !mittag) return '';
  const bowl = NACH_ID.get(VK.FRUEHSTUECK.sache);
  const drauf = EK.rezepteDrauf(stand.einkauf).includes(VK.FRUEHSTUECK.id);
  const rezepte = VK.mittagFuer(h).map((id) => VK.VK_NACH_ID.get(`vk-${id}`)).filter(Boolean);
  return `<section class="karte vorschlag" id="vorschlag">
    <h3>💡 Vorschlag für heute</h3>
    ${frueh ? `<div class="vs-teil" id="vs-frueh">
      <p><strong>🥣 Frühstück wie Tobi:</strong> ${esc(bowl.n.replace(/ \(.*\)$/, ''))}<br><span class="klein leise">${esc(bowl.p)} · ${R.zahl(bowl.kcal)} kcal · ${R.zahl(bowl.ei)} g Eiweiß</span></p>
      <div class="reihe"><button type="button" class="knopf" data-tun="vorschlag-bowl" id="vs-bowl">＋ Gegessen</button>
      ${drauf ? '<button type="button" class="knopf leise" data-tun="ek-seite" id="vs-einkauf">✓ Auf der Einkaufsliste</button>'
        : '<button type="button" class="knopf leise" data-tun="vorschlag-einkauf" id="vs-einkauf">🛒 Zutaten für 7 Tage</button>'}</div>
    </div>` : ''}
    ${mittag && rezepte.length ? `<div class="vs-teil" id="vs-mittag">
      <p><strong>🍗 Mittag: Hähnchen mit Gemüse</strong><br><span class="klein leise">Am Wochenende vorkochen – reicht für mehrere Tage im Büro.</span></p>
      <ul class="sachen">${rezepte.map((l) => `<li><button type="button" class="sache vk-sache" data-tun="vk-idee" data-id="${esc(l.id)}">${vkBild(l.vk, 'klein')}<span class="sache-name">${esc(l.n)}<small>${vkWerte(l)}</small></span></button></li>`).join('')}</ul>
    </div>` : ''}
    <button type="button" class="knopf leise klein-knopf" data-tun="vorschlag-aus" id="vs-aus">Keine Vorschläge mehr</button>
  </section>`;
}

// --- Snack am Nachmittag (v44) ----------------------------------------------------

/*
 * Tobi, 17.12.2026: „Jo“ – auf den Vorschlag, nachmittags an einen Snack
 * zu erinnern, damit zwischen Mittag und Abend etwas Eingeplantes kommt.
 * Von 14 bis 19 Uhr, solange heute nachmittags nichts
 * eingetragen ist: sechs Sachen mit einem Tipp (als „Nachmittag“), oder
 * „Heute nicht“. Die Mitteilung dazu schickt der Server (js/erinnerung.js).
 */
const SNACKS = [['skyr', '🥛'], ['apfel', '🍎'], ['nuesse', '🥜'], ['banane', '🍌'], ['moehre', '🥕'], ['beeren', '🫐']];
const SNACK_VON = 14;
const SNACK_BIS = 19;

function snackKarte(stand, tag, h) {
  if (tag !== h || !stand.hinweise.willkommen || stand.hinweise.snackWeg === h) return '';
  const stunde = new Date().getHours();
  if (stunde < SNACK_VON || stunde >= SNACK_BIS) return '';
  if ((stand.tage[h] || []).some((e) => e.z === 'nachmittags')) return '';
  return `<section class="karte snack" id="snack">
    <h3>🥜 Snack für den Nachmittag</h3>
    <p class="klein">Ein kleiner Snack jetzt hält gut bis zum Abendessen. Mit einem Tipp eingetragen:</p>
    <div class="chips">${SNACKS.map(([id, zeichen]) => {
      const l = NACH_ID.get(id);
      return l ? `<button type="button" class="chip" data-tun="snack-dazu" data-f="${id}">${zeichen} ${esc(l.n.split(' /')[0])} <small>${R.zahl(l.kcal)} kcal</small></button>` : '';
    }).join('')}</div>
    <button type="button" class="knopf leise klein-knopf" data-tun="snack-weg" id="snack-weg">Heute nicht</button>
  </section>`;
}

// --- Die Wette mit Tobi (v35) -----------------------------------------------------

/*
 * Tobi: „Kann man nicht iwie machen Uwe überweist mir 200€ und für jeden Tag
 * an dem er gewisse Ziele erreicht hat überweis Ich ihm 10€ zurück“ – „Kannst
 * ihm den Vorschlag ja als Pop up einspielen und er klickt ja oder nein“.
 * Rechnung in js/wette.js. Das Fenster kommt beim Öffnen, bis Uwe Ja oder
 * Nein sagt – ✕ heißt „später“, dann frühestens am nächsten Tag wieder.
 */
const geld = (n) => `${R.zahl(n)} €`;
const tausend = (n) => Math.round(n).toLocaleString('de-DE');

function wetteFaellig(stand, h) {
  return !stand.wette && stand.hinweise.willkommen && stand.hinweise.wetteGefragt !== h;
}

/*
 * Führung durch das Neue (v39) – Daten und Texte in js/fuehrung.js. Tobi:
 * „mach ihm n Pop up was in das fragt und wo er das eintragen soll und was
 * ihn durch die ganzen neuen Funktionen durchführt“. ✕ heißt „später“
 * (morgen wieder), „Zeig mir das“ springt hin und lässt auf „Heute“ eine
 * Karte zum Weitermachen, „Fertig“ führt zu Tobis Angebot, wenn es noch
 * offen ist.
 */
function fuehrungWeiterKarte(stand) {
  const f = stand.hinweise;
  if (f.fuehrungFertig || !f.fuehrungSchritt || ebene) return '';
  return `<section class="karte fu-weiter" id="fu-weiter">
    <p><strong>🧭 Führung durch das Neue</strong> – Schritt ${FU.schritt(stand) + 1} von ${FU.SCHRITTE.length}</p>
    <div class="reihe"><button type="button" class="knopf haupt" data-tun="fu-oeffnen">Weiter</button>
    <button type="button" class="knopf leise" data-tun="fu-fertig">Beenden</button></div>
  </section>`;
}

function shotHtml(stand) {
  const ml = stand.hinweise.ingwerMl;
  if (ml && !ebene.shotAendern) {
    const sache = FU.shotSache(ml);
    return `<div class="fu-shot" id="fu-shot" data-ml="${ml}">
      <p class="eingetragen-zeile">✓ Gespeichert: <strong>${esc(sache.n)}</strong>, ${esc(sache.p)} – ${esc(String(sache.zu).replace('.', ','))} g Zucker, ${R.zahl(sache.kcal)} kcal.</p>
      <p><strong>Wo du ihn einträgst:</strong> Immer wenn du einen trinkst, auf „Heute“ ＋ tippen und „Ingwer“ suchen – oder unter „⭐ Eigene“. Oder gleich hier:</p>
      <div class="reihe"><button type="button" class="knopf" data-tun="fu-shot-heute" id="fu-shot-heute">＋ Heute einen eintragen</button></div>
      <p><strong>Deine Antwort an die Ernährungsberatung:</strong></p>
      <blockquote class="fu-antwort" id="fu-antwort">${esc(FU.shotAntwort(ml))}</blockquote>
      <div class="reihe"><button type="button" class="knopf" data-tun="fu-shot-teilen" id="fu-shot-teilen">📤 Antwort teilen</button>
      <button type="button" class="knopf leise" data-tun="fu-shot-aendern">Menge ändern</button></div>
    </div>`;
  }
  return `<div class="fu-shot" id="fu-shot">
    <p>Deine Ernährungsberatung hat nachgefragt: Dein <strong>Ingwershot mit Kurkuma</strong> hat 7,5 g Zucker je 100 ml – <strong>wie groß ist eine Portion?</strong></p>
    <p class="leise">Schau aufs Fläschchen oder aufs Glas, aus dem du ihn trinkst.</p>
    <div class="chips" role="group" aria-label="Menge">${FU.SHOT_MENGEN.map((m) => `<button type="button" class="chip" data-tun="fu-ml" data-ml="${m}" aria-pressed="${ml === m}">${m} ml</button>`).join('')}</div>
    <form data-form="fu-ml" class="reihe">
      <label class="feld"><span>Andere Menge (ml)</span><input id="fu-ml-feld" inputmode="decimal" autocomplete="off" placeholder="z. B. 40" value="${ml && !FU.SHOT_MENGEN.includes(ml) ? ml : ''}"></label>
      <button type="submit" class="knopf">Speichern</button>
    </form>
    <p class="leise klein">Die App legt den Shot dann bei deinen Lebensmitteln an und schreibt dir die Antwort zum Weiterschicken.</p>
  </div>`;
}

function fuehrungHtml(stand) {
  const i = FU.schritt(stand);
  const s = FU.SCHRITTE[i];
  const letzter = i === FU.SCHRITTE.length - 1;
  const inhalt = s.id === 'shot' ? shotHtml(stand) : `<p>${esc(s.text)}</p>`;
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="fu-spaeter" aria-label="Später">✕</button>
      <h2>🧭 Neu in deiner App</h2>
    </div>
    <div class="ebene-inhalt" id="fuehrung" data-schritt="${s.id}">
      <p class="leise klein" id="fu-zaehler">Schritt ${i + 1} von ${FU.SCHRITTE.length}</p>
      <div class="fu-punkte" aria-hidden="true">${FU.SCHRITTE.map((_, n) => `<span class="${n === i ? 'an' : ''}"></span>`).join('')}</div>
      <h3>${esc(s.titel)}</h3>
      ${inhalt}
      ${s.seite ? '<button type="button" class="knopf leise breit" data-tun="fu-zeig" id="fu-zeig">👉 Zeig mir das</button>' : ''}
      <div class="reihe fu-nav">
        <button type="button" class="knopf leise" data-tun="fu-gehe" data-n="${i - 1}" ${i === 0 ? 'disabled' : ''} aria-label="Zurück">‹ Zurück</button>
        ${letzter ? '<button type="button" class="knopf haupt" data-tun="fu-fertig" id="fu-fertig">Fertig ✓</button>'
          : `<button type="button" class="knopf haupt" data-tun="fu-gehe" data-n="${i + 1}" id="fu-weiter-knopf">${s.id === 'shot' && !stand.hinweise.ingwerMl ? 'Später beantworten ›' : 'Weiter ›'}</button>`}
      </div>
      ${letzter ? '' : '<button type="button" class="knopf leise breit klein" data-tun="fu-fertig">Führung beenden</button>'}
    </div>`;
}

function fuehrungGehe(n) {
  if (!(n >= 0 && n < FU.SCHRITTE.length)) return;
  aendern((s) => { s.hinweise.fuehrungSchritt = n; });
  ebene.shotAendern = false;
  zeigeEbene();
  $('#ebene').scrollTo(0, 0);
}

function fuehrungZeigen() {
  const i = FU.schritt(lesen());
  const s = FU.SCHRITTE[i];
  // Beim nächsten Öffnen geht es mit dem nächsten Schritt weiter.
  aendern((st) => { st.hinweise.fuehrungSchritt = Math.min(i + 1, FU.SCHRITTE.length - 1); if (i + 1 >= FU.SCHRITTE.length) st.hinweise.fuehrungFertig = true; });
  schliesseEbene();
  if (s.sicht) zustand.ekSicht = s.sicht;
  wechsle(s.seite);
  const ziel = s.ziel && $(s.ziel);
  if (ziel) {
    ziel.scrollIntoView({ block: 'center' });
    ziel.classList.add('fu-hier');
    setTimeout(() => ziel.classList.remove('fu-hier'), 4000);
  }
  if (!lesen().hinweise.fuehrungFertig) meldung('Weiter mit der Führung: auf „Heute“ ganz oben.');
}

function fuehrungFertig() {
  aendern((s) => { s.hinweise.fuehrungFertig = true; delete s.hinweise.fuehrungSchritt; });
  // Tobis Angebot gleich danach, wenn Uwe noch nicht geantwortet hat – im
  // selben Fenster (Schließen ginge über history.back() und machte es gleich wieder zu).
  if (!lesen().wette) {
    if (ebene) { ebene = { art: 'wette' }; zeigeEbene(); $('#ebene').scrollTo(0, 0); } else oeffneEbene({ art: 'wette' });
    zeige();
    return;
  }
  schliesseEbene();
  zeige();
}

function shotSpeichern(ml) {
  if (!ml) return;
  const sache = FU.shotSache(ml);
  aendern((s) => {
    s.hinweise.ingwerMl = ml;
    s.eigene = [sache, ...s.eigene.filter((e) => e.id !== FU.SHOT_ID)];
  });
  ebene.shotAendern = false;
  zeigeEbene();
}

function shotHeute() {
  const ml = lesen().hinweise.ingwerMl;
  if (!ml) return;
  const sache = FU.shotSache(ml);
  const tag = heute();
  const id = neueId('e');
  aendern((s) => { (s.tage[tag] ||= []).push({ id, f: sache.id, n: sache.n, p: sache.p, m: 1, kcal: sache.kcal, kh: sache.kh, ei: sache.ei, zu: sache.zu, fe: sache.fe, ba: sache.ba, z: wannJetzt(tag) }); });
  meldung(`${sache.n} eingetragen (${String(sache.zu).replace('.', ',')} g Zucker).`, () => {
    aendern((s) => { s.tage[tag] = (s.tage[tag] || []).filter((e) => e.id !== id); });
    zeige();
  });
  zeige();
}

async function shotTeilen() {
  const ml = lesen().hinweise.ingwerMl;
  if (!ml) return;
  const text = FU.shotAntwort(ml);
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
  } catch (e) {
    if (e?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(text);
    meldung('Antwort kopiert – jetzt in die Mail oder Nachricht einfügen.');
  } catch {
    meldung('Kopieren ging nicht – bitte den Text oben abschreiben.');
  }
}

function wetteHtml() {
  const { einsatz, jeTag, tage, portionen, schritte } = WE.WETTE;
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="wette-spaeter" aria-label="Später">✕</button>
      <h2>💶 Ein Angebot von Tobi</h2>
    </div>
    <div class="ebene-inhalt" id="wette">
      <p>Tobi wettet mit dir – um dein eigenes Geld:</p>
      <ol class="wb-tipps">
        <li>Du überweist Tobi <strong>${geld(einsatz)}</strong>.</li>
        <li>Für jeden Tag, an dem du <strong>beides</strong> schaffst, bekommst du <strong>${geld(jeTag)}</strong> zurück:
          <br>🍎 ${portionen} Portionen Obst und Gemüse (zählt die App bei „5 am Tag“)
          <br>👟 ${tausend(schritte)} Schritte (von der Uhr)</li>
        <li>Das geht ${tage / 7} Wochen lang, ab morgen. Mit ${einsatz / jeTag} guten Tagen hast du alles wieder – was danach noch bei Tobi ist, behält er.</li>
      </ol>
      <p class="klein leise">Die App zählt mit, und Tobi sieht, wie viel er dir zurückzahlen muss – nicht mehr. Wie die Tage laufen, steht jeden Tag auf „Heute“.</p>
      <button type="button" class="knopf haupt gross-knopf" data-tun="wette-ja" id="wette-ja">Ja, ich mache mit</button>
      <button type="button" class="knopf leise breit" data-tun="wette-nein" id="wette-nein">Nein, danke</button>
    </div>`;
}

function wetteKarte(stand, tag, h) {
  const s = WE.wetteStand(stand, h);
  if (!s || tag !== h) return '';
  if (s.vorbei && R.abstand(s.ende, h) > 7) return '';
  const { einsatz, tage, portionen, schritte } = WE.WETTE;
  const kopf = `<h3>💶 Wette mit Tobi</h3>`;
  if (s.vorher) {
    return `<section class="karte wette" id="wette-karte">${kopf}
      <p class="klein" id="wette-text">Geht morgen los. Überweis Tobi bis dahin die ${geld(einsatz)} – dann zählt jeder Tag mit 🍎 ${portionen} und 👟 ${tausend(schritte)} Schritten.</p></section>`;
  }
  if (s.vorbei) {
    return `<section class="karte wette" id="wette-karte">${kopf}
      <p class="klein" id="wette-text"><strong>Fertig:</strong> ${s.okTage.length} von ${tage} Tagen geschafft – ${geld(s.zurueck)} zurück von Tobi.</p></section>`;
  }
  const t = s.heute;
  return `<section class="karte wette${t.ok ? ' voll' : ''}" id="wette-karte">${kopf}
    <p class="klein" id="wette-text">Tag ${s.tagNr} von ${tage} · <strong>${geld(s.zurueck)} zurück</strong>, noch ${geld(s.beiTobi)} bei Tobi</p>
    <p class="klein" id="wette-heute">Heute: 🍎 ${R.zahl(Math.min(t.portionen, portionen))} von ${portionen}${t.portionen >= portionen ? ' ✓' : ''} · 👟 ${tausend(t.schritte)} von ${tausend(schritte)}${t.schritte >= schritte ? ' ✓' : ''}${t.ok ? ' – <strong>heute geschafft 💶</strong>' : ''}</p>
    <p class="klein leise">Die Schritte kommen von der Uhr, manchmal etwas später.</p>
  </section>`;
}

function wetteAntworten(ja) {
  aendern((s) => { s.wette = WE.antworten(ja, heute()); });
  schliesseEbene();
  zeige();
  meldung(ja ? 'Abgemacht! Tobi sieht dein „Ja“. Morgen geht’s los.' : 'Alles klar – Tobi sieht dein „Nein“.');
  lebenszeichen();
}

function wochenblickFaellig(stand, h) {
  if (stand.hinweise.wochenblickAus || !stand.hinweise.willkommen) return null;
  if (stand.hinweise.wochenblick && R.abstand(stand.hinweise.wochenblick, h) < WOCHENBLICK_ABSTAND) return null;
  return W.blick(stand, h);
}

const datumPunkt = (t) => `${Number(t.slice(8))}.${Number(t.slice(5, 7))}.`;

function wochenblickHtml() {
  const b = ebene.b;
  const kopf = `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="wochenblick-ok" aria-label="Schließen">✕</button>
      <h2>📊 Deine Woche</h2>
    </div>`;
  if (!b) {
    return `${kopf}<div class="ebene-inhalt" id="wochenblick"><p>Dafür brauche ich mindestens 4 Tage mit Einträgen aus der letzten Woche. Trag ein paar Tage ein, dann steht hier, was gut lief, und ein paar Tipps.</p>
      <button type="button" class="knopf haupt gross-knopf" data-tun="wochenblick-ok" id="wochenblick-ok">OK</button></div>`;
  }
  const st = W.sterne(lesen(), heute());
  return `${kopf}
    <div class="ebene-inhalt" id="wochenblick">
      <p class="leise klein">${datumPunkt(b.von)} bis ${datumPunkt(b.bis)} · ${b.tage} Tage mit Einträgen</p>
      <ul class="wb-zahlen">
        <li>🍎 Obst und Gemüse: im Schnitt <strong>${R.zahl(b.schnittPortionen)} Portionen</strong> am Tag (Ziel ${W.ZIEL})</li>
        <li>⭐ Sterne: <strong>${b.tageFuenf}</strong>${st.serie >= 2 ? ` · gerade ${st.serie} Tage in Folge` : ''}</li>
        <li>🍰 Süßes an <strong>${b.suessTage} von ${b.tage}</strong> Tagen</li>
        <li>💪 Eiweiß: im Schnitt <strong>${R.zahl(b.eiweiss)} g</strong> am Tag</li>
      </ul>
      ${b.gut.length ? `<h3>Was gut lief</h3><ul class="punkte wb-gut">${b.gut.map((g) => `<li>✓ ${esc(g)}</li>`).join('')}</ul>` : ''}
      <h3>Tipps für diese Woche</h3>
      <ol class="wb-tipps">${b.tipps.map((t) => `<li data-tipp="${t.id}"><strong>${esc(t.titel)}</strong><br>${esc(t.text)}</li>`).join('')}</ol>
      <p class="klein leise">Für jeden Tag mit 5 Portionen Obst und Gemüse gibt's auf „Heute“ einen ⭐.</p>
      <button type="button" class="knopf haupt gross-knopf" data-tun="wochenblick-ok" id="wochenblick-ok">Los geht's</button>
      ${ebene.vonSelbst ? '<button type="button" class="knopf leise breit" data-tun="wochenblick-aus" id="wochenblick-aus">Nicht mehr von selbst zeigen</button>' : ''}
    </div>`;
}

// --- Einkaufsliste (v31) ---------------------------------------------------------

/*
 * Tobi: „Lass noch ne einkaufslisten Funktion ergänzen so wie in der app von
 * Amy und mir“ – die Liste aus Boxenstopp, für ein Handy (js/einkauf.js).
 */
const rezeptName = (rid) => (rid === VK.FRUEHSTUECK.id ? 'Frühstücks-Bowl' : VK.VORKOCHEN.find((r) => r.id === rid)?.kurz || 'Rezept');

function einkaufKnopf(stand, r) {
  const drauf = EK.rezepteDrauf(stand.einkauf).includes(r.id);
  const vorrat = r.vorrat?.length ? `<p class="klein leise" id="vk-vorrat">Aus dem Vorrat, kommt nicht auf die Liste: ${esc(r.vorrat.join(', '))}</p>` : '';
  return drauf
    ? `<div class="ek-rezept-knopf"><button type="button" class="knopf breit" data-tun="ek-seite" id="vk-ansehen">✓ Steht auf der Einkaufsliste – ansehen</button>
        <button type="button" class="knopf leise breit" data-tun="ek-rezept-runter" data-id="${esc(r.id)}" id="vk-runter">Von der Liste nehmen</button></div>${vorrat}`
    : `<button type="button" class="knopf breit" data-tun="ek-rezept-drauf" data-id="${esc(r.id)}" id="vk-drauf">🛒 Zutaten auf die Einkaufsliste</button>${vorrat}`;
}

function einkaufZeile(k, d, fertig = false) {
  const [m, ca] = EK.mengeTeile(k, d);
  const her = EK.herkunftText(d, rezeptName);
  return `<li class="ek-zeile${fertig ? ' fertig' : ''}" data-k="${esc(k)}">
    <button type="button" class="ek-haken" data-tun="ek-haken" data-k="${esc(k)}" aria-pressed="${fertig}" aria-label="${fertig ? 'Wieder auf die Liste' : 'Abhaken'}: ${esc(d.n)}">${fertig ? '✓' : ''}</button>
    <button type="button" class="ek-text" data-tun="ek-zeile" data-k="${esc(k)}">
      <span class="ek-name">${m ? `<strong>${esc(m)}</strong> ` : ''}${esc(d.n)}${ca ? `<span class="leise">${esc(ca)}</span>` : ''}</span>
      ${her ? `<small>${esc(her)}</small>` : ''}
    </button></li>`;
}

function seiteEinkauf(stand) {
  if (zustand.ekSicht === 'vorrat') return seiteVorrat(stand);
  const e = stand.einkauf;
  const gruppen = EK.nachBereichen(e);
  const wagen = EK.imWagen(e);
  const rezepte = EK.rezepteDrauf(e);
  return `
  <h2 class="seitentitel">Einkaufsliste</h2>
  ${ekUmschalter('liste', stand)}
  <form class="karte ek-dazu" data-form="einkauf" id="ek-form">
    <label for="ek-neu">Was brauchst du?</label>
    <div class="ek-feld">
      <input id="ek-neu" autocomplete="off" maxlength="80" placeholder="z. B. Bananen oder 2 kg Kartoffeln" enterkeyhint="done">
      <button type="submit" class="knopf haupt">Dazu</button>
    </div>
    <button type="button" class="knopf leise breit" data-tun="ek-rezept-suchen" id="ek-rezept-suchen">🍱 Ein Rezept zum Vorkochen aussuchen</button>
  </form>
  ${rezepte.length ? `<section class="karte" id="ek-rezepte"><h3>Für diese Rezepte</h3><ul class="ek-rezepte">${rezepte.map((rid) => `<li><span>🍱 ${esc(rezeptName(rid))}</span><button type="button" class="knopf leise" data-tun="ek-rezept-runter" data-id="${esc(rid)}">Runter</button></li>`).join('')}</ul></section>` : ''}
  ${gruppen.length ? gruppen.map((g) => `
    <section class="karte ek-bereich" data-bereich="${g.bereich.id}">
      <h3>${g.bereich.z} ${esc(g.bereich.name)}${g.bereich.hinweis ? ` <small class="leise">${esc(g.bereich.hinweis)}</small>` : ''}</h3>
      <ul class="ek-liste">${g.eintraege.map(([k, d]) => einkaufZeile(k, d)).join('')}</ul>
    </section>`).join('') : `<section class="karte hinweis" id="ek-leer"><p>${wagen.length ? '✓ Alles im Wagen.' : 'Die Liste ist leer.'}</p><p class="klein">Oben eintippen, was du brauchst – oder ein Rezept zum Vorkochen aussuchen: „🛒 Zutaten auf die Einkaufsliste“ setzt alles drauf, was du dafür kaufen musst.</p></section>`}
  ${wagen.length ? `<details class="karte" id="ek-wagen"><summary>✓ Im Wagen (${wagen.length})</summary>
    <ul class="ek-liste">${wagen.map(([k, d]) => einkaufZeile(k, d, true)).join('')}</ul>
    <button type="button" class="knopf breit" data-tun="ek-in-vorrat" id="ek-in-vorrat">🏠 Gekauftes in den Vorrat</button>
    <button type="button" class="knopf leise breit" data-tun="ek-erledigt-weg" id="ek-erledigt-weg">Erledigtes von der Liste nehmen</button>
  </details>` : ''}
  ${gruppen.length ? `<div class="ek-unten">
    <button type="button" class="knopf breit" data-tun="ek-teilen" id="ek-teilen">📤 Liste teilen</button>
    <button type="button" class="knopf leise breit" data-tun="ek-leeren" id="ek-leeren">Liste leeren</button>
  </div>
  <p class="klein leise">Eine Zeile antippen: Menge ändern, in einen anderen Bereich schieben oder löschen. Die Liste bleibt auf diesem Handy und geht auch ohne Internet.</p>` : ''}`;
}

// --- Vorrat (v37): was zu Hause ist, und was sich daraus kochen lässt -------

const ekUmschalter = (sicht, stand) => `<div class="chips ek-sicht" role="group" aria-label="Ansicht">
    <button type="button" class="chip" data-tun="ek-sicht" data-sicht="liste" id="sicht-liste" aria-pressed="${sicht === 'liste'}">🛒 Einkaufsliste</button>
    <button type="button" class="chip" data-tun="ek-sicht" data-sicht="vorrat" id="sicht-vorrat" aria-pressed="${sicht === 'vorrat'}">🏠 Zu Hause${stand.vorrat.length ? ` (${stand.vorrat.length})` : ''}</button>
  </div>`;

const vrNamenlos = (e) => e.nachsehen || /^Strichcode \d+$/.test(e.n);
const vrEilt = (halt) => halt && ['weg', 'heute', 'bald'].includes(halt.stufe);

function vorratZeile(e, h) {
  const halt = VR.haltbar(e.ab, h);
  const teile = [e.menge, halt?.text, e.nachsehen ? 'der Name kommt, sobald Netz da ist' : ''].filter(Boolean);
  return `<li class="vr-zeile${halt ? ` vr-${halt.stufe}` : ''}" data-id="${esc(e.id)}">
    <button type="button" class="ek-text" data-tun="vr-zeile" data-id="${esc(e.id)}">
      <span class="ek-name">${vrEilt(halt) ? '⏰ ' : ''}${esc(e.n)}</span>${teile.length ? `<small>${esc(teile.join(' · '))}</small>` : ''}
    </button>
    <button type="button" class="knopf leise vr-aus" data-tun="vr-weg" data-id="${esc(e.id)}" aria-label="Verbraucht: ${esc(e.n)}">✓ Weg</button></li>`;
}

const zutatenZahl = (n) => `${n} ${n === 1 ? 'Zutat' : 'Zutaten'}`;

function vorratRezepteHtml(stand, h) {
  if (!stand.vorrat.length) return '';
  const liste = VR.rezepte(stand.vorrat, h);
  if (!liste.length) {
    return `<section class="karte hinweis" id="vr-rezepte"><h3>🍳 Daraus kochen</h3>
      <p class="klein">Noch passt keins der ${VK.VK_SACHEN.length} Rezepte zum Vorkochen. Trag ein, was an Fleisch, Gemüse, Reis oder Nudeln da ist – dann stehen hier Vorschläge.</p></section>`;
  }
  return `<section class="karte" id="vr-rezepte"><h3>🍳 Daraus kochen</h3>
    <p class="klein leise">Rezepte zum Vorkochen, nach dem, was da ist – was bald abläuft, zuerst. Öl, Gewürze und Brühe zählen als da.</p>
    <ul class="vr-rezepte">${liste.map((x) => {
    const alle = x.da.length + x.fehlt.length;
    return `<li class="vr-rezept" data-id="${esc(x.r.id)}">
      <button type="button" class="sache vk-sache" data-tun="vk-idee" data-id="vk-${esc(x.r.id)}">${vkBild(x.r, 'klein')}<span class="sache-name">${esc(x.r.n)}<small>${x.fehlt.length ? `${x.da.length} von ${zutatenZahl(alle)} da` : 'Alles da'}${x.bald.length ? ` · verbraucht ${esc(x.bald.join(', '))}` : ''}</small></span></button>
      ${x.fehlt.length ? `<p class="klein vr-fehlt">Fehlt: ${esc(x.fehlt.map((z) => VR.ZUTAT.get(z.k)?.n || z.n).join(', '))}</p>
      <button type="button" class="knopf leise" data-tun="vr-fehlt" data-id="${esc(x.r.id)}">🛒 Fehlendes auf die Einkaufsliste</button>` : ''}</li>`;
  }).join('')}</ul></section>`;
}

function seiteVorrat(stand) {
  const h = heute();
  const liste = VR.sortiert(stand.vorrat);
  const hier = new Set(stand.vorrat.map((e) => e.k).filter(Boolean));
  const chip = (z) => `<button type="button" class="chip" data-tun="vr-chip" data-k="${esc(z.k)}" aria-pressed="${hier.has(z.k)}">${esc(z.n)}</button>`;
  return `
  <h2 class="seitentitel">Zu Hause</h2>
  ${ekUmschalter('vorrat', stand)}
  <form class="karte ek-dazu" data-form="vorrat" id="vr-form">
    <label for="vr-neu">Was hast du zu Hause?</label>
    <div class="ek-feld">
      <input id="vr-neu" autocomplete="off" maxlength="80" placeholder="z. B. Hähnchenbrust oder 2 Dosen Mais" enterkeyhint="done">
      <button type="submit" class="knopf haupt">Dazu</button>
    </div>
    <label class="vr-ab" for="vr-ab">Haltbar bis <span class="leise klein">(wenn du magst)</span></label>
    <input type="date" id="vr-ab" class="vr-datum">
    <button type="button" class="knopf leise breit" data-tun="vr-scan" id="vr-scan">${SYMBOL.strich} Strichcode scannen</button>
  </form>
  <details class="karte" id="vr-schnell"${!stand.vorrat.length || zustand.vrSchnell ? ' open' : ''}><summary>Schnell antippen: Zutaten aus den Rezepten</summary>
    <div class="chips">${VR.ZUTATEN.slice(0, 30).map(chip).join('')}</div>
    <details class="vr-mehr"${zustand.vrSchnell === 'mehr' ? ' open' : ''}><summary>Noch ${VR.ZUTATEN.length - 30} mehr</summary><div class="chips">${VR.ZUTATEN.slice(30).map(chip).join('')}</div></details>
  </details>
  ${liste.length ? `<section class="karte" id="vr-liste"><h3>Im Haus (${liste.length})</h3>
    <ul class="ek-liste vr-liste">${liste.map((e) => vorratZeile(e, h)).join('')}</ul>
    <button type="button" class="knopf leise breit" data-tun="vr-teilen" id="vr-teilen">📤 Teilen</button>
    <p class="klein leise">Antippen: Datum, Menge oder Name ändern. „✓ Weg“, wenn es aufgebraucht ist.</p></section>`
    : `<section class="karte hinweis" id="vr-leer"><p>Noch nichts eingetragen.</p>
    <p class="klein">Tipp ein, was im Kühlschrank und im Schrank ist, scann den Strichcode – oder tipp oben die Zutaten an. Darunter stehen dann Rezepte, die du daraus kochen kannst.</p></section>`}
  ${vorratRezepteHtml(stand, h)}
  ${vorratKiHtml(stand)}
  <p class="klein leise">Der Vorrat bleibt auf diesem Handy und geht auch ohne Internet.</p>`;
}

function vorratEbeneHtml(stand) {
  const e = stand.vorrat.find((x) => x.id === ebene.id);
  if (!e) return '';
  const halt = VR.haltbar(e.ab, heute());
  const ohne = vrNamenlos(e);
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>${esc(e.n)}</h2>
    </div>
    <form class="ebene-inhalt formular" data-form="vr-aendern">
      ${ebene.hinweis ? `<p class="karte hinweis" id="vr-hinweis" role="status">${esc(ebene.hinweis)}</p>` : ''}
      <label>Name<input id="vr-name" autocomplete="off" maxlength="80" value="${esc(ohne ? '' : e.n)}" placeholder="${esc(ohne ? 'z. B. Kidneybohnen' : e.n)}"></label>
      <label>Haltbar bis<input type="date" id="vr-datum" value="${esc(e.ab || '')}"></label>
      ${halt ? `<p class="klein" id="vr-halt">${esc(halt.text)}${halt.stufe === 'weg' ? '. „Mindestens haltbar bis“ heißt oft: noch gut – anschauen, riechen, probieren. Bei „zu verbrauchen bis“ (Hackfleisch, Geflügel) nicht mehr essen.' : ''}</p>` : ''}
      <label>Menge<input id="vr-menge" autocomplete="off" maxlength="30" value="${esc(e.menge || '')}" placeholder="z. B. 500 g, 2 Dosen"></label>
      <button type="submit" class="knopf haupt gross-knopf">Speichern</button>
      <button type="button" class="knopf gefahr" data-tun="vr-loeschen" id="vr-loeschen">Verbraucht – aus dem Vorrat</button>
    </form>`;
}

/** Auf der Startseite: was in den nächsten zwei Tagen abläuft, und ein Rezept dafür. */
function vorratKarte(stand, tag, h) {
  if (tag !== h || !stand.vorrat.length) return '';
  const eilt = VR.bald(stand.vorrat, h);
  if (!eilt.length) return '';
  const idee = VR.rezepte(stand.vorrat, h, 1)[0];
  return `<section class="karte" id="vorrat-karte"><h3>⏰ Bald aufbrauchen</h3>
    <ul class="vr-bald-liste">${eilt.slice(0, 4).map((e) => `<li>${esc(e.n)} <span class="leise">– ${esc(VR.haltbar(e.ab, h).text)}</span></li>`).join('')}</ul>
    ${idee?.bald.length ? `<button type="button" class="sache vk-sache" data-tun="vk-idee" data-id="vk-${esc(idee.r.id)}" id="vorrat-idee">${vkBild(idee.r, 'klein')}<span class="sache-name">Idee: ${esc(idee.r.n)}<small>${idee.fehlt.length ? `${idee.da.length} von ${zutatenZahl(idee.da.length + idee.fehlt.length)} da` : 'Alles da'}</small></span></button>` : ''}
    <button type="button" class="knopf leise breit" data-tun="vr-zeigen" id="vr-zeigen">🏠 Zum Vorrat</button>
  </section>`;
}

// --- Aufgabe der Woche (v38): Hausaufgaben aus der Ernährungsberatung --------

const TELLER_BILD = `<svg class="teller-bild" viewBox="0 0 120 120" role="img" aria-label="Teller: die Hälfte Gemüse, ein Viertel Eiweiß, ein Viertel Beilage">
  <path class="teller-gemuese" d="M60 60 L60 5 A55 55 0 0 0 60 115 Z"/>
  <path class="teller-eiweiss" d="M60 60 L60 5 A55 55 0 0 1 115 60 Z"/>
  <path class="teller-beilage" d="M60 60 L115 60 A55 55 0 0 1 60 115 Z"/>
  <text x="31" y="58">½</text><text x="18" y="70">Gemüse</text>
  <text x="80" y="34">¼</text><text x="70" y="45">Eiweiß</text>
  <text x="80" y="82">¼</text><text x="69" y="93">Beilage</text>
</svg>`;

const TAG_KURZ = (tag) => R.datumKurz(tag).slice(0, 2);

/** Was in seinen Einträgen zur Aufgabe steht – nur zeigen, nicht bewerten. */
function portionWahlHtml(stand, h) {
  const heuteWahl = stand.aufgaben.portion[h] || {};
  const liste = stand.tage[h] || [];
  const p = AU.portionWoche(stand.aufgaben.portion, h);
  return `<p class="klein"><strong>Nach dem Essen kurz einschätzen – hätte weniger gereicht?</strong></p>
    <div class="portion-wahl" id="portion-heute">${AU.HAUPT.map(([z, name]) => `<div class="portion-zeile" data-z="${z}"><span>${name}${liste.some((e) => e.z === z) ? '' : ' <small class="leise">(noch nichts eingetragen)</small>'}</span>
      <div class="chips" role="group" aria-label="${name}">${AU.PORTION_WAHL.map(([id, text]) => `<button type="button" class="chip" data-tun="portion" data-z="${z}" data-w="${id}" aria-pressed="${heuteWahl[z] === id}">${text}</button>`).join('')}</div></div>`).join('')}</div>
    <p class="klein leise" id="portion-woche">Letzte 7 Tage: ${p.passt}× passte · ${p.zuviel}× zu viel · ${p.zuwenig}× zu wenig</p>`;
}

function baukastenHtml(stand) {
  const bk = stand.aufgaben.baukasten;
  return `<div class="baukasten" id="baukasten"><p class="klein"><strong>Deine eigenen Baukästen</strong> – was dir schmeckt und satt macht:</p>
    ${AU.HAUPT.map(([z, name]) => `<div class="bk-mahlzeit" data-z="${z}"><p class="klein"><strong>${name}</strong></p>
      ${(bk[z] || []).length ? `<ul class="aufgabe-liste">${bk[z].map((t, i) => `<li>${esc(t)} <button type="button" class="knopf-klein" data-tun="bk-weg" data-z="${z}" data-i="${i}" aria-label="Entfernen">✕</button></li>`).join('')}</ul>` : ''}
      <form data-form="bk-neu" data-z="${z}" class="reihe bk-form"><label class="unsichtbar" for="bk-${z}">Neuer Baukasten ${name}</label>
        <input id="bk-${z}" maxlength="80" autocomplete="off" placeholder="z. B. ${z === 'morgens' ? 'Skyr + Haferflocken + Beeren + Nüsse' : z === 'mittags' ? 'Hähnchen + Reis + Brokkoli' : 'Rührei + Vollkornbrot + Tomate'}">
        <button type="submit" class="knopf">＋</button></form></div>`).join('')}
  </div>`;
}

function zeitenHtml(stand, h) {
  const woche = AU.zeitenWoche(stand, h);
  const s = AU.abstandSchnitt(woche);
  const zelle = (min, an) => `<td class="${an ? 'an' : ''}">${min !== null ? AU.uhrText(min) : an ? '●' : '·'}</td>`;
  const mw = AU.mahlzeitenWoche(stand, h);
  return `<table class="mahlzeiten-woche" id="mahlzeiten-woche"><thead><tr><th></th>${woche.map((d) => `<th>${TAG_KURZ(d.tag)}</th>`).join('')}</tr></thead><tbody>
      ${AU.HAUPT.map(([z, name]) => `<tr><th>${name}</th>${woche.map((d, i) => zelle(d[z], mw[i][z])).join('')}</tr>`).join('')}
      <tr><th>Zwischendurch</th>${mw.map((d) => `<td>${d.zwischendurch || ''}</td>`).join('')}</tr></tbody></table>
    <p class="klein" id="abstand-schnitt">${s ? `Abstand zwischen den Hauptmahlzeiten im Schnitt <strong>${AU.uhrText(s.schnitt)} Stunden</strong> – ${s.imRahmen} von ${s.anzahl} im Rahmen von 4–5 Stunden.` : 'Wenn du beim Essen einträgst, merkt sich die App die Uhrzeit – dann stehen hier die Zeiten und Abstände.'}</p>
    <p class="klein leise">Uhrzeit = wann du eingetragen hast (nur was zur Mahlzeit passt; Nachgetragenes zählt als ●). „Zwischendurch“ ist alles, was du nachmittags einträgst.</p>`;
}

function aufgabeHelfer(stand, a, w, h, voll = false) {
  if (a.id === 'portion') {
    const g = AU.groesstePortionen(stand, h);
    const wahl = portionWahlHtml(stand, h);
    if (!g.length) return `${wahl}<p class="klein leise">Sobald du einträgst, stehen hier deine größten Portionen der letzten sieben Tage.</p>`;
    return `${wahl}<p class="klein"><strong>Deine größten Portionen</strong> (letzte 7 Tage):</p>
      <ul class="aufgabe-liste">${g.map((e) => `<li>${esc(e.n)}${e.p ? ` <span class="leise">(${e.m !== 1 ? `${R.menge(e.m)} × ` : ''}${esc(e.p)})</span>` : ''} – ${R.zahl(e.kcal)} kcal</li>`).join('')}</ul>`;
  }
  if (a.id === 'teller') {
    const heuteHaken = stand.aufgaben.teller[h] || [];
    const zahl = AU.tellerWoche(stand.aufgaben.teller, w, h);
    return `<div class="teller-zeile">${TELLER_BILD}
      <div><p class="klein"><strong>Heute so ein Teller?</strong></p>
      <div class="chips" role="group" aria-label="Teller heute">${AU.TELLER_ZEITEN.map((z) => `<button type="button" class="chip" data-tun="teller" data-z="${z}" aria-pressed="${heuteHaken.includes(z)}">${z === 'mittags' ? 'Mittag' : 'Abend'} ✓</button>`).join('')}</div>
      <p class="klein leise" id="teller-woche">Diese Woche: ${zahl} Teller nach dem Prinzip</p></div></div>`;
  }
  if (a.id === 'eiweiss') {
    const je = AU.eiweissJeMahlzeit(stand.tage[h] || []);
    return `<p class="klein"><strong>Heute eingetragen:</strong></p>
      <ul class="aufgabe-liste" id="eiweiss-heute">${je.map((m) => `<li>${m.name}: ${m.eingetragen ? `${R.zahl(m.ei)} g Eiweiß${m.quellen.length ? ` <span class="leise">(${esc(m.quellen.join(', '))})</span>` : ''}` : '<span class="leise">noch nichts</span>'}</li>`).join('')}</ul>
      <p class="klein leise">Viele Beratungen nennen als Richtwert 20 bis 30 g je Hauptmahlzeit.</p>
      ${voll ? `<p class="klein"><strong>Im Schnitt der letzten 7 Tage:</strong></p>
      <ul class="aufgabe-liste" id="eiweiss-woche">${AU.eiweissWoche(stand, h).map((m) => `<li>${m.name}: ${m.tage ? `${R.zahl(m.schnitt)} g${m.quellen.length ? ` <span class="leise">(meist ${esc(m.quellen.join(', '))})</span>` : ''}` : '<span class="leise">nicht eingetragen</span>'}</li>`).join('')}</ul>` : ''}`;
  }
  if (a.id === 'baukasten') {
    const beispiele = `<ul class="aufgabe-liste">${a.beispiele.map(([m, b]) => `<li><strong>${m}:</strong> ${esc(b)}</li>`).join('')}</ul>`;
    const zahl = Object.values(stand.aufgaben.baukasten).reduce((n, l) => n + l.length, 0);
    return voll ? `${beispiele}${baukastenHtml(stand)}` : `${beispiele}<p class="klein leise">${zahl ? `${zahl} eigene Baukästen gespeichert.` : 'Unter „Mehr dazu“ legst du deine eigenen Baukästen an.'}</p>`;
  }
  if (a.id === 'bewegung') {
    const n = AU.sportTage(stand, h);
    return `<p class="klein" id="sport-tage">Letzte 7 Tage: ${n ? `${n} ${n === 1 ? 'Tag' : 'Tage'} mit Sport` : 'noch kein Sport eingetragen'}.</p>
      <button type="button" class="knopf leise" data-tun="seite" data-seite="sport">🤸 Zum Sport</button>`;
  }
  if (a.id === 'regelmaessig') return zeitenHtml(stand, h);
  return '';
}

function aufgabeKarte(stand, tag, h) {
  if (tag !== h || stand.hinweise.aufgabenAus || AU.fertig(h)) return '';
  const w = AU.woche(h);
  const a = AU.AUFGABEN[w];
  return `<section class="karte aufgabe" id="aufgabe-karte" data-aufgabe="${a.id}">
    <h3>📝 Aufgabe der Woche <small class="leise">· ${w + 1} von ${AU.AUFGABEN.length}</small></h3>
    <p><strong>${esc(a.titel)}</strong></p>
    <p class="klein">${esc(a.text)}</p>
    ${aufgabeHelfer(stand, a, w, h)}
    <div class="reihe">
      <button type="button" class="knopf leise" data-tun="aufgabe-zeigen" data-w="${w}" id="aufgabe-mehr">Mehr dazu</button>
      <button type="button" class="knopf leise" data-tun="hinweis-weg" data-hinweis="aufgabenAus">Ausblenden</button>
    </div>
  </section>`;
}

/** Nach einer Änderung an den Aufgaben: Karte und, wenn offen, das Fenster neu zeichnen. */
function aufgabeNeu() {
  zeige();
  if (ebene?.art === 'aufgabe') { notizSichern(); zeigeEbene(); }
}

/** Text teilen (Handy) oder kopieren. */
async function textTeilen(text, titel) {
  try {
    if (navigator.share) { await navigator.share({ title: titel, text }); return; }
  } catch (e) {
    if (e?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(text);
    meldung('Kopiert – jetzt in die Mail oder Nachricht einfügen.');
  } catch {
    meldung('Kopieren ging nicht – bitte den Text markieren und kopieren.');
  }
}

function terminHtml(stand) {
  const text = AU.terminText(stand, heute());
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>📋 Für den nächsten Termin</h2>
    </div>
    <div class="ebene-inhalt" id="termin">
      <p class="klein leise">Deine Aufgaben mit dem, was die App dazu weiß, und deinen Notizen – zum Mitnehmen, Teilen oder Vorlesen.</p>
      <pre class="termin-text" id="termin-text">${esc(text)}</pre>
      <div class="reihe"><button type="button" class="knopf haupt" data-tun="termin-teilen" id="termin-teilen">📤 Teilen</button>
      <button type="button" class="knopf leise" data-tun="protokoll" id="termin-protokoll">📋 Ernährungsprotokoll dazu</button></div>
    </div>`;
}

function aufgabeHtml(stand) {
  const h = heute();
  const w = Math.max(0, Math.min(AU.AUFGABEN.length - 1, ebene.w));
  const a = AU.AUFGABEN[w];
  const jetzt = AU.woche(h);
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>Aufgabe ${w + 1} von ${AU.AUFGABEN.length}</h2>
    </div>
    <div class="ebene-inhalt" id="aufgabe-ebene" data-aufgabe="${a.id}">
      <p class="klein leise">Aus der Ernährungsberatung: Schritt für Schritt, eine Aufgabe je Woche.${w === jetzt && !AU.fertig(h) ? ' Das ist die von dieser Woche.' : ''}</p>
      <h3>${esc(a.titel)}</h3>
      <p>${esc(a.text)}</p>
      <ul class="aufgabe-tipps">${a.tipps.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${a.id === 'baukasten' ? TELLER_BILD : ''}
      ${aufgabeHelfer(stand, a, w, h, true)}
      <label class="feld aufgabe-notiz"><span>📝 Meine Notiz dazu – für den nächsten Termin</span>
        <textarea id="aufgabe-notiz" data-id="${a.id}" rows="3" maxlength="1500" placeholder="Was ist dir aufgefallen? Was war schwer, was ging gut?">${esc(stand.aufgaben.notizen[a.id] || '')}</textarea></label>
      <button type="button" class="knopf breit" data-tun="aufgaben-termin" id="aufgaben-termin">📋 Für den nächsten Termin</button>
      <div class="reihe aufgabe-blaettern">
        <button type="button" class="knopf leise" data-tun="aufgabe-zeigen" data-w="${w - 1}" ${w === 0 ? 'disabled' : ''} aria-label="Aufgabe davor">‹ Davor</button>
        <button type="button" class="knopf leise" data-tun="aufgabe-zeigen" data-w="${w + 1}" ${w === AU.AUFGABEN.length - 1 ? 'disabled' : ''} aria-label="Nächste Aufgabe">Danach ›</button>
      </div>
    </div>`;
}


// --- KI-Rezepte aus allem, was da ist (v38) ----------------------------------

let vrKiLaeuft = false;
let vrKiFehler = '';

function kiRezeptHtml(r, i) {
  const werte = `je Portion ${R.zahl(r.kcal)} kcal · ${R.zahl(r.kh)} g Kohlenhydrate · ${R.zahl(r.ei)} g Eiweiß · ${R.zahl(r.zucker)} g Zucker · ${R.zahl(r.fett)} g Fett · ${R.zahl(r.ballast)} g Ballaststoffe`;
  return `<li class="vr-ki-rezept" data-i="${i}">
    <h4>${esc(r.name)}</h4>
    <p class="klein leise">${r.portionen} ${r.portionen === 1 ? 'Portion' : 'Portionen'}${r.minuten ? ` · etwa ${R.zahl(r.minuten)} Min.` : ''}${r.gemuese ? ` · 🥦 ${R.zahl(r.gemuese)} ${r.gemuese === 1 ? 'Portion' : 'Portionen'} Gemüse/Obst je Teller` : ''}</p>
    <p class="klein">${werte}</p>
    <details><summary>Zutaten und so geht’s</summary>
      <ul class="vr-ki-zutaten">${r.zutaten.map((z) => `<li>${z.aus_vorrat ? '✓ ' : ''}${z.menge ? `${esc(z.menge)} ` : ''}${esc(z.name)}</li>`).join('')}</ul>
      ${r.schritte.length ? `<ol class="vr-ki-schritte">${r.schritte.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    </details>
    ${r.fehlt.length ? `<p class="klein vr-fehlt">Fehlt: ${esc(r.fehlt.join(', '))}</p>` : '<p class="klein vr-fehlt">Alles da.</p>'}
    <div class="reihe">
      <button type="button" class="knopf haupt" data-tun="vr-ki-essen" data-i="${i}">＋ Gegessen</button>
      ${r.fehlt.length ? `<button type="button" class="knopf leise" data-tun="vr-ki-fehlt" data-i="${i}">🛒 Fehlendes auf die Liste</button>` : ''}
    </div>
  </li>`;
}

function vorratKiHtml(stand) {
  if (!K.kiAn() || !stand.vorrat.length) return '';
  const kopf = '<h3>✨ Mit der KI: Rezepte aus allem, was da ist</h3>';
  if (!K.kiCode()) return `<section class="karte" id="vr-ki">${kopf}${freischaltenHtml()}</section>`;
  const w = stand.kochenWartet;
  const ki = stand.kochenKi;
  const status = vrKiLaeuft ? '<p class="karte hinweis" id="vr-ki-status" role="status">✨ Die KI sucht Rezepte … meist 10 bis 40 Sekunden.</p>'
    : w ? `<div class="karte hinweis" id="vr-ki-wartet" role="status"><p>⏳ <strong>Wartet auf Netz</strong> – die Rezepte kommen von selbst, sobald das Handy wieder online ist.</p>
        <button type="button" class="knopf leise" data-tun="vr-ki-nicht" id="vr-ki-nicht">Nicht senden</button></div>`
      : '';
  return `<section class="karte" id="vr-ki">${kopf}
    <p class="klein leise">Auch mit Brot, Käse, Eiern und allem anderen – nach dem Tellerprinzip (½ Gemüse, ¼ Eiweiß, ¼ Beilage). An die KI gehen nur die Namen und Mengen aus deinem Vorrat.</p>
    <form data-form="vr-ki" class="vr-ki-form">
      <label for="vr-wunsch">Worauf hast du Lust? <span class="leise klein">(wenn du magst)</span></label>
      <input id="vr-wunsch" autocomplete="off" maxlength="200" placeholder="z. B. Abendessen, schnell, ohne Fleisch" value="${esc(w?.wunsch || '')}">
      <button type="submit" class="knopf haupt breit" id="vr-ki-los"${vrKiLaeuft || w ? ' disabled' : ''}>✨ 3 Rezepte vorschlagen</button>
    </form>
    ${status}
    ${vrKiFehler ? `<p class="fehler" role="alert" id="vr-ki-fehler">${esc(vrKiFehler)}</p>` : ''}
    ${ki ? `<ul class="vr-ki-liste" id="vr-ki-liste">${ki.rezepte.map(kiRezeptHtml).join('')}</ul>
      <p class="klein leise">Vorgeschlagen ${ki.am === heute() ? 'heute' : `am ${esc(R.datumKurz(ki.am))}`}. Die Nährwerte sind geschätzt.${ki.hinweis ? ` ${esc(ki.hinweis)}` : ''}</p>` : ''}
  </section>`;
}

const vorratNeuZeigen = () => { if (!ebene) zeige(); };

/*
 * Die Anfrage an die KI. Ohne Netz bleibt sie vorgemerkt (stand.kochenWartet)
 * und geht von selbst, sobald Netz da ist – beim Ereignis „online“ und beim
 * nächsten Start; geschickt wird der Vorrat, wie er dann ist. Nie doppelt:
 * Solange eine Anfrage läuft, startet keine zweite, und nach der Antwort ist
 * die Vormerkung weg.
 */
async function kochenFragen() {
  const st = lesen();
  const w = st.kochenWartet;
  if (vrKiLaeuft || !w || !K.kiAn() || !K.kiCode()) return;
  const vorrat = VR.fuerKi(st.vorrat, heute());
  if (!vorrat.length) {
    aendern((s) => { delete s.kochenWartet; });
    vrKiFehler = 'Im Vorrat ist nichts, was noch gut ist.';
    vorratNeuZeigen();
    return;
  }
  if (navigator.onLine === false) { vorratNeuZeigen(); return; }
  vrKiLaeuft = true;
  vrKiFehler = '';
  vorratNeuZeigen();
  try {
    const d = await K.kiFragen({ art: 'kochen', vorrat, wunsch: w.wunsch });
    const ki = VR.kiRezepteOrdnen({ ...(d?.kochen || {}), am: heute() });
    if (!ki) throw new Error('Die KI hat keine Rezepte geschickt. Bitte noch einmal versuchen.');
    aendern((s) => { s.kochenKi = ki; delete s.kochenWartet; });
  } catch (e) {
    // Keine Verbindung: bleibt vorgemerkt. Alles andere: Bescheid sagen, nicht still wiederholen.
    if (!/^Keine Verbindung/.test(e?.message || '')) {
      vrKiFehler = e?.message || 'Das hat nicht geklappt.';
      aendern((s) => { delete s.kochenWartet; });
    }
  } finally {
    vrKiLaeuft = false;
  }
  vorratNeuZeigen();
}

function kochenVormerken() {
  const wunsch = ($('#vr-wunsch')?.value || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  vrKiFehler = '';
  aendern((s) => { s.kochenWartet = { wunsch, at: Date.now() }; });
  zeige();
  kochenFragen();
}

/** Ein Rezept der KI als eigenes Gericht (einmal gemerkt) – und gleich zum Eintragen. */
function kiRezeptEssen(i) {
  const r = lesen().kochenKi?.rezepte[i];
  if (!r) return;
  let id = lesen().eigene.find((e) => e.n === r.name && e.quelle === 'ki-vorrat')?.id;
  if (!id) {
    id = neueId('eigen');
    aendern((s) => {
      s.eigene.unshift({ id, n: r.name, p: '1 Portion', kcal: Math.round(r.kcal), kh: Math.round(r.kh), ei: Math.round(r.ei), zu: Math.round(r.zucker), fe: Math.round(r.fett), ba: Math.round(r.ballast), quelle: 'ki-vorrat', hinweis: 'Aus dem Vorrat vorgeschlagen – Werte geschätzt.' });
    });
  }
  const tag = heute();
  oeffneEbene({ art: 'sache', tag, z: wannJetzt(tag), q: '', bereich: null, zuletzt: null, id, m: 1, gramm: '' });
}

/** Ändern mit Rückgängig: Vorrat und Einkaufsliste werden gemerkt. */
function vorratAendern(fn, text) {
  const vorher = JSON.stringify({ v: lesen().vorrat, e: lesen().einkauf });
  let erg;
  aendern((s) => { erg = fn(s); });
  if (ebene?.art === 'vorrat') schliesseEbene();
  zeige();
  const t = typeof text === 'function' ? text(erg) : text;
  if (t) {
    meldung(t, () => {
      const alt = JSON.parse(vorher);
      aendern((s) => { s.vorrat = VR.vorratOrdnen(alt.v); s.einkauf = EK.einkaufOrdnen(alt.e); });
      zeige();
    });
  }
  return erg;
}

function vorratDazu() {
  const feld = $('#vr-neu');
  const { n, menge } = VR.eingabeLesen(feld.value);
  const ab = $('#vr-ab')?.value || '';
  if (!n) { feld.focus(); return; }
  let erg = null;
  aendern((s) => { erg = VR.dazu(s.vorrat, { n, menge, ab }, neueId('vr')); });
  zeige();
  if (erg.was === 'neu') {
    meldung(`${erg.e.n} ist im Vorrat.`, () => {
      aendern((s) => { s.vorrat = s.vorrat.filter((x) => x.id !== erg.e.id); });
      zeige();
    });
  } else if (erg.was === 'schon') meldung(`${erg.e.n} steht schon drin.`);
  else if (erg.was === 'voll') meldung('Der Vorrat ist voll – erst Verbrauchtes herausnehmen.');
  $('#vr-neu')?.focus({ preventScroll: true });
}

function vorratSpeichern() {
  const id = ebene.id;
  const name = $('#vr-name').value;
  const ab = $('#vr-datum').value;
  const menge = $('#vr-menge').value.replace(/\s+/g, ' ').trim().slice(0, 30);
  if (ab && !/^\d{4}-\d{2}-\d{2}$/.test(ab)) { meldung('Bitte ein Datum wählen.'); return; }
  aendern((s) => {
    const e = s.vorrat.find((x) => x.id === id);
    if (!e) return;
    if (name.trim() && name.trim() !== e.n) VR.umbenennen(e, name);
    if (ab) e.ab = ab; else delete e.ab;
    if (menge) e.menge = menge; else delete e.menge;
  });
  schliesseEbene();
  meldung('Gespeichert.');
}

/** Gescannt für den Vorrat: Name von den eigenen Sachen oder Open Food Facts; ohne Netz kommt er nach. */
async function vorratGescannt(code) {
  const meine = ebene;
  let name = R.eigeneMitEan(lesen(), code)?.n || '';
  let nachsehen = false;
  if (!name) {
    scanStatus(`Suche ${code} …`);
    try {
      name = (await S.nachschlagen(code))?.name || '';
    } catch {
      nachsehen = true;
    }
    if (ebene !== meine || ebene?.art !== 'scan') return;
  }
  kameraAus();
  let erg = null;
  aendern((s) => { erg = VR.dazu(s.vorrat, { n: name || `Strichcode ${code}`, ean: code, nachsehen }, neueId('vr')); });
  if (erg.was === 'voll') { meldung('Der Vorrat ist voll – erst Verbrauchtes herausnehmen.'); schliesseEbene(); return; }
  ebene = {
    art: 'vorrat',
    id: erg.e.id,
    hinweis: nachsehen ? 'Gerade kein Netz: Der Name kommt von selbst, sobald du wieder online bist – oder tipp ihn hier ein.'
      : !name ? 'Diese Nummer kennt Open Food Facts nicht. Wie heißt es?'
        : `✓ ${erg.e.n} ist im Vorrat. Bis wann ist es haltbar?`,
  };
  zeigeEbene();
  if (!name || nachsehen) $('#vr-name')?.focus({ preventScroll: true });
}

/* Ohne Netz gescannt: Namen nachholen – beim Start und wenn das Netz wiederkommt. */
let vrSucht = false;
async function vorratNachsehen() {
  const offen = lesen().vorrat.filter((e) => e.nachsehen && e.ean);
  if (vrSucht || !offen.length) return;
  vrSucht = true;
  let neu = 0;
  try {
    for (const e of offen) {
      let p;
      try { p = await S.nachschlagen(e.ean); } catch { break; }
      aendern((s) => {
        const x = s.vorrat.find((y) => y.id === e.id);
        if (!x?.nachsehen) return;
        if (p?.name) { VR.umbenennen(x, p.name); neu++; } else delete x.nachsehen;
      });
    }
  } finally {
    vrSucht = false;
  }
  if (!ebene) zeige();
  if (neu) meldung(neu === 1 ? 'Ein Name im Vorrat ist nachgetragen.' : `${neu} Namen im Vorrat sind nachgetragen.`);
}

async function vorratTeilen() {
  const text = VR.alsText(lesen().vorrat, heute());
  if (!text) return;
  if (navigator.share) {
    try { await navigator.share({ title: 'Zu Hause', text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    meldung('Kopiert.');
  } catch {
    meldung('Teilen geht hier nicht.');
  }
}

function einkaufZeileHtml(stand) {
  const d = stand.einkauf.items[ebene.k];
  if (!d) return '';
  const c = EK.abteilungVon(stand.einkauf, ebene.k, d);
  const her = EK.herkunftText(d, rezeptName);
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>${esc(d.n)}</h2>
    </div>
    <form class="ebene-inhalt formular" data-form="ek-menge">
      ${her ? `<p class="klein" id="ek-her">Für: ${esc(her)}</p>` : ''}
      <label>${Object.keys(d.teile).length ? 'Noch dazu (wenn du mehr willst)' : 'Menge'}<input id="ek-menge" autocomplete="off" maxlength="30" placeholder="z. B. 6 Stk, 1 kg, 2 Packungen" value="${esc(d.menge || '')}"></label>
      <button type="submit" class="knopf haupt gross-knopf">Speichern</button>
      <h3>Gehört zu</h3>
      <div class="chips" role="group" aria-label="Bereich" id="ek-abt">${EK.ABTEILUNGEN.map((a) => `<button type="button" class="chip" data-tun="ek-abt" data-c="${a.id}" aria-pressed="${a.id === c}">${esc(a.n)}</button>`).join('')}</div>
      <p class="klein leise">Die App merkt sich das fürs nächste Mal.</p>
      <button type="button" class="knopf gefahr" data-tun="ek-weg" id="ek-weg">Von der Liste löschen</button>
    </form>`;
}

function einkaufDazu() {
  const feld = $('#ek-neu');
  const text = feld.value;
  let erg = null;
  aendern((s) => { erg = EK.dazu(s.einkauf, text); });
  if (erg.was === 'leer') { feld.focus(); return; }
  zeige();
  const name = erg.k ? lesen().einkauf.items[erg.k]?.n : '';
  if (erg.was === 'schon') meldung(`„${name}“ steht schon drauf.`);
  else if (erg.was === 'wieder') meldung(`„${name}“ steht wieder drauf.`);
  else if (erg.was === 'voll') meldung('Die Liste ist voll – erst Erledigtes von der Liste nehmen.');
  $('#ek-neu')?.focus({ preventScroll: true });
}

/** Ändern mit Rückgängig: der alte Stand der Liste wird gemerkt. */
function einkaufAendern(fn, text) {
  const vorher = JSON.stringify(lesen().einkauf);
  aendern((s) => fn(s.einkauf));
  if (ebene && !ebene.art?.startsWith('sache') && ebene.art !== 'suche') schliesseEbene();
  zeige();
  if (text) {
    meldung(text, () => {
      aendern((s) => { s.einkauf = EK.einkaufOrdnen(JSON.parse(vorher)); });
      zeige();
    });
  }
}

async function einkaufTeilen() {
  const text = EK.alsText(lesen().einkauf);
  if (!text) return;
  if (navigator.share) {
    try { await navigator.share({ title: 'Einkaufsliste', text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    meldung('Kopiert – jetzt in WhatsApp einfügen.');
  } catch {
    meldung('Teilen geht hier nicht.');
  }
}

// --- Erinnerung am Abend (v18) -----------------------------------------------

/*
 * Tobi: „Alle drei“ – eine sanfte Erinnerung, wenn abends noch nichts fürs
 * Abendessen eingetragen ist (js/erinnerung.js, sw.js, die Edge Function
 * mahlzeit-erinnerung). Hier nur die Karte unter „Mehr“ und die Knöpfe.
 */
let erinnerungText = '';
let erinnerungLaeuft = false;

function erinnerungHtml() {
  const z = E.zustand();
  const h = E.hindernis({ ios: geraet() === 'ios' });
  const kann = !h.grund;
  return `<p>Ist abends noch nichts fürs Abendessen eingetragen, meldet sich Mahlzeit mit einer Mitteilung. Hast du schon eingetragen, bleibt es still.</p>
    <div class="chips" role="group" aria-label="Erinnerung am Abend">
      <button type="button" class="chip" data-tun="erinnerung-aus" aria-pressed="${!z.an}">aus</button>
      ${E.UHRZEITEN.map((u) => `<button type="button" class="chip" data-tun="erinnerung-an" data-uhr="${u}" aria-pressed="${z.an && z.uhr === u}" ${kann && !erinnerungLaeuft ? '' : 'disabled'}>${Number(u.slice(0, 2))} Uhr</button>`).join('')}
    </div>
    ${kann ? '' : `<p class="klein" id="erinnerung-hindernis">${esc(h.text)}</p>`}
    ${z.an ? `<p class="klein" id="snack-frage"><strong>🥜 Snack am Nachmittag:</strong> Ist nachmittags noch nichts eingetragen, kommt eine kurze Mitteilung.</p>
    <div class="chips" role="group" aria-label="Snack am Nachmittag" id="snack-uhren">
      <button type="button" class="chip" data-tun="snack-uhr" data-w="aus" aria-pressed="${z.snack === 'aus'}">aus</button>
      ${E.SNACK_UHRZEITEN.map((u) => `<button type="button" class="chip" data-tun="snack-uhr" data-w="${u}" aria-pressed="${z.snack === u}">${u.replace(':00', '')} Uhr</button>`).join('')}
    </div>
    <button type="button" class="knopf leise" data-tun="erinnerung-probe" id="erinnerung-probe">Probe schicken</button>` : ''}
    <p class="klein" id="erinnerung-status" role="status">${esc(erinnerungText)}</p>
    <p class="klein leise">Dafür gehen die Uhrzeiten und drei Zahlen an Tobis Server: wie viele Einträge heute, wie viele davon nachmittags und abends. Nicht, was du isst.</p>`;
}

async function erinnerungAn(uhr) {
  if (erinnerungLaeuft) return;
  if (E.zustand().an) {
    E.uhrSetzen(uhr);
    erinnerungText = `Erinnerung um ${Number(uhr.slice(0, 2))} Uhr.`;
    zeige();
    E.statusMelden(lesen(), { tag: heute() });
    return;
  }
  erinnerungLaeuft = true;
  erinnerungText = 'Einen Moment …';
  zeige();
  try {
    await E.einschalten(uhr, lesen(), heute(), { ios: geraet() === 'ios' });
    aendern((s) => { s.hinweise.erinnerung = heute(); });
    erinnerungText = `Eingeschaltet – um ${Number(uhr.slice(0, 2))} Uhr, wenn noch nichts fürs Abendessen eingetragen ist.`;
    meldung(`Erinnerung an: ${Number(uhr.slice(0, 2))} Uhr 🔔`);
  } catch (e) {
    erinnerungText = e.message;
    meldung(e.message);
  }
  erinnerungLaeuft = false;
  if (!ebene) zeige();
}

async function erinnerungAus() {
  if (!E.zustand().an) return;
  erinnerungText = 'Ausgeschaltet.';
  const fertig = E.ausschalten();
  zeige();
  await fertig;
}

async function erinnerungProbe() {
  erinnerungText = 'Schicke die Probe …';
  zeige();
  erinnerungText = await E.probe();
  if (!ebene) zeige();
}

// --- Uhr (v10) ---------------------------------------------------------------

/*
 * Schlaf und Schritte von Uwes Uhr über einen Kurzbefehl, den Tobi auf dem
 * iPhone einrichtet (js/uhr.js, supabase/functions/mahlzeit-uhr). Die
 * Anleitung steht hier, für Tobi – die Namen so, wie sie in der deutschen
 * Kurzbefehle-App heißen.
 */
function uhrStatusHtml(stand) {
  if (!stand.uhr) {
    return `<p>Schlaf und Schritte von der Uhr landen von selbst unter „Werte“. ${geraet() === 'ios' ? 'Einrichten muss das einmal Tobi an deinem Handy – etwa zehn Minuten.' : 'Das geht nur mit dem iPhone (über Apple Health).'}</p>
      <button type="button" class="knopf" data-tun="uhr-einrichten" id="uhr-einrichten">Tobi richtet ein</button>`;
  }
  const z = UHR.zuletztGeholt();
  return `<p id="uhr-stand">${z.angekommen ? `Verbunden. Zuletzt angekommen: <strong>${esc(zeitText(z.angekommen))}</strong>.` : 'Eingerichtet, aber noch nichts angekommen.'}</p>
    ${uhrText ? `<p class="klein" id="uhr-karte-status" role="status">${esc(uhrText)}</p>` : ''}
    <div class="reihe"><button type="button" class="knopf" data-tun="uhr-nachsehen" id="uhr-jetzt">Jetzt nachsehen</button>
    <button type="button" class="knopf leise" data-tun="uhr-einrichten">Anleitung für Tobi</button>
    <button type="button" class="knopf leise" data-tun="uhr-trennen">Trennen</button></div>`;
}

/** „heute, 09:31“ / „gestern, 21:30“ / „Mi, 19.11., 09:30“ */
function zeitText(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const tag = R.tagVon(d);
  const uhr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const h = heute();
  const gestern = R.plusTage(h, -1);
  return `${tag === h ? 'heute' : tag === gestern ? 'gestern' : R.datumKurz(tag)}, ${uhr}`;
}

function uhrEinrichten() {
  if (!lesen().uhr) aendern((s) => { s.uhr = { k: UHR.neuerSchluessel() }; });
  oeffneEbene({ art: 'uhr', status: '' });
}

function uhrHtml(stand) {
  const adresse = UHR.senderAdresse(stand.uhr?.k || '');
  const v = (name) => `<span class="var">${name}</span>`;
  return `
    <div class="ebene-kopf">
      <button type="button" class="rund" data-tun="ebene-zu" aria-label="Schließen">✕</button>
      <h2>Für Tobi: Uhr verbinden</h2>
    </div>
    <div class="ebene-inhalt anleitung">
      <p class="karte hinweis">Uwe, gib das Handy jetzt Tobi. 🙂 Danach kommen Schlaf und Schritte von selbst – zweimal am Tag.</p>
      <p>Die Uhr muss ihre Daten an <strong>Apple Health</strong> geben (in ihrer App unter Einstellungen → Apple Health/Health verbinden; bei der Apple Watch von selbst). Dann ein Kurzbefehl, der sie hierher schickt:</p>
      <h3>1. Diese Adresse kopieren</h3>
      <p class="adresse" id="uhr-adresse">${esc(adresse)}</p>
      <button type="button" class="knopf haupt" data-tun="uhr-kopieren" id="uhr-kopieren">Adresse kopieren</button>
      <h3>2. Kurzbefehl bauen</h3>
      <p class="klein">In der App <strong>Kurzbefehle</strong> (blau-rosa Symbol; fehlt sie: im App Store „Kurzbefehle“ laden).</p>
      <ol class="schritte">
        <li>Zuerst einmal: <strong>Einstellungen → Apps → Kurzbefehle → Erweitert → „Teilen großer Datenmengen erlauben“</strong> an. Sonst sagt der Kurzbefehl später „Diese Aktion versucht, … Health-Objekte zu teilen. Dies ist nicht erlaubt.“</li>
        <li>In Kurzbefehle unten <strong>„Kurzbefehle“</strong>, oben rechts <strong>„+“</strong>. Oben auf den Namen tippen → <strong>„Umbenennen“</strong> → <code>Mahlzeit Uhr</code>.</li>
        <li><strong>Schlaf:</strong> Unten in „Suchen“ <code>Health</code> tippen → <strong>„Health-Messungen suchen“</strong> (nicht „Health-Messung protokollieren“). Auf den blauen Typ tippen → <strong>„Schlaf“</strong>. Den Filter auf <strong>„Startdatum“ · „ist innerhalb der letzten“ · 2 · „Tage“</strong> stellen (sonst „Filter hinzufügen“).</li>
        <li>Suchen: <code>jedem</code> → <strong>„Wiederholen mit jedem“</strong> (nicht „… -mal wiederholen“). Direkt darunter muss stehen: „Mit jedem Objekt aus <strong>Health-Messungen</strong> wiederholen“ – steht dort etwas anderes, die Aktion löschen und neu direkt unter „Health-Messungen suchen“ einfügen.</li>
        <li>Suchen: <code>Text</code> → <strong>„Text“</strong>. Er muss <em>zwischen</em> „Mit jedem …“ und „Wiederholung beenden“ stehen (eingerückt) – sonst gedrückt halten und hineinziehen.</li>
        <li>Ins Textfeld tippen, über der Tastatur ${v('Wiederholungsobjekt')} antippen. Es heißt dann ${v('Objekt wiederholen')} – antippen und prüfen, dass <strong>„Wert“</strong> den Haken hat. Dahinter ein <code>|</code> (Tastatur <strong>123 → #+=</strong>).</li>
        <li>Wieder ${v('Wiederholungsobjekt')} einfügen, antippen → <strong>„Startdatum“</strong>, darunter <strong>Datumsformat „ISO 8601“</strong> und <strong>„Zeit einschließen“ an</strong>. Ein <code>|</code>. Noch einmal ${v('Wiederholungsobjekt')} → <strong>„Enddatum“</strong>, ebenso ISO 8601 mit Zeit.<small>Im Feld steht dann: Objekt wiederholen | Startdatum | Enddatum</small></li>
        <li><em>Unter</em> „Wiederholung beenden“ (nicht eingerückt): <code>kombinieren</code> → <strong>„Text kombinieren“</strong>. Es steht „${v('Wiederholungsergebnisse')} mit … kombinieren“ – auf das Blaue nach „mit“ tippen → <strong>„Neue Zeilen“</strong> (nicht „Leerzeichen“).</li>
        <li><strong>Schritte:</strong> darunter Punkt 3 bis 8 noch einmal, mit diesen Unterschieden: Typ <strong>„Schritte“</strong>, dazu <strong>„Gruppieren nach“ · „Tag“</strong> (ggf. erst „Mehr anzeigen“). Im Text: ${v('Wiederholungsobjekt')} → <strong>„Startdatum“</strong> (ISO 8601, Zeit an), <code>|</code>, ${v('Wiederholungsobjekt')} → <strong>„Wert“</strong>.</li>
        <li>Suchen: <code>URL</code> → <strong>„URL“</strong>, ins Feld tippen und die kopierte Adresse <strong>einsetzen</strong>. Darunter: <code>Inhalte</code> → <strong>„Inhalte von URL abrufen“</strong> (nimmt die Adresse von selbst). In dieser Aktion den Pfeil antippen: <strong>Methode „POST“</strong>, <strong>„Haupttext anfordern“: „JSON“</strong>.</li>
        <li><strong>„neues Feld hinzufügen“ → „Text“</strong>: Schlüssel <code>schlaf</code>; Wert: in der Leiste über der Tastatur bis <strong>„Variable auswählen“</strong> wischen, dann im Kurzbefehl die <em>erste</em> „Text kombinieren“ antippen (es steht „Kombinierter Text“). Noch ein Feld: <code>schritte</code> → die <em>zweite</em> „Text kombinieren“. Nicht den Vorschlag „Kombinierter Text“ aus der Leiste nehmen – das ist immer der letzte.</li>
        <li>Unten rechts <strong>▶</strong> tippen. Health fragt nach Zugriff: <strong>Schlaf und Schritte erlauben</strong>; fragt das iPhone, ob es an „supabase.co“ senden darf: <strong>„Immer erlauben“</strong>. Unten erscheint dann „✓ Bei Mahlzeit angekommen: Schlaf … · Schritte …“.</li>
      </ol>
      <h3>3. Nachsehen</h3>
      <p id="uhr-status" role="status">${esc(ebene.status || '')}</p>
      <button type="button" class="knopf" data-tun="uhr-nachsehen" id="uhr-nachsehen">Ist etwas angekommen?</button>
      <h3>4. Zweimal am Tag von selbst</h3>
      <ol class="schritte">
        <li>In Kurzbefehle unten <strong>„Automation“</strong> → <strong>„+“</strong> (oder „Neue Automation“) → <strong>„Tageszeit“</strong>.</li>
        <li><strong>09:30</strong>, <strong>„Täglich“</strong>; <strong>„Automation“ an</strong> (bzw. „Sofort ausführen“), <strong>„Benachrichtigen“ aus</strong>.</li>
        <li>Darunter: Suchen <code>ausführen</code> → <strong>„Kurzbefehl ausführen“</strong> → auf das blaue „Kurzbefehl“ tippen → <strong>„Mahlzeit Uhr“</strong>. Oben links <strong>‹</strong> speichert. (Auf älterem iOS: „Weiter“ → „Mahlzeit Uhr“.)</li>
        <li>Dasselbe noch einmal für <strong>21:30</strong>.</li>
      </ol>
      <p class="klein leise">Ist das Handy zu der Zeit gesperrt, lässt iOS den Kurzbefehl nicht an Health – dann holt es der nächste Lauf nach (er schickt immer zwei Tage). Kommt trotzdem tagelang nichts an: statt „Tageszeit“ den Auslöser <strong>„App“ → eine App, die Uwe täglich öffnet → „Wird geöffnet“ → „Sofort ausführen“</strong>.</p>
      <p class="klein leise">Was ankommt, liegt in Tobis Datenbank (Supabase) – Uwe ist damit einverstanden. Trennen unter „Mehr“.</p>
      <button type="button" class="knopf haupt gross-knopf" data-tun="ebene-zu">Fertig</button>
    </div>`;
}

let uhrLaeuft = false;
/*
 * Was „Ist etwas angekommen?“ / „Jetzt nachsehen“ sagt (v27). Gerechnet mit
 * dem, was beim Server liegt – nicht nur mit dem, was die App übernommen hat:
 * Hat Uwe für einen Tag selbst etwas eingetragen, bleibt seins stehen, und
 * vorher hieß es dann fälschlich „Noch kein Schlaf“. Und ob der letzte Lauf
 * Schlaf mitbrachte (daten.letzter): Tobi, 2.12.2026, nach dem Umstellen des
 * Kurzbefehls: „außerdem stand da jetzt was von schlaf ist nicht angekommen“
 * – die Läufe ab 10:44 hatten keine einzige Schlaf-Zeile.
 */
function uhrStatusText(daten, st) {
  if (!daten) return 'Keine Verbindung. Ist das Handy online?';
  if (!daten.zuletzt) return 'Noch nichts angekommen. Den Kurzbefehl einmal mit ▶ ausführen, dann noch mal nachsehen.';
  const vomServer = (art) => (daten.werte || []).filter((w) => w.art === art).sort((a, b) => a.tag.localeCompare(b.tag)).at(-1);
  const sl = vomServer('schlaf');
  const sr = vomServer('schritte');
  const eigen = (w) => w && (st.werte || []).some((x) => x.art === w.art && x.tag === w.tag && x.quelle !== 'uhr');
  const teile = [`✓ Angekommen (${zeitText(daten.zuletzt)}).`];
  if (daten.letzter && !daten.letzter.schlaf) {
    teile.push('Beim letzten Mal kam kein Schlaf mit – im Kurzbefehl beim Schlaf prüfen: Typ „Schlaf“, kein Filter „Quelle“, und beim Feld „schlaf“ das erste „Kombinierter Text“.');
  } else if (sl) teile.push(`Schlaf ${R.datumKurz(sl.tag)}: ${R.dauerText(sl.wert)}${eigen(sl) ? ' (hier steht dein eigener Eintrag, der bleibt)' : ''}.`);
  else teile.push('Noch kein Schlaf – im Kurzbefehl Typ „Schlaf“ und „Zeit einschließen“ prüfen.');
  if (daten.letzter && !daten.letzter.schritte) teile.push('Beim letzten Mal kamen keine Schritte mit.');
  else if (sr) teile.push(`Schritte ${R.datumKurz(sr.tag)}: ${R.zahl(sr.wert)}${eigen(sr) ? ' (hier steht dein eigener Eintrag, der bleibt)' : ''}.`);
  return teile.join(' ');
}

let uhrText = '';

async function uhrHolen({ immer = false } = {}) {
  const k = lesen().uhr?.k;
  if (!k || uhrLaeuft) return;
  uhrLaeuft = true;
  if (immer && ebene?.art === 'uhr') { ebene.status = 'Sehe nach …'; zeigeEbene(); }
  const daten = await UHR.holen(k, { heute: heute(), immer });
  uhrLaeuft = false;
  let neu = 0;
  if (daten) aendern((s) => { neu = UHR.uebernehmen(s, daten.werte, () => neueId('w')); });
  if (!immer) {
    if (neu && !ebene) zeige();
    return;
  }
  const text = uhrStatusText(daten, lesen());
  if (ebene?.art === 'uhr') {
    ebene.status = text;
    zeigeEbene();
  } else {
    uhrText = text;
    if (!ebene) zeige();
  }
}

// --- Ereignisse ------------------------------------------------------------

// Ein Bild von Boxenstopp, das ohne Netz noch nicht im Vorrat ist: weg statt kaputt.
document.addEventListener('error', (ev) => {
  if (ev.target?.tagName === 'IMG' && ev.target.classList.contains('vk-bild')) ev.target.hidden = true;
}, true);

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-tun]');
  if (!el || el.disabled) return;
  const tun = el.dataset.tun;
  const h = heute();
  switch (tun) {
    case 'seite': wechsle(el.dataset.seite); break;
    case 'tag': {
      const neu = R.plusTage(zustand.tag || h, Number(el.dataset.schritt));
      zustand.tag = neu >= h ? null : neu;
      zeige();
      break;
    }
    case 'essen': oeffneEssen(); break;
    case 'ebene-zu': schliesseEbene(); break;
    case 'uhr-einrichten': uhrEinrichten(); break;
    case 'erinnerung-an': erinnerungAn(el.dataset.uhr); break;
    case 'erinnerung-aus': erinnerungAus(); break;
    case 'erinnerung-probe': erinnerungProbe(); break;
    case 'medi-neu': oeffneEbene({ art: 'medi', id: null, arzt: lesen().aerzte.length === 1 ? lesen().aerzte[0].id : '' }); break;
    case 'medi': {
      const m = lesen().medis.find((x) => x.id === el.dataset.id);
      if (m) oeffneEbene({ art: 'medi', id: m.id, arzt: m.arzt || '' });
      break;
    }
    case 'medi-arzt':
      // Ohne neu zu zeichnen – sonst wäre weg, was schon in den Feldern steht.
      ebene.arzt = el.dataset.id || '';
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === el)));
      break;
    case 'medi-voll': mediVoll(el.dataset.id); break;
    case 'medi-zeit-dazu': {
      const box = $('#medi-zeiten');
      if (box && box.querySelectorAll('.medi-uhr').length < R.ZEITEN_MAX) {
        box.insertAdjacentHTML('beforeend', zeitFeld(''));
        [...box.querySelectorAll('.medi-uhr')].at(-1)?.focus();
      }
      if (box && box.querySelectorAll('.medi-uhr').length >= R.ZEITEN_MAX) el.hidden = true;
      break;
    }
    case 'genommen': genommen([el.dataset.key], el.getAttribute('aria-pressed') !== 'true'); break;
    case 'alle-genommen': {
      const p = R.einnahmePlan(lesen(), heute()).find((x) => x.uhr === el.dataset.uhr);
      if (p) genommen(p.eintraege.filter((e) => e.art === 'medi' && !e.erledigt).map((e) => e.key), true);
      break;
    }
    case 'druck-messen':
      zustand.werteReiter = 'druck';
      wechsle('werte');
      $('#w-druck')?.focus();
      break;
    case 'druck-uhr-aus':
      aendern((s) => { delete s.druckUhr; });
      zeige();
      meldung('Keine Erinnerung mehr zum Blutdruck.');
      E.statusMelden(lesen(), { tag: heute() });
      break;
    case 'medi-weg': mediWeg(ebene.id); break;
    case 'arzt-neu': oeffneEbene({ art: 'arzt', id: null }); break;
    case 'arzt': oeffneEbene({ art: 'arzt', id: el.dataset.id }); break;
    case 'arzt-weg': arztWeg(ebene.id); break;
    case 'rezept-an': rezeptAn(); break;
    case 'rezept-aus': rezeptAus(); break;
    case 'protokoll': oeffneEbene({ art: 'protokoll', zeitraum: '7' }); break;
    case 'wie-vorher': wieVorherEintragen(el.dataset.z, el.dataset.quelle); break;
    case 'protokoll-zeitraum': ebene.zeitraum = el.dataset.z; zeigeEbene(); break;
    case 'protokoll-teilen': protokollTeilen(); break;
    case 'protokoll-pdf': protokollPdf(); break;
    case 'protokoll-drucken': window.print(); break;
    case 'uhr-kopieren': {
      const k = lesen().uhr?.k;
      if (!k) break;
      const adresse = UHR.senderAdresse(k);
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(adresse).then(() => meldung('Adresse kopiert.'), () => meldung(adresse));
      else meldung(adresse);
      break;
    }
    case 'uhr-nachsehen': uhrHolen({ immer: true }); break;
    case 'uhr-trennen':
      if (confirm('Die Uhr trennen? Was schon da ist, bleibt. Den Kurzbefehl „Mahlzeit Uhr“ dann in der App Kurzbefehle löschen.')) {
        aendern((s) => { delete s.uhr; });
        zeige();
        meldung('Getrennt.');
      }
      break;
    case 'bereich':
      ebene.bereich = el.dataset.bereich || null;
      ebene.zuletzt = null;
      zeigeEbene();
      $('#ebene').scrollTo(0, 0);
      break;
    case 'fu-neu':
      aendern((s) => { s.hinweise.fuehrungSchritt = 0; delete s.hinweise.fuehrungFertig; });
      oeffneEbene({ art: 'fuehrung' });
      break;
    case 'fu-oeffnen': oeffneEbene({ art: 'fuehrung' }); break;
    case 'fu-gehe': fuehrungGehe(Number(el.dataset.n)); break;
    case 'fu-zeig': fuehrungZeigen(); break;
    case 'fu-fertig': fuehrungFertig(); break;
    case 'fu-spaeter':
      aendern((s) => { s.hinweise.fuehrungSpaeter = heute(); });
      schliesseEbene();
      zeige();
      break;
    case 'fu-ml': shotSpeichern(Number(el.dataset.ml)); break;
    case 'fu-shot-aendern': ebene.shotAendern = true; zeigeEbene(); break;
    case 'fu-shot-teilen': shotTeilen(); break;
    case 'fu-shot-heute': shotHeute(); break;
    case 'wette-ja': wetteAntworten(true); break;
    case 'wette-nein': wetteAntworten(false); break;
    case 'wette-spaeter':
      aendern((s) => { s.hinweise.wetteGefragt = heute(); });
      schliesseEbene();
      break;
    case 'fuenf-dazu': schnellEintragen(el.dataset.f); break;
    case 'vorschlag-bowl': schnellEintragen(VK.FRUEHSTUECK.sache, 'morgens'); break;
    case 'vorschlag-einkauf':
      einkaufAendern((ek) => EK.rezeptDrauf(ek, VK.FRUEHSTUECK), 'Zutaten für 7 Bowls auf der Einkaufsliste.');
      break;
    case 'snack-dazu': schnellEintragen(el.dataset.f, 'nachmittags'); break;
    case 'snack-weg': {
      const h = heute();
      aendern((s) => { s.hinweise.snackWeg = h; });
      zeige();
      meldung('Heute kein Snack-Vorschlag mehr.', () => { aendern((s) => { delete s.hinweise.snackWeg; }); zeige(); });
      break;
    }
    case 'snack-uhr':
      E.snackSetzen(el.dataset.w);
      erinnerungText = el.dataset.w === 'aus' ? 'Keine Snack-Mitteilung mehr.' : `Snack-Mitteilung um ${el.dataset.w.replace(':00', '')} Uhr.`;
      zeige();
      E.statusMelden(lesen(), { tag: heute() });
      break;
    case 'vorschlag-aus':
      aendern((s) => { s.hinweise.vorschlagAus = true; });
      zeige();
      meldung('Keine Vorschläge mehr.', () => { aendern((s) => { delete s.hinweise.vorschlagAus; }); zeige(); });
      break;
    case 'wochenblick': oeffneEbene({ art: 'wochenblick', b: W.blick(lesen(), heute()) }); break;
    case 'wochenblick-ok':
      if (ebene?.vonSelbst) aendern((s) => { s.hinweise.wochenblick = heute(); });
      schliesseEbene();
      break;
    case 'wochenblick-aus':
      aendern((s) => { s.hinweise.wochenblick = heute(); s.hinweise.wochenblickAus = true; });
      schliesseEbene();
      break;
    case 'luecke-ok':
      aendern((s) => { s.hinweise.luecke = heute(); });
      schliesseEbene();
      break;
    case 'luecke-aus':
      aendern((s) => { s.hinweise.luecke = heute(); s.hinweise.lueckeAus = true; });
      schliesseEbene();
      break;
    case 'ek-rezept-suchen': {
      const tag = heute();
      oeffneEbene({ art: 'suche', tag, z: wannJetzt(tag), q: '', bereich: 'vorkochen', zuletzt: null, fuerListe: true });
      break;
    }
    case 'ek-seite':
      schliesseEbene();
      zustand.ekSicht = 'liste';
      wechsle('einkauf');
      break;
    case 'ek-rezept-drauf': {
      const r = VK.VORKOCHEN.find((x) => x.id === el.dataset.id);
      if (!r) break;
      aendern((s) => EK.rezeptDrauf(s.einkauf, r));
      zeigeEbene();
      meldung(`Zutaten für „${r.kurz}“ stehen auf der Einkaufsliste.`);
      break;
    }
    case 'ek-rezept-runter': {
      const rid = el.dataset.id;
      einkaufAendern((e) => EK.rezeptRunter(e, rid), `„${rezeptName(rid)}“ ist von der Liste.`);
      break;
    }
    case 'ek-haken': {
      const k = el.dataset.k;
      const d = lesen().einkauf.items[k];
      if (!d) break;
      aendern((s) => EK.haken(s.einkauf, k, !d.fertig));
      zeige();
      break;
    }
    case 'ek-zeile': oeffneEbene({ art: 'einkauf', k: el.dataset.k }); break;
    case 'ek-abt':
      aendern((s) => EK.verschieben(s.einkauf, ebene.k, el.dataset.c));
      zeigeEbene();
      break;
    case 'ek-weg': {
      const k = ebene.k;
      const n = lesen().einkauf.items[k]?.n || '';
      einkaufAendern((e) => { delete e.items[k]; }, `„${n}“ gelöscht.`);
      break;
    }
    case 'ek-erledigt-weg':
      einkaufAendern((e) => { EK.imWagen(e).forEach(([k]) => delete e.items[k]); }, 'Erledigtes ist von der Liste.');
      break;
    case 'ek-leeren':
      einkaufAendern((e) => { e.items = {}; }, 'Die Liste ist leer.');
      break;
    case 'ek-teilen': einkaufTeilen(); break;
    case 'ek-in-vorrat':
      vorratAendern((s) => VR.ausDemWagen(s.vorrat, s.einkauf, () => neueId('vr')), (n) => `${n} ${n === 1 ? 'Sache ist' : 'Sachen sind'} jetzt im Vorrat (🏠 Zu Hause).`);
      break;
    case 'ek-sicht':
      zustand.ekSicht = el.dataset.sicht === 'vorrat' ? 'vorrat' : 'liste';
      zustand.vrSchnell = false;
      zeige();
      break;
    case 'vr-zeigen':
      zustand.ekSicht = 'vorrat';
      wechsle('einkauf');
      break;
    case 'vr-scan': oeffneEbene({ art: 'scan', fuer: 'vorrat', nichtGefunden: null }); break;
    case 'vr-zeile': oeffneEbene({ art: 'vorrat', id: el.dataset.id }); break;
    case 'vr-weg':
    case 'vr-loeschen': {
      const id = el.dataset.id || ebene?.id;
      const e = lesen().vorrat.find((x) => x.id === id);
      if (e) vorratAendern((s) => { s.vorrat = s.vorrat.filter((x) => x.id !== id); }, `${e.n} ist aus dem Vorrat.`);
      break;
    }
    case 'vr-chip': {
      const k = el.dataset.k;
      const z = VR.ZUTAT.get(k);
      if (!z) break;
      // Die Liste zum Antippen bleibt offen, solange Uwe weiter antippt.
      zustand.vrSchnell = el.closest('.vr-mehr') ? 'mehr' : true;
      if (lesen().vorrat.some((x) => x.k === k)) vorratAendern((s) => { s.vorrat = s.vorrat.filter((x) => x.k !== k); }, `${z.n} ist aus dem Vorrat.`);
      else vorratAendern((s) => { VR.dazu(s.vorrat, { n: z.n, k }, neueId('vr')); }, `${z.n} ist im Vorrat.`);
      break;
    }
    case 'vr-fehlt': {
      const r = VK.VORKOCHEN.find((x) => x.id === el.dataset.id);
      if (!r) break;
      const h = heute();
      vorratAendern((s) => VR.fehlendesDrauf(s.einkauf, s.vorrat, r, h), (n) => (n ? `${zutatenZahl(n)} für „${r.n}“ ${n === 1 ? 'steht' : 'stehen'} auf der Einkaufsliste.` : 'Es ist schon alles da.'));
      break;
    }
    case 'vr-teilen': vorratTeilen(); break;
    case 'vr-ki-nicht':
      aendern((s) => { delete s.kochenWartet; });
      zeige();
      meldung('Nicht gesendet.');
      break;
    case 'vr-ki-essen': kiRezeptEssen(Number(el.dataset.i)); break;
    case 'aufgabe-zeigen': {
      const w = Number(el.dataset.w);
      if (!Number.isInteger(w) || w < 0 || w >= AU.AUFGABEN.length) break;
      if (ebene?.art === 'aufgabe') { ebene.w = w; zeigeEbene(); $('#ebene').scrollTo(0, 0); } else oeffneEbene({ art: 'aufgabe', w });
      break;
    }
    case 'aufgaben-wieder':
      aendern((s) => { delete s.hinweise.aufgabenAus; });
      zeige();
      meldung('Die Aufgabe der Woche steht wieder auf „Heute“.');
      break;
    case 'teller': {
      const z = el.dataset.z;
      if (!AU.TELLER_ZEITEN.includes(z)) break;
      aendern((s) => { AU.tellerUmschalten(s.aufgaben.teller, heute(), z); });
      aufgabeNeu();
      break;
    }
    case 'portion':
      aendern((s) => { AU.portionSetzen(s.aufgaben.portion, heute(), el.dataset.z, el.dataset.w); });
      aufgabeNeu();
      break;
    case 'bk-weg': {
      const { z } = el.dataset;
      const i = Number(el.dataset.i);
      const alt = lesen().aufgaben.baukasten[z]?.[i];
      if (alt === undefined) break;
      aendern((s) => { s.aufgaben.baukasten[z] = (s.aufgaben.baukasten[z] || []).filter((_, n) => n !== i); });
      aufgabeNeu();
      meldung(`„${alt}“ entfernt.`, () => {
        aendern((s) => { (s.aufgaben.baukasten[z] ||= []).splice(i, 0, alt); });
        aufgabeNeu();
      });
      break;
    }
    case 'aufgaben-termin': notizSichern(); oeffneEbene({ art: 'termin' }); $('#ebene').scrollTo(0, 0); break;
    case 'termin-teilen': textTeilen(AU.terminText(lesen(), heute()), 'Hausaufgaben – für den nächsten Termin'); break;
    case 'vr-ki-fehlt': {
      const r = lesen().kochenKi?.rezepte[Number(el.dataset.i)];
      if (!r) break;
      vorratAendern((s) => r.fehlt.filter((f) => ['neu', 'wieder'].includes(EK.dazu(s.einkauf, f).was)).length,
        (n) => (n ? `${zutatenZahl(n)} für „${r.name}“ ${n === 1 ? 'steht' : 'stehen'} auf der Einkaufsliste.` : 'Steht schon alles auf der Liste.'));
      break;
    }
    case 'vk-alle': {
      const tag = zustand.tag || heute();
      oeffneEbene({ art: 'suche', tag, z: wannJetzt(tag), q: '', bereich: 'vorkochen', zuletzt: null });
      break;
    }
    case 'vk-idee': {
      const tag = zustand.tag || heute();
      oeffneEbene({ art: 'sache', tag, z: wannJetzt(tag), q: '', bereich: 'vorkochen', zuletzt: null, id: el.dataset.id, m: 1, gramm: '' });
      $('#ebene').scrollTo(0, 0);
      break;
    }
    case 'vk-art':
      ebene.vkArt = el.dataset.art || null;
      zeigeEbene();
      break;
    case 'sache':
      ebene = { ...ebene, art: 'sache', id: el.dataset.id, m: 1 };
      zeigeEbene();
      $('#ebene').scrollTo(0, 0);
      break;
    case 'zurueck-suche':
      ebene = { ...ebene, art: 'suche', zuletzt: null };
      zeigeEbene();
      break;
    case 'menge': ebene.m = Number(el.dataset.m); ebene.gramm = ''; zeigeEbene(); break;
    case 'zeit': {
      ebene.z = el.dataset.z;
      if (ebene.art === 'eigen') {
        // Das Formular nicht neu zeichnen – sonst wären die Eingaben weg.
        el.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === el)));
      } else zeigeEbene();
      break;
    }
    case 'eintragen': eintragen(); break;
    case 'eigen': kameraAus(); ebene = { ...ebene, art: 'eigen', nichtGefunden: null }; zeigeEbene(); break;
    case 'scan': oeffneScan(); break;
    case 'scan-neu': oeffneScan(); break;
    case 'rezept': oeffneRezept('rezept'); break;
    case 'netz-suche': oeffneRezept('suche', { text: ebene.q.trim() }); break;
    case 'packung-foto': oeffneRezept('packung', { ean: ebene.nichtGefunden?.code || '' }); break;
    case 'rezept-art': ebene.hinweis = el.dataset.art; ebene.text = $('#rezept-text')?.value ?? ebene.text; ebene.fehler = ''; zeigeEbene(); break;
    case 'rezept-portionen':
      ebene.portionen = Number(el.dataset.n) || null;
      ebene.text = $('#rezept-text')?.value ?? ebene.text;
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === el)));
      break;
    case 'foto-weg': {
      const [weg] = ebene.bilder.splice(Number(el.dataset.i), 1);
      if (weg) URL.revokeObjectURL(weg.url);
      ebene.text = $('#rezept-text')?.value ?? ebene.text;
      zeigeEbene();
      break;
    }
    case 'ausrechnen': ausrechnen(); break;
    case 'zurueck-rezept': ebene = { ...ebene, art: 'rezept', laeuft: false }; zeigeEbene(); break;
    case 'erg-portionen':
      ebene.portionen = Number(el.dataset.n);
      ebene.name = $('#erg-name')?.value ?? ebene.name;
      zeigeEbene();
      break;
    case 'erg-speichern': ergebnisSpeichern(!!el.dataset.eintragen); break;
    case 'tobi-fragen': tobiFragen(); break;
    case 'code-einfuegen': codeEinfuegen(el); break;
    case 'ki-code-weg':
      if (confirm('Den Freischalt-Code von diesem Handy entfernen? Die KI geht dann erst wieder mit dem Code.')) {
        K.kiCodeWeg();
        zeige();
      }
      break;
    case 'code-kopieren': {
      const code = K.kiCode();
      if (!code) break;
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(() => meldung('Code kopiert.'), () => meldung(code));
      else meldung(code);
      break;
    }
    case 'bearbeiten': {
      const tag = zustand.tag || h;
      const e = (lesen().tage[tag] || []).find((x) => x.id === el.dataset.id);
      if (e) oeffneEbene({ art: 'bearbeiten', tag, id: e.id, m: e.m, z: e.z || 'mittags' });
      break;
    }
    case 'speichern': {
      const { tag, id, m, z } = ebene;
      aendern((s) => {
        const e = (s.tage[tag] || []).find((x) => x.id === id);
        if (e) { e.m = m; e.z = z; }
      });
      schliesseEbene();
      meldung('Gespeichert.');
      break;
    }
    case 'loeschen': {
      const { tag, id } = ebene;
      let alt = null;
      let stelle = -1;
      aendern((s) => {
        const liste = s.tage[tag] || [];
        stelle = liste.findIndex((x) => x.id === id);
        if (stelle >= 0) [alt] = liste.splice(stelle, 1);
        if (!liste.length) delete s.tage[tag];
      });
      schliesseEbene();
      if (alt) {
        meldung(`${alt.n} gelöscht.`, () => {
          aendern((s) => { (s.tage[tag] ||= []).splice(stelle, 0, alt); });
          zeige();
        });
      }
      break;
    }
    case 'rueckgaengig': {
      const fn = rueckgaengig;
      rueckgaengig = null;
      $('#meldung').classList.remove('sichtbar');
      if (fn) fn();
      break;
    }
    case 'hinweis-weg':
      aendern((s) => { s.hinweise[el.dataset.hinweis] = h; });
      zeige();
      break;
    case 'hafer-mahlzeit': haferMahlzeit(Number(el.dataset.i)); break;
    case 'hafer-tag': haferTag(el.dataset.tag); break;
    case 'sport-geraet':
    case 'sport-beschwerde': {
      const feld = tun === 'sport-geraet' ? 'geraete' : 'beschwerden';
      const w = el.dataset.wert;
      aendern((s) => { s.sport[feld] = s.sport[feld].includes(w) ? s.sport[feld].filter((x) => x !== w) : [...s.sport[feld], w]; });
      zeige();
      break;
    }
    case 'sport-kg': {
      const kg = Number(el.dataset.wert);
      aendern((s) => { s.sport.hanteln = s.sport.hanteln.includes(kg) ? s.sport.hanteln.filter((x) => x !== kg) : [...s.sport.hanteln, kg].sort((a, b) => a - b); });
      zeige();
      break;
    }
    case 'sport-oft':
      aendern((s) => { s.sport.kraftProWoche = Number(el.dataset.wert); });
      zeige();
      break;
    case 'sport-fertig': {
      const sp = lesen().sport;
      if (sp.geraete.includes('hanteln') && !sp.hanteln.length) {
        $('#sport-fehler').textContent = 'Welche Hanteln hast du? Bitte die Gewichte antippen – oder die Kurzhanteln abwählen.';
        break;
      }
      aendern((s) => { s.sport.eingerichtet = true; });
      zustand.sportEinrichten = false;
      zeige();
      window.scrollTo(0, 0);
      break;
    }
    case 'sport-aendern': zustand.sportEinrichten = true; zeige(); window.scrollTo(0, 0); break;
    case 'training': trainingStarten(el.dataset.typ); break;
    case 'training-weiter': trainingWeiter(!!el.dataset.auslassen); break;
    case 'uhr':
      if (uhr?.fertig) uhrAus();
      uhrStarten();
      break;
    case 'urteil':
      ebene.urteil[ebene.liste[ebene.i]] = el.dataset.urteil;
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === el)));
      break;
    case 'rad-stufe':
      zustand.radStufe = el.dataset.stufe;
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === el)));
      break;
    case 'meldung':
      aendern((s) => { s.meldung = !!el.dataset.an; });
      zeige();
      LZ.essenMelden(lesen(), { tag: heute() });
      break;
    case 'essen-teilen': {
      const an = !!el.dataset.an;
      aendern((s) => { s.essenTeilen = an; });
      zeige();
      meldung(an ? 'Danke – Tobi sieht ab jetzt auch, was du isst.' : 'Alles klar – was du isst, bleibt bei dir.');
      // Gleich schicken bzw. löschen; ohne Netz kommt es beim nächsten Mal.
      LZ.essenMelden(lesen(), { tag: heute() });
      break;
    }
    case 'hafer-oft':
      aendern((s) => { s.hafer.proMonat = Number(el.dataset.n); });
      zeige();
      break;
    case 'hafer-art':
      aendern((s) => { s.hafer.art = el.dataset.art || null; });
      zeige();
      $('#hafer-plan')?.scrollIntoView({ block: 'start' });
      break;
    case 'hafer-stueck':
      aendern((s) => { s.hafer.amStueck = Number(el.dataset.n); });
      zeige();
      break;
    case 'hafer-alle':
      aendern((s) => { s.hafer.alleMonate = Number(el.dataset.n); });
      zeige();
      break;
    case 'installieren': {
      const angebot = installAngebot;
      if (!angebot) break;
      angebot.prompt();
      angebot.userChoice.then((wahl) => {
        installAngebot = null;
        if (wahl?.outcome !== 'accepted') zeige();
      }).catch(() => {});
      break;
    }
    case 'link-kopieren': {
      const link = location.href.split('#')[0];
      const fertig = () => meldung('Link kopiert – jetzt Safari öffnen, oben ins Adressfeld tippen und einfügen.');
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(link).then(fertig, () => meldung(link));
      else meldung(link);
      break;
    }
    case 'install-spaeter':
      aendern((s) => { s.hinweise.installSpaeter = h; });
      zeige();
      break;
    case 'monat': zustand.monat += Number(el.dataset.schritt); zeige(); break;
    case 'ics': {
      const tage = lesen().hafer.tage.filter((t) => t >= h);
      herunterladen('hafertage.ics', R.haferIcs(tage), 'text/calendar');
      meldung('Kalenderdatei gespeichert – antippen, dann übernimmt sie der Kalender.');
      break;
    }
    case 'zucker-wann':
      zustand.zuckerWann = el.dataset.wann;
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === el)));
      break;
    case 'zu-medis':
      zustand.werteReiter = 'medis';
      wechsle('werte');
      break;
    case 'werte-reiter':
      zustand.werteReiter = el.dataset.r;
      try { localStorage.setItem(WERTE_REITER_MERKEN, el.dataset.r); } catch { /* egal */ }
      zeige();
      break;
    case 'zucker-ziel':
      aendern((s) => { s.zuckerZiel = Number(el.dataset.ziel); });
      zeige();
      break;
    case 'wert-weg': wertWeg(el.dataset.id); break;
    case 'ziel': {
      const z = el.dataset.ziel ? Number(el.dataset.ziel) : null;
      aendern((s) => { s.ziel = z; });
      zeige();
      break;
    }
    case 'ziel-eigen': {
      const alt = lesen().ziel;
      const antwort = prompt('Wie viele kcal am Tag?', alt ? String(alt) : '');
      if (antwort === null) break;
      const z = R.leseZahl(antwort);
      if (!Number.isFinite(z) || z < 800 || z > 6000) { meldung('Bitte eine Zahl zwischen 800 und 6.000.'); break; }
      aendern((s) => { s.ziel = Math.round(z); });
      zeige();
      break;
    }
    case 'eigen-weg': {
      let alt = null;
      aendern((s) => {
        alt = s.eigene.find((e) => e.id === el.dataset.id) || null;
        s.eigene = s.eigene.filter((e) => e.id !== el.dataset.id);
      });
      zeige();
      if (alt) meldung(`${alt.n} vergessen.`, () => { aendern((s) => { s.eigene.unshift(alt); }); zeige(); });
      break;
    }
    case 'sichern': sichern(); break;
    case 'sicherung-spaeter':
      aendern((s) => { s.hinweise.sicherungSpaeter = h; });
      zeige();
      break;
    case 'alles-loeschen':
      if (confirm('Wirklich alles löschen – Einträge, Hafertage, Werte und Einstellungen? Das lässt sich nicht rückgängig machen.')) {
        allesLoeschen();
        zustand.tag = null;
        wechsle('heute');
        meldung('Alles gelöscht.');
      }
      break;
    default: break;
  }
});

// Die Notiz zur Aufgabe (v40): beim Tippen nach einer halben Sekunde sichern, beim Verlassen sofort.
let notizUhr = null;
function notizSichern() {
  clearTimeout(notizUhr);
  const feld = $('#aufgabe-notiz');
  if (!feld) return;
  const id = feld.dataset.id;
  const text = feld.value.slice(0, 1500).trim();
  aendern((s) => { if (text) s.aufgaben.notizen[id] = text; else delete s.aufgaben.notizen[id]; });
}
document.addEventListener('focusout', (ev) => { if (ev.target.id === 'aufgabe-notiz') notizSichern(); });
window.addEventListener('pagehide', notizSichern);

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'protokoll-name') {
    // v41: der Name oben im PDF – nur auf diesem Handy, geht an niemanden.
    const name = ev.target.value.trim().slice(0, 60);
    aendern((s) => { if (name) s.protokollName = name; else delete s.protokollName; });
    return;
  }
  if (ev.target.id === 'aufgabe-notiz') {
    clearTimeout(notizUhr);
    notizUhr = setTimeout(notizSichern, 500);
    return;
  }
  if (ev.target.id === 'suche' && ebene) {
    ebene.q = ev.target.value;
    ebene.bereich = null;
    ebene.zuletzt = null;
    const banner = $('#eingetragen');
    if (banner) banner.remove();
    $('#treffer').innerHTML = trefferHtml(lesen());
  } else if (ev.target.id === 'eigen-100' || ev.target.id === 'eigen-g') {
    umrechnen();
  } else if (ev.target.id === 'gramm' && ebene?.art === 'sache') {
    // Live rechnen, ohne neu zu zeichnen – sonst wäre die Tastatur weg.
    ebene.gramm = ev.target.value;
    const l = sucheSache(lesen(), ebene.id);
    const g = R.leseZahl(ebene.gramm);
    const gut = Number.isFinite(g) && g > 0 && g <= 5000;
    const w = gut ? R.fuerGramm(l, g) : { kcal: R.kcalVon({ kcal: l.kcal, m: ebene.m }), kh: R.khVon({ kh: l.kh, m: ebene.m }), ei: R.eiVon({ ei: l.ei, m: ebene.m }), zu: R.zuVon({ zu: l.zu, m: ebene.m }), fe: R.feVon({ fe: l.fe, m: ebene.m }), ba: R.baVon({ ba: l.ba, m: ebene.m }) };
    $('#sache-kcal').textContent = R.zahl(w.kcal);
    const kh = $('#sache-kh');
    if (kh) kh.textContent = naehrText(w);
    document.querySelectorAll('#ebene [data-tun="menge"]').forEach((c) => c.setAttribute('aria-pressed', String(!gut && Number(c.dataset.m) === ebene.m)));
  } else if (ev.target.id === 'rezept-text' && ebene) {
    ebene.text = ev.target.value;
  } else if (ev.target.id === 'erg-name' && ebene) {
    ebene.name = ev.target.value;
  }
});

document.addEventListener('submit', (ev) => {
  const form = ev.target.closest('[data-form]');
  if (!form) return;
  ev.preventDefault();
  if (form.dataset.form === 'bk-neu') {
    const z = form.dataset.z;
    const feld = form.querySelector('input');
    const text = (feld?.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!text || !AU.HAUPT.some(([x]) => x === z)) return;
    if ((lesen().aufgaben.baukasten[z] || []).length >= 8) { meldung('Höchstens 8 je Mahlzeit – nimm erst einen heraus.'); return; }
    aendern((s) => { s.aufgaben.baukasten[z] = [...(s.aufgaben.baukasten[z] || []), text]; });
    aufgabeNeu();
    $(`#bk-${z}`)?.focus();
    return;
  }
  if (form.dataset.form === 'fu-ml') {
    const ml = FU.mlLesen($('#fu-ml-feld')?.value);
    if (ml) shotSpeichern(ml);
    else meldung('Bitte die Menge in ml eintragen, zum Beispiel 60.');
    return;
  }
  if (form.dataset.form === 'eigen') eigenEintragen();
  else if (form.dataset.form === 'ean') strichcodeGefunden($('#ean').value);
  else if (form.dataset.form === 'ki-code') freischalten(form);
  else if (form.dataset.form === 'rad') radEintragen();
  else if (form.dataset.form === 'druck') druckEintragen();
  else if (form.dataset.form === 'druck-uhr') {
    const uhr = $('#druck-uhr').value;
    if (!R.UHR_FORM.test(uhr)) { meldung('Bitte eine Uhrzeit wählen, z. B. 19:00.'); return; }
    aendern((s) => { s.druckUhr = uhr; });
    zeige();
    meldung(`Erinnerung zum Blutdruck um ${uhr}.`);
    E.statusMelden(lesen(), { tag: heute() });
  }
  else if (form.dataset.form === 'medi') mediSpeichern();
  else if (form.dataset.form === 'arzt') arztSpeichern();
  else if (form.dataset.form === 'einkauf') einkaufDazu();
  else if (form.dataset.form === 'vorrat') vorratDazu();
  else if (form.dataset.form === 'vr-ki') kochenVormerken();
  else if (form.dataset.form === 'vr-aendern') vorratSpeichern();
  else if (form.dataset.form === 'ek-menge') {
    const m = $('#ek-menge').value.replace(/\s+/g, ' ').trim().slice(0, 30);
    const k = ebene.k;
    aendern((s) => {
      const d = s.einkauf.items[k];
      if (!d) return;
      d.menge = m;
      if (d.fertig) d.fertig = false;
    });
    schliesseEbene();
  }
  else wertEintragen(form.dataset.form);
});

document.addEventListener('keydown', (ev) => {
  // Enter in der Suche: den ersten Treffer öffnen.
  if (ev.key === 'Enter' && ev.target.id === 'suche') {
    const erster = document.querySelector('#treffer .sache');
    if (erster) { ev.preventDefault(); erster.click(); }
  }
  if (ev.key === 'Escape' && ebene) schliesseEbene();
});

document.addEventListener('change', (ev) => {
  if (ev.target.id === 'protokoll-aufgaben' && ebene?.art === 'protokoll') {
    ebene.aufgaben = ev.target.checked;
    return;
  }
  if (ev.target.id === 'einlesen' && ev.target.files?.[0]) {
    einlesen(ev.target.files[0]);
    ev.target.value = '';
  } else if (ev.target.id === 'rezept-foto' && ev.target.files?.[0] && ebene?.art === 'rezept') {
    const datei = ev.target.files[0];
    const meine = ebene;
    meine.text = $('#rezept-text')?.value ?? meine.text;
    K.fotoVorbereiten(datei).then((bild) => {
      if (ebene !== meine) { URL.revokeObjectURL(bild.url); return; }
      meine.bilder.push(bild);
      meine.fehler = '';
      zeigeEbene();
    }, () => { meine.fehler = 'Das Foto ließ sich nicht lesen.'; zeigeEbene(); });
  } else if (ev.target.id === 'scan-foto' && ev.target.files?.[0]) {
    strichcodeFoto(ev.target.files[0]);
  }
});

// Zurück-Taste (Android) schließt die Ebene, statt die App zu verlassen.
window.addEventListener('popstate', () => {
  if (ebene) schliesseEbene({ ausVerlauf: true });
});

// Ein zweiter Tab hat etwas geändert: neu zeichnen.
window.addEventListener('storage', (ev) => {
  if (ev.key === SCHLUESSEL || ev.key === null) zeige();
});

// Lebenszeichen: beim Öffnen (kurz danach) und beim Weglegen, höchstens alle drei Stunden.
const lebenszeichen = async () => {
  E.statusMelden(lesen(), { tag: heute() });
  // v19: erst die Kennung klären (Wechsel auf eine neue) – solange der Server
  // dazu nicht geantwortet hat, geht nichts hinaus.
  if (!(await LZ.geraetBereit(lesen()))) return;
  LZ.melden(lesen(), { tag: heute(), fassung: FASSUNG, alsApp: standalone() });
  LZ.werteMelden(lesen(), { tag: heute() });
  LZ.essenMelden(lesen(), { tag: heute() });
  LZ.wetteMelden(WE.fuerTobi(lesen(), heute()));
  nameHolen();
};

// v43: Der Name fürs Protokoll kommt einmal vom Server – Uwe muss ihn nicht tippen.
async function nameHolen() {
  const name = await LZ.nameHolen(lesen());
  if (name === undefined) return;
  aendern((s) => {
    if (name && !s.protokollName) s.protokollName = name;
    s.hinweise.nameGeholt = heute();
  });
  // Ist das Protokoll gerade offen, nur das leere Feld füllen – nicht neu zeichnen, wenn jemand darin tippt.
  const feld = document.getElementById('protokoll-name');
  if (name && feld && !feld.value && document.activeElement !== feld) feld.value = lesen().protokollName || '';
}
setTimeout(lebenszeichen, 4000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') lebenszeichen(); });
// Ohne Netz bleibt es ungeschickt und kommt nach, sobald wieder Netz da ist (v13, „Offline zuerst“).
window.addEventListener('online', lebenszeichen);
// v37: ohne Netz gescannte Vorräte bekommen ihren Namen, sobald Netz da ist.
setTimeout(vorratNachsehen, 2000);
window.addEventListener('online', vorratNachsehen);
// v38: eine vorgemerkte KI-Anfrage (Rezepte aus dem Vorrat) geht, sobald Netz da ist.
setTimeout(kochenFragen, 2500);
window.addEventListener('online', kochenFragen);

// Ist die KI eingerichtet (v11)? Beim Öffnen nachfragen; ändert sich etwas, neu zeichnen.
setTimeout(() => K.statusHolen().then((anders) => { if (anders && !ebene) zeige(); }), 800);

// Schlaf und Schritte von der Uhr: beim Öffnen und beim Zurückkommen (höchstens alle zehn Minuten).
setTimeout(() => uhrHolen(), 1500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') uhrHolen(); });

// Über Mitternacht offen geblieben: beim Zurückkommen stimmt „Heute" wieder.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !ebene) zeige();
  // Die Kamera nicht im Hintergrund laufen lassen; zurück, geht sie wieder an.
  if (document.visibilityState === 'hidden') kameraAus();
  else if (ebene?.art === 'scan' && !ebene.nichtGefunden) zeigeEbene();
});

// --- Offline und Aktualisierung --------------------------------------------

/*
 * Kommt eine neue Fassung, übernimmt ihr Worker sofort (skipWaiting,
 * clients.claim). Dann einmal neu laden, damit Seite und Module aus derselben
 * Fassung stammen – aber nicht mitten im Eintragen: Ist die Ebene offen,
 * wartet das Neuladen, bis sie zu ist.
 */
let neuLaden = false;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const warGesteuert = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!warGesteuert || neuLaden) return;
    neuLaden = true;
    if (!ebene) location.reload();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
  /*
   * v23: Das iPhone hält die App vom Home-Bildschirm im Speicher. Holt Uwe
   * sie nur wieder nach vorn, wird nichts neu geladen – und der Browser sieht
   * nicht nach, ob es eine neue Fassung gibt. Tobi, 1.12.2026: „Iwie ist bei
   * Uwe noch v19“ (v22 war seit Stunden draußen). Darum beim Zurückkommen
   * und wenn das Netz wiederkommt selbst nachsehen, höchstens alle zehn
   * Minuten. Gibt es eine neue, lädt die App wie oben einmal neu.
   */
  let zuletztNachgesehen = -Infinity;
  const nachNeuemSehen = () => {
    if (performance.now() - zuletztNachgesehen < 10 * 60 * 1000) return;
    zuletztNachgesehen = performance.now();
    Promise.resolve().then(() => navigator.serviceWorker.getRegistration()).then((r) => r && r.update()).catch(() => {});
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') nachNeuemSehen(); });
  window.addEventListener('online', nachNeuemSehen);
}

// Der Freischalt-Code aus dem Link („#ki=ABCDE-FGHJK"): merken und aus der
// Adresse nehmen – sonst stünde er in jedem Lesezeichen und Bildschirmfoto.
const ausLink = K.codeAusAdresse(location.hash);
if (ausLink) {
  K.kiCodeSetzen(ausLink);
  history.replaceState(history.state, '', location.pathname + location.search);
  if (K.kiAn()) setTimeout(() => meldung('KI freigeschaltet ✨ – Rezepte und Fotos rechnet jetzt die KI aus.'), 200);
}

zeige();
{
  // v32: einmal beim Öffnen, wenn das Eingetragene nicht zur Waage passt
  const l = lueckeFaellig(lesen(), heute());
  if (l && !ebene) oeffneEbene({ art: 'luecke', l });
  // v39: die Führung durch das Neue (mit der Frage zum Ingwershot) – sie führt am Ende zur Wette
  if (!l && !ebene && FU.faellig(lesen(), heute())) oeffneEbene({ art: 'fuehrung' });
  // v35: Tobis Wette, bis Uwe Ja oder Nein sagt
  if (!l && !ebene && wetteFaellig(lesen(), heute())) oeffneEbene({ art: 'wette' });
  // v33: einmal die Woche der Wochenblick – nicht am selben Tag wie das Fenster oben
  const b = !l && !ebene ? wochenblickFaellig(lesen(), heute()) : null;
  if (b) oeffneEbene({ art: 'wochenblick', b, vonSelbst: true });
}
document.documentElement.dataset.bereit = '1';

// v45: Bis hierher gekommen – diese Fassung läuft. Damit weiß index.html beim nächsten Start, dass Seite und Code
// zusammenpassen, und dass die App selbst entscheidet, wann sie für eine neue Fassung neu lädt.
if (window.SEITE) window.SEITE.laeuft = true;
try { localStorage.setItem('mahlzeit.fassung', FASSUNG); } catch { /* dann sieht sie eben jedes Mal nach */ }
