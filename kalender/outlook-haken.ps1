# Workout: das Büro-Workout als Aufgabe im Arbeits-Outlook - angelegt und abgehakt von selbst (v289)
#
#     "Wieso? Kann mans nicht automatisch abhaken wenn ich in der Workout app
#      das Training beendet hab?" (Tobi, 16.12.2026)
#     "Will aber nicht wirklich nen Unterordner Workout haben. Kann man die
#      mails nicht iwie verstecken oder löschen oder so?" (Tobi, 16.12.2026)
#
# Tobis Firma laesst keine fremde App an sein Arbeitskonto. Hinein kommen nur
# Mails: morgens "Büro-Workout · ..." und nach dem Training "Workout erledigt ·
# JJJJ-MM-TT" (kalender/workout-kalender.gs, Abschnitt "Büro-Mail"). Aus ihnen
# macht etwas, das an diesem PC laeuft, eine echte Outlook-Aufgabe. Das hier
# richtet es ein - EINMAL, in Windows PowerShell einfuegen (nicht als
# Administrator), waehrend Outlook offen ist:
#
#   1. legt %LOCALAPPDATA%\WorkoutHaken\haken.ps1 an (das kleine Skript unten),
#   2. legt in Outlook zwei Regeln an: "Büro-Workout" und "Workout erledigt"
#      wandern gleich in "Geloeschte Elemente" - im Posteingang sieht man sie nie,
#   3. legt die geplante Aufgabe "WorkoutHaken" an: alle 5 Minuten, unsichtbar,
#      nur solange du angemeldet bist - und prueft, dass sie wirklich laeuft,
#   4. laesst es einmal laufen und sagt, was es gefunden hat,
#   5. raeumt den Unterordner "Workout" von vor v289 weg, wenn er leer ist.
#
# Was haken.ps1 tut, und nur das (Outlook muss offen sein, es startet es nie):
#   - Liegt eine Mail "Büro-Workout ..." von einer deiner Adressen in
#     "Geloeschte Elemente" (oder im Posteingang), legt es fuer die von heute
#     eine Aufgabe an (Ordner "Aufgaben", faellig heute, der Text der Mail als
#     Notiz) - hoechstens eine je Tag - und loescht die Mail endgueltig. Kommt
#     fuer heute noch eine (das Buero-Workout hat sich geaendert, v290),
#     schreibt es die offene Aufgabe um, statt eine zweite anzulegen. Mails
#     von frueheren Tagen loescht es nur: Wer nicht am PC war, findet danach
#     keinen Stapel alter Aufgaben.
#   - Liegt dort "Workout erledigt ...", hakt es jede offene Aufgabe
#     "Büro-Workout ..." ab, die bis zu dem Tag im Betreff faellig war, und
#     loescht die Meldung.
#   Sonst fasst es nichts an.
#
# Bis v288 blieb die Mail selbst die Aufgabe: Eine Regel legte sie mit Faehnchen
# in den Unterordner Posteingang/Workout. Den Ordner wollte Tobi nicht - und in
# "Geloeschte Elemente" zaehlt ein Faehnchen nicht als Aufgabe. Darum jetzt
# eine echte Aufgabe; sie steht wie seine anderen im Ordner "Aufgaben".
#
# Die Absender (seit v288 eine Liste): Das Skript in Google schickt von der
# Adresse des Google-Kontos, in dem es laeuft - und das war bei Tobi nicht
# seine Gmail-Adresse, von der die Testmail kam. Die erste echte Mail
# (16.12.2026, 09:53) blieb deshalb ohne Faehnchen im Posteingang liegen.
#
# Wieder weg:  Unregister-ScheduledTask -TaskName WorkoutHaken -Confirm:$false
#              Remove-Item -Recurse "$env:LOCALAPPDATA\WorkoutHaken"
#              und in Outlook die beiden Regeln loeschen.
#
# Ohne Umlaute im Code (PowerShell 5.1 liest Dateien ohne BOM als ANSI): das
# "ü" entsteht aus [char]0x00FC. Die Absenderadressen setzt ein, wer das Skript
# weitergibt - im Repository steht nur der Platzhalter. Mehrere so:
#   $absender = @('erste@...', 'zweite@...')

$absender = @('<<ABSENDER>>')

$ordnerPfad = Join-Path $env:LOCALAPPDATA 'WorkoutHaken'
New-Item -ItemType Directory -Force -Path $ordnerPfad | Out-Null
$skript = Join-Path $ordnerPfad 'haken.ps1'
$vbs = Join-Path $ordnerPfad 'haken.vbs'

$inhalt = @'
# Workout: aus der Mail "Buero-Workout" eine Outlook-Aufgabe machen und sie
# abhaken, wenn "Workout erledigt" angekommen ist. Angelegt von
# kalender/outlook-haken.ps1 der Workout-App. Laeuft alle 5 Minuten.
$absender = @(__ABSENDER__)
$dir = Join-Path $env:LOCALAPPDATA 'WorkoutHaken'
$log = Join-Path $dir 'haken.log'
function Schreib($t) { Add-Content -Path $log -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $t) -Encoding ASCII }
# Nie zwei Laeufe zugleich: Sonst legten beide dieselbe Aufgabe an.
$mx = [System.Threading.Mutex]::new($false, 'WorkoutHaken')
$meins = $false
try {
  $meins = $mx.WaitOne(0)
  if (-not $meins) { 'Laeuft gerade schon - nichts zu tun.'; return }
  Set-Content -Path (Join-Path $dir 'zuletzt.txt') -Value (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') -Encoding ASCII
  # Outlook nie selbst starten: Ohne laufendes Outlook ist nichts zu tun.
  if (-not (Get-Process -Name OUTLOOK -ErrorAction SilentlyContinue)) { 'Outlook ist nicht offen - nichts zu tun.'; return }
  $ol = New-Object -ComObject Outlook.Application
  $ns = $ol.GetNamespace('MAPI')
  $inbox = $ns.GetDefaultFolder(6)
  # 3 = Geloeschte Elemente: Dorthin legen die beiden Regeln die Mails.
  $orte = @($inbox, $ns.GetDefaultFolder(3))
  # Der Unterordner von vor v289: Was dort noch liegt, mitnehmen.
  try { $alt = $inbox.Folders.Item('Workout'); if ($alt) { $orte += $alt } } catch { }
  $aufgaben = $ns.GetDefaultFolder(13)
  $buero = 'B' + [char]0x00FC + 'ro-Workout'
  $erledigt = 'Workout erledigt'
  $fBuero = '@SQL="urn:schemas:httpmail:subject" LIKE ''' + $buero + '%'''
  $fErledigt = '@SQL="urn:schemas:httpmail:subject" LIKE ''Workout erledigt%'''
  $heute = (Get-Date).Date
  # Nur Mails von den eigenen Adressen, und nur, wenn der Betreff so anfaengt.
  function Mails($f, $anfang) {
    foreach ($o in $orte) {
      foreach ($m in @($o.Items.Restrict($f))) {
        if ($m.Class -eq 43 -and $absender -contains $m.SenderEmailAddress -and ([string]$m.Subject).StartsWith($anfang)) { $m }
      }
    }
  }
  # 1. "Workout erledigt" zuerst: abhaken, was bis zu dem Tag im Betreff
  #    faellig war (sonst bis zu dem Tag, an dem die Meldung ankam). Zuerst,
  #    damit eine Aufgabe von gestern, die erledigt ist, nicht unten auf
  #    heute wandert (v293).
  $meldungen = @(Mails $fErledigt $erledigt)
  $n = 0
  $bis = [datetime]::MinValue
  if ($meldungen.Count -gt 0) {
    foreach ($m in $meldungen) {
      $tag = $m.ReceivedTime.Date
      if ($m.Subject -match '(\d{4}-\d{2}-\d{2})') {
        try { $tag = [datetime]::ParseExact($Matches[1], 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture) } catch { }
      }
      if ($tag -gt $bis) { $bis = $tag }
    }
    foreach ($t in @($aufgaben.Items.Restrict($fBuero))) {
      if (-not ([string]$t.Subject).StartsWith($buero)) { continue }
      if ($t.Complete) { continue }
      if ($t.DueDate.Date -gt $bis) { continue }
      $t.MarkComplete()
      try { $t.Save() } catch { }
      $n++
    }
    foreach ($m in $meldungen) { $m.Delete() }
  }
  # 2. Aus der Mail von heute wird die Aufgabe von heute - hoechstens eine je
  #    Tag. Nur die neueste Mail von heute zaehlt:
  #    - steht die Aufgabe von heute schon und ist offen, wird sie
  #      umgeschrieben (v290: das Buero-Workout von heute hat sich geaendert);
  #    - sonst wandert eine offene Aufgabe von einem frueheren Tag auf heute
  #      (v293: "hab gestern zwar keins gemacht aber Datum muesste ja eigentlich
  #      auf heute springen") - statt einer zweiten daneben;
  #    - sonst kommt eine neue.
  #    Ist heute schon "erledigt" gemeldet, entsteht keine. Jede Mail
  #    verschwindet danach.
  $neu = 0
  $um = 0
  $wandert = 0
  $weg = 0
  $ersteHeute = $true
  foreach ($m in @(Mails $fBuero $buero | Sort-Object ReceivedTime -Descending)) {
    if ($m.ReceivedTime.Date -eq $heute -and $ersteHeute -and $bis -lt $heute) {
      $ersteHeute = $false
      $da = $null
      $alt = $null
      foreach ($t in @($aufgaben.Items.Restrict($fBuero))) {
        if (-not ([string]$t.Subject).StartsWith($buero)) { continue }
        if ($t.DueDate.Date -eq $heute) { $da = $t }
        elseif (-not $t.Complete -and $t.DueDate.Date -lt $heute -and (-not $alt -or $t.DueDate -gt $alt.DueDate)) { $alt = $t }
      }
      # Die erste Zeile setzt die Firma davor ("Achtung! Diese Nachricht ...").
      $text = ([string]$m.Body) -replace '^\s*Achtung![^\r\n]*\s*', ''
      if (-not $da -and $alt) {
        $alt.Subject = $m.Subject
        $alt.Body = $text
        $alt.StartDate = $heute
        $alt.DueDate = $heute
        $alt.ReminderSet = $false
        $alt.Save()
        $wandert++
      } elseif (-not $da) {
        $t = $ol.CreateItem(3)
        $t.Subject = $m.Subject
        $t.Body = $text
        $t.StartDate = $heute
        $t.DueDate = $heute
        $t.ReminderSet = $false
        $t.Save()
        $neu++
      } elseif (-not $da.Complete) {
        # Verglichen ohne Leerraum: Outlook setzt Zeilenenden um.
        $gleich = ([string]$da.Subject) -eq ([string]$m.Subject) -and (([string]$da.Body) -replace '\s', '') -eq ($text -replace '\s', '')
        if (-not $gleich) {
          $da.Subject = $m.Subject
          $da.Body = $text
          $da.Save()
          $um++
        }
      }
    }
    $m.Delete()
    $weg++
  }
  if ($weg -eq 0 -and $meldungen.Count -eq 0) { 'Keine Mail vom Workout - nichts zu tun.'; return }
  $satz = $neu.ToString() + ' Aufgabe(n) angelegt, ' + $um + ' umgeschrieben, ' + $wandert + ' auf heute verschoben, ' + $weg + ' Mail(s) dazu geloescht'
  if ($meldungen.Count -gt 0) { $satz += '; erledigt bis ' + $bis.ToString('yyyy-MM-dd') + ': ' + $n + ' Aufgabe(n) abgehakt, ' + $meldungen.Count + ' Meldung(en) geloescht' }
  $satz += '.'
  Schreib $satz
  $satz
} catch {
  Schreib ('FEHLER: ' + $_.Exception.Message)
  'FEHLER: ' + $_.Exception.Message
} finally {
  if ($meins) { $mx.ReleaseMutex() }
  $mx.Dispose()
}
'@
Set-Content -Path $skript -Value $inhalt.Replace('__ABSENDER__', "'" + ($absender -join "', '") + "'") -Encoding ASCII
"1 ok: $skript"

# 2. Die Regeln: Beide Mails wandern gleich in "Geloeschte Elemente" - dort
#    holt haken.ps1 sie ab. Die Regeln laufen auf dem Server, also auch, wenn
#    Outlook zu ist; im Posteingang (und am Handy) taucht nichts auf.
try {
  $ol = New-Object -ComObject Outlook.Application
  $ns = $ol.GetNamespace('MAPI')
  $inbox = $ns.GetDefaultFolder(6)
  $bueroName = 'B' + [char]0x00FC + 'ro-Workout'
  $rules = $ns.DefaultStore.GetRules()
  foreach ($name in @($bueroName, 'Workout erledigt')) {
    try { $rules.Remove($name) } catch { }
    $rule = $rules.Create($name, 0)
    $rule.Conditions.Subject.Text = [object[]]@($name)
    $rule.Conditions.Subject.Enabled = $true
    $rule.Conditions.SenderAddress.Address = [object[]]$absender
    $rule.Conditions.SenderAddress.Enabled = $true
    $rule.Actions.Delete.Enabled = $true
  }
  $rules.Save()
  '2 ok: Regeln "' + $bueroName + '" und "Workout erledigt" angelegt (in Geloeschte Elemente)'
} catch {
  '2 FEHLER (Regeln): ' + $_.Exception.Message + ' - die Mails liegen dann bis zu 5 Minuten im Posteingang'
}

# 3. Die geplante Aufgabe: alle 5 Minuten, ohne Fenster. powershell.exe allein
#    liesse jedes Mal kurz ein Fenster aufblitzen. Zwei Wege ohne Fenster,
#    nacheinander probiert - und jeder nachgeprueft: Die Aufgabe wird einmal
#    angestossen, und haken.ps1 muss sich melden (zuletzt.txt).
$marke = Join-Path $ordnerPfad 'zuletzt.txt'
$ps = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $skript + '"'
Set-Content -Path $vbs -Value ('CreateObject("WScript.Shell").Run "' + $ps.Replace('"', '""') + '", 0, False') -Encoding ASCII
function Versuch($exe, $arg) {
  $aktion = New-ScheduledTaskAction -Execute $exe -Argument $arg
  $wann = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
  $wie = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 2)
  Register-ScheduledTask -TaskName 'WorkoutHaken' -Action $aktion -Trigger $wann -Settings $wie -Force | Out-Null
  Remove-Item $marke -ErrorAction SilentlyContinue
  Start-ScheduledTask -TaskName 'WorkoutHaken'
  foreach ($i in 1..24) { Start-Sleep -Milliseconds 500; if (Test-Path $marke) { return $true } }
  return $false
}
try {
  if (Versuch 'conhost.exe' ('--headless ' + $ps)) { '3 ok: geplante Aufgabe "WorkoutHaken" laeuft alle 5 Minuten im Hintergrund (conhost)' }
  elseif (Versuch 'wscript.exe' ('"' + $vbs + '"')) { '3 ok: geplante Aufgabe "WorkoutHaken" laeuft alle 5 Minuten im Hintergrund (wscript)' }
  else { '3 FEHLER: Die Aufgabe ist angelegt, aber haken.ps1 hat sich nicht gemeldet - vermutlich sperrt die Firma PowerShell im Hintergrund.' }
} catch {
  '3 FEHLER (geplante Aufgabe): ' + $_.Exception.Message
}

# 4. Einmal von Hand, damit man sieht, was es findet. Kurz warten: Der Lauf,
#    den Schritt 3 angestossen hat, soll erst fertig sein.
Start-Sleep -Seconds 10
'4: ' + (& ([scriptblock]::Create((Get-Content -Raw -LiteralPath $skript))) | Out-String).Trim()

# 5. Der Unterordner von vor v289: weg damit, wenn nichts mehr darin liegt.
try {
  $altOrdner = $null
  try { $altOrdner = $inbox.Folders.Item('Workout') } catch { $altOrdner = $null }
  if (-not $altOrdner) { '5: kein Unterordner "Workout" da' }
  elseif ($altOrdner.Items.Count -eq 0) { $altOrdner.Delete(); '5 ok: Unterordner "Workout" entfernt' }
  else { '5: Im Unterordner "Workout" liegen noch ' + $altOrdner.Items.Count + ' Elemente - er bleibt' }
} catch {
  '5 FEHLER (Unterordner): ' + $_.Exception.Message
}
