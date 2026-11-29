# Yann Console (bureau)

Application de bureau (Electron) de la console d'administration, avec un
installateur Windows complet (assistant, licence, choix du dossier,
raccourcis Bureau et menu Démarrer, désinstallation propre).

    npm ci
    npm run dist:win     # dist/Yann-Console-Setup-<version>.exe

`API_URL` choisit le serveur (par défaut https://api.horyzonshq.tech/api).
La console est servie par le protocole interne `app://yann-admin`, autorisé
côté API (CORS). L'exécutable n'est pas signé : pour supprimer l'avertissement
SmartScreen, signer avec un certificat de signature de code (CSC_LINK et
CSC_KEY_PASSWORD, jamais dans le dépôt).
