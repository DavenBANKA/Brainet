# Backend Brainet Admin Tablet

La nouvelle administration remplace l’ancienne surface sans créer une seconde base d’administration.

## Architecture

- Point d’entrée unique : `/api/admin`.
- Identités administratives existantes : table `super_admins`.
- Données sociales existantes : `students`, `social_posts`, `social_comments`, `organization_groups`, conversations et paiements.
- Parrainage existant : `referrals` et `referral_rewards`, avec une remise fixe de 10 %, non cumulable.
- Schéma unique du dépôt : `backend/supabase_schema.sql`.
- Ancien routeur et anciens services Admin supprimés.

Toutes les routes, sauf `POST /api/admin/auth/login`, exigent un JWT administratif. Les actions critiques exigent en plus un jeton obtenu par `POST /api/admin/auth/reauthenticate` durant les cinq dernières minutes.

## Rôles

- `super_admin`
- `moderator`
- `support_manager`
- `analyst`
- `payments_manager`
- `read_only_admin`

Les permissions sont appliquées dans `src/modules/admin/routes.js`. Un rôle en lecture seule ne peut modifier aucune donnée.

## Routes principales

### Accès

- `POST /api/admin/auth/login`
- `POST /api/admin/auth/reauthenticate`
- `GET /api/admin/me`
- `GET /api/admin/search`

### Accueil et flux

- `GET /api/admin/dashboard`
- `GET /api/admin/dashboard/:metric`
- `GET /api/admin/live/contents`
- `GET /api/admin/live/events`

Les indicateurs disponibles sont `members`, `presence`, `account_creations`, `publications` et `health`.

### Analyses

- `GET /api/admin/analytics/:domain`
- `GET /api/admin/analytics/:domain/compare`
- `GET /api/admin/analytics/:domain/export?format=json|csv`

Périodes acceptées : `24h`, `7d`, `30d`, `3m`, `1y`.

La messagerie ne renvoie que des agrégats. Aucun contenu privé n’est exposé.

### Modération

- `GET /api/admin/moderation/summary`
- `GET /api/admin/moderation/reports`
- `GET /api/admin/moderation/reports/:id`
- `POST /api/admin/moderation/reports/:id/assign`
- `POST /api/admin/moderation/reports/:id/notes`
- `POST /api/admin/moderation/reports/:id/decisions`
- `GET /api/admin/moderation/appeals`
- `POST /api/admin/moderation/appeals/:id/resolve`

Une décision sensible demande un motif, une confirmation explicite et une durée lorsqu’elle est temporaire. Son application et son audit sont atomiques dans PostgreSQL.

### Gestion

Les routes `/api/admin/management/*` couvrent les utilisateurs, contenus publics, groupes privés, communautés, abonnements au badge, paiements, remboursements, parrainage, assistance et comptes administrateurs.

L’annulation exceptionnelle d’une remise de parrainage exige une réauthentification et une justification. Une remise utilisée ne peut pas être annulée.

### Audit et santé

- `GET /api/admin/audit`
- `GET /api/admin/health`
- `GET /api/admin/health/incidents`
- `GET /api/admin/health/incidents/:id`

Le journal `admin_audit_log` est en ajout uniquement : PostgreSQL refuse ses modifications et suppressions.

### Paramètres

- `PATCH /api/admin/settings/profile`
- `PATCH /api/admin/settings/preferences`
- `GET /api/admin/settings/sessions`
- `DELETE /api/admin/settings/sessions`

Le thème clair n’est pas proposé par l’API Admin.

## Initialisation

Le script `create_super_admin.js` utilise désormais :

- `ADMIN_BOOTSTRAP_NAME`
- `ADMIN_BOOTSTRAP_EMAIL`
- `ADMIN_BOOTSTRAP_PASSWORD`

Le mot de passe doit contenir au moins 12 caractères et n’est jamais affiché dans les journaux.
