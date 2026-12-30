#!/bin/sh
set -eu
cd "$(dirname "$0")"
cache="$HOME/Library/Caches/BerlinNow/translation-v2"
if [ "$(uname -s)" != Darwin ]; then cache="$HOME/.cache/BerlinNow/translation-v2"; fi
if [ -f "$cache/ready" ] && [ -x "$cache/runtime/bin/python" ]; then
  exec "$cache/runtime/bin/python" -B tools/briefing.py "$@"
fi
exec python3 -B tools/briefing.py "$@"
