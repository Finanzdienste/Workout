# Outlook nachgestellt: laesst haken.ps1 (den Teil von kalender/outlook-haken.ps1,
# der an Tobis Arbeits-PC als Datei liegt) wirklich laufen - gegen ein Outlook
# aus Attrappen. Hier gibt es kein Windows mit Outlook; so ist wenigstens
# geprueft, was das Skript mit Mails und Aufgaben tut (v289, v290, v293).
#
# Aufruf mit PowerShell 7, auf jedem System (unter Linux ohne ICU mit
# DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1):
#   pwsh -NoProfile -File kalender/outlook-nachbau.ps1 kalender/outlook-haken.ps1 <leerer Ordner>
#
# Nicht geprueft: die Regeln, die geplante Aufgabe und alles, was echtes
# Outlook anders macht als diese Attrappen (COM, Rechte, Exchange).
# Achtung beim Erweitern: PowerShell unterscheidet $b und $B nicht.
param($datei, $lad)
$text = Get-Content -Raw -LiteralPath $datei
$m = [regex]::Match($text, "(?s)@'\r?\n(.*?)\r?\n'@")
$helfer = $m.Groups[1].Value.Replace('__ABSENDER__', "'ich@gmail.example', 'ich@alt.example'")
$env:LOCALAPPDATA = $lad
New-Item -ItemType Directory -Force -Path (Join-Path $lad 'WorkoutHaken') | Out-Null
$script:fails = 0
function Check($ok, $was) { if ($ok) { "OK   $was" } else { "FAIL $was"; $script:fails++ } }

$script:OutlookOffen = $true
function Get-Process { param($Name, $ErrorAction) if ($script:OutlookOffen) { 'OUTLOOK' } }
function NeuerOrdner($name) {
  $o = [pscustomobject]@{ Name = $name; Liste = [System.Collections.ArrayList]@(); Items = $null; Folders = $null }
  $items = [pscustomobject]@{ Ordner = $o }
  $items | Add-Member ScriptMethod Restrict { param($f)
    $anfang = [regex]::Match($f, "LIKE '(.*)%'").Groups[1].Value
    ,@($this.Ordner.Liste | Where-Object { ([string]$_.Subject).StartsWith($anfang) -or ([string]$_.Subject).ToLower().StartsWith($anfang.ToLower()) })
  }
  $items | Add-Member ScriptProperty Count { $this.Ordner.Liste.Count }
  $o.Items = $items
  $o
}
function Welt {
  $w = [pscustomobject]@{ Inbox = (NeuerOrdner 'Posteingang'); Weg = (NeuerOrdner 'Geloescht'); Alt = (NeuerOrdner 'Workout'); Aufgaben = (NeuerOrdner 'Aufgaben'); AltDa = $true; Endgueltig = 0 }
  $folders = [pscustomobject]@{ Welt = $w }
  $folders | Add-Member ScriptMethod Item { param($n) if ($n -eq 'Workout' -and $this.Welt.AltDa) { $this.Welt.Alt } else { throw 'Ordner nicht gefunden' } }
  $w.Inbox.Folders = $folders
  $w
}
function Mail($w, $ordner, $betreff, $von, $wann, $text = '') {
  $x = [pscustomobject]@{ Class = 43; Subject = $betreff; SenderEmailAddress = $von; ReceivedTime = $wann; Body = $text; Ordner = $ordner; Welt = $w }
  $x | Add-Member ScriptMethod Delete {
    $this.Ordner.Liste.Remove($this)
    if ($this.Ordner -eq $this.Welt.Weg) { $this.Welt.Endgueltig++ } else { $this.Ordner = $this.Welt.Weg; [void]$this.Welt.Weg.Liste.Add($this) }
  }
  [void]$ordner.Liste.Add($x)
  $x
}
function Aufgabe($w, $betreff, $faellig, $fertig = $false) {
  $t = [pscustomobject]@{ Class = 48; Subject = $betreff; Body = ''; StartDate = $null; DueDate = $faellig; ReminderSet = $true; Complete = $fertig; Welt = $w; Gespeichert = $false }
  $t | Add-Member ScriptMethod Save { if (-not $this.Gespeichert) { $this.Gespeichert = $true; [void]$this.Welt.Aufgaben.Liste.Add($this) } }
  $t | Add-Member ScriptMethod MarkComplete { $this.Complete = $true }
  $t
}
function New-Object { param($ComObject, [switch]$Dummy)
  $w = $script:W
  $ns = [pscustomobject]@{ Welt = $w }
  $ns | Add-Member ScriptMethod GetDefaultFolder { param($n) switch ($n) { 6 { $this.Welt.Inbox } 3 { $this.Welt.Weg } 13 { $this.Welt.Aufgaben } default { throw "Ordner $n" } } }
  $ol = [pscustomobject]@{ Welt = $w; Ns = $ns }
  $ol | Add-Member ScriptMethod GetNamespace { param($n) $this.Ns }
  $ol | Add-Member ScriptMethod CreateItem { param($n) if ($n -ne 3) { throw 'kein Task' }; Aufgabe $this.Welt '' ([datetime]'4501-01-01') }
  $ol
}
function Lauf { (& ([scriptblock]::Create($helfer)) | Out-String).Trim() }
$B = 'B' + [char]0x00FC + 'ro-Workout'
$heute = (Get-Date).Date
$frueh = $heute.AddHours(6).AddMinutes(10)

# a) Der Uebergang wie bei Tobi am 16.12.: echte Mail (alte Adresse) im Unterordner, Testmail von heute in Geloeschte Elemente.
$script:W = Welt
$null = Mail $W $W.Alt "$B · 3 Übungen · 10 Sätze" 'ich@alt.example' $heute.AddHours(9).AddMinutes(53) "Achtung! Diese Nachricht wurde von ausserhalb gesendet.`r`n`r`n• 4 × 8–20 Liegestütze`r`n• 3 × 12–20 Band-Seitheben"
$null = Mail $W $W.Weg "$B · Test" 'ich@gmail.example' $heute.AddHours(8).AddMinutes(50) 'Testmail'
$null = Mail $W $W.Weg "$B von jemand anderem" 'fremd@example.org' $frueh 'nein'
$ra = Lauf
Check ($W.Aufgaben.Liste.Count -eq 1 -and $W.Aufgaben.Liste[0].Subject -eq "$B · 3 Übungen · 10 Sätze") "a genau eine Aufgabe, aus der neuesten Mail ($ra)"
$t = $W.Aufgaben.Liste[0]
Check ($t.DueDate -eq $heute -and $t.StartDate -eq $heute -and -not $t.ReminderSet -and -not $t.Complete) 'a faellig heute, ohne Erinnerung, offen'
Check ($t.Body.StartsWith('•') -and $t.Body.Contains('Band-Seitheben') -and -not $t.Body.Contains('Achtung')) "a die Notiz ist der Text der Mail ohne die Zeile der Firma"
Check ($W.Alt.Liste.Count -eq 0 -and $W.Inbox.Liste.Count -eq 0) 'a der Unterordner ist leer'
Check (@($W.Weg.Liste | Where-Object { $_.SenderEmailAddress -eq 'fremd@example.org' }).Count -eq 1) 'a die Mail eines Fremden bleibt liegen'
$ra2 = Lauf
Check ($W.Aufgaben.Liste.Count -eq 1 -and @($W.Weg.Liste | Where-Object { $_.SenderEmailAddress -ne 'fremd@example.org' }).Count -eq 0) "a zweiter Lauf: keine zweite Aufgabe, die Mails sind endgueltig weg ($ra2)"
$ra3 = Lauf
Check ($ra3 -eq 'Keine Mail vom Workout - nichts zu tun.' -and $W.Aufgaben.Liste.Count -eq 1) "a dritter Lauf: nichts zu tun ($ra3)"

# b) Erledigt fuer heute: die Aufgabe wird abgehakt, die Meldung geloescht.
$null = Mail $W $W.Weg ('Workout erledigt · ' + $heute.ToString('yyyy-MM-dd')) 'ich@alt.example' $heute.AddHours(12) ''
$rb = Lauf
Check ($W.Aufgaben.Liste[0].Complete -and @($W.Weg.Liste | Where-Object { $_.Subject -like 'Workout erledigt*' }).Count -eq 0) "b abgehakt, Meldung weg ($rb)"
$zeilen = @(Get-Content (Join-Path $lad 'WorkoutHaken/haken.log'))
Check ($zeilen.Count -eq 3 -and $zeilen[2] -match 'erledigt bis \d{4}-\d{2}-\d{2}: 1 Aufgabe\(n\) abgehakt') "b das Protokoll hat je Lauf mit Arbeit eine Zeile ($($zeilen.Count))"

# c) Der Normalfall am naechsten Morgen: gestern Abend 'erledigt' (PC aus), heute frueh die neue Mail - beide von der Regel in Geloeschte Elemente.
$script:W = Welt; $W.AltDa = $false
$gestern = $heute.AddDays(-1)
$vonGestern = Aufgabe $W "$B · 4 Übungen · 12 Sätze" $gestern; $vonGestern.Save()
$fremd = Aufgabe $W 'Vorlage vorbereiten' $gestern; $fremd.Save()
$null = Mail $W $W.Weg ('Workout erledigt · ' + $gestern.ToString('yyyy-MM-dd')) 'ich@alt.example' $gestern.AddHours(20) ''
$null = Mail $W $W.Weg "$B · 3 Übungen · 9 Sätze" 'ich@alt.example' $frueh 'Text'
$rc = Lauf
$vonHeute = @($W.Aufgaben.Liste | Where-Object { $_.DueDate -eq $heute })
Check ($vonGestern.Complete -and $vonHeute.Count -eq 1 -and -not $vonHeute[0].Complete) "c die von gestern ist abgehakt, die von heute angelegt und offen ($rc)"
Check (-not $fremd.Complete) 'c eine fremde Aufgabe bleibt, wie sie ist'
Check ($W.Weg.Liste.Count -eq 0 -and $W.Endgueltig -eq 2) 'c beide Mails endgueltig geloescht'

# d) Nicht am PC gewesen: Mails von frueheren Tagen werden nur geloescht, keine alten Aufgaben.
$script:W = Welt; $W.AltDa = $false
$null = Mail $W $W.Weg "$B · 3 Übungen · 9 Sätze" 'ich@alt.example' $heute.AddDays(-3).AddHours(6) 'alt'
$null = Mail $W $W.Weg "$B · 3 Übungen · 9 Sätze" 'ich@alt.example' $heute.AddDays(-2).AddHours(6) 'alt'
$rd = Lauf
Check ($W.Aufgaben.Liste.Count -eq 0 -and $W.Weg.Liste.Count -eq 0) "d alte Mails: geloescht, keine Aufgabe ($rd)"

# e) Ohne Regel (Mail im Posteingang): Aufgabe angelegt, Mail erst in Geloeschte Elemente, beim naechsten Lauf weg.
$script:W = Welt; $W.AltDa = $false
$null = Mail $W $W.Inbox "$B · 2 Übungen · 6 Sätze" 'ich@gmail.example' $frueh 'Text'
$re = Lauf
Check ($W.Aufgaben.Liste.Count -eq 1 -and $W.Inbox.Liste.Count -eq 0 -and $W.Weg.Liste.Count -eq 1) "e aus dem Posteingang: Aufgabe da, Mail im Papierkorb ($re)"
$null = Lauf
Check ($W.Aufgaben.Liste.Count -eq 1 -and $W.Weg.Liste.Count -eq 0) 'e naechster Lauf: weiter eine Aufgabe, Papierkorb leer'

# f) Von Hand abgehakt, dann kommt keine zweite; und heute schon erledigt + Meldung fuer heute aendert nichts.
$W.Aufgaben.Liste[0].Complete = $true
$null = Mail $W $W.Weg "$B · 2 Übungen · 6 Sätze" 'ich@gmail.example' $frueh.AddHours(1) 'Text'
$null = Lauf
Check ($W.Aufgaben.Liste.Count -eq 1) 'f eine abgehakte Aufgabe von heute zaehlt: keine zweite'

# h) Geaendert (v290): Die Aufgabe von heute steht, dann kommt eine neue Mail fuer heute - die Aufgabe wird umgeschrieben, keine zweite.
$script:W = Welt; $W.AltDa = $false
$null = Mail $W $W.Weg "$B · 3 Übungen · 10 Sätze" 'ich@alt.example' $frueh "• Liegestütze`r`n• Band-Seitheben`r`n• Wadenheben"
$null = Lauf
$null = Mail $W $W.Weg "$B · 2 Übungen · 7 Sätze" 'ich@alt.example' $heute.AddHours(12).AddMinutes(35) "Achtung! Von aussen.`r`n`r`n• Liegestütze`r`n• Wadenheben"
$rh = Lauf
$th = $W.Aufgaben.Liste[0]
Check ($W.Aufgaben.Liste.Count -eq 1 -and $th.Subject -eq "$B · 2 Übungen · 7 Sätze" -and -not $th.Body.Contains('Band') -and $th.Body.StartsWith('•') -and $th.DueDate -eq $heute -and -not $th.Complete) "h die Aufgabe von heute traegt den neuen Betreff und die neue Notiz ($rh)"
Check ($rh -match '0 Aufgabe\(n\) angelegt, 1 umgeschrieben' -and $W.Weg.Liste.Count -eq 0) 'h ... steht so im Satz, die Mail ist weg'
# Beide Mails im selben Lauf (PC war aus): die neueste gewinnt, die aeltere wird nur geloescht.
$script:W = Welt; $W.AltDa = $false
$null = Mail $W $W.Weg "$B · 3 Übungen · 10 Sätze" 'ich@alt.example' $frueh 'alt'
$null = Mail $W $W.Weg "$B · 2 Übungen · 7 Sätze" 'ich@alt.example' $heute.AddHours(12).AddMinutes(35) 'neu'
$rh2 = Lauf
Check ($W.Aufgaben.Liste.Count -eq 1 -and $W.Aufgaben.Liste[0].Subject -eq "$B · 2 Übungen · 7 Sätze" -and $W.Aufgaben.Liste[0].Body -eq 'neu' -and $W.Weg.Liste.Count -eq 0) "h beide im selben Lauf: eine Aufgabe, aus der neuesten ($rh2)"
# Dieselbe Mail ein zweites Mal gesehen (ohne Regel: erst Posteingang, dann Papierkorb): nichts wird umgeschrieben.
$script:W = Welt; $W.AltDa = $false
$null = Mail $W $W.Inbox "$B · 2 Übungen · 7 Sätze" 'ich@alt.example' $frueh "• Liegestütze`r`n• Wadenheben"
$null = Lauf
$W.Aufgaben.Liste[0].Body = "• Liegestütze`n• Wadenheben`n"
$rh3 = Lauf
Check ($rh3 -match '0 Aufgabe\(n\) angelegt, 0 umgeschrieben, 0 auf heute verschoben, 1 Mail' -and $W.Aufgaben.Liste.Count -eq 1) "h dieselbe Mail noch einmal, Zeilenenden von Outlook umgesetzt: nichts umgeschrieben ($rh3)"
# i) Schon abgehakt: Eine geaenderte Mail fasst die Aufgabe nicht mehr an.
$script:W = Welt; $W.AltDa = $false
$null = Mail $W $W.Weg "$B · 3 Übungen · 10 Sätze" 'ich@alt.example' $frueh 'alt'
$null = Lauf
$W.Aufgaben.Liste[0].Complete = $true
$null = Mail $W $W.Weg "$B · 2 Übungen · 7 Sätze" 'ich@alt.example' $heute.AddHours(12) 'neu'
$ri = Lauf
Check ($W.Aufgaben.Liste.Count -eq 1 -and $W.Aufgaben.Liste[0].Subject -eq "$B · 3 Übungen · 10 Sätze" -and $W.Aufgaben.Liste[0].Complete -and $W.Weg.Liste.Count -eq 0) "i abgehakt bleibt abgehakt und unveraendert ($ri)"

# j) Gestern nicht trainiert (v293): Die offene Aufgabe von gestern wandert mit der Mail von heute auf heute – keine zweite.
$script:W = Welt; $W.AltDa = $false
$gestern = $heute.AddDays(-1)
$liegt = Aufgabe $W "$B · 2 Übungen · 7 Sätze" $gestern; $liegt.StartDate = $gestern; $liegt.Save()
$sonst = Aufgabe $W 'Vorlage vorbereiten' $gestern; $sonst.Save()
$null = Mail $W $W.Weg "$B · 3 Übungen · 10 Sätze" 'ich@alt.example' $frueh "Achtung! Von aussen.`r`n`r`n• Liegestütze`r`n• Band-Seitheben`r`n• Wadenheben"
$rj = Lauf
Check ($W.Aufgaben.Liste.Count -eq 2 -and $liegt.DueDate -eq $heute -and $liegt.StartDate -eq $heute -and $liegt.Subject -eq "$B · 3 Übungen · 10 Sätze" -and $liegt.Body.StartsWith('•') -and -not $liegt.Complete) "j die Aufgabe von gestern steht jetzt auf heute, mit dem Text von heute – keine zweite ($rj)"
Check ($rj -match '0 Aufgabe\(n\) angelegt, 0 umgeschrieben, 1 auf heute verschoben' -and $sonst.DueDate -eq $gestern -and $W.Weg.Liste.Count -eq 0) 'j ... steht so im Satz; eine fremde Aufgabe bleibt, wo sie ist; die Mail ist weg'
$rj2 = Lauf
Check ($rj2 -eq 'Keine Mail vom Workout - nichts zu tun.' -and $W.Aufgaben.Liste.Count -eq 2) 'j der nächste Lauf: nichts mehr zu tun'
# Gestern doch trainiert ("erledigt" von gestern kommt im selben Lauf): gestern abgehakt, heute eine neue.
$script:W = Welt; $W.AltDa = $false
$fertig = Aufgabe $W "$B · 2 Übungen · 7 Sätze" $gestern; $fertig.Save()
$null = Mail $W $W.Weg ('Workout erledigt · ' + $gestern.ToString('yyyy-MM-dd')) 'ich@alt.example' $frueh.AddMinutes(-1) ''
$null = Mail $W $W.Weg "$B · 3 Übungen · 10 Sätze" 'ich@alt.example' $frueh 'neu'
$null = Lauf
Check ($fertig.Complete -and $fertig.DueDate -eq $gestern -and @($W.Aufgaben.Liste | Where-Object { $_.DueDate -eq $heute -and -not $_.Complete }).Count -eq 1) 'j gestern erledigt gemeldet: die bleibt abgehakt auf gestern, für heute eine neue'
# Heute schon erledigt gemeldet (PC war aus): Für heute entsteht keine offene Aufgabe, die alte von gestern bleibt offen.
$script:W = Welt; $W.AltDa = $false
$offen = Aufgabe $W "$B · 2 Übungen · 7 Sätze" $gestern; $offen.Save()
$null = Mail $W $W.Weg "$B · 3 Übungen · 10 Sätze" 'ich@alt.example' $frueh 'neu'
$null = Mail $W $W.Weg ('Workout erledigt · ' + $heute.ToString('yyyy-MM-dd')) 'ich@alt.example' $heute.AddHours(12) ''
$null = Lauf
Check ($offen.Complete -and @($W.Aufgaben.Liste | Where-Object { -not $_.Complete }).Count -eq 0 -and $W.Weg.Liste.Count -eq 0) 'j heute schon erledigt: keine offene Aufgabe für heute, und die liegengebliebene ist mit abgehakt'

# g) Outlook zu: nichts wird angefasst.
$script:W = Welt
$null = Mail $W $W.Weg "$B · x" 'ich@alt.example' $frueh 'Text'
$script:OutlookOffen = $false
$rg = Lauf
Check ($rg -eq 'Outlook ist nicht offen - nichts zu tun.' -and $W.Weg.Liste.Count -eq 1 -and $W.Aufgaben.Liste.Count -eq 0) "g Outlook zu: nichts ($rg)"
$script:OutlookOffen = $true

if ($script:fails) { "$($script:fails) gescheitert" } else { 'alles gruen' }
