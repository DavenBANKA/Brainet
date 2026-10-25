# État d’implémentation de Brainet — 17 octobre 2026

Analyse du dépôt au commit `e378481`, avant réception du fichier Figma.
« Présent » signifie que des routes et du code existent ; cela ne certifie pas leur fonctionnement en production. Aucune base distante ni aucun déploiement n’a été modifié.

## Conclusion

Le dépôt contient le backend du réseau social, mais aucune application frontend. Les anciens clients ont été retirés, comme indiqué dans `DOC_GLOBALE_PROJET.md`. Les inventaires de maquettes décrivent une future application mobile et une administration tablette ; ils ne constituent pas des écrans implémentés.

## Ce qui existe

| Domaine | État constaté dans le code | Sources principales |
| --- | --- | --- |
| API | Serveur Express, modules, CORS, en-têtes de sécurité, santé et gestion des erreurs | `backend/src/server.js` |
| Comptes | Inscription, connexion e-mail, changement de mot de passe, vérification JWT/Firebase, onboarding et paramètres | `backend/src/modules/identity/authRoutes.js`, `backend/src/middleware/auth.js`, `backend/src/routes/studentRoutes.js` |
| Réseau social | Fil, publications, commentaires, likes, republications, profils, abonnements, collaborations et Reels ; traitement des types Moment et album/Combiné dans les services | `backend/src/modules/social/socialRoutes.js`, `backend/src/services/socialService.js` |
| Recherche et favoris | Recherche sociale/Explorer, recherche de membres et hashtags, favoris privés | `backend/src/modules/social/` |
| Messagerie | Conversations, envoi et suppression de messages, blocage, contrôles d’identité | `backend/src/modules/messaging/messagingRoutes.js`, `backend/src/services/messagingService.js` |
| Communautés et groupes | Gestion de groupes, adhésions, invitations, permissions et fil de groupe | `backend/src/routes/studentRoutes.js`, `backend/src/services/studentService.js` |
| Notifications | Notifications applicatives, enregistrement des appareils et envoi push Firebase | `backend/src/routes/pushRoutes.js`, `backend/src/services/pushNotificationService.js` |
| Parrainage | Codes, attribution, qualification, remises, réservation et consommation côté serveur, vérification e-mail | `backend/src/services/referralService.js`, `backend/src/config/referral_system.sql` |
| Administration | Rôles, tableau de bord, analyses, modération, gestion, assistance, audit, demandes de remboursement et paramètres | `backend/src/modules/admin/`, `backend/supabase_schema.sql` |
| IA et graphe | Routes Ollama, recommandations et Constellation | `backend/src/modules/ai/`, `backend/src/services/recommendationService.js`, `backend/src/services/constellationService.js` |
| Médias | Upload et stockage R2 côté Node ; images, SVG, vidéo, miniatures, audio et PDF côté Rust | `backend/src/routes/uploadRoutes.js`, `media-service/src/main.rs` |
| Passerelle | Proxy API/médias, limitation de débit et diffusion SSE du compteur d’inscriptions | `gateway/cmd/gateway/main.go` |
| Infrastructure | Dockerfiles, Docker Compose et pipeline CI Node/Go/Rust | `infra/docker-compose.yml`, `.github/workflows/` |

## Ce qui manque ou reste partiel

1. **Tout le frontend** : structure d’application, navigation, composants, écrans, adaptation mobile/tablette, connexion aux API, états de chargement/erreur et tests des parcours. Aucun framework frontend n’est actuellement déclaré dans le dépôt.
2. **Paiement réel du badge** : pas de prestataire, de parcours complet d’achat ni de webhook de paiement raccordé. La confirmation administrative d’un remboursement marque une demande comme approuvée ; elle ne rembourse pas réellement. Sources : `docs/PARRAINAGE.md`, `confirm_brainet_admin_refund` dans le schéma SQL.
3. **Récupération du mot de passe** : le changement avec authentification existe, mais les parcours natifs « oublié / lien / réinitialisation » ne sont pas présents dans les routes inspectées.
4. **Authentification renforcée administrateur** : colonnes MFA présentes, mais aucun parcours d’activation ou de vérification MFA trouvé. L’acceptation des règles est également représentée par une colonne sans parcours correspondant dans les routes admin.
5. **Sessions administrateur** : lecture et révocation en base existent, mais la connexion n’enregistre pas de session et le middleware ne consulte pas la révocation. Un JWT déjà émis reste accepté jusqu’à expiration ; les JWT internes sont émis pour 30 jours. Le contrôle du statut/rôle courant du compte n’est pas réévalué par ce middleware.
6. **Statistiques avancées** : rétention et performance renvoient explicitement `available: false` / `metric_collection_required`. Les domaines publications, Reels/Moments et Combiné partagent un comptage sans filtre spécifique de format.
7. **Présence et événements admin** : tables et lectures existent, mais aucun producteur de données n’a été trouvé dans les sources JS/SQL du dépôt. De plus, la série de présence demande `created_at`, absent de `admin_member_presence`, qui utilise `seen_at`.
8. **Export CSV admin** : le CSV contient uniquement le domaine, la période et les bornes de dates ; les mesures de `result.data` ne sont pas exportées.
9. **Entrées des parcours de modération et d’assistance** : traitement administratif présent ; aucune route membre de création de signalement, de contestation ou de ticket d’assistance vers ces nouvelles tables n’a été trouvée. Les feedbacks constituent un mécanisme distinct.
10. **Services externes et migrations** : Supabase, Firebase, R2, livraison des e-mails, Ollama et service média nécessitent configuration et validation. Seul `.env.example` est présent dans le backend au moment de l’analyse. Le schéma dit « unique » suppose plusieurs tables préexistantes, dont `super_admins` ; il n’initialise pas à lui seul une base vierge. Les tests SQL créent eux-mêmes ces prérequis.

## Incohérences à corriger avant les parcours concernés

| Priorité | Constat | Conséquence |
| --- | --- | --- |
| Haute | `recommendationRoutes.js` lit `req.user.uid || req.user.id`, alors que le middleware fournit `userId` | Identité absente dans les appels de recommandations avec les tokens produits par le projet |
| Haute | `GET /:type` est déclaré avant `GET /pattern` dans le même routeur | `/api/recommendations/pattern` est intercepté comme type invalide |
| Haute | Révocation des sessions admin non raccordée à la validation des tokens | Déconnexion globale et retrait d’accès non effectifs sur les tokens déjà émis |
| Moyenne | Série de présence sur une colonne inexistante | Échec de la courbe de présence avec le schéma actuel |
| Moyenne | Mesures absentes du CSV et analyses de formats non filtrées | Écrans analytiques et exports incomplets ou trompeurs |

Ces constats proviennent d’une lecture du code ; ils ont été documentés sans modifier la logique métier dans cette intervention.

## Vérifications

- Inventaire des sources, des routes, des services, des scripts SQL et des tests existants.
- Dépôt propre au début de l’analyse.
- Tests Node existants : authentification, parrainage, permissions admin, schéma admin et démarrage API. Leur périmètre ne couvre pas tous les parcours sociaux et médias.
- Contrôle syntaxique Node terminé : **83 fichiers JavaScript vérifiés, aucune erreur de syntaxe**. Ce contrôle ne valide pas les dépendances ni le comportement métier.
- Tests fonctionnels non validés : les tentatives d’installation des dépendances Node et de vérification Go sont restées sans résultat exploitable et ont été interrompues. Les dépendances Node sont toujours absentes ; la suite Node et ESLint n’ont pas pu être exécutés. La cause du blocage local n’a pas été établie.
- Rust/Cargo et Docker ne sont pas disponibles dans le PATH inspecté ; le service média et la stack complète ne sont pas validés ici.
- Aucune connexion applicative à une base de production, aucune migration distante et aucun paiement exécuté.

## Connexion Figma

La commande demandée a été exécutée :

```powershell
codex mcp add figma --url https://mcp.figma.com/mcp
```

Le serveur global `figma` a été ajouté ; l’autorisation OAuth a abouti (`Successfully logged in.`). La relecture par `codex mcp get figma` confirme `enabled: true`, le transport `streamable_http` et l’URL attendue. Cela confirme la configuration et l’authentification, pas encore l’accès au futur fichier partagé.

Référence : [documentation officielle MCP de Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli).

## Suite à partir du fichier Figma

1. Lire les pages, composants, variantes et ressources du fichier partagé.
2. Rapprocher chaque écran des routes existantes et de cette liste de manques.
3. Définir la structure du frontend selon les plateformes réellement représentées dans le fichier.
4. Implémenter les composants et les parcours, puis les connecter progressivement à l’API.
5. Valider visuellement et tester les parcours complets avec les services configurés.

Références produit existantes : `docs/MAQUETTES_MOBILE.md` et `docs/BRAINET_ADMIN_TABLET_INVENTAIRE_FIGMA.md`.
