# NTN-Sync — synchronisation par delta de Yann

Application du RFC-NTN (Livre II §26) et des traces du Livre III (`ntn/trace.py`, `ntn/champ.py`) à la consommation de données de Yann.

## Principes

| Notion NTN | Dans Yann |
|---|---|
| NUID | id du post ou du profil (UUID) ; médias : clé R2 dérivée du SHA-256 du contenu |
| Version | révision du journal `ntn_journal` de la dernière modification du **noyau** |
| `NEURON_ANNOUNCE` | ligne `op = 'A'` : l'objet existe en telle version |
| `NEURON_RETRACT` | ligne `op = 'R'` : supprimé, masqué, refusé — tout cache l'oublie |
| État vivant | compteurs et marques du lecteur, hors version, en 7 valeurs |
| Trace | intensité de chaque post en cache ; gouverne ce qui reste sur le téléphone |
| Champ A1 | potentiel des auteurs (diffusion des traces) ; décide du préchargement Wi-Fi |

Noyau et état vivant sont séparés : un « j'aime » ne change pas la version d'un post, il ne le fait pas retélécharger.

## Serveur

- `infra/db/init/50_ntn.sql` : `ntn_journal`, déclencheurs sur `social_posts` et `students` (les colonnes vivantes sont ignorées), `ntn_media` (variantes et BlurHash). Idempotent, appliqué par `migrate.sh`.
- `GET /api/social/feed?forme=ntn` → `{ rev, ordre: [[id, v]], etats: [[id, likes, commentaires, partages, republications, vues, marques]] }`. Marques : 1 aimé, 2 enregistré, 4 auteur suivi.
- `POST /api/ntn/demande { ids ≤ 50 }` → `{ posts (noyaux, author_ref), auteurs (une fois chacun), etats, absents }`. Un absent est traité comme un retrait pour ce lecteur.
- `GET /api/ntn/annonces?depuis=REV` → `{ rev, a: [[rev, 'p'|'u', nuid, 'A'|'R']] }`. Retraits pour tous, annonces des auteurs suivis seulement. Plus de 1000 lignes de retard : `reinit`.
- `GET /api/ntn/etats?ids=…` → états vivants seuls.
- `GET /api/media/v?src=URL&w=320|480|720|1080` : variante WebP produite une fois (service média `type=w480`…), rangée sur R2, puis redirection. `&h=360|480` : rendu vidéo H.264 léger, préparé en arrière-plan (l'original est servi tant qu'il n'est pas prêt). Sources acceptées : notre R2 et `/uploads/` uniquement.
- Les réponses du fil portent `ntn_media` : `{ url: { b: blurhash, w: {480: url}, h: {360: url} } }`.
- Brotli (navigateurs) et gzip (application mobile), seuil 1 Ko, jamais sur le flux SSE. ETag d'Express et `Timing-Allow-Origin` pour la mesure.

## Téléphone (`mobile/lib/core/ntn.dart`)

- Le dernier fil s'affiche depuis le stockage local avant toute requête.
- Seuls les noyaux absents ou de version plus ancienne sont demandés.
- Traces : oubli 0,01/h, renforcement 2/h, seuil 0,2, extinction après 24 h sous le seuil. Vue : saut de 0,3 ; j'aime : 0,6. Un post vu une fois s'éteint en ~2,7 jours ; un contenu revu chaque jour ne s'éteint pas (repos maximal 32 h, `repos_maximal`). Trace éteinte : images libérées du cache, empreinte (NUID, version, BlurHash) conservée 90 jours.
- Préchargement : Wi-Fi uniquement, hors économie de données, posts annoncés des auteurs au potentiel ≥ 0,25, images seulement.
- Images à la largeur de l'écran (densité plafonnée à 2, 480 px en économie de données), BlurHash pendant le chargement ; vidéos 360p hors Wi-Fi.
- Cache ETag des lectures (LRU 160 réponses) : une lecture inchangée coûte un 304.

## Web (`frontend-web/src/lib/ntn.ts`)

Images à la largeur de la carte, BlurHash décodé localement, vidéo 360p si le navigateur signale l'économie de données ou une connexion lente. Le cache HTTP du navigateur et l'ETag jouent le rôle du stockage local.

## Format binaire

Non retenu : la forme delta du fil pèse 0,36 Ko compressée pour 10 posts ; un format binaire y gagnerait une centaine d'octets. À réévaluer seulement si les messages RFC-NTN entre pairs deviennent fréquents.

## Mesure

`tools/mesure-donnees.js` (console du navigateur sur le site) mesure les trois actions types, en version d'origine et en version NTN.

## Algorithmes complémentaires (ajoutés à l'existant, sans rien remplacer)

| Algorithme | Origine mathématique | Où il se branche | Rôle |
|---|---|---|---|
| Ed25519 sur JSON canonique | courbes elliptiques (voisinage de BSD) | `POST /api/ntn/demande` (champ `sig`), `GET /api/ntn/cle` | un post transmis par un autre téléphone est vérifiable hors ligne |
| IBLT (réconciliation d'ensembles) | algèbre XOR, graphes d'hypergraphe | `POST /api/ntn/reconcilier`, partage entre téléphones | coût proportionnel aux différences : ~2 Ko pour comparer 1 000 posts ; décodage ≥ 98 % mesuré, échec = repli sur le fil |
| Sac à dos glouton (½-approximation) | P vs NP : approximation garantie d'un problème NP-difficile | préchargement Wi-Fi (`precharger`) | potentiel ÷ octets sous budget de 8 Mo |
| HodgeRank | théorie de Hodge discrète | `POST /api/ntn/hodgerank` | classement robuste (votes de l'Africa Social Award…), cycles de bourrage et incohérence mesurés |
| Courbure de Forman, communautés | flot de Ricci discret (Poincaré) | `backend/scripts/ntn-graphe.mjs` | ponts, communautés, grappes de comptes coordonnés |
| Écart spectral λ₂ | « gap » spectral (Yang-Mills) | `ntn-graphe.mjs` | vitesse de diffusion d'une annonce dans le réseau |
| Graphe presque Ramanujan | hypothèse de Riemann des graphes (zêta d'Ihara), théorème de Friedman | partage entre téléphones (`voisinsRamanujan`) | chaque téléphone calcule le même graphe sans coordination : peu de liens, diffusion rapide |
| MinHash + LSH | similarité de Jaccard | création d'un post (`surveillerTexte`) | même texte par ≥ 3 comptes en 24 h → signalement « spam coordonné » (décision humaine) |
| dHash 64 bits | traitement d'image | envoi d'image (`controlerImage`), service média `/media/phash` | image proche (Hamming ≤ 6) d'une empreinte interdite refusée avant stockage |
| zlib + dictionnaire préétabli | théorie de l'information | en-tête `X-NTN-Dict: v1` (mobile) | petites réponses JSON nettement plus petites qu'en gzip ; Brotli/gzip inchangés pour les autres clients |
| G-Set + horloge logique hybride | CRDT | messagerie (`clientId`, `BoiteEnvoi`) | messages écrits hors ligne envoyés au retour du réseau, sans doublon ni perte |
| Partage proche « ntn-proche/1 » | combinaison IBLT + Ed25519 + SHA-256 + Ramanujan | Paramètres › Économie de données › Partager sans Internet | publications et images échangées entre téléphones sans forfait, toutes vérifiées |

Vecteurs communs serveur ↔ téléphone : `backend/scripts/ntn-vecteurs.mjs` → `mobile/test/fixtures/ntn_vecteurs.json` (JSON canonique, signature, IBLT, dictionnaire), vérifiés par `mobile/test/ntn_algos_test.dart`.

Clé de signature : déposer une clé Ed25519 PKCS#8 dans `/run/brainet/ntn_ed25519.pem` sur le serveur (ou `NTN_ED25519_PEM`). Sans elle, une clé éphémère est générée à chaque démarrage : tout fonctionne, mais un post signé avant un redémarrage n'est plus vérifiable par un téléphone qui n'a pas encore récupéré la nouvelle clé.
