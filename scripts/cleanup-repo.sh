#!/usr/bin/env bash
#
# Nettoyage OPT-IN des fichiers jetables laissés à la racine des projets.
# À exécuter manuellement : `bash scripts/cleanup-repo.sh`
# ⚠️ Ce dépôt n'était pas sous Git au moment de l'écriture : la suppression est
# définitive. Relisez la liste avant de lancer, ou faites une sauvegarde.
#
set -euo pipefail
cd "$(dirname "$0")/.."

# Scripts one-shot de réparation JSX / debug du frontend (dette morte).
FRONTEND_JUNK=(
  frontend/complete-syntax-fix.js
  frontend/debug-mobile-icons-deep.js
  frontend/final-jsx-test.js
  frontend/final-validation.js
  frontend/find-jsx-error.js
  frontend/fix-dashboard-jsx.js
  frontend/fix-dashboard-structure.js
  frontend/fix-jsx-syntax.js
  frontend/fix-syntax-error.js
  frontend/rebuild-jsx-structure.js
  frontend/test-final-jsx.js
  frontend/test-install-modal.js
)

# Fichiers de travail divers.
MISC_JUNK=(
  backend/Untitled-1.txt
  backend/Untitled-2.txt
)

echo "Suppression des scripts jetables frontend + fichiers Untitled…"
for f in "${FRONTEND_JUNK[@]}" "${MISC_JUNK[@]}"; do
  if [ -f "$f" ]; then
    rm -f "$f"
    echo "  supprimé : $f"
  fi
done

echo
echo "À REVOIR MANUELLEMENT (scripts de test ad-hoc backend — potentiellement utiles) :"
echo "  backend/test-*.js  backend/test-*.mjs  backend/debug-feed.mjs  backend/fix-group-memberships.mjs"
echo "Déplacez-les dans backend/src/scripts/ si vous les gardez, sinon supprimez-les."
echo
echo "Terminé."
