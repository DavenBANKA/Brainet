#!/usr/bin/env bash
# Reset complet du build iOS pour forcer la régénération du splash screen.
#
# iOS met en cache le LaunchScreen compilé dans SplashBoard, qui survit à
# flutter clean et même à la désinstallation. Cette procédure nuke tout.
#
# APRÈS avoir lancé ce script :
#   1. Supprime l'app Brainet de l'iPhone (long press → Supprimer l'app)
#   2. REDÉMARRE l'iPhone (Settings → General → Shut Down)
#   3. Relance : fvm flutter run --flavor prod --dart-define=FLAVOR=prod -t lib/main.dart

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_ROOT"

echo "→ flutter clean"
fvm flutter clean

echo "→ Suppression de ios/Pods, ios/Podfile.lock, ios/build, ios/.symlinks"
rm -rf ios/Pods ios/Podfile.lock ios/build ios/.symlinks ios/Flutter/Flutter.framework ios/Flutter/Flutter.podspec

echo "→ Purge Xcode DerivedData pour Runner"
rm -rf ~/Library/Developer/Xcode/DerivedData/Runner-*

echo "→ fvm flutter pub get"
fvm flutter pub get

echo "→ pod install"
cd ios && pod install && cd ..

echo ""
echo "✅ Reset terminé."
echo ""
echo "⚠️  Étapes manuelles indispensables maintenant :"
echo "   1. Sur l'iPhone : supprime l'app Brainet (long press → Supprimer l'app)"
echo "   2. REDÉMARRE l'iPhone (Settings → General → Shut Down)"
echo "      ← cette étape est OBLIGATOIRE, iOS cache le splash dans SplashBoard."
echo "   3. Relance :"
echo "      fvm flutter run --flavor prod --dart-define=FLAVOR=prod -t lib/main.dart -d <device-id>"
