# API Brainet sur le VPS Hostinger — api.horyzonshq.tech

Projet Docker **brainet-api** (Docker Manager Hostinger, VPS `srv2159704`).

## Architecture

```
Internet ─► Caddy (projet brainet-admin : HTTPS pour control, yann et api)
         ─► gateway (Go, limite de débit par IP) ─► api (Node)
                                                  ├► restproxy ─► rest (PostgREST) ─► db (PostgreSQL 16)
                                                  └► media (Rust : WebP, vidéo, audio, PDF, Office)
```

- Aucun port publié par ce projet : Caddy rejoint la passerelle par le réseau Docker `brainet-edge`.
- Pare-feu Hostinger `brainet-web` : seuls 22 (SSH), 80, 443 (TCP + UDP) sont ouverts.
- Le code est cloné depuis GitHub (branche `BRANCH`, `Daven-backend` par défaut) par le service `src` ;
  les autres services tournent sur des images officielles avec leurs scripts dans `run/`.

## Variables (onglet Environnement)

| Variable | Rôle |
|---|---|
| `GH_TOKEN` | **Obligatoire.** Jeton GitHub en lecture du dépôt |
| `BRANCH` | Branche déployée (défaut `Daven-backend`) |
| `ADMIN_BOOTSTRAP_PASSWORD` | Mot de passe (12 caractères min.) du premier admin `admin@horyzonshq.tech` ; crée ou met à jour le compte à chaque déploiement |
| `RESEND_API_KEY`, `MAIL_FROM` | E-mails (mot de passe oublié, vérification d'e-mail, MFA admin) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Connexion Google |
| `CLOUDFLARE_R2_*` | Stockage des fichiers sur R2 (sinon : disque du VPS, volume `uploads`, servis sous `/uploads`) |
| `PAYMENT_CHECKOUT_URL`, `PAYMENT_WEBHOOK_SECRET` | Badge payant |

Les **secrets internes** (mot de passe PostgreSQL, PostgREST, clé service_role, secret JWT) sont générés
sur le serveur au premier démarrage, dans le volume `brainet-secrets`. Ils ne sont ni dans Git ni dans
le Docker Manager. Ne supprimez pas ce volume : les jetons des membres et l'accès à la base en dépendent.

## Opérations

- **Déployer une nouvelle version** : pousser sur la branche, puis « Mettre à jour » le projet. `src`
  re-clone, `migrate` réapplique le schéma (idempotent), l'API réinstalle ses dépendances, le
  media-service se recompile si besoin (cache en volume).
- **Sauvegardes** : chaque nuit à 02:30 UTC, `pg_dump` de la base + archive des fichiers dans le volume
  `backups`, 14 jours conservés. Pensez aussi aux instantanés du VPS Hostinger (sauvegarde hors du serveur).
- **Restaurer** (depuis le terminal du VPS) :
  `docker compose -p brainet-api exec db pg_restore -U brainet -d brainet --clean /chemin/brainet_AAAA-MM-JJ_HHMM.dump`
- **Redémarrage automatique** : `autoheal` relance tout service marqué « unhealthy » (db, api).
- **Vérifier** : `node infra/smoke-test.mjs https://api.horyzonshq.tech [email-admin mot-de-passe]`
  (à lancer depuis une origine autorisée par CORS, ou en local).
