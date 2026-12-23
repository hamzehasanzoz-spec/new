#!/usr/bin/env bash
# Build the delivery folder release/: .riv + demo + README + license/plan.
# Run after tools/build.sh (it reads build/meddy-character.riv). Run from anywhere.
set -e
cd "$(dirname "$0")/.."
rm -rf release
mkdir -p release/demo/vendor
cp build/meddy-character.riv release/meddy-character.riv
cp demo/index.html demo/meddy.riv release/demo/
cp demo/vendor/rive.js demo/vendor/rive.wasm release/demo/vendor/
cp README.md release/README.md
cp docs/LICENSE-PLAN.md release/LICENSE-PLAN.md
cp docs/character-bible.md release/character-bible.md
echo "release/ built: $(wc -c < release/meddy-character.riv) bytes .riv, $(du -sh release | cut -f1) total"
