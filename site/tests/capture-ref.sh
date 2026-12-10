#!/bin/zsh
# Captures the real macOS 26 references at 2x over the model's own wallpaper (tests/ref, gitignored):
# the menu bar, the Dock, the desktop's menu, Finder, TextEdit, Terminal, Notes, System Settings and
# Safari windows with neutral content, and Tutto's real panel (debug build, demo data).
# Opens windows only after the Mac has been idle 45 s, and closes what it opened.
#   tests/capture-ref.sh [only…]      e.g. tests/capture-ref.sh panel finder
set -u
cd "${0:A:h}/.."
REF=$PWD/tests/ref/mac; OUT=$PWD/tests/out/bin; C=$PWD/tests/tools/ref-content
TUTTO=${TUTTO:-$HOME/Documents/XCode/Tutto/build/Products.noindex/Tutto.app/Contents/MacOS/Tutto}
WALL=${WALL:-$PWD/public/wall-0.webp}
mkdir -p $REF $OUT
[[ -x $OUT/stage ]] || swiftc -O tests/tools/stage.swift -o $OUT/stage
WALLPNG=$OUT/wall.png; sips -s format png $WALL --out $WALLPNG >/dev/null
only=("$@"); want() { (( ${#only} == 0 )) || (( ${only[(Ie)$1]} )); }
idle() { ioreg -c IOHIDSystem | awk '/HIDIdleTime/ {print int($NF/1000000000); exit}'; }
if [[ ${FORCE:-0} != 1 ]] && (( $(idle) < 45 )); then echo "not idle ($(idle) s)"; exit 2; fi
front=$(osascript -e 'tell application "System Events" to get name of first process whose frontmost is true' 2>/dev/null)
log=$REF/capture.log; : > $log
say() { echo "$*" | tee -a $log; }
shot() { screencapture -x -R"$2" $REF/$1.png; say "shot $1 $2"; }
# A window of an app: its frame (points), region with a 40 pt margin for the shadow, and the window alone.
winshot() {  # name owner
  local line; line=$($OUT/stage windows "$2" | awk '$6 == 0' | head -1)
  [[ -z $line ]] && { say "no window for $2"; return 1; }
  local id x y w h; read id x y w h _ <<< "$line"
  say "frame $1 $x $y $w $h"
  screencapture -x -R"$((x-40)),$((y-40)),$((w+80)),$((h+80))" $REF/$1.png
  screencapture -x -o -l$id $REF/$1-win.png
}
running() { pgrep -xq "$1"; }
wait_win() { for i in {1..40}; do $OUT/stage windows "$1" | awk '$6 == 0' | grep -q . && return 0; sleep 0.25; done; return 1; }

rm -f $OUT/backdrop.done
$OUT/stage backdrop $WALLPNG $OUT/backdrop.done > /dev/null &
BD=$!
sleep 1.2
say "captured $(date '+%a %b %-d %-I:%M %p') idle $(idle)"

if want desk || want finder; then
  osascript -e 'tell application "Finder" to activate' >/dev/null
  sleep 0.8
  shot menubar "0,0,1512,40"
  shot dock "0,860,1512,122"
  shot desk "0,0,1512,982"
fi
if want finder; then
  open /System/Applications; wait_win Finder; sleep 1.2
  winshot finder Finder
  osascript -e 'tell application "Finder" to close front window' >/dev/null
fi
if want menu; then
  $OUT/stage menu 560 420 $REF/ctxmenu.png | tee -a $log
fi
if want textedit; then
  had=0; running TextEdit && had=1
  open -F -a TextEdit "$C/Launch notes.txt"; wait_win TextEdit; sleep 1.2
  shot menubar-textedit "0,0,1512,40"
  winshot textedit TextEdit
  (( had )) || pkill -x TextEdit
fi
if want terminal; then
  had=0; running Terminal && had=1
  open -F -a Terminal "$C/ref-terminal.command"; wait_win Terminal; sleep 2.2
  winshot terminal Terminal
  (( had )) || pkill -x Terminal
fi
if want safari; then
  had=0; running Safari && had=1
  open -F -a Safari "$C/ref-page.html"; wait_win Safari; sleep 2.5
  winshot safari Safari
  (( had )) || pkill -x Safari
fi
if want settings; then
  had=0; running "System Settings" && had=1
  open "x-apple.systempreferences:com.apple.systempreferences.GeneralSettings"; wait_win "System Settings"; sleep 2
  winshot settings "System Settings"
  (( had )) || pkill -x "System Settings"
fi
if want notes; then
  had=0; running Notes && had=1
  ( osascript -e 'tell application "Notes"
      set n to make new note with properties {body:"<h1>Launch checklist</h1><div>Screens for the README, one per tool.</div><div>Ask about the strip widths before Friday.</div><div>Check the panel over a white page and a dark one.</div>"}
      show n
    end tell' > $OUT/notes.out 2>&1 ) &
  NP=$!; for i in {1..40}; do kill -0 $NP 2>/dev/null || break; sleep 0.25; done
  if kill -0 $NP 2>/dev/null; then kill $NP; say "notes: no scripting consent, skipped"
  else wait_win Notes; sleep 1.5; winshot notes Notes
    osascript -e 'tell application "Notes" to delete (every note whose name is "Launch checklist")' >/dev/null 2>&1
  fi
  (( had )) || pkill -x Notes
fi
if want panel && [[ -x $TUTTO ]]; then
  D=$OUT/panel; mkdir -p $D; rm -f $D/stage-*(N)
  $TUTTO --snapshot $D panel-stage agents-demo "theme:Liquid Glass" behind:$WALLPNG ${=EXTRA:-} > $D/log.txt 2>&1 &
  TP=$!
  for i in {1..300}; do [[ -f $D/stage-panel.window ]] && break; sleep 0.1; done
  sleep 0.6
  ids=($(cat $D/stage-panel.window))
  r=$($OUT/stage windows Tutto | awk -v id=${ids[1]} '$1 == id {print $2, $3, $4, $5}')
  read px py pw ph <<< "$r"
  say "frame panel $px $py $pw $ph"
  screencapture -x -R"$((px-30)),0,$((pw+60)),$((py+ph+40))" $REF/panel.png
  screencapture -x -o -l${ids[1]} $REF/panel-win.png
  shot menubar-panel "0,0,1512,40"
  touch $D/stage-panel.window.done
  wait $TP
fi

touch $OUT/backdrop.done; wait $BD 2>/dev/null
[[ -n $front ]] && open -a "$front" >/dev/null 2>&1
say "done; idle $(idle) s"
