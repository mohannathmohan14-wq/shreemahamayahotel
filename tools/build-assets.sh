#!/usr/bin/env bash
# build-assets.sh — source -> deploy build (CSS + JS minify)
#
# Editable SOURCES (yahi files badalni hain):
#   assets/css/style.src.css     -> assets/css/style.css     (deploy)
#   assets/js/app.src.js         -> assets/js/app.js         (deploy)
#   assets/js/agent.src.js       -> assets/js/agent.js       (deploy)
#
# Owner-editable data files (JAAN-BOOJH kar readable rakhe hain, minify NAHI hote):
#   assets/js/menu.js       (MENU-GUIDE.md padhein)
#   assets/js/knowledge.js  (Maya ka knowledge base, Hindi comments ke saath)
#
# Zaroorat: esbuild (free, no runtime dep) — ek baar install:
#   npm i -g esbuild          # ya: npx esbuild ...
#
# Chalayein:  bash tools/build-assets.sh
set -euo pipefail
cd "$(dirname "$0")/.."

ESBUILD="${ESBUILD:-esbuild}"
command -v "$ESBUILD" >/dev/null 2>&1 || { echo "esbuild nahi mila: npm i -g esbuild"; exit 1; }

# --target=chrome61 : purane Android Chrome ke liye modern CSS/JS syntax lower ho jaati hai
$ESBUILD assets/css/style.src.css --minify --target=chrome61 --outfile=assets/css/style.css
$ESBUILD assets/js/app.src.js     --minify --charset=utf8 --target=chrome61 --outfile=assets/js/app.js
$ESBUILD assets/js/agent.src.js   --minify --charset=utf8 --target=chrome61 --outfile=assets/js/agent.js

echo "--- sizes ---"
ls -l assets/css/style.css assets/js/app.js assets/js/agent.js

echo "--- tests ---"
node tools/agent-test.js | tail -1
node tools/form-test.js  | tail -1
node tools/a11y-test.js  | tail -1
node tools/perf-test.js  | tail -1

echo
echo "AB index.html me ?v= bump karna MAT BHOOLEIN (style.css / app.js / agent.js)."
# v33: seed snapshot taaza rakho (dashboard import button)
cp assets/js/menu.js server/seed/menu.js
