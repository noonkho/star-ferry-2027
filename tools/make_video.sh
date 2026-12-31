#!/bin/zsh
# Whole iPhone video: pictures in 4 parts, and the real sound of the live page. ./tools/make_video.sh https://…/star-ferry-2027/   (needs the dev server)
set -e; cd "$(dirname "$0")/.."; d=$(mktemp -d); A=-60; B=209
node tools/video.mjs -60 6 $d/1.mp4 & node tools/video.mjs 6 72 $d/2.mp4 & node tools/video.mjs 72 140 $d/3.mp4 & node tools/video.mjs 140 209 $d/4.mp4 & wait
node tools/record_sound.mjs $1 $A $B $d/s.wav; printf "file $d/%s.mp4\n" 1 2 3 4 > $d/l.txt
ffmpeg -v error -y -f concat -safe 0 -i $d/l.txt -i $d/s.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -af "afade=t=in:d=0.5,afade=t=out:st=$((B-A-2.5)):d=2.5" -movflags +faststart private/star-ferry-2027.mp4; rm -r $d; ls -la private
