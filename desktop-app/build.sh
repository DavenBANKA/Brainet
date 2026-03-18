#!/bin/bash

echo "🚀 Build Brainet Desktop..."
echo

# Vérifier si Node.js est installé
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé. Téléchargez-le depuis https://nodejs.org/"
    exit 1
fi

# Installer les dépendances si nécessaire
if [ ! -d "node_modules" ]; then
    echo "📦 Installation des dépendances..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Erreur lors de l'installation des dépendances"
        exit 1
    fi
fi

# Créer le dossier assets s'il n'existe pas
mkdir -p assets

# Vérifier si l'icône existe
if [ ! -f "assets/icon.png" ]; then
    echo "⚠️  ATTENTION: Icône manquante!"
    echo "   Placez votre logo Brainet dans assets/icon.png (512x512px)"
    echo
    echo "🔄 Continuation du build avec icône par défaut..."
fi

# Détecter l'OS et build approprié
OS="$(uname -s)"
case "${OS}" in
    Linux*)     
        echo "🐧 Build pour Linux..."
        npm run build-linux
        ;;
    Darwin*)    
        echo "🍎 Build pour macOS..."
        npm run build-mac
        ;;
    *)          
        echo "🖥️  Build pour tous les OS..."
        npm run build
        ;;
esac

if [ $? -ne 0 ]; then
    echo "❌ Erreur lors du build"
    exit 1
fi

echo
echo "✅ Build terminé avec succès!"
echo "📁 Fichiers générés dans le dossier 'dist/'"
echo
echo "🎯 Fichiers disponibles:"
ls -la dist/ 2>/dev/null || echo "   Vérifiez le dossier dist/"
echo