#!/usr/bin/env bash
# Synchronise les AppIcon par flavor (iOS) avec l'AppIcon par défaut.
#
# Pourquoi : `icons_launcher:create` n'écrit que dans `AppIcon.appiconset`,
# mais `flutter_flavorizr` configure les flavors pour utiliser
# `devAppIcon.appiconset` et `prodAppIcon.appiconset`. Sans synchro, les
# builds par flavor afficheraient l'icône Flutter par défaut.
#
# Usage :
#   ./scripts/sync_flavor_icons.sh
#
# À exécuter après chaque `fvm dart run icons_launcher:create`.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ASSETS_DIR="$PROJECT_ROOT/ios/Runner/Assets.xcassets"

SOURCE="$ASSETS_DIR/AppIcon.appiconset"
FLAVORS=(dev prod)

if [[ ! -d "$SOURCE" ]]; then
  echo "❌ Source introuvable : $SOURCE" >&2
  echo "   Lance d'abord : fvm dart run icons_launcher:create" >&2
  exit 1
fi

for flavor in "${FLAVORS[@]}"; do
  target="$ASSETS_DIR/${flavor}AppIcon.appiconset"
  echo "→ Synchro ${flavor}AppIcon.appiconset"
  rm -rf "$target"
  cp -R "$SOURCE" "$target"
done

echo "✅ AppIcon synchronisés pour : ${FLAVORS[*]}"
