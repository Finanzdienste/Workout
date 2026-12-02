/*
 * Was die App von selbst kennt: übliche Sachen in üblichen Portionen.
 *
 * Bewusst in Portionen („1 Brötchen", „1 Döner"), nicht in Gramm – wer seine
 * Kalorien nicht kennt, wiegt auch nicht ab. Die Werte sind Richtwerte für
 * eine durchschnittliche Portion (Nährwerttabellen, Packungsangaben, gerundet
 * auf 5 kcal); ein Döner vom Imbiss nebenan kann 100 kcal mehr oder weniger
 * haben. Für den Überblick reicht das, und genauer wird es nur mit der
 * Packung in der Hand (dafür „Selbst eintragen").
 *
 * Je Eintrag: Kennung (bleibt fest, an ihr hängt „Oft bei dir"), Name,
 * Portion, kcal und Kohlenhydrate (g) für genau diese Portion, Bereich,
 * weitere Suchwörter und auf Wunsch ein Tausch-Tipp. Die Kennung darf sich
 * nie ändern – alte Einträge verweisen auf sie.
 */

const L = (id, n, p, kcal, kh, k, s = '', t = '') => ({ id, n, p, kcal, kh, k, s, t });

export const BEREICHE = [
  { id: 'brot', n: 'Frühstück & Brot', z: '🥐' },
  { id: 'baecker', n: 'Bäcker & Kuchen', z: '🥨' },
  { id: 'essen', n: 'Mittag & Abend', z: '🍽️' },
  { id: 'snack', n: 'Snacks & Süßes', z: '🍫' },
  { id: 'obst', n: 'Obst & Gemüse', z: '🍎' },
  { id: 'trinken', n: 'Getränke', z: '🥤' },
  { id: 'alkohol', n: 'Bier, Wein & Co.', z: '🍺' },
  { id: 'rezepte', n: 'Rezepte & Meal Prep', z: '🥗' },
  { id: 'vorkochen', n: 'Vorkochen (Boxenstopp)', z: '🍱' },
  { id: 'hafer', n: 'Hafertag', z: '🌾' },
];

const ZERO = 'Cola Zero oder light: fast 0 kcal und kein Zucker.';
const ZUCKERFREI = 'Zuckerfreie Sorte: fast 0 kcal.';

export const LEBENSMITTEL = [
  // Frühstück & Brot
  L('broetchen', 'Brötchen', '1 Stück (55 g)', 140, 27, 'brot', 'semmel schrippe wecken weck rundstueck weizenbroetchen kaiserbroetchen'),
  L('vollkornbroetchen', 'Vollkornbrötchen', '1 Stück (60 g)', 140, 23, 'brot', 'dinkelbroetchen roggenbroetchen'),
  L('koernerbroetchen', 'Körnerbrötchen', '1 Stück (70 g)', 200, 28, 'brot', 'saaten kuerbiskern sonnenblumen mehrkorn'),
  L('laugenbrezel', 'Laugenbrezel', '1 Stück (80 g)', 220, 43, 'brot', 'brezel breze brezn bretzel'),
  L('laugenbroetchen', 'Laugenbrötchen / Laugenstange', '1 Stück (70 g)', 190, 37, 'brot', 'laugenstange laugenecke'),
  L('croissant', 'Croissant', '1 Stück (60 g)', 245, 27, 'brot', 'hoernchen buttercroissant', 'Ein Vollkornbrötchen hat rund 100 kcal weniger und hält länger satt.'),
  L('schokocroissant', 'Schoko-Croissant', '1 Stück (80 g)', 340, 36, 'brot', 'pain au chocolat schokohoernchen'),
  L('toast', 'Toastbrot', '1 Scheibe (25 g)', 65, 12, 'brot', 'toast weissbrot sandwich'),
  L('vollkorntoast', 'Vollkorntoast', '1 Scheibe (28 g)', 70, 11, 'brot', 'toast'),
  L('mischbrot', 'Mischbrot / Graubrot', '1 Scheibe (50 g)', 110, 21, 'brot', 'brot graubrot bauernbrot roggenmischbrot weizenmischbrot stulle'),
  L('vollkornbrot', 'Vollkornbrot', '1 Scheibe (50 g)', 105, 19, 'brot', 'brot schwarzbrot pumpernickel roggenvollkorn dinkelvollkorn stulle'),
  L('knaeckebrot', 'Knäckebrot', '1 Scheibe (10 g)', 35, 7, 'brot', 'knaecke'),
  L('butter', 'Butter', 'für 1 Brot (10 g)', 75, 0, 'brot', 'aufstrich'),
  L('margarine', 'Margarine', 'für 1 Brot (10 g)', 70, 0, 'brot', 'rama aufstrich'),
  L('marmelade', 'Marmelade / Konfitüre', '1 Löffel (20 g)', 50, 12, 'brot', 'konfituere gelee aufstrich'),
  L('honig', 'Honig', '1 Teelöffel (10 g)', 30, 8, 'brot', 'aufstrich'),
  L('nussnougat', 'Nuss-Nougat-Creme', 'für 1 Brot (20 g)', 110, 11, 'brot', 'nutella nusspli schokocreme aufstrich'),
  L('kaese', 'Käse (Gouda o. ä.)', '1 Scheibe (25 g)', 90, 0, 'brot', 'gouda edamer butterkaese tilsiter emmentaler scheibenkaese'),
  L('kaese_light', 'Käse, fettarm', '1 Scheibe (25 g)', 65, 0, 'brot', 'kaese light leicht'),
  L('frischkaese', 'Frischkäse', 'für 1 Brot (25 g)', 60, 1, 'brot', 'philadelphia brunch aufstrich'),
  L('camembert', 'Camembert / Brie', '1 Stück (30 g)', 90, 0, 'brot', 'brie weichkaese kaese'),
  L('salami', 'Salami', '3 Scheiben (20 g)', 75, 0, 'brot', 'wurst aufschnitt'),
  L('schinken', 'Kochschinken', '2 Scheiben (40 g)', 45, 0, 'brot', 'schinken wurst aufschnitt'),
  L('putenbrust', 'Putenbrust (Aufschnitt)', '2 Scheiben (40 g)', 40, 0, 'brot', 'pute gefluegel wurst aufschnitt'),
  L('leberwurst', 'Leberwurst / Teewurst', 'für 1 Brot (20 g)', 65, 0, 'brot', 'teewurst streichwurst mettwurst wurst'),
  L('fleischwurst', 'Fleischwurst / Mortadella', '2 Scheiben (30 g)', 85, 0, 'brot', 'lyoner gelbwurst bierschinken mortadella wurst aufschnitt'),
  L('mett', 'Mett', 'für ½ Brötchen (40 g)', 100, 0, 'brot', 'hackepeter zwiebelmett'),
  L('ei', 'Ei, gekocht', '1 Stück', 85, 0, 'brot', 'eier fruehstuecksei'),
  L('ruehrei', 'Rührei aus 2 Eiern', '1 Portion', 220, 1, 'brot', 'eier omelett'),
  L('spiegelei', 'Spiegelei', '1 Stück', 110, 0, 'brot', 'eier'),
  L('bacon', 'Bacon / Speck, gebraten', '2 Scheiben (20 g)', 110, 0, 'brot', 'speck fruehstuecksspeck'),
  L('muesli', 'Müsli', '1 Schale (50 g)', 180, 31, 'brot', 'fruechtemuesli'),
  L('knuspermuesli', 'Knuspermüsli', '1 Schale (50 g)', 225, 32, 'brot', 'crunchy granola schokomuesli muesli', 'Haferflocken mit frischem Obst: weniger Zucker und länger satt.'),
  L('cornflakes', 'Cornflakes / Frühstücksflocken', '1 Schale (40 g)', 150, 33, 'brot', 'cerealien smacks crispies frosties'),
  L('haferflocken', 'Haferflocken', '1 Schale (50 g)', 185, 29, 'brot', 'oats flocken hafer'),
  L('porridge_milch', 'Porridge mit Milch', '50 g Haferflocken, 250 ml Milch', 300, 41, 'brot', 'haferbrei milch oatmeal hafer'),
  L('milch', 'Milch 1,5 %', '1 Glas (200 ml)', 95, 10, 'brot', 'fettarme milch'),
  L('vollmilch', 'Vollmilch 3,5 %', '1 Glas (200 ml)', 130, 10, 'brot', 'milch'),
  L('joghurt', 'Naturjoghurt', '1 Becher (150 g)', 100, 6, 'brot', 'joghurt natur'),
  L('fruchtjoghurt', 'Fruchtjoghurt', '1 Becher (150 g)', 150, 21, 'brot', 'joghurt erdbeer', 'Naturjoghurt mit frischem Obst hat etwa die Hälfte an Zucker.'),
  L('quark', 'Magerquark', '½ Becher (125 g)', 85, 5, 'brot', 'quark'),
  L('skyr', 'Skyr', '1 Becher (150 g)', 95, 6, 'brot', 'joghurt'),
  L('huettenkaese', 'Hüttenkäse', '½ Becher (100 g)', 100, 3, 'brot', 'koerniger frischkaese cottage'),

  // Bäcker & Kuchen
  L('kaesebroetchen', 'Belegtes Brötchen mit Käse', '1 Stück', 290, 27, 'baecker', 'kaesebroetchen kaesesemmel baecker'),
  L('wurstbroetchen', 'Belegtes Brötchen mit Wurst', '1 Stück', 310, 27, 'baecker', 'salamibroetchen schinkenbroetchen wurstsemmel baecker'),
  L('mettbroetchen', 'Mettbrötchen mit Zwiebeln', '1 ganzes (2 Hälften)', 340, 28, 'baecker', 'hackepeter mett'),
  L('leberkaesbroetchen', 'Leberkäsbrötchen', '1 Stück', 450, 30, 'baecker', 'leberkaesesemmel leberkaessemmel fleischkaese leberkaese'),
  L('fischbroetchen', 'Fischbrötchen', '1 Stück', 320, 28, 'baecker', 'matjes bismarck backfisch krabben'),
  L('frikadellenbroetchen', 'Frikadellenbrötchen', '1 Stück', 380, 32, 'baecker', 'bulette frikadelle'),
  L('kaesekuchen', 'Käsekuchen', '1 Stück (120 g)', 290, 28, 'baecker', 'kuchen'),
  L('obstkuchen', 'Obstkuchen / Apfelkuchen', '1 Stück', 260, 38, 'baecker', 'apfelkuchen blechkuchen pflaumenkuchen kuchen'),
  L('streuselkuchen', 'Streuselkuchen / Butterkuchen', '1 Stück', 340, 45, 'baecker', 'butterkuchen bienenstich zuckerkuchen kuchen'),
  L('torte', 'Sahnetorte', '1 Stück', 400, 38, 'baecker', 'schwarzwaelder kirschtorte sahne torte kuchen'),
  L('berliner', 'Berliner', '1 Stück', 280, 38, 'baecker', 'pfannkuchen krapfen kreppel'),
  L('donut', 'Donut', '1 Stück', 270, 32, 'baecker', 'doughnut'),
  L('muffin', 'Muffin', '1 Stück', 400, 50, 'baecker', 'cupcake schokomuffin'),
  L('teilchen', 'Plunderteilchen', '1 Stück', 350, 42, 'baecker', 'teilchen plunder puddingbrezel puddingteilchen zimtschnecke'),
  L('franzbroetchen', 'Franzbrötchen', '1 Stück (90 g)', 340, 44, 'baecker', 'zimtschnecke'),
  L('nussecke', 'Nussecke', '1 Stück', 460, 40, 'baecker', 'nuss'),
  L('kekse', 'Butterkekse', '3 Stück', 70, 11, 'baecker', 'kekse leibniz'),
  L('schokokekse', 'Schokokekse', '2 Stück', 100, 13, 'baecker', 'kekse cookies prinzenrolle oreo'),
  L('lebkuchen', 'Lebkuchen', '1 Stück (25 g)', 95, 18, 'baecker', 'pfefferkuchen weihnachten'),
  L('spekulatius', 'Spekulatius', '3 Stück', 115, 17, 'baecker', 'kekse weihnachten'),
  L('stollen', 'Christstollen', '1 Scheibe (50 g)', 190, 27, 'baecker', 'stollen weihnachten'),

  // Mittag & Abend
  L('schnitzel_pommes', 'Schnitzel mit Pommes', '1 Teller', 900, 75, 'essen', 'kantine wiener schweineschnitzel pommes', 'Mit Salat statt Pommes: rund 400 kcal weniger.'),
  L('schnitzel', 'Schnitzel, paniert', '1 Stück (150 g)', 380, 15, 'essen', 'wiener schweineschnitzel'),
  L('currywurst_pommes', 'Currywurst mit Pommes', '1 Portion', 850, 75, 'essen', 'currywurst pommes imbiss', 'Mit Brötchen statt Pommes: rund 300 kcal weniger.'),
  L('currywurst', 'Currywurst', '1 Portion (ohne Beilage)', 400, 15, 'essen', 'imbiss'),
  L('pommes', 'Pommes frites', '1 Portion (150 g)', 440, 50, 'essen', 'fritten fries imbiss'),
  L('mayo', 'Mayonnaise', '1 Portion (20 g)', 140, 0, 'essen', 'mayo remoulade', 'Ketchup hat nur ein Siebtel davon.'),
  L('ketchup', 'Ketchup', '1 Portion (20 g)', 20, 5, 'essen', 'tomatenketchup'),
  L('bratwurst_broetchen', 'Bratwurst im Brötchen', '1 Stück', 420, 28, 'essen', 'rostbratwurst grillwurst thueringer imbiss'),
  L('bratwurst', 'Bratwurst', '1 Stück (100 g)', 280, 1, 'essen', 'rostbratwurst grillwurst'),
  L('bockwurst', 'Bockwurst / Wiener', '1 Stück (80 g)', 220, 0, 'essen', 'wiener wuerstchen frankfurter'),
  L('frikadelle', 'Frikadelle', '1 Stück (100 g)', 250, 8, 'essen', 'bulette fleischpflanzerl fleischkuechle hackbaellchen'),
  L('leberkaese', 'Leberkäse', '1 Scheibe (150 g)', 430, 1, 'essen', 'fleischkaese'),
  L('doener', 'Döner', '1 Stück', 700, 60, 'essen', 'kebab kebap doener imbiss', 'Als Teller mit Salat statt im Brot: rund 150 kcal weniger und kaum Kohlenhydrate.'),
  L('duerum', 'Dürüm', '1 Stück', 800, 65, 'essen', 'yufka wrap doener kebab'),
  L('doener_teller', 'Dönerteller mit Salat', '1 Teller, ohne Pommes', 550, 15, 'essen', 'doener kebab teller'),
  L('falafel', 'Falafel im Brot', '1 Stück', 600, 70, 'essen', 'falafel vegetarisch'),
  L('pizza_margherita', 'Pizza Margherita', '1 ganze (Ø 30 cm)', 850, 110, 'essen', 'pizza pizzeria'),
  L('pizza_salami', 'Pizza Salami', '1 ganze (Ø 30 cm)', 1000, 110, 'essen', 'pizza pizzeria schinken thunfisch', 'Halbe Pizza und ein Salat dazu: rund 400 kcal weniger.'),
  L('tk_pizza', 'Tiefkühlpizza', '1 ganze (ca. 350 g)', 880, 95, 'essen', 'pizza tk fertigpizza ristorante'),
  L('pizzastueck', 'Pizzastück vom Bäcker', '1 Stück', 450, 50, 'essen', 'pizza baecker'),
  L('spaghetti_bolo', 'Spaghetti Bolognese', '1 Teller', 700, 85, 'essen', 'nudeln bolo pasta hackfleisch'),
  L('nudeln_tomate', 'Nudeln mit Tomatensoße', '1 Teller', 550, 95, 'essen', 'pasta spaghetti napoli tomatensauce'),
  L('nudeln_sahne', 'Nudeln mit Sahnesoße', '1 Teller', 850, 85, 'essen', 'carbonara pasta sahnesauce spaghetti'),
  L('lasagne', 'Lasagne', '1 Portion (400 g)', 600, 50, 'essen', 'pasta auflauf'),
  L('kaesespaetzle', 'Käsespätzle', '1 Portion', 800, 75, 'essen', 'spaetzle'),
  L('nudeln', 'Nudeln, gekocht', '1 Portion (250 g)', 360, 70, 'essen', 'pasta spaghetti beilage'),
  L('reis', 'Reis, gekocht', '1 Portion (200 g)', 260, 56, 'essen', 'beilage basmati'),
  L('kartoffeln', 'Salzkartoffeln', '4 Stück (200 g)', 145, 30, 'essen', 'kartoffeln pellkartoffeln beilage'),
  L('pueree', 'Kartoffelpüree', '1 Portion (200 g)', 200, 26, 'essen', 'kartoffelbrei stampf beilage'),
  L('bratkartoffeln', 'Bratkartoffeln', '1 Portion (200 g)', 300, 35, 'essen', 'kartoffeln beilage'),
  L('kartoffelsalat_mayo', 'Kartoffelsalat mit Mayo', '1 Portion (200 g)', 380, 30, 'essen', 'kartoffelsalat', 'Mit Essig und Öl statt Mayo: fast die Hälfte.'),
  L('kartoffelsalat_essig', 'Kartoffelsalat mit Essig & Öl', '1 Portion (200 g)', 220, 30, 'essen', 'kartoffelsalat'),
  L('knoedel', 'Klöße / Knödel', '2 Stück', 260, 55, 'essen', 'kloesse kartoffelkloesse semmelknoedel beilage'),
  L('braten', 'Braten mit Soße', '1 Portion (150 g)', 400, 5, 'essen', 'schweinebraten krustenbraten rinderbraten sauerbraten'),
  L('roulade', 'Rinderroulade mit Soße', '1 Stück', 350, 8, 'essen', 'roulade'),
  L('gulasch', 'Gulasch', '1 Portion (250 g)', 400, 10, 'essen', 'rindergulasch'),
  L('haehnchenbrust', 'Hähnchenbrust, gebraten', '1 Stück (150 g)', 230, 0, 'essen', 'haehnchen huhn huehnchen chicken putenschnitzel'),
  L('haehnchen_halb', 'Halbes Hähnchen', '½ Grillhähnchen', 600, 0, 'essen', 'brathaehnchen broiler grillhaehnchen hendl'),
  L('nuggets', 'Chicken Nuggets', '6 Stück', 270, 16, 'essen', 'nuggets fast food'),
  L('burger', 'Burger, groß (Fast Food)', '1 Stück', 500, 42, 'essen', 'big mac whopper hamburger fast food'),
  L('cheeseburger', 'Cheeseburger', '1 Stück', 300, 31, 'essen', 'hamburger fast food'),
  L('fastfood_pommes', 'Pommes (Fast Food, mittel)', '1 Portion', 330, 42, 'essen', 'fritten fries fast food'),
  L('fischstaebchen', 'Fischstäbchen', '5 Stück (150 g)', 290, 25, 'essen', 'fisch'),
  L('lachs', 'Lachs, gebraten', '1 Stück (150 g)', 310, 0, 'essen', 'fisch'),
  L('backfisch', 'Backfisch / Fisch paniert', '1 Stück (150 g)', 330, 20, 'essen', 'fisch seelachs paniert'),
  L('sushi', 'Sushi', '8 Stück', 350, 60, 'essen', 'maki nigiri'),
  L('asia_nudeln', 'Gebratene Nudeln mit Hähnchen', '1 Box', 700, 85, 'essen', 'asia wok mie china nudeln'),
  L('asia_reis', 'Gebratener Reis mit Hähnchen', '1 Box', 650, 85, 'essen', 'asia wok china reis'),
  L('curry', 'Hähnchen-Curry mit Reis', '1 Teller', 700, 80, 'essen', 'curry indisch thai'),
  L('chili', 'Chili con Carne', '1 Teller (350 g)', 450, 35, 'essen', 'chili'),
  L('eintopf', 'Eintopf mit Wurst', '1 Teller', 450, 40, 'essen', 'erbsensuppe linsensuppe linseneintopf kartoffelsuppe suppe'),
  L('gemuesesuppe', 'Gemüsesuppe', '1 Teller', 150, 20, 'essen', 'suppe bruehe'),
  L('gruenkohl', 'Grünkohl mit Kassler und Pinkel', '1 Teller', 950, 40, 'essen', 'kohl pinkel kassler'),
  L('salat_klein', 'Beilagensalat mit Dressing', '1 Schale', 120, 6, 'essen', 'salat gemischter'),
  L('salat_gross', 'Großer Salat mit Hähnchen oder Käse', '1 Teller', 420, 15, 'essen', 'salat salatteller'),
  L('wrap', 'Wrap mit Hähnchen', '1 Stück', 450, 45, 'essen', 'wrap'),
  L('auflauf', 'Auflauf (Nudeln oder Kartoffeln)', '1 Portion (350 g)', 550, 45, 'essen', 'gratin ueberbacken nudelauflauf kartoffelauflauf'),
  L('fertiggericht', 'Fertiggericht', '1 Packung (400 g)', 500, 55, 'essen', 'mikrowelle tiefkuehl'),

  // Snacks & Süßes
  L('schokolade', 'Schokolade', '1 Reihe (25 g)', 135, 14, 'snack', 'milchschokolade tafel ritter sport'),
  L('schokolade_tafel', 'Schokolade, ganze Tafel', '100 g', 540, 56, 'snack', 'milchschokolade tafel'),
  L('schokoriegel', 'Schokoriegel', '1 Riegel (50 g)', 240, 30, 'snack', 'mars snickers twix kitkat bounty balisto'),
  L('gummibaerchen', 'Gummibärchen', '1 Handvoll (25 g)', 85, 19, 'snack', 'haribo fruchtgummi weingummi'),
  L('chips', 'Chips', '1 Handvoll (25 g)', 135, 13, 'snack', 'kartoffelchips'),
  L('chips_tuete', 'Chips, ganze Tüte', '175 g', 940, 88, 'snack', 'kartoffelchips', 'Eine Handvoll in eine Schale füllen statt aus der Tüte essen.'),
  L('flips', 'Erdnussflips', '1 Handvoll (25 g)', 130, 12, 'snack', 'flips'),
  L('salzstangen', 'Salzstangen', '1 Handvoll (25 g)', 95, 19, 'snack', 'salzbrezeln knabbern'),
  L('nuesse', 'Nüsse', '1 Handvoll (25 g)', 160, 3, 'snack', 'walnuesse mandeln haselnuesse cashew studentenfutter'),
  L('erdnuesse', 'Erdnüsse, geröstet', '1 Handvoll (25 g)', 150, 3, 'snack', 'erdnuss'),
  L('muesliriegel', 'Müsliriegel', '1 Stück (25 g)', 100, 16, 'snack', 'corny'),
  L('proteinriegel', 'Eiweißriegel', '1 Stück (60 g)', 210, 18, 'snack', 'proteinriegel protein'),
  L('eis_kugel', 'Eis', '1 Kugel', 110, 14, 'snack', 'eiscreme speiseeis'),
  L('eis_stiel', 'Eis am Stiel mit Schokolade', '1 Stück', 260, 25, 'snack', 'magnum eis'),
  L('pudding', 'Pudding', '1 Becher (125 g)', 135, 22, 'snack', 'schokopudding griessbrei dessert'),
  L('popcorn', 'Popcorn, süß', 'kleine Tüte (50 g)', 240, 38, 'snack', 'kino'),
  L('gebrannte_mandeln', 'Gebrannte Mandeln', '1 Tüte (100 g)', 500, 45, 'snack', 'weihnachtsmarkt mandeln'),
  L('zucker', 'Zucker', '1 Teelöffel / 1 Stück', 16, 4, 'snack', 'wuerfelzucker'),

  // Obst & Gemüse
  L('apfel', 'Apfel', '1 Stück (150 g)', 80, 17, 'obst', 'aepfel obst'),
  L('banane', 'Banane', '1 Stück (120 g)', 110, 24, 'obst', 'obst'),
  L('birne', 'Birne', '1 Stück (150 g)', 85, 18, 'obst', 'obst'),
  L('orange', 'Orange', '1 Stück (150 g)', 70, 13, 'obst', 'apfelsine obst'),
  L('mandarine', 'Mandarine / Clementine', '1 Stück (60 g)', 30, 6, 'obst', 'clementine obst'),
  L('trauben', 'Weintrauben', '1 Handvoll (100 g)', 70, 16, 'obst', 'trauben obst'),
  L('erdbeeren', 'Erdbeeren', '1 Schale (200 g)', 65, 11, 'obst', 'obst beeren'),
  L('beeren', 'Beeren', '1 Handvoll (100 g)', 45, 7, 'obst', 'heidelbeeren himbeeren blaubeeren brombeeren obst'),
  L('kiwi', 'Kiwi', '1 Stück (75 g)', 45, 8, 'obst', 'obst'),
  L('melone', 'Wassermelone', '1 Stück (250 g)', 75, 19, 'obst', 'melone obst'),
  L('gurke', 'Gurke', '½ Gurke (200 g)', 25, 4, 'obst', 'gemuese salatgurke'),
  L('tomate', 'Tomate', '1 Stück (80 g)', 15, 2, 'obst', 'tomaten cherrytomaten gemuese'),
  L('paprika', 'Paprika', '1 Stück (150 g)', 35, 6, 'obst', 'gemuese'),
  L('moehre', 'Möhre', '1 Stück (80 g)', 25, 4, 'obst', 'karotte mohrruebe gemuese'),
  L('rohkost', 'Rohkost / Gemüsesticks', '1 Schale (150 g)', 40, 7, 'obst', 'gemuese'),
  L('gemuese', 'Gemüse, gegart', '1 Portion (200 g)', 70, 8, 'obst', 'brokkoli blumenkohl erbsen bohnen moehren beilage'),
  L('avocado', 'Avocado', '½ Stück', 160, 1, 'obst', 'avocado'),
  L('smoothie', 'Smoothie', '1 Flasche (250 ml)', 140, 30, 'obst', 'true fruits', 'Ganzes Obst sättigt mehr, und der Zucker kommt langsamer ins Blut.'),

  // Getränke
  L('wasser', 'Wasser', '1 Glas', 0, 0, 'trinken', 'mineralwasser sprudel leitungswasser'),
  L('kaffee', 'Kaffee, schwarz', '1 Tasse', 2, 0, 'trinken', 'espresso filterkaffee'),
  L('kaffee_milch', 'Kaffee mit Milch', '1 Tasse', 20, 1, 'trinken', 'kaffee'),
  L('kaffee_mz', 'Kaffee mit Milch und Zucker', '1 Tasse', 45, 7, 'trinken', 'kaffee zucker', 'Süßstoff statt Zucker spart den Zucker ganz.'),
  L('cappuccino', 'Cappuccino', '1 Tasse', 90, 7, 'trinken', 'milchkaffee kaffee'),
  L('latte', 'Latte macchiato', '1 großes Glas (300 ml)', 160, 12, 'trinken', 'latte milchkaffee flat white kaffee', 'Mit fettarmer Milch: rund 40 kcal weniger.'),
  L('kakao', 'Kakao', '1 Becher (250 ml)', 200, 28, 'trinken', 'heisse schokolade'),
  L('tee', 'Tee, ungesüßt', '1 Tasse', 0, 0, 'trinken', 'kraeutertee fruechtetee gruener tee schwarzer tee'),
  L('cola_dose', 'Cola', '1 Dose (0,33 l)', 140, 35, 'trinken', 'coca cola pepsi coke', ZERO),
  L('cola_flasche', 'Cola', '1 Flasche (0,5 l)', 210, 53, 'trinken', 'coca cola pepsi coke', 'Cola Zero oder light: spart 210 kcal und 53 g Zucker.'),
  L('cola_zero', 'Cola Zero / light', '1 Flasche (0,5 l)', 1, 0, 'trinken', 'coca cola zero light coke'),
  L('limo', 'Limonade', '1 Flasche (0,5 l)', 180, 44, 'trinken', 'fanta sprite mezzo mix spezi brause', 'Zero-Sorte oder Wasser mit Zitrone: fast 0 kcal.'),
  L('eistee', 'Eistee', '1 Flasche (0,5 l)', 130, 32, 'trinken', 'ice tea lipton', 'Ungesüßter Tee, kalt: 0 kcal.'),
  L('apfelschorle', 'Apfelschorle', '1 Flasche (0,5 l)', 115, 27, 'trinken', 'schorle saftschorle', 'Selbst mischen, 1 Teil Saft auf 3 Teile Wasser: halb so viel.'),
  L('saft', 'Saft (Apfel, Orange)', '1 Glas (200 ml)', 90, 21, 'trinken', 'apfelsaft orangensaft o-saft multivitamin', 'Lieber den Apfel essen: Er sättigt, und der Zucker kommt langsamer ins Blut.'),
  L('energy', 'Energydrink', '1 Dose (0,25 l)', 115, 27, 'trinken', 'red bull energy', ZUCKERFREI),
  L('energy_gross', 'Energydrink, groß', '1 Dose (0,5 l)', 230, 55, 'trinken', 'monster rockstar energy', ZUCKERFREI),
  L('eiweissshake', 'Eiweißshake mit Wasser', '1 Becher', 120, 3, 'trinken', 'protein shake whey'),

  // Bier, Wein & Co.
  L('bier', 'Bier (Pils)', '1 Flasche (0,5 l)', 210, 15, 'alkohol', 'pils helles export'),
  L('bier_klein', 'Bier (Pils)', '1 Flasche (0,33 l)', 140, 10, 'alkohol', 'pils helles'),
  L('weizen', 'Weizenbier', '1 Glas (0,5 l)', 230, 18, 'alkohol', 'hefeweizen weissbier bier'),
  L('alkoholfrei', 'Alkoholfreies Bier', '1 Flasche (0,5 l)', 120, 25, 'alkohol', 'bier alkoholfrei'),
  L('radler', 'Radler / Alster', '1 Flasche (0,5 l)', 200, 30, 'alkohol', 'alsterwasser bier'),
  L('wein', 'Wein', '1 Glas (0,2 l)', 160, 2, 'alkohol', 'rotwein weisswein rose'),
  L('sekt', 'Sekt / Prosecco', '1 Glas (0,1 l)', 80, 4, 'alkohol', 'prosecco champagner'),
  L('spritz', 'Aperol Spritz', '1 Glas', 150, 13, 'alkohol', 'aperol hugo spritz'),
  L('schnaps', 'Schnaps', '1 Glas (2 cl)', 50, 0, 'alkohol', 'korn vodka wodka kurzer klarer'),
  L('longdrink', 'Longdrink mit Cola o. ä.', '1 Glas', 220, 25, 'alkohol', 'whisky cola cuba libre wodka energy gin tonic', 'Mit Cola Zero oder Tonic light: rund 100 kcal weniger.'),
  L('gluehwein', 'Glühwein', '1 Becher (0,2 l)', 200, 22, 'alkohol', 'weihnachtsmarkt punsch'),

  // Rezepte & Meal Prep (v7) – Uwes Frühstück und vier Gerichte zum Vorkochen,
  // je Portion; Werte aus der Rechnung seines Plans (Tobi, 19.11.)
  L('overnight_oats', 'Overnight Oats', '50 g Haferflocken, 30 g Haferkleie, 20 g Leinsamen, Zimt, Wasser', 385, 46, 'rezepte', 'oats haferflocken haferkleie leinsamen fruehstueck'),
  L('overnight_oats_skyr', 'Overnight Oats mit Skyr', '50 g Haferflocken, 15 g Haferkleie, 20 g Leinsamen, 200 g Skyr', 455, 49, 'rezepte', 'oats haferflocken skyr eiweiss protein fruehstueck'),
  L('overnight_oats_whey', 'Overnight Oats mit Eiweißpulver', '50 g Haferflocken, 15 g Haferkleie, 20 g Leinsamen, 30 g Whey', 450, 45, 'rezepte', 'oats haferflocken whey protein eiweisspulver fruehstueck'),
  L('mp_haehnchen_blech', 'Hähnchen-Kartoffel-Blech', '1 Portion (200 g Hähnchen, 300 g Kartoffeln, Gemüse)', 590, 58, 'rezepte', 'haehnchen kartoffeln blech ofen meal prep'),
  L('mp_rinder_chili', 'Rinder-Chili mit Bohnen und Mais', '1 Portion (½ Topf)', 620, 46, 'rezepte', 'chili rind hackfleisch bohnen mais meal prep'),
  L('mp_thunfisch_nudeln', 'Thunfisch-Nudel-Pfanne mit Spinat', '1 Portion (75 g Nudeln, 1 Dose Thunfisch)', 580, 56, 'rezepte', 'thunfisch nudeln spinat meal prep'),
  L('mp_puten_reis', 'Puten-Gemüse-Pfanne mit Reis', '1 Portion (190 g Pute, 70 g Reis)', 560, 64, 'rezepte', 'pute putenbrust reis asia wok gemuese meal prep'),
  L('magerquark_beeren', 'Magerquark mit Beeren', '250 g Quark, 100 g Beeren', 230, 18, 'rezepte', 'quark beeren snack eiweiss'),

  // Hafertag – die Portionen nach dem Infoblatt (75 g Haferflocken je Mahlzeit)
  L('hafer_wasser', 'Haferbrei mit Wasser (Hafertag)', '75 g Haferflocken', 275, 44, 'hafer', 'hafertag haferschleim porridge haferkur suess'),
  L('hafer_bruehe', 'Haferbrei mit Gemüsebrühe (Hafertag)', '75 g Haferflocken, etwas Gemüse', 285, 45, 'hafer', 'hafertag haferschleim porridge haferkur herzhaft'),
];

/** Was ein neuer Nutzer sieht, bevor er etwas sucht – das Übliche. */
export const BELIEBT = [
  'broetchen', 'butter', 'kaese', 'kaffee_milch', 'kaesebroetchen', 'apfel', 'banane',
  'currywurst_pommes', 'doener', 'schnitzel_pommes', 'pizza_salami', 'cola_flasche', 'bier', 'schokolade',
];

/*
 * Eiweiß je Portion in g (v7). Tobi, 19.11.: „Alles" – zu Uwes Plan, der
 * sich ums Eiweiß dreht. Richtwerte wie die kcal, gerundet.
 */
const EIWEISS = {
  broetchen: 5, vollkornbroetchen: 5, koernerbroetchen: 7, laugenbrezel: 7, laugenbroetchen: 6, croissant: 5, schokocroissant: 6,
  toast: 2, vollkorntoast: 3, mischbrot: 3, vollkornbrot: 4, knaeckebrot: 1, butter: 0, margarine: 0, marmelade: 0, honig: 0,
  nussnougat: 1, kaese: 6, kaese_light: 8, frischkaese: 1, camembert: 6, salami: 4, schinken: 8, putenbrust: 8, leberwurst: 2,
  fleischwurst: 4, mett: 8, ei: 7, ruehrei: 14, spiegelei: 7, bacon: 6, muesli: 5, knuspermuesli: 4, cornflakes: 3, haferflocken: 7,
  porridge_milch: 15, milch: 7, vollmilch: 7, joghurt: 6, fruchtjoghurt: 5, quark: 15, skyr: 16, huettenkaese: 12,
  kaesebroetchen: 13, wurstbroetchen: 11, mettbroetchen: 20, leberkaesbroetchen: 18, fischbroetchen: 14, frikadellenbroetchen: 18,
  kaesekuchen: 9, obstkuchen: 3, streuselkuchen: 5, torte: 5, berliner: 5, donut: 4, muffin: 5, teilchen: 5, franzbroetchen: 6,
  nussecke: 7, kekse: 1, schokokekse: 1, lebkuchen: 1, spekulatius: 1, stollen: 3,
  schnitzel_pommes: 38, schnitzel: 32, currywurst_pommes: 20, currywurst: 14, pommes: 5, mayo: 0, ketchup: 0,
  bratwurst_broetchen: 17, bratwurst: 13, bockwurst: 10, frikadelle: 15, leberkaese: 18, doener: 35, duerum: 38, doener_teller: 40,
  falafel: 18, pizza_margherita: 32, pizza_salami: 40, tk_pizza: 33, pizzastueck: 16, spaghetti_bolo: 30, nudeln_tomate: 17,
  nudeln_sahne: 28, lasagne: 30, kaesespaetzle: 30, nudeln: 12, reis: 5, kartoffeln: 4, pueree: 4, bratkartoffeln: 5,
  kartoffelsalat_mayo: 4, kartoffelsalat_essig: 4, knoedel: 5, braten: 35, roulade: 32, gulasch: 40, haehnchenbrust: 45,
  haehnchen_halb: 60, nuggets: 15, burger: 26, cheeseburger: 15, fastfood_pommes: 4, fischstaebchen: 18, lachs: 30, backfisch: 25,
  sushi: 14, asia_nudeln: 30, asia_reis: 25, curry: 35, chili: 30, eintopf: 22, gemuesesuppe: 4, gruenkohl: 45, salat_klein: 2,
  salat_gross: 30, wrap: 25, auflauf: 22, fertiggericht: 20,
  schokolade: 2, schokolade_tafel: 7, schokoriegel: 3, gummibaerchen: 2, chips: 2, chips_tuete: 11, flips: 3, salzstangen: 3,
  nuesse: 5, erdnuesse: 6, muesliriegel: 2, proteinriegel: 20, eis_kugel: 2, eis_stiel: 3, pudding: 4, popcorn: 2,
  gebrannte_mandeln: 18, zucker: 0, apfel: 0, banane: 1, birne: 1, orange: 1, mandarine: 0, trauben: 1, erdbeeren: 1, beeren: 1,
  kiwi: 1, melone: 1, gurke: 1, tomate: 1, paprika: 1, moehre: 1, rohkost: 1, gemuese: 5, avocado: 2, smoothie: 1,
  wasser: 0, kaffee: 0, kaffee_milch: 1, kaffee_mz: 1, cappuccino: 5, latte: 9, kakao: 8, tee: 0, cola_dose: 0, cola_flasche: 0,
  cola_zero: 0, limo: 0, eistee: 0, apfelschorle: 0, saft: 1, energy: 0, energy_gross: 0, eiweissshake: 24,
  bier: 2, bier_klein: 2, weizen: 3, alkoholfrei: 2, radler: 1, wein: 0, sekt: 0, spritz: 0, schnaps: 0, longdrink: 0, gluehwein: 0,
  overnight_oats: 16, overnight_oats_skyr: 36, overnight_oats_whey: 38, mp_haehnchen_blech: 54, mp_rinder_chili: 52,
  mp_thunfisch_nudeln: 50, mp_puten_reis: 53, magerquark_beeren: 31,
  hafer_wasser: 10, hafer_bruehe: 11,
};
LEBENSMITTEL.forEach((l) => { l.ei = EIWEISS[l.id]; });

/*
 * Zucker je Portion in g (v29) – aller Zucker, wie er auf der Packung unter
 * „davon Zucker“ steht, also auch der aus Obst und Milch. Tobi, 2.12.2026:
 * „Lass noch Zucker in der app als Nährstoff bei den Rezepten und so
 * ergänzen mit tagesziel und so“. Richtwerte wie die kcal, gerundet.
 */
const ZUCKER = {
  broetchen: 1, vollkornbroetchen: 1, koernerbroetchen: 1, laugenbrezel: 1, laugenbroetchen: 1, croissant: 4, schokocroissant: 12,
  toast: 1, vollkorntoast: 1, mischbrot: 1, vollkornbrot: 1, knaeckebrot: 0, butter: 0, margarine: 0, marmelade: 12, honig: 8,
  nussnougat: 11, kaese: 0, kaese_light: 0, frischkaese: 1, camembert: 0, salami: 0, schinken: 0, putenbrust: 0, leberwurst: 0,
  fleischwurst: 0, mett: 0, ei: 0, ruehrei: 1, spiegelei: 0, bacon: 0, muesli: 9, knuspermuesli: 12, cornflakes: 4, haferflocken: 1,
  porridge_milch: 13, milch: 10, vollmilch: 9, joghurt: 6, fruchtjoghurt: 20, quark: 5, skyr: 5, huettenkaese: 3,
  kaesebroetchen: 1, wurstbroetchen: 1, mettbroetchen: 2, leberkaesbroetchen: 2, fischbroetchen: 4, frikadellenbroetchen: 2,
  kaesekuchen: 18, obstkuchen: 22, streuselkuchen: 22, torte: 28, berliner: 15, donut: 14, muffin: 30, teilchen: 18, franzbroetchen: 18,
  nussecke: 22, kekse: 3, schokokekse: 6, lebkuchen: 10, spekulatius: 7, stollen: 13,
  schnitzel_pommes: 2, schnitzel: 1, currywurst_pommes: 12, currywurst: 10, pommes: 1, mayo: 0, ketchup: 4,
  bratwurst_broetchen: 2, bratwurst: 0, bockwurst: 0, frikadelle: 1, leberkaese: 0, doener: 8, duerum: 8, doener_teller: 6,
  falafel: 8, pizza_margherita: 10, pizza_salami: 10, tk_pizza: 10, pizzastueck: 5, spaghetti_bolo: 12, nudeln_tomate: 12,
  nudeln_sahne: 6, lasagne: 10, kaesespaetzle: 4, nudeln: 1, reis: 0, kartoffeln: 1, pueree: 5, bratkartoffeln: 1,
  kartoffelsalat_mayo: 4, kartoffelsalat_essig: 4, knoedel: 1, braten: 3, roulade: 4, gulasch: 6, haehnchenbrust: 0,
  haehnchen_halb: 0, nuggets: 0, burger: 9, cheeseburger: 7, fastfood_pommes: 0, fischstaebchen: 1, lachs: 0, backfisch: 1,
  sushi: 10, asia_nudeln: 15, asia_reis: 10, curry: 10, chili: 10, eintopf: 6, gemuesesuppe: 8, gruenkohl: 5, salat_klein: 4,
  salat_gross: 7, wrap: 6, auflauf: 7, fertiggericht: 10,
  schokolade: 13, schokolade_tafel: 52, schokoriegel: 25, gummibaerchen: 12, chips: 0, chips_tuete: 1, flips: 1, salzstangen: 0,
  nuesse: 1, erdnuesse: 1, muesliriegel: 8, proteinriegel: 4, eis_kugel: 12, eis_stiel: 22, pudding: 18, popcorn: 25,
  gebrannte_mandeln: 40, zucker: 4, apfel: 15, banane: 15, birne: 15, orange: 13, mandarine: 6, trauben: 16, erdbeeren: 10, beeren: 5,
  kiwi: 7, melone: 16, gurke: 3, tomate: 2, paprika: 6, moehre: 4, rohkost: 6, gemuese: 6, avocado: 0, smoothie: 28,
  wasser: 0, kaffee: 0, kaffee_milch: 1, kaffee_mz: 6, cappuccino: 7, latte: 12, kakao: 26, tee: 0, cola_dose: 35, cola_flasche: 53,
  cola_zero: 0, limo: 44, eistee: 32, apfelschorle: 26, saft: 20, energy: 27, energy_gross: 55, eiweissshake: 2,
  bier: 0, bier_klein: 0, weizen: 0, alkoholfrei: 12, radler: 25, wein: 2, sekt: 2, spritz: 12, schnaps: 0, longdrink: 24, gluehwein: 20,
  overnight_oats: 2, overnight_oats_skyr: 9, overnight_oats_whey: 3, mp_haehnchen_blech: 8, mp_rinder_chili: 12,
  mp_thunfisch_nudeln: 5, mp_puten_reis: 8, magerquark_beeren: 15,
  hafer_wasser: 1, hafer_bruehe: 3,
};
LEBENSMITTEL.forEach((l) => { l.zu = ZUCKER[l.id]; });

export const NACH_ID = new Map(LEBENSMITTEL.map((l) => [l.id, l]));
