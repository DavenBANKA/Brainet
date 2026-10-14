# Parrainage Brainet

## Règle retenue

Un filleul validé donne au parrain une remise de **10 % sur un achat du badge payant**, utilisable une fois et non cumulable. Le filleul ne reçoit pas de remise. Les anciens niveaux et points ne sont pas réintroduits.

Un compte membre possède un code aléatoire personnel et stable. Le lien partagé prend la forme `/invite?ref=CODE`. La future interface garde ce code pendant l'inscription, puis appelle l'API d'attribution avec le compte authentifié. Le code doit être saisi dans les 7 jours suivant la création du compte. Un filleul ne peut pas changer de parrain. Les répétitions d'une même attribution n'ajoutent aucun filleul ni avantage.

La validation nécessite un e-mail vérifié, un profil complété et un compte actif. L'onboarding relance automatiquement la qualification ; `/qualify` permet de la réessayer. Pour Firebase, le signal d'e-mail vérifié provient du token signé et doit correspondre à l'e-mail du profil. Pour les comptes e-mail/mot de passe, le parcours de vérification ci-dessous est prévu.

Les remises sont disponibles 30 jours. Une réservation pour le paiement dure 15 minutes. Ces durées sont définies dans la migration ; le taux est configurable via `REFERRAL_BADGE_DISCOUNT_PERCENT`. `REFERRAL_REWARD_BOTH=false` conserve l'avantage uniquement pour le parrain.

## Installation

1. Appliquer `backend/src/config/referral_system.sql` dans Supabase après le schéma social existant. Cette migration a été testée sur PostgreSQL embarqué et n'a pas été exécutée sur une base distante.
2. Configurer la clé Supabase `service_role`, le domaine de la future interface et les variables de `backend/.env.example`.
3. Pour les comptes natifs, configurer la passerelle d'e-mail HTTPS `EMAIL_DELIVERY_URL` et `EMAIL_DELIVERY_TOKEN`.

La passerelle reçoit `POST` avec l'en-tête `Authorization: Bearer ...` et un JSON `{ "to": "destinataire", "verificationUrl": "lien", "template": "brainet-email-verification" }`. Elle doit envoyer le message et renvoyer une réponse HTTP 2xx. Aucun fournisseur d'e-mail n'est choisi ou activé automatiquement. Si elle n'est pas configurée, la demande d'e-mail renvoie 503 sans fabriquer une confirmation.

## API

Préfixe : `/api/referrals`. Toutes les routes nécessitent un token et un compte membre sauf la confirmation d'e-mail.

| Méthode et route | Contenu |
| --- | --- |
| `GET /me` | Code, lien, nombre de filleuls en attente et validés, nombre d'avantages disponibles |
| `POST /attribute` | `{ "code": "ABCDEF123456" }` : attribution au parrain |
| `POST /qualify` | Réévaluation des conditions du compte connecté |
| `GET /referrals?offset=0&limit=20` | Liste paginée des relations du parrain ; pas d'e-mails de filleuls exposés |
| `GET /rewards` | Liste des remises, états et dates d'expiration |
| `POST /rewards/:rewardId/reserve` | Réservation d'une remise pour un paiement |
| `POST /email-verification/request` | Demande d'envoi du lien de vérification |
| `POST /email-verification/confirm` | `{ "token": "..." }` : confirmation publique du lien reçu |

Le lien d'e-mail place le secret dans le fragment `/verify-email#token=...`. La future interface lit ce fragment et envoie le token dans le corps de la confirmation. Seule son empreinte SHA-256 est enregistrée ; le lien expire après une heure, s'utilise une seule fois et une nouvelle demande est limitée à une par minute.

## Branchement du paiement du badge

Le parrainage génère et suit l'avantage. **Le prestataire de paiement et l'abonnement au badge restent à intégrer** : aucun paiement réel ni abonnement n'est activé par ce module.

Le futur serveur de paiement doit :

1. Réserver un seul avantage appartenant à l'acheteur.
2. Lire le prix officiel du badge côté serveur et calculer la remise avec `calculateBadgeDiscount(prixEnUnitésMineures, pourcentage)` ; ne jamais accepter le montant calculé par l'interface.
3. Associer la référence de réservation et l'identifiant de l'avantage à la commande de paiement. Un seul avantage peut être utilisé sur une commande.
4. Après confirmation authentifiée par le prestataire, appeler `referralService.consumeReward(memberId, rewardId, reservationId, paymentId)` depuis le serveur.
5. Gérer une confirmation hors délai, un paiement échoué et un remboursement dans le traitement du prestataire. Une réservation expirée ne peut pas être consommée.

Aucune route publique ne permet de déclarer soi-même un paiement réussi. La référence de paiement est unique et les callbacks répétés sont idempotents.

## Protections et limites

- Identité issue du token : aucun identifiant de parrain ou de filleul arbitraire accepté dans les corps de requêtes.
- Auto-parrainage, même e-mail entre parrain et filleul, cycles, attribution multiple et comptes bloqués refusés.
- Attribution et émission des remises atomiques ; contraintes uniques contre les doublons.
- Tables privées et RPC réservées au rôle serveur ; pas d'accès direct anon/authenticated.
- Nettoyage des relations, remises et liens de vérification lorsqu'un membre est supprimé.
- L'anti-abus couvre ces règles techniques. Il ne détecte pas tous les comptes multiples d'une même personne : une politique de revue sera nécessaire si des abus commerciaux apparaissent.

## Tests

`npm test` depuis le backend couvre les règles du service et exécute la vraie migration et les transactions sur PostgreSQL embarqué (PGlite). Aucune connexion à Supabase n'est nécessaire pour ces tests.
