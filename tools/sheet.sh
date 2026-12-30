#!/bin/zsh
# tools/sheet.sh out.png a.png b.png ... : put pictures side by side
o=$1; shift; i=(); f=""; n=0; for p in $@; do i+=(-i $p); f+="[$n]scale=-1:844[s$n];"; m+="[s$n]"; n=$((n+1)); done
ffmpeg -v error -y $i -filter_complex "$f$m hstack=$n" $o
