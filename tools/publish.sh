#!/bin/sh
# Test, build, and put dist/ on the gh-pages branch.
set -e; cd "$(dirname "$0")/.."; npx vitest run; npx vite build; touch dist/.nojekyll
export GIT_INDEX_FILE="$PWD/.git/pages-index"; rm -f "$GIT_INDEX_FILE"
git --work-tree=dist add -A -f .; tree=$(git write-tree); unset GIT_INDEX_FILE
git update-ref refs/heads/gh-pages "$(git commit-tree "$tree" -m "Publish site")"; git push -q -f origin gh-pages; git ls-tree -r --name-only gh-pages
