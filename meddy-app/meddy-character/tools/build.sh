#!/usr/bin/env bash
# Verify, publish and copy the .riv into the demo folder. Run from meddy-character/.
set -e
cd "$(dirname "$0")/.."
rive . --verify
rive . --publish=local
cp build/meddy-character.riv demo/meddy.riv
echo "demo/meddy.riv updated ($(wc -c < demo/meddy.riv) bytes)"
