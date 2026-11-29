# Brainet — application Flutter

Application française pour Android, iOS et navigateur, construite à partir du [fichier Figma Brainet](https://www.figma.com/design/m8sHJqCQtsIvw8mIlP8lwG/Brainet--the-social-network?node-id=0-1). SDK de référence : Flutter **3.44.8**, Dart **3.12.2**. Le paiement du badge reste en attente.

## Démonstration sans les accès de l’équipe

Depuis `mobile/`, dans un premier terminal :

```powershell
node tool/demo-server.mjs
```

Dans un deuxième terminal :

```powershell
flutter pub get
flutter build web --dart-define-from-file=config/demo.json
node tool/preview.mjs
```

Ouvrir [l’application locale](http://127.0.0.1:8081). Comptes fictifs :

| Adresse | Mot de passe |
| --- | --- |
| demo@brainet.local | BrainetDemo2026! |
| claire@brainet.local | BrainetDemo2026! |

Les données sont en mémoire et disparaissent au redémarrage. Utiliser deux profils de navigateur pour les conversations, invitations et sessions. Les e-mails, Google, IA et services distants ne sont pas simulés comme des succès. Ce serveur est réservé à la machine locale : ne pas le déployer. Il vérifie les contrats de l’interface sans remplacer les tests du vrai backend.

Le port API de démonstration est **18080**, distinct du port **8080** de la passerelle de l’équipe. Le serveur web écoute sur **8081**. `DEMO_PORT` et `DEMO_WEB_URL` peuvent adapter la démonstration ; modifier aussi `config/demo.json` en conséquence.

Pour développer avec rechargement à chaud :

```powershell
flutter run -d chrome --web-port 8081 --dart-define-from-file=config/demo.json
```

## Raccordement au backend de l’équipe

1. Copier `config/team.example.json` vers `config/team.json` (ignoré par Git), puis renseigner les URL de test. Les paramètres Firebase sont ceux de l’application cliente, uniquement si Google doit être activé. **Aucune clé Supabase service_role, clé R2, clé privée Firebase ou secret JWT dans Flutter** : les paramètres compilés sont lisibles dans le client.
2. Côté serveur, configurer `backend/.env` à partir de son exemple. Utiliser une base de test avec les schémas sociaux, de parrainage et d’administration existants. Appliquer ensuite `backend/migration_mobile.sql` avec le responsable backend. Cette migration n’initialise pas à elle seule une base vierge. Elle ajoute les sessions, demandes privées, récupération de mot de passe, réponses aux commentaires et opérations atomiques. Vérifier les pseudos en doublon avant son index unique. Aucun schéma distant n’a été modifié ici.
3. Autoriser l’origine web dans `CORS_ORIGINS`. Configurer R2 et le service média pour les fichiers, Firebase Admin pour Google, la passerelle e-mail pour les liens de vérification et de récupération. `PUBLIC_SITE_URL` doit pointer vers l’application web. Les anciens jetons membre sans session enregistrée demandent une nouvelle connexion.
4. Lancer `flutter run --dart-define-from-file=config/team.json`, ou compiler avec le même fichier. Le client utilise les routes réelles `/api/auth`, `/api/social`, `/api/member`, `/api/messages`, `/api/students`, `/api/upload`, `/api/favorites` et `/api/referrals`.

Avec un appareil ou émulateur connecté par ADB, utiliser `adb reverse tcp:18080 tcp:18080` pour conserver la configuration locale. Un appareil physique ne peut pas accéder au `localhost` de l’ordinateur sans redirection. Le serveur de démonstration reste volontairement limité au loopback.

L’hébergement web doit servir `index.html` pour `/post/:id`, `/profile/:id`, `/notifications`, `/invite`, `/verify-email` et `/reset-password`. L’aperçu inclut ce comportement. Les associations de domaines Android/iOS nécessitent le domaine et les identifiants définitifs avant publication.

## APK de test sur téléphone

Le backend n’est pas inclus dans l’APK. Avec `config/demo.json`, l’APK utilise le serveur en mémoire de l’ordinateur : garder `node tool/demo-server.mjs` actif. Brancher le téléphone, activer le débogage USB et autoriser l’ordinateur sur le téléphone, puis lancer depuis `mobile/` :

```powershell
./tool/connect-android.ps1 -Install
```

Si le même téléphone apparaît à la fois en USB et en Wi-Fi, ou si plusieurs appareils sont branchés, ajouter `-DeviceId IDENTIFIANT_USB` avec l’identifiant donné par `adb devices` pour choisir explicitement la connexion USB.

Le script installe `build/app/outputs/flutter-apk/app-debug.apk` et redirige les ports de l’API et des liens partagés. Il exige un seul appareil pour éviter une installation sur le mauvais téléphone. Le câble doit rester connecté ; après reconnexion, relancer le script. Sans `-Install`, il rétablit seulement la connexion réseau. Les données fictives disparaissent au redémarrage du serveur. Le bandeau de démonstration a été retiré à la demande de l’utilisateur ; cela ne transforme pas le serveur local en service hébergé.

Pour fonctionner sans ordinateur, utiliser un backend de test hébergé en HTTPS avec sa base et son stockage, puis compiler avec `config/team.json`. La version de distribution devra utiliser les identifiants et la signature Android de l’équipe.

## Logo et icônes

Les icônes Android, iOS, PWA et le favicon utilisent le fichier fourni `assets/Emblème abstrait noir sur fond transparent.png`, centré sur un carré blanc sans déformer ni recolorer le dessin. Cette version a les contours les plus nets. Dans l’application, `assets/Logo abstrait blanc sur fond transparent.png` est utilisé sur fond sombre, et le logo noir sur fond clair, sans filtre de couleur. Pour régénérer les icônes : `dart tool/generate_icons.dart` ou `./tool/generate-icons.ps1`. L’exécution directe évite un échec de précompilation observé avec `dart run flutter_launcher_icons` sur ce SDK. Les deux fichiers originaux restent intacts.

## Démarrage Android

Le lancement suit la composition Figma `6:677` : fond noir, logo blanc original centré, sans texte ni indicateur. Le logo est présenté dans une zone de 116 × 116 points pour conserver les proportions du fichier fourni. Android conserve son écran natif jusqu’à la fin de la restauration de session ; le premier écran Flutter est directement l’accueil, l’onboarding ou l’erreur permettant de réessayer. Il n’y a pas de temporisation artificielle ni de second écran de chargement au démarrage. Les ressources sont générées par `dart tool/generate_splash.dart`, avec une variante pour Android 12 et suivants.

## Notifications du téléphone

L’activation est explicite dans Paramètres → Notifications → Activer sur cet appareil. Les préférences du compte, l’autorisation système et une session active sont nécessaires. La déconnexion retire l’appareil ; les sessions révoquées/expirées sont également exclues côté serveur. L’appui ouvre la publication, l’invitation ou la conversation autorisée. Les notifications internes restent disponibles dans le navigateur ; les notifications système web ne sont pas activées dans cette version.

Pour Android, ajouter la configuration cliente de l’application Firebase à `android/app/google-services.json` : le plugin Gradle est appliqué lorsque ce fichier existe. Pour iOS, ajouter `GoogleService-Info.plist` à la cible Runner dans Xcode, renseigner la signature et la clé APNs dans Firebase. Les capacités Push/Background Modes et le branchement UIScene sont préparés. Les paramètres `FIREBASE_*` de `team.json` doivent correspondre à la plateforme et au même projet Firebase que le serveur. Ces fichiers clients ne contiennent pas la clé privée du compte de service. Voir les guides officiels [Android](https://firebase.google.com/docs/android/setup) et [Flutter FCM](https://firebase.google.com/docs/cloud-messaging/flutter/get-started).

Appliquer la version actuelle de `migration_mobile.sql` : `push_device_tokens.session_id` référence `member_sessions`. Les anciens enregistrements sans session ne reçoivent plus de notifications ; une reconnexion puis activation réenregistre l’appareil. Le client conserve les jetons FCM compatibles avec Firebase Admin 12 du serveur ; le passage au transport FID nécessite une migration coordonnée. Tester sur appareil les cas application ouverte, en arrière-plan, fermée, autorisation refusée, déconnexion et révocation distante.

## Vérifications

```powershell
flutter analyze --no-pub
flutter test --no-pub
node --test tool/demo-server.test.mjs
flutter build web --dart-define-from-file=config/demo.json
flutter build apk --debug --dart-define-from-file=config/demo.json
```

Dans `backend/` : `npm test` et `npm run lint`. Dans `gateway/` : `go test ./...` et `go vet ./...`.

Les tests Flutter couvrent l’API, la connexion, les erreurs, les brouillons, les sessions, les invitations, le recadrage et les mises en page à 320, 390 et 600 pixels. Les références visuelles sont dans `test/goldens/`, produites avec le SDK ci-dessus sous Windows. Examiner les nouveaux rendus avant d’accepter `flutter test --update-goldens`. Les tests de démonstration utilisent un port éphémère et deux comptes fictifs. Les tests SQL backend utilisent PostgreSQL embarqué, sans données de l’équipe.

Les tests de widgets ne certifient pas la caméra, le micro, les notifications système, les codecs vidéo ou OAuth sur téléphone. Leur recette nécessite les services configurés, Android et un Mac pour iOS. Les textes juridiques, identifiants définitifs d’application et domaines sont à fournir par l’équipe avant ouverture publique. Voir `../docs/ETAT_FLUTTER_2026-10-23.md` pour les résultats et limites constatés.
