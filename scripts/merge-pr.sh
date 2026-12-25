#!/usr/bin/env bash
# scripts/merge-pr.sh
#
# Merge un pull request vía GitHub CLI, sincroniza dev local y limpia la
# rama de feature.
#
# Uso:
#   scripts/merge-pr.sh <número-de-PR>
#
# Precondiciones:
#   - gh CLI autenticado (gh auth status).
#   - Árbol de trabajo limpio (commit o stash primero).
#   - Aprobación humana explícita antes de ejecutar (ver AGENTS.md
#     "Git / PR Merge Flow").
#
# Qué hace:
#   1. Verifica que el PR esté OPEN (aborta si ya está MERGED/CLOSED).
#   2. Ejecuta: gh pr merge <N> --merge --delete-branch
#      (merge commit + borra rama remota y local si estaba checkeada).
#   3. git checkout dev && git pull --ff-only origin dev.
#   4. Borra la rama local de feature si quedó, con `git branch -d`
#      (seguro: solo si ya fue mergeada).
#
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "Uso: scripts/merge-pr.sh <número-de-PR>" >&2
  exit 1
fi

PR_NUM="$1"

command -v gh >/dev/null 2>&1 || {
  echo "Error: gh CLI no está instalado" >&2
  exit 1
}

# Árbol de trabajo limpio antes de cambiar de rama.
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Error: el árbol de trabajo tiene cambios sin commit. Commit o stash primero." >&2
  exit 1
fi

BASE_BRANCH="$(gh pr view "$PR_NUM" --json baseRefName --jq .baseRefName)"
STATE="$(gh pr view "$PR_NUM" --json state --jq .state)"
HEAD_BRANCH="$(gh pr view "$PR_NUM" --json headRefName --jq .headRefName)"

if [ "$STATE" != "OPEN" ]; then
  echo "PR #$PR_NUM está $STATE (se esperaba OPEN). Nada que hacer." >&2
  exit 1
fi

echo "Merging PR #$PR_NUM ($HEAD_BRANCH → $BASE_BRANCH)..."
gh pr merge "$PR_NUM" --merge --delete-branch

git checkout "$BASE_BRANCH"
git pull --ff-only origin "$BASE_BRANCH"

if git show-ref --verify --quiet "refs/heads/$HEAD_BRANCH"; then
  git branch -d "$HEAD_BRANCH"
  echo "Rama local '$HEAD_BRANCH' eliminada"
else
  echo "Rama local '$HEAD_BRANCH' no existe; se omite"
fi

echo "Listo: PR #$PR_NUM mergeado, $BASE_BRANCH sincronizado, ramas limpias."
