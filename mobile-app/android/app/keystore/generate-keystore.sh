#!/bin/bash

echo "========================================"
echo "   GENERATION DU KEYSTORE BRAINET"
echo "========================================"
echo ""
echo "Ce script va generer le keystore de signature pour l'application Brainet."
echo "IMPORTANT: Conservez precieusement les informations que vous allez entrer!"
echo ""
echo "Informations requises:"
echo "- Mot de passe du keystore (minimum 6 caracteres)"
echo "- Nom complet (ex: Brainet Team)"
echo "- Unite organisationnelle (ex: Development)"
echo "- Organisation (ex: Brainet)"
echo "- Ville"
echo "- Etat/Province"
echo "- Code pays (ex: TG pour Togo, FR pour France)"
echo ""
read -p "Appuyez sur Entree pour continuer..."
echo ""

# Generer le keystore
keytool -genkeypair -v -storetype PKCS12 \
  -keystore brainet-release-key.keystore \
  -alias brainet-key \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000

echo ""
echo "========================================"
echo "   KEYSTORE GENERE AVEC SUCCES!"
echo "========================================"
echo ""
echo "Fichier cree: brainet-release-key.keystore"
echo "Alias: brainet-key"
echo "Validite: 10000 jours (environ 27 ans)"
echo ""
echo "IMPORTANT:"
echo "1. Sauvegardez ce fichier dans un endroit sur"
echo "2. Notez le mot de passe dans un gestionnaire de mots de passe"
echo "3. Ne partagez JAMAIS ce fichier publiquement"
echo "4. Si vous perdez ce keystore, vous ne pourrez plus mettre a jour l'app sur le Play Store!"
echo ""
read -p "Appuyez sur Entree pour terminer..."
