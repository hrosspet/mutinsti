#!/bin/zsh
# screenshots of the built site for checking: shots.sh <out folder > "name|w,h|page|scroll y|css selector|javascript" ...
# pages are opened from disk; nothing is sent anywhere
O=$1; P="file://${0:A:h:h}/public"; P=${P// /%20}
shot(){ local js=$(python3 -c 'import sys,urllib.parse as u;print(u.quote(sys.argv[1]))' "$6"); local sel=$(python3 -c 'import sys,urllib.parse as u;print(u.quote(sys.argv[1]))' "$5")
 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new ${=EXTRA} ${=GPU:---disable-gpu} --hide-scrollbars --user-data-dir=$O/prof_$1 --allow-file-access-from-files --window-size=$2 --virtual-time-budget=6000 --screenshot=$O/$1.png "file://${${0:A:h}// /%20}/shot_wrap.html?u=$P/${3//\#/%2523}&w=${2%%,*}&y=${4:-0}&s=$sel&js=$js" >/dev/null 2>&1 }
for j in "$@[2,-1]"; do a=("${(@s:|:)j}"); shot "$a[1]" "$a[2]" "$a[3]" "$a[4]" "$a[5]" "$a[6]" & done; wait
