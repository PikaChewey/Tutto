#!/bin/zsh
# Every reading the menu bar panel shows, next to what Apple's tools say at the same moment.
#
#   scripts/stats-compare.sh               build the debug copy, then compare (agents included)
#   scripts/stats-compare.sh --no-agents   skip the agents' limits (no network)
#   scripts/stats-compare.sh --no-build    use the last debug build
#
# Exits 1 when a reading with an Apple counterpart disagrees beyond its tolerance.
set -euo pipefail
cd "$(dirname "$0")/.."
args=()
build=1
for arg in "$@"; do
  case $arg in
    --no-build) build=0 ;;
    *) args+=$arg ;;
  esac
done
if (( build )); then
  if ! swift build -c debug --arch arm64 --product Tutto > /tmp/tutto-stats-build.log 2>&1; then
    grep -E "error:" /tmp/tutto-stats-build.log >&2 || cat /tmp/tutto-stats-build.log >&2
    exit 2
  fi
fi
exec .build/arm64-apple-macosx/debug/Tutto --stats-probe "${args[@]}"
