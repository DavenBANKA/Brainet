# Backend membre — couverture du web (Daven-frontend) et de la console (Daven-admin)

Branche `Daven-backend`. Ce document dit, écran par écran, quelle route API répond à chaque action.
Toutes les routes `/api/me`, `/api/groups`, `/api/reports` exigent un token membre (`Authorization: Bearer …`).

## Mise en service

L'API tourne sur le VPS Hostinger, sur **https://api.horyzonshq.tech**, avec PostgreSQL 16 + PostgREST (plus de Supabase). Le schéma complet (`infra/db/init` + `supabase_schema.sql` + `migration_member_features.sql`) est appliqué automatiquement à chaque déploiement. Exploitation, variables et sauvegardes : `infra/hostinger/README.md`.

## Connexion et e-mails

| Action | Route |
|---|---|
| Inscription / connexion e-mail + mot de passe Brainet | `POST /api/auth/register`, `POST /api/auth/login` |
| Connexion Google, **Apple**, Microsoft, Facebook, GitHub, e-mail Firebase | `POST /api/auth/firebase` `{ idToken, firstName?, lastName? }` (alias `/api/auth/google`). Crée le compte, ou le relie à un compte existant si le fournisseur a vérifié l'e-mail. Codes d'erreur : `EMAIL_NOT_VERIFIED`, `ACCOUNT_EXISTS`, `EMAIL_REQUIRED` |
| Moyens de connexion (lister, ajouter, retirer) | `GET /api/me/identities`, `POST /api/me/identities` `{ idToken }`, `DELETE /api/me/identities/:provider` |
| Vérifier son adresse e-mail | `POST /api/auth/email/verify/send` (connecté), `POST /api/auth/email/verify` `{ token }` |

**E-mails envoyés automatiquement** (HTML aux couleurs de Brainet + version texte) : bienvenue, vérification d'adresse, mot de passe oublié, mot de passe modifié, nouvelle connexion depuis un appareil inconnu, changement d'adresse (confirmation sur la nouvelle, alerte sur l'ancienne), nouveau moyen de connexion, suppression programmée ou annulée, badge activé, réponse de l'assistance. Pages du site attendues : `/verify-email?token=`, `/reset-password?token=`, `/settings/informations/confirmer?token=`.

## Paramètres

| Écran / action | Route |
|---|---|
| Accueil des paramètres (nom, pseudo, badge) | `GET /api/me`, `GET /api/member/badge/status` |
| Informations personnelles : date de naissance, pays | `GET /api/me/personal`, `PATCH /api/me/personal` `{ birthDate, country }` |
| Modifier l'adresse e-mail (lien de vérification) | `POST /api/me/email` `{ email, password }` → e-mail ; `POST /api/me/email/confirm` `{ token }` |
| Sécurité : modifier le mot de passe | `POST /api/auth/change-password` (8 caractères min., autres appareils déconnectés) |
| Sessions actives, déconnecter un appareil, tous les autres | `GET /api/me/sessions`, `DELETE /api/me/sessions/:id`, `POST /api/me/sessions/revoke-others` |
| Confidentialité : compte public / privé | `PATCH /api/me/settings` `{ isPrivate }` |
| « Qui peut… » (9 réglages) | `PATCH /api/me/settings` `{ privacy: { follow, message, comment, moment_reply, mention, tag, collab, group_add, see_connections } }` — valeurs `everyone`, `followers`, `following`, `mutuals`, `nobody` |
| Comptes bloqués (onglet Comptes, recherche, Débloquer) | `GET /api/me/blocks?q=`, `POST /api/me/blocks` `{ userId }`, `DELETE /api/me/blocks/:userId` |
| Comptes bloqués (onglet Conversations) | `GET /api/me/blocks/conversations` |
| Notifications (14 interrupteurs) | `PATCH /api/me/settings` `{ notifications: { likes, comments, followers, follow_requests, mentions, tags, collaborations, messages, private_groups, communities, reels_moments, referral, badge, brainet } }` |
| Apparence, Langue | `PATCH /api/me/settings` `{ theme: dark/light/system, language: fr/en }` |
| Lire tous les réglages | `GET /api/me/settings` (renvoie aussi la liste des options) |

**Les réglages sont appliqués côté serveur, pas seulement enregistrés :**

| Réglage | Où il est appliqué |
|---|---|
| Blocage | Fil, profil, publication seule, abonnement, messages, commentaires, ajout à un groupe, notifications |
| Compte privé | Publications visibles des seuls abonnés ; « Suivre » crée une demande |
| `follow` | Abonnement |
| `message` | Nouvelle conversation (les conversations existantes restent ouvertes) |
| `comment` | Commentaire sur ses publications |
| `moment_reply` | Message envoyé avec `replyToMomentId` |
| `mention` | Recherche de membres pour @mention (`GET /api/students/search`) |
| `collab` | Proposition de collaboration (`POST /api/social/collab`) |
| `group_add` | Ajout à un groupe (`POST /api/groups/:id/members` et route historique) |
| `see_connections` | Listes d'abonnés et d'abonnements |
| `tag` | Enregistré ; aucune fonction d'identification n'existe encore côté API |
| Notifications | Toutes les notifications sociales et les messages privés |

## Profil

| Action | Route |
|---|---|
| Modifier le profil (nom, pseudo, bio, pronoms, lien, localisation, photo) | `PATCH /api/me/profile` |
| Boutons Suivre / Abonné / Demande envoyée / Débloquer | `GET /api/me/relationships/:userId` |
| Suivre (ou demander si compte privé ; second clic = annuler la demande) | `POST /api/social/follow` (réponse : `followed`, `requested`, `status`) |
| Demandes reçues, envoyées, accepter, refuser, annuler | `GET /api/me/follow-requests`, `GET /api/me/follow-requests/sent`, `POST …/:id/accept`, `POST …/:id/decline`, `DELETE …/:id` |
| Retirer un abonné | `DELETE /api/me/followers/:userId` |
| Bloquer, Signaler le profil | `POST /api/me/blocks`, `POST /api/reports` `{ targetType: 'profile' }` |
| Sourdine des publications / des Moments, Notifications du profil | `PUT /api/me/accounts/:userId/prefs` `{ mutePosts, muteMoments, notifyPosts }` |
| Brouillons | `GET/POST /api/me/drafts`, `GET/PATCH/DELETE /api/me/drafts/:id` |

## Fil, publications, Reels, Moments

| Action | Route |
|---|---|
| Masquer une publication / annuler | `PUT /api/me/hidden-posts/:postId`, `DELETE …` |
| Signaler une publication, un commentaire, un Reel, un Moment | `POST /api/reports` `{ targetType, targetId, reason, description }` |
| Répondre à un Moment | `POST /api/messages/messages` avec `replyToMomentId` |
| Le reste (fil, J'aime, commentaires, republier, épingler, modifier, supprimer, Explorer, Reels) | routes historiques `/api/social/*` |

## Création et Combiné

| Action | Route |
|---|---|
| Enregistrer comme brouillon | `POST /api/me/drafts` `{ kind: post/reel/moment/memo/combined, payload }` |
| Publier un Combiné | `POST /api/social/combined` `{ content, parts: [{ type, mediaUrl, content }], coverUrl, groupId }` |
| Lire un Combiné | `GET /api/social/combined/:postId` |
| Ajouter / modifier / retirer une partie | `POST …/:postId/parts`, `PATCH …/parts/:partId`, `DELETE …/parts/:partId` |
| Réorganiser, couverture, texte | `PUT …/:postId/parts/order` `{ partIds }`, `PATCH …/:postId` `{ coverPartId \| coverUrl, content }` |
| Signaler une partie | `POST /api/reports` `{ targetType: 'combined', targetId, partId }` |
| Publication, Reel, Moment, Mémo, hashtags, collaborateurs, IA | routes historiques (`/api/social/posts`, `/api/social/collab`, `/api/ai/ollama/*`) |

## Messages

| Action | Route |
|---|---|
| Toutes les conversations sont lues | `POST /api/messages/read-all` |
| Lire une conversation | `POST /api/messages/conversations/:id/read` |
| Pastille non lus | `GET /api/messages/unread-count` |
| Rechercher dans Messages (ou dans une conversation) | `GET /api/messages/search?q=&conversationId=` |
| Médias d'une conversation | `GET /api/messages/conversations/:id/media?type=image` |
| Sourdine d'une conversation | `PUT /api/me/mutes/conversation/:id` `{ hours }`, `DELETE …` |

## Groupes privés et communautés

| Action | Route |
|---|---|
| Informations, mon rôle | `GET /api/groups/:id` |
| Réglages (nom, description, règles, catégorie, identifiant, adhésion, validation des publications, qui peut publier, ordre du fil) | `PATCH /api/groups/:id` |
| Rejoindre (libre ou sur demande), quitter | `POST /api/groups/:id/join`, `DELETE /api/groups/:id/membership` |
| Demandes d'adhésion | `GET /api/groups/:id/requests`, `POST …/requests/:memberId/approve`, `…/decline` |
| Membres, ajouter, rôle (Responsable), retirer | `GET /api/groups/:id/members?q=`, `POST …/members`, `PATCH …/members/:memberId`, `DELETE …/members/:memberId` |
| Transférer la propriété | `POST /api/groups/:id/transfer` `{ memberId }` |
| Archiver / désarchiver, supprimer | `POST …/archive`, `POST …/unarchive`, `DELETE /api/groups/:id` `{ confirmation: nom du groupe }` |
| Lien d'invitation | `GET/POST/DELETE /api/groups/:id/invite-link`, `GET /api/groups/invite/:token`, `POST /api/groups/invite/:token/join` |
| Publications à valider | `GET /api/groups/:id/pending-posts`, `POST …/pending-posts/:postId/approve`, `…/reject` |
| Rechercher dans le groupe | `GET /api/groups/:id/search?q=` |
| Signalements du groupe | `GET /api/groups/:id/reports` |
| Sourdine du groupe | `PUT /api/me/mutes/group/:id` |
| Réactions aux messages de groupe | `POST /api/social/posts/:id/like` (un message de groupe est une publication du groupe) |

## Badge, parrainage, aide, compte

| Action | Route |
|---|---|
| Offres, payer, statut, gérer | `GET /api/member/badge/offers`, `POST …/checkout`, `GET …/status`, `GET …/subscriptions` |
| Annuler / réactiver le renouvellement | `POST /api/member/badge/subscriptions/:id/cancel`, `…/reactivate` |
| Justificatif | `GET /api/member/badge/subscriptions/:id/receipt` |
| Parrainage (code, filleuls, remises, réserver) | routes historiques `/api/referrals/*` |
| Envoyer un feedback | `POST /api/feedbacks` |
| Assistance (demandes et réponses) | `GET/POST /api/member/support/tickets`, `GET …/:id` |
| Conséquences avant suppression | `GET /api/students/:uid/account/consequences` |
| Demander la suppression (délai de grâce), annuler | `POST /api/me/account/deletion` `{ confirmation: 'SUPPRIMER', password }`, `DELETE …`, `GET …` |
| Se déconnecter | `POST /api/auth/logout` |
| Mot de passe oublié / réinitialisation | `POST /api/auth/password/forgot`, `GET /api/auth/password/reset/:token`, `POST /api/auth/password/reset` |

## Console d'administration

Les 56 appels de la console `Daven-admin` existent tous dans cette branche (backend admin de `Daven-admin` intégré). Ajouts :

| Action | Route |
|---|---|
| Sécurité d'un membre (sessions, blocages, signalements, suppression programmée) | `GET /api/admin/management/users/:id/safety` |
| Déconnecter tous les appareils d'un membre (journalisé) | `POST /api/admin/management/users/:id/sessions/revoke` `{ reason }` |
| Suspension d'un membre | déconnecte désormais ses appareils |
| Signalements des membres | arrivent dans la file de modération existante (`moderation_reports`) |
| Paiements | la table `payments` est créée et remplie par le webhook du badge |

## Hors backend (assumé)

Copier un lien ou un code, partager, aperçus de thème, pages légales et « À propos » (contenu statique), recherche de lieu (fournisseur de cartes côté client).

## Anti-robot (Cloudflare Turnstile)

Les formulaires d'inscription, de connexion et de « mot de passe oublié » (membres, organisations, console admin) doivent afficher le widget Turnstile et envoyer son jeton à l'API.

- Clé publique du widget (à mettre dans le frontend) : `0x4AAAAAAGQDCffbio8bmEuB` — valable pour horyzonshq.tech et ses sous-domaines.
- Script : `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>`, puis `<div class="cf-turnstile" data-sitekey="0x4AAAAAAGQDCffbio8bmEuB"></div>` (ou `turnstile.render(...)` en React).
- Envoi du jeton : en-tête `CF-Turnstile-Response: <jeton>` **ou** champ `turnstileToken` du corps JSON, sur :
  `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/password/forgot`, `POST /api/organization/register`, `POST /api/organization/login`, `POST /api/admin/auth/login`, `POST /api/admin/auth/password/forgot`.
- Un jeton ne sert qu'une fois : après une erreur, appeler `turnstile.reset()` avant de réessayer.
- Réponse en cas d'échec (une fois le mode strict activé) : `403 { code: "TURNSTILE_FAILED" }` → afficher « Vérification anti-robot échouée, réessayez » et réinitialiser le widget.
- En développement local, utiliser la clé de test Cloudflare `1x00000000000000000000AA` (toujours valide).

Côté serveur : `TURNSTILE_SECRET_KEY` (secret) et `TURNSTILE_MODE` = `monitor` (journalise sans bloquer, le temps de brancher le frontend) puis `enforce`.
