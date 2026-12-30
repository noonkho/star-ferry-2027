#!/bin/sh
# Test, build, put dist/ on the gh-pages branch, and start the publish job.
set -e; cd "$(dirname "$0")/.."; npx vitest run; npx vite build; mkdir -p dist/.github/workflows; cp .github/workflows/pages.yml dist/.github/workflows/
export GIT_INDEX_FILE="$PWD/.git/pages-index"; rm -f "$GIT_INDEX_FILE"
git --work-tree=dist add -A -f .; tree=$(git write-tree); unset GIT_INDEX_FILE
git update-ref refs/heads/gh-pages "$(git commit-tree "$tree" -m "Publish site")"; git push -q -f origin gh-pages; git ls-tree -r --name-only gh-pages
gh workflow run pages.yml --ref gh-pages
