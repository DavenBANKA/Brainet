# Brainet (Yann) — application mobile Flutter · branche `Daven-mobile`

Répondre en français, court et technique.

## Objectif
Reproduire le Figma mobile au pixel près : fichier `m8sHJqCQtsIvw8mIlP8lwG` (« Brainet — the social network »), cadre iPhone 390 × 844, thèmes sombre ET clair.
Pages : 01 Design System · 02 Authentification · 03A Fil · 03B Explorer · 04 Reels · 05 Messages/groupes/communautés · 07A Création · 07B Combiné · 08A Profil & activité · 08B Paramètres. ≈ 2 170 frames (≈ 1 100 écrans/états × 2 thèmes).

## Point de départ
Branche créée depuis `brainet-mobile` (Paulin075, 25/10, un commit). On GARDE `lib/core/` (api, session, push, firebase) : déjà branché sur le backend Node (`/api/...`). On REFAIT les écrans (`lib/features/`) d'après le Figma : l'existant n'est pas conforme (profil, navigation, états manquants ; Reels, Explorer, Combiné, communautés absents).

## Règles
- Couleurs / typo / mesures : uniquement `lib/ui/tokens.dart` (`BrainetColors.of(context)`, `BrainetText`, `BrainetSize`). Jamais de couleur en dur.
- Police Inter embarquée (à ajouter dans `pubspec.yaml` › fonts).
- Un parcours = un commit + push sur `Daven-mobile`, écarts listés dans le message.
- Backend : `BRAINET_API_URL` (dart-define), production `https://api.horyzonshq.tech`.

## Boucle de travail par écran
1. `get_metadata` de la page Figma (une fois, sauvegardée) → ids des frames.
2. Référence : `get_screenshot` du frame (390 × 844) → `test/figma/<id>.png`.
3. `get_design_context` sur le composant utile seulement.
4. Écran Flutter + test golden (`matchesGoldenFile`) à 390 × 844, police Inter chargée.
5. Comparaison golden ↔ Figma (script `tool/visual_diff.dart`), objectif < 1 %.
6. `flutter analyze` + `flutter test`, commit, push.

## Environnement
Le conteneur cloud ne peut pas télécharger Flutter (storage.googleapis.com et pub.dev bloqués). Flutter est installé sur le PC Windows de Daven : `C:\Users\USER\workplace\flutter-sdk` (commandes via Desktop Commander). Dépôt cloné sur le PC pour `flutter pub get / test`.

## Ordre des parcours
02 Authentification → 03A Fil → 08A Profil → 05 Messages → 04 Reels → 03B Explorer → 07A Création → 07B Combiné → 08B Paramètres.
