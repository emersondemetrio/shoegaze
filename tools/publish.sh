#!/usr/bin/env bash
# Commits public/data from a workflow. A push made by a workflow does not start other workflows, so this starts the build.
set -euo pipefail
node tools/guard.mjs
git add public/data
if git diff --cached --quiet; then echo "Nothing changed."; exit 0; fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git commit -m "$1"
git pull --rebase
git push
gh workflow run deploy.yml --repo "$GITHUB_REPOSITORY" --ref main
