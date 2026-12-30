#!/bin/sh
set -eu
cd "$(dirname "$0")"
for name in python3.13 python3.12 python3.14 python3; do
  if command -v "$name" >/dev/null 2>&1 && "$name" -c 'import sys; sys.exit(not (3,12)<=sys.version_info[:2]<=(3,14))'; then
    exec "$name" -B tools/setup_translation.py "$@"
  fi
done
echo "Berlin Now needs Python 3.12 to 3.14 for the optional local translation component." >&2
exit 1
