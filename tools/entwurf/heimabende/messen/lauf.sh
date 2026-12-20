#!/bin/sh
# Alle vier Pläne, nur die Tage: lauf.sh <kennung> [weitere Umgebungsvariablen als NAME=wert …]
S=/tmp/claude-0/s/472913246213/scratchpad/heim
K=$1; shift
cd /home/user/Workout
for v in standard bbp cut oberkoerper; do
  if [ $v = standard ]; then R=""; else R="WK_REIHUNG=einheiten"; fi
  env "$@" $R WK_STOPP=tage WK_NUR_TAGE=1 WK_OUT=$S/T/$v-$K.json python3 $S/spur.py $v > $S/T/$v-$K.log 2>&1 &
done
wait
grep -n "Woche [0-9]\|Büro\|Vorsorge\|gelockert\|Rüstvorgänge\|Traceback\|Error" $S/T/*-$K.log | sed "s|$S/T/||"
