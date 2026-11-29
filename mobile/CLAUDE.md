# Brainet (Yann) — application mobile Flutter · branche `Daven-mobile`

Répondre en français, court et technique.

**Guide complet de reprise (méthode, pièges, état) : `AGENTS.md`.** Données Figma : branche `figma-exports`.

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
1. Export Figma complet fait par le plugin local (`tool/figma-export/`, PC de Daven → `workplace\figma-mobile\<page>\ecrans\<id>.png|json`, composants SVG dans `01`). Plus besoin du MCP Figma (quota 20 appels / mois).
2. Références normalisées 390 × 844 (repère extérieur retiré) : `test/figma/ref/<page>/<id>.png`. Valeurs exactes (positions, couleurs, typo) : JSON du nœud.
3. Écran Flutter : composants `lib/features/auth/auth_ui.dart` (puis kit commun), icônes Lucide tracées (`lib/ui/icons.dart`, épaisseur de trait en px comme Figma).
4. Capture : `test/figma/<page>_figma_test.dart` (cadre iPhone : marges 44/34, barre système et indicateur d'accueil du Figma).
5. CI GitHub `mobile` : `flutter test --update-goldens` + `tool/figma_diff.py` → écart par écran dans le résumé du job, artefact « captures » (captures + images d'écart). Objectif < 1 %.
6. Un parcours = un commit + push sur `Daven-mobile`, écarts restants listés dans le message.

## Typo
Inter 4 variable (`assets/fonts/Inter.ttf`, opsz 14 comme Figma) : la graisse passe par `FontVariation.weight` (voir `BrainetText`). Interligne « auto » Figma = `BrainetText.auto` (1,21), appliqué par défaut.

## Environnement
Ni le conteneur cloud (pub.dev bloqué) ni le PC (dart.exe bloqué par Device Guard, ne pas contourner) ne peuvent lancer Flutter : tout passe par la CI GitHub Actions.

## Ordre des parcours
02 Authentification → 03A Fil → 08A Profil → 05 Messages → 04 Reels → 03B Explorer → 07A Création → 07B Combiné → 08B Paramètres.
