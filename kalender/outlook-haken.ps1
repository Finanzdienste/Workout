# Workout: die Aufgabe "Büro-Workout" im Arbeits-Outlook von selbst abhaken (v286)
#
#     "Wieso? Kann mans nicht automatisch abhaken wenn ich in der Workout app
#      das Training beendet hab?" (Tobi, 16.12.2026)
#
# Tobis Firma laesst keine fremde App an sein Arbeitskonto. Hinein kommen nur
# Mails: morgens "Büro-Workout · ..." (eine Outlook-Regel legt sie mit
# Faehnchen in Posteingang/Workout, so steht sie in To Do), und nach dem
# Training "Workout erledigt · JJJJ-MM-TT" (kalender/workout-kalender.gs,
# Abschnitt "Büro-Mail"). Den Haken kann nur etwas setzen, das an diesem PC
# laeuft. Das hier richtet es ein - EINMAL, in Windows PowerShell einfuegen
# (nicht als Administrator), waehrend Outlook offen ist:
#
#   1. legt %LOCALAPPDATA%\WorkoutHaken\haken.ps1 an (das kleine Skript unten),
#   2. legt in Outlook zwei Regeln an: "Büro-Workout" (in den Ordner Workout,
#      mit Faehnchen fuer heute) und "Workout erledigt" (die Meldung wandert in
#      den Ordner Workout statt in den Posteingang),
#   3. legt die geplante Aufgabe "WorkoutHaken" an: alle 5 Minuten, unsichtbar,
#      nur solange du angemeldet bist - und prueft, dass sie wirklich laeuft,
#   4. laesst es einmal laufen und sagt, was es gefunden hat.
#
# Was haken.ps1 tut, und nur das: Ist Outlook offen und liegt eine Mail von
# deiner eigenen Adresse mit "Workout erledigt" im Betreff im Posteingang oder
# im Ordner Workout, kennzeichnet es jede Mail "Büro-Workout ..." im Ordner
# Workout, die ein offenes Faehnchen hat und bis zu dem Tag im Betreff ankam,
# als erledigt - und loescht die Meldung. Sonst fasst es nichts an. Outlook
# startet es nie selbst.
#
# Die Absender (seit v288 eine Liste): Das Skript in Google schickt von der
# Adresse des Google-Kontos, in dem es laeuft - und das war bei Tobi nicht
# seine Gmail-Adresse, von der die Testmail kam. Die erste echte Mail
# (16.12.2026, 09:53) blieb deshalb ohne Faehnchen im Posteingang liegen.
# Regeln und haken.ps1 nehmen jede Adresse der Liste.
#
# Wieder weg:  Unregister-ScheduledTask -TaskName WorkoutHaken -Confirm:$false
#              Remove-Item -Recurse "$env:LOCALAPPDATA\WorkoutHaken"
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
# Workout: Aufgabe "Buero-Workout" abhaken, wenn "Workout erledigt" angekommen ist.
# Angelegt von kalender/outlook-haken.ps1 der Workout-App. Laeuft alle 5 Minuten.
$absender = @(__ABSENDER__)
$dir = Join-Path $env:LOCALAPPDATA 'WorkoutHaken'
$log = Join-Path $dir 'haken.log'
function Schreib($t) { Add-Content -Path $log -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $t) -Encoding ASCII }
try {
  Set-Content -Path (Join-Path $dir 'zuletzt.txt') -Value (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') -Encoding ASCII
  # Outlook nie selbst starten: Ohne laufendes Outlook ist nichts zu tun.
  if (-not (Get-Process -Name OUTLOOK -ErrorAction SilentlyContinue)) { 'Outlook ist nicht offen - nichts zu tun.'; return }
  $ol = New-Object -ComObject Outlook.Application
  $ns = $ol.GetNamespace('MAPI')
  $inbox = $ns.GetDefaultFolder(6)
  $ordner = $null
  try { $ordner = $inbox.Folders.Item('Workout') } catch { $ordner = $null }
  $orte = @($inbox)
  if ($ordner) { $orte += $ordner }
  $buero = 'B' + [char]0x00FC + 'ro-Workout'
  $filter = '@SQL="urn:schemas:httpmail:subject" LIKE ''Workout erledigt%'''
  $meldungen = @()
  foreach ($o in $orte) {
    foreach ($m in @($o.Items.Restrict($filter))) {
      if ($m.Class -eq 43 -and $absender -contains $m.SenderEmailAddress) { $meldungen += $m }
    }
  }
  if ($meldungen.Count -eq 0) { 'Keine Meldung "Workout erledigt" - nichts zu tun.'; return }
  # Bis zu welchem Tag: das Datum im Betreff, sonst der Tag, an dem die Meldung ankam.
  $bis = [datetime]::MinValue
  foreach ($m in $meldungen) {
    $tag = $m.ReceivedTime.Date
    if ($m.Subject -match '(\d{4}-\d{2}-\d{2})') {
      try { $tag = [datetime]::ParseExact($Matches[1], 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture) } catch { }
    }
    if ($tag -gt $bis) { $bis = $tag }
  }
  $n = 0
  if ($ordner) {
    foreach ($m in @($ordner.Items)) {
      if ($m.Class -ne 43) { continue }
      if ($absender -notcontains $m.SenderEmailAddress) { continue }
      if (-not ([string]$m.Subject).StartsWith($buero)) { continue }
      # FlagStatus 1 = schon erledigt; nur was ein offenes Faehnchen hat.
      if (-not $m.IsMarkedAsTask -or $m.FlagStatus -eq 1) { continue }
      if ($m.ReceivedTime.Date -gt $bis) { continue }
      $m.MarkAsTask(5)
      $m.Save()
      $n++
    }
  }
  foreach ($m in $meldungen) { $m.Delete() }
  $satz = 'Erledigt bis ' + $bis.ToString('yyyy-MM-dd') + ': ' + $n + ' Aufgabe(n) abgehakt, ' + $meldungen.Count + ' Meldung(en) geloescht.'
  Schreib $satz
  $satz
} catch {
  Schreib ('FEHLER: ' + $_.Exception.Message)
  'FEHLER: ' + $_.Exception.Message
}
'@
Set-Content -Path $skript -Value $inhalt.Replace('__ABSENDER__', "'" + ($absender -join "', '") + "'") -Encoding ASCII
"1 ok: $skript"

# 2. Die Regeln: "Büro-Workout" bekommt Ordner und Faehnchen (so steht sie in
#    To Do), die Meldung "Workout erledigt" soll nicht im Posteingang auftauchen.
try {
  $ol = New-Object -ComObject Outlook.Application
  $ns = $ol.GetNamespace('MAPI')
  $inbox = $ns.GetDefaultFolder(6)
  # Mit .Item() geholt, nicht ueber die Pipeline: Was aus "| Where-Object" kommt,
  # ist fuer InvokeMember unten kein Outlook-Ordner mehr ("Fehler beim
  # Ausfuehren der Operation", 16.12.2026).
  $ziel = $null
  try { $ziel = $inbox.Folders.Item('Workout') } catch { $ziel = $null }
  if (-not $ziel) { $ziel = $inbox.Folders.Add('Workout') }
  $bueroName = 'B' + [char]0x00FC + 'ro-Workout'
  $rules = $ns.DefaultStore.GetRules()
  foreach ($name in @($bueroName, 'Workout erledigt')) {
    try { $rules.Remove($name) } catch { }
    $rule = $rules.Create($name, 0)
    $rule.Conditions.Subject.Text = [object[]]@($name)
    $rule.Conditions.Subject.Enabled = $true
    $rule.Conditions.SenderAddress.Address = [object[]]$absender
    $rule.Conditions.SenderAddress.Enabled = $true
    $mv = $rule.Actions.MoveToFolder
    # Eine einfache Zuweisung kommt bei Outlook nicht an (16.12.2026) - nur so.
    [void][System.__ComObject].InvokeMember('Folder', [System.Reflection.BindingFlags]::SetProperty, $null, $mv, @($ziel))
    $mv.Enabled = $true
    if ($name -eq $bueroName) {
      $rule.Actions.MarkAsTask.FlagTo = 'Zur Nachverfolgung'
      $rule.Actions.MarkAsTask.MarkInterval = 0
      $rule.Actions.MarkAsTask.Enabled = $true
    }
  }
  $rules.Save()
  # Was schon im Posteingang liegt (die Mail von heute Morgen), gleich mitnehmen.
  $rules.Item($bueroName).Execute($false, $inbox)
  '2 ok: Regeln "' + $bueroName + '" und "Workout erledigt" angelegt'
} catch {
  '2 FEHLER (Regeln): ' + $_.Exception.Message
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

# 4. Einmal von Hand, damit man sieht, was es findet.
'4: ' + (& ([scriptblock]::Create((Get-Content -Raw -LiteralPath $skript))) | Out-String).Trim()
