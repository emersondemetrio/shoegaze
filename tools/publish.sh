#!/usr/bin/env bash
# Commits data/ from a workflow. A push made by a workflow does not rebuild Pages, so this asks for it.
set -euo pipefail
node tools/guard.mjs
git add data
if git diff --cached --quiet; then echo "Nothing changed."; exit 0; fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git commit -m "$1"
git pull --rebase
git push
gh api -X POST "repos/$GITHUB_REPOSITORY/pages/builds" || echo "::warning::Pages did not rebuild. Check that Pages is on, from branch main."
