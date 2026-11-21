#!/usr/bin/env bash
# Construit la console pour control.horyzonshq.tech (Hostinger, Apache).
#   Mode démo (backend pas prêt) : DEMO_SHA256=<sha256("email:motdepasse")> ./scripts/build-hostinger.sh demo
#   Mode réel                    : API_URL=https://api.exemple.tld/api ./scripts/build-hostinger.sh api
# Résultat : dist-hostinger/ et dist-hostinger.zip (à décompresser dans le dossier du sous-domaine).
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-demo}"
unset VITE_HASH_ROUTER
if [ "$mode" = demo ]; then
  : "${DEMO_SHA256:?Définir DEMO_SHA256 (empreinte sha256 de « email:motdepasse » en minuscules pour l’e-mail)}"
  export VITE_DEMO=1 VITE_DEMO_CREDENTIALS_SHA256="$DEMO_SHA256"
elif [ "$mode" = api ]; then
  : "${API_URL:?Définir API_URL (URL du backend, terminée par /api)}"
  export VITE_DEMO=0 VITE_BRAINET_API_URL="$API_URL"
else
  echo "Mode inconnu : $mode (demo | api)" >&2; exit 1
fi
node ./node_modules/typescript/bin/tsc --noEmit
node ./node_modules/vite/bin/vite.js build --outDir dist-hostinger --emptyOutDir
rm -f dist-hostinger.zip
(cd dist-hostinger && zip -qr ../dist-hostinger.zip . -x '.DS_Store')
echo "OK : dist-hostinger.zip ($mode)"
