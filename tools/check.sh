#!/bin/zsh
# Fast check before the slow ones: does the page build, and do the tests pass?
set -o pipefail; cd "$(dirname "$0")/.."; npx vite build --outDir "${TMPDIR:-/tmp}/ferry-check" --emptyOutDir --logLevel error || exit 1; npx vitest run 2>&1 | grep -E "Tests|FAIL|Error"
