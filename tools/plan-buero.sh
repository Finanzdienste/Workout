#!/bin/sh
# Die Lagen für „Büro + Zuhause" neu rechnen – je Plan fünf Verteilungen
# derselben Wochen, eine je Lage des Wochenendes (HEIMABENDE in
# tools/build-plan.py, js/lage.js).
#
#     sh tools/plan-buero.sh                 # alle vier Pläne, alle fünf Lagen
#     sh tools/plan-buero.sh cut             # nur ein Plan
#     sh tools/plan-buero.sh cut 3           # nur eine Lage
#     JOBS=4 sh tools/plan-buero.sh          # vier Läufe nebeneinander (sonst zwei)
#
# Braucht scipy (pip install scipy). Ein Lauf dauert drei bis fünfzehn Minuten –
# fast alles davon sind die Sätze ohne Hanteln. Geschrieben wird nach
# tools/plan-buero/<plan>/<lage>.json, der Bericht daneben nach <lage>.log
# (nicht eingecheckt). Danach: python3 tools/build-data.py,
# python3 tools/build-single.py, python3 tools/pruefung/plan-buero.py.
#
# Jeder Plan mit der Reihung, mit der auch seine Tage verteilt sind (README,
# „Schritt 3 ist jetzt exakt"): der Aufbau ohne Angabe, die anderen drei mit
# WK_REIHUNG=einheiten.
set -e
cd "$(git rev-parse --show-toplevel)"
PLAENE="${1:-standard bbp cut oberkoerper}"
LAGEN="${2:-4 34 3 2 1}"
JOBS="${JOBS:-2}"
n=0
for plan in $PLAENE; do
  for lage in $LAGEN; do
    mkdir -p "tools/plan-buero/$plan"
    if [ "$plan" = standard ]; then reihung=""; else reihung="einheiten"; fi
    (
      rm -f "tools/plan-buero/$plan/$lage.fehlt"
      if WK_LAGE="$lage" WK_REIHUNG="$reihung" python3 tools/build-plan.py "$plan" \
          > "tools/plan-buero/$plan/$lage.log" 2>&1; then
        echo "✓ $plan/$lage: $(grep 'Heim-Abende' "tools/plan-buero/$plan/$lage.log" | sed 's/^Büro + Zuhause: //')"
      else
        # Keine Verteilung, die alles hält: Dann gibt es diese Lage nicht – mit
        # dem Grund daneben, damit das Tor (tools/pruefung/plan-buero.py) weiß,
        # dass sie nicht bloß vergessen wurde. Die App wählt unter den übrigen.
        rm -f "tools/plan-buero/$plan/$lage.json"
        python3 tools/pruefung/plan-buero.py --fehlt "$plan" "$lage" \
          "$(tail -n 1 "tools/plan-buero/$plan/$lage.log")"
        echo "✗ $plan/$lage: keine Verteilung – $(tail -n 1 "tools/plan-buero/$plan/$lage.log")" >&2
      fi
    ) &
    n=$((n + 1))
    if [ $((n % JOBS)) -eq 0 ]; then wait; fi
  done
done
wait
