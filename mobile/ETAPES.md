# Feuille de route — étapes à suivre sans se perdre

> Complément de `AGENTS.md` (le « pourquoi » et les détails techniques).
> Ici : **quoi faire, dans quel ordre, et comment savoir qu'on a fini.**
> Après chaque étape terminée, **mettre à jour `SUIVI.md`** (cocher la case, noter la date
> et le numéro de la CI). C'est la mémoire du projet : si tu es perdu, relis `SUIVI.md`.

---

## A. Au début de CHAQUE session de travail (5 minutes)

1. Se placer sur la bonne branche : `git checkout Daven-mobile && git pull`.
2. Lire `SUIVI.md` : quelle page est en cours, quel écran, ce qui reste.
3. Regarder la dernière CI : `gh run list -R DavenBANKA/Brainet --branch Daven-mobile --limit 1`.
   - Si elle est **rouge** : la réparer **avant** toute nouvelle chose (`gh run view <id> --log-failed`).
4. Récupérer les données Figma si ce n'est pas déjà fait :
   `git fetch origin figma-exports && git worktree add /tmp/fx origin/figma-exports`.
5. Annoncer à Daven en une phrase ce que tu vas faire maintenant.

---

## B. Pour CHAQUE page du Figma (ordre imposé)

02 ✅ → **03A Fil** → 08A Profil → 05 Messages → 04 Reels → 03B Explorer → 07A Création → 07B Combiné → 08B Paramètres.

Ne commence **jamais** une page tant que la précédente n'est pas cochée « terminée » dans `SUIVI.md`.

### Étape B1 — Inventaire (ne rien coder)
- [ ] Ouvrir `/tmp/fx/<page>/index.json` et lister **tous** les écrans et états.
- [ ] Les regrouper par **section** (un écran + ses états : normal, chargement, vide, erreur, succès, désactivé, clair…).
- [ ] Écrire cette liste dans `SUIVI.md` (une case par id Figma).
- [ ] Regarder les images `ref/` de chaque section pour comprendre l'écran.

### Étape B2 — Composants communs
- [ ] Lire les `noeuds/<id>.txt` de la page et repérer ce qui revient (barre du bas, en-tête, carte de publication, bouton, champ…).
- [ ] Vérifier s'il existe déjà dans `lib/features/auth/auth_ui.dart` ou `lib/ui/`.
- [ ] Créer les composants manquants **une seule fois** (dans `lib/ui/` s'ils servent à plusieurs pages).
- [ ] Ajouter les icônes manquantes (`tool/figma/generer_icones.py`) et les styles de texte manquants (`BrainetText`).

### Étape B3 — Un écran à la fois (répéter pour chaque section)
- [ ] Lire le `.txt` de **chaque état** de l'écran : positions, tailles, couleurs, textes.
- [ ] Coder l'écran : `StatefulWidget` + `enum` des états + paramètre `etat` pour les captures.
- [ ] Brancher les vraies données : chercher l'appel dans le web (`Daven-frontend-api`) puis la route dans le backend (`Daven-backend`).
- [ ] Ajouter **tous** les états de la section dans `test/figma/<page>_figma_test.dart`.
- [ ] Relire le code (imports inutiles, `const`, types) — une CI coûte 6 minutes.
- [ ] Commit + push. Attendre la CI.
- [ ] CI rouge → corriger d'abord. CI verte → lire le tableau des écarts.
- [ ] Écart > 1 % (tolérance 1 px) → comparer (`tool/figma/comparer.py`), corriger, repousser.
- [ ] Toutes les cases de la section sous 1 % → cocher dans `SUIVI.md`.

### Étape B4 — Clôture de la page
- [ ] Tous les écrans de la page sont cochés (sombre **et** clair s'il y en a).
- [ ] Un **test de bout en bout** du parcours principal (API simulée) passe.
- [ ] L'écran est relié à la navigation réelle de l'app (on peut y accéder depuis l'app).
- [ ] Commit récapitulatif : écrans faits + **écarts volontaires** restants.
- [ ] `SUIVI.md` : page marquée « terminée » avec la date et le score.
- [ ] Message court à Daven : ce qui est fait, l'écart moyen, ce qu'il doit faire lui (s'il y a lieu).

---

## C. Avant CHAQUE push (liste de contrôle)

- [ ] Je suis bien sur `Daven-mobile`.
- [ ] Aucune couleur / taille en dur hors `tokens.dart`.
- [ ] Aucun secret, aucun mot de passe dans le code.
- [ ] Pas d'import inutilisé, pas de variable inutilisée (sinon `flutter analyze` échoue).
- [ ] Textes exactement comme dans le Figma (accents, `’`, `…`, espaces avant `?` et `:`).
- [ ] Les nouveaux écrans ont leurs captures dans le test Figma.

---

## D. Si tu es bloqué

| Problème | Que faire |
|---|---|
| La CI échoue sur `analyze` | Lire l'erreur exacte (`--log-failed`), corriger l'import / le type indiqué |
| Un test échoue « RenderFlex overflowed » | Un `Row` déborde : mettre le texte en `Flexible` / `Expanded` |
| Tout l'écran est décalé de quelques px vers le bas | Un style de texte sans interligne : utiliser `BrainetText` (interligne 1,21 par défaut) |
| Le texte paraît trop gras | Ne jamais mettre `fontWeight` > 400 : la graisse passe par `FontVariation` (`BrainetText._s`) |
| Un champ a un fond / bord en trop | `InputDecoration` explicite sans fond ni bord (voir `ChampBrainet`) |
| Une icône n'existe pas | Même nom que le cadre Figma dans Lucide → `generer_icones.py` |
| Je ne sais pas quelle route API appeler | Chercher l'action dans le site web, puis la route dans le backend |
| Le Figma montre une note de maquette | Garder la place, mettre un vrai texte utile, le signaler dans le commit |
| Je ne sais plus où j'en suis | Relire `SUIVI.md`, puis la dernière CI |
| Une décision dépend de Daven (compte, clé, choix produit) | Lui demander en une phrase, et continuer autre chose en attendant |

---

## E. Ce qu'il ne faut JAMAIS faire

- Travailler sur une autre branche que `Daven-mobile` pour le mobile.
- Commencer une page avant d'avoir fini la précédente.
- Livrer un écran sans ses états.
- Désactiver un test ou baisser l'objectif pour que la CI passe.
- Pousser avec `--force` sur `Daven-mobile`.
- Écrire ou afficher un secret ; contourner une protection du PC ou du serveur.
