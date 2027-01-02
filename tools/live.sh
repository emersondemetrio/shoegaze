#!/usr/bin/env bash
# Puts the built site and the server on the branch "live", where my server gets them. Run by deploy.yml.
set -euo pipefail
rm -rf live && mkdir live
cp server/*.js server/letters.bin src/lib/catalog.js src/lib/skies.js src/lib/split.js live/
cp -r db youtube rabbit live/
cp tools/sound.js live/rabbit/
echo '{"type":"module","private":true}' > live/package.json
echo "$1" > live/version.txt
VITE_DB=https://db.shoegaze.io npx vite build --outDir live/dist
[ -f live/db/start.sh ] && [ -f live/rabbit/sound.js ] && [ -f live/dist/index.html ]
export GIT_INDEX_FILE="$(mktemp -u)" GIT_AUTHOR_NAME="Emerson Demetrio" GIT_AUTHOR_EMAIL="emersondemetrio@users.noreply.github.com"
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
git add -f live
commit=$(git commit-tree "$(git write-tree --prefix=live/)" -m "Version $1")
git push -f origin "$commit:refs/heads/live"
