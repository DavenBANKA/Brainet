# Gestion des accès — console contrôle

Écran livré pour le pôle Administration · Permissions. Il couvre la définition des droits de chaque rôle, le premier écran de gestion des comptes, et la traçabilité des actions sensibles.

## Où regarder

- Catalogue des rôles : `backend/src/modules/admin/roles.js`
- Application des permissions : `backend/src/modules/admin/routes.js` (`can`, création et modification des accès)
- Écran : `console-controle/src/access.tsx`, route `/acces`
- Journal : table `admin_audit_log`, en ajout uniquement

La console lit `GET /api/admin/access/roles`. Elle ne recopie pas les permissions, pour éviter un écart avec l’API. Les données de démonstration de `console-controle/src/lib/api.ts` ne servent que lorsque l’API est injoignable.

## Limites à vérifier

| Rôle | Écriture autorisée | Interdit |
| --- | --- | --- |
| `super_admin` | Tout, y compris les accès | Désactiver son propre accès ; retirer le dernier super administrateur actif |
| `moderator` | Modération | Paiements, export, comptes administratifs |
| `support_manager` | Assistance | Modération, paiements, comptes administratifs |
| `analyst` | Export des analyses | Toute autre écriture |
| `payments_manager` | Paiements | Modération, comptes administratifs |
| `read_only_admin` | Aucune | Toute écriture, y compris l’export |

Créer ou modifier un accès exige une réauthentification de moins de cinq minutes et un motif. Les actions `admin.create` et `admin.update_access` sont journalisées avec ce motif. Le hash du mot de passe n’est ni renvoyé ni écrit dans le journal.

## Revue

Kallern peut contrôler ces limites sur `GET /api/admin/access/roles` et les événements sur `GET /api/admin/audit?actionPrefix=admin.`. Les tests `RBAC admin` dans `backend/src/modules/admin/admin.test.js` verrouillent le refus d’un rôle hors périmètre et l’exigence de réauthentification.
