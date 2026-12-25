#!/usr/bin/env bash
# scripts/merge-pr.sh
#
# Merge a pull request via GitHub CLI, sync local dev, and clean up the
# local feature branch.
#
# Usage:
#   scripts/merge-pr.sh <PR-number>
#
# Preconditions:
#   - gh CLI authenticated (gh auth status).
#   - Clean working tree (commit or stash first).
#   - Explicit human approval before running (see AGENTS.md
#     "Git / PR Merge Flow").
#
# What it does:
#   1. Verifies the PR is OPEN (aborts if already MERGED/CLOSED).
#   2. Runs: gh pr merge <N> --merge --delete-branch
#      (merge commit + deletes remote and local branch if checked out).
#   3. git checkout dev && git pull --ff-only origin dev.
#   4. Deletes the local feature branch if it still exists, with `git branch -d`
#      (safe: only if already merged).
#
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "Usage: scripts/merge-pr.sh <PR-number>" >&2
  exit 1
fi

PR_NUM="$1"

command -v gh >/dev/null 2>&1 || {
  echo "Error: gh CLI is not installed" >&2
  exit 1
}

# Clean working tree before switching branches.
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Error: working tree has uncommitted changes. Commit or stash first." >&2
  exit 1
fi

BASE_BRANCH="$(gh pr view "$PR_NUM" --json baseRefName --jq .baseRefName)"
STATE="$(gh pr view "$PR_NUM" --json state --jq .state)"
HEAD_BRANCH="$(gh pr view "$PR_NUM" --json headRefName --jq .headRefName)"

if [ "$STATE" != "OPEN" ]; then
  echo "PR #$PR_NUM is $STATE (expected OPEN). Nothing to do." >&2
  exit 1
fi

echo "Merging PR #$PR_NUM ($HEAD_BRANCH -> $BASE_BRANCH)..."
gh pr merge "$PR_NUM" --merge --delete-branch

git checkout "$BASE_BRANCH"
git pull --ff-only origin "$BASE_BRANCH"

if git show-ref --verify --quiet "refs/heads/$HEAD_BRANCH"; then
  git branch -d "$HEAD_BRANCH"
  echo "Local branch '$HEAD_BRANCH' deleted"
else
  echo "Local branch '$HEAD_BRANCH' does not exist; skipped"
fi

echo "Done: PR #$PR_NUM merged, $BASE_BRANCH synced, branches cleaned."
