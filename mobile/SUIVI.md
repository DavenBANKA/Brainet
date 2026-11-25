# Suivi d'avancement — application mobile Brainet

> À mettre à jour **après chaque étape** (voir `ETAPES.md`).
> Format : `[x]` fait · `[ ]` à faire · date · n° de CI · écart (tolérance 1 px).

## Où on en est

- **Page en cours :** 03A Fil & interactions (pas commencée)
- **Dernière CI verte :** 45613575771 (25/11/2026) — 66 tests OK, APK construit
- **Prochaine action :** étape B1 (inventaire) de la page 03A

## Pages

| Page | Écrans | État | Date | Écart moyen |
|---|---|---|---|---|
| 02 Authentification | 39 | ✅ terminée | 25/11/2026 | 0,56 % (37/39 < 1 %) |
| 03A Fil & interactions | 66 | ⏳ à faire | | |
| 08A Profil & activité | 300 | à faire | | |
| 05 Messages, groupes & communautés | 400 | à faire | | |
| 04 Reels | 130 | à faire | | |
| 03B Explorer | 66 | à faire | | |
| 07A Création | 346 | à faire | | |
| 07B Combiné | 234 | à faire | | |
| 08B Paramètres | 586 | à faire | | |

## 02 Authentification — détail (terminée)

Lancement, Bienvenue, Connexion, Inscription, Profil étape 1, Conditions (+ acceptées),
Pseudo (vide, vérification, disponible, déjà pris + suggestions, format invalide),
Bienvenue finale, Parrainage (saisie, lien, validation, succès, inconnu, personnel,
déjà associé), Vérification e-mail (demande, envoi, envoyé, échec), Résultat
(vérification, vérifiée, invalide, déjà utilisé ×2), Récupération (demande, invalide,
envoi, confirmée), Nouveau mot de passe (saisie, critères, différents,
enregistrement, terminé, lien indisponible).

Écarts volontaires : note « Code d'exemple pour cette maquette » remplacée par un texte
utile au même endroit ; écran « Modifier mon adresse e-mail » ajouté (absent du Figma).
Au-dessus de 1 % : 12-6559 (1,10 %, anticrénelage), 12-6963 (1,01 %, texte remplacé).

## 03A Fil & interactions — détail

_(Étape B1 : remplir ici la liste des écrans par section, une case par id Figma.)_

## Points ouverts (à décider par Daven)

- Turnstile en mode `enforce` bloquerait l'app → prévoir une exemption mobile avant.
- Liens des e-mails → ouvrir l'app : configurer App Links / Universal Links.
- Google sur mobile : fournir les valeurs Firebase au build (`--dart-define=FIREBASE_*`).

## Journal

- 25/11/2026 — Page 02 terminée (39 écrans), guide `AGENTS.md`, feuille de route `ETAPES.md`, export Figma complet sur `figma-exports`.
