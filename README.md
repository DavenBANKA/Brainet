# Brainet

Plateforme d'apprentissage collaboratif : cours, communautés, groupes privés, IA pédagogique.

## Architecture

- **Frontend** : React CRA — servi par `serve` sur le port `3000`
- **Frontend Admin** : React Vite (`frontend-creator/`) — servi par Nginx sur `/admin/`
- **Backend** : Node.js + Express — port `5000`
- **Base de données** : PostgreSQL (`brainet_db`, user `brainet_app`)
- **Nginx** : reverse proxy HTTPS sur `lebrainet.com` → ports `3000` / `5000`
- **PM2** : gestionnaire de processus (`backend`, `frontend`)
- **Stockage média** : Cloudflare R2
- **Auth** : Firebase + session JWT

## Branches

| Branche | Usage |
|---------|-------|
| `vps-deploy` | Branche de travail et de déploiement — **toujours** |
| `main` | Intouchable pour le devops quotidien, sert uniquement à récupérer les MAJ collègues |

> **Ne jamais merger vers `main`** depuis ce flux.

## Déploiement

### Phase 1 — Synchronisation locale

```bash
git fetch origin
git checkout vps-deploy
git merge origin/main          # intégrer les MAJ de main
# résoudre les conflits si besoin
cd frontend && npm run build   # valider le build
git push origin vps-deploy
```

### Phase 2 — Déploiement VPS

```bash
ssh root@212.227.79.78
cd /root/Brainet
git pull --ff-only origin vps-deploy

# Backend
cd backend && npm install --no-audit --no-fund

# Frontend
cd ../frontend && npm install && npm run build

# Redémarrer
pm2 restart backend frontend
pm2 list
```

### Phase 3 — Vérifications production

```bash
curl https://lebrainet.com/api/health          # backend OK
curl -I https://lebrainet.com                  # frontend 200
pm2 logs backend --lines 30                    # pas d'erreur critique
```

## Connexion PostgreSQL sur le VPS

Depuis `root`, la peer-auth est refusée. Utiliser TCP ou le compte postgres :

```bash
# Option A — TCP avec user applicatif
PGPASSWORD='...' psql -h 127.0.0.1 -U brainet_app -d brainet_db

# Option B — compte postgres système
sudo -u postgres psql -d brainet_db
```

> Le mot de passe se trouve dans `/root/Brainet/backend/.env` (variable `POSTGRES_PASSWORD`).

## Procédure de nettoyage QA après tests E2E

Après chaque campagne de tests E2E sur la production, supprimer les artefacts créés
**une fois qu'on s'est assuré que tout fonctionnait**.

### 1. Identifier les artefacts QA

Rechercher les éléments avec les patterns suivants :

```sql
-- Comptes de test
SELECT id, uid, email FROM students
WHERE email LIKE '%brainetqa.com'
   OR email LIKE '%qa%@gmail.com'
   OR email LIKE '%test%@gmail.com';

-- Groupes / communautés de test (nommage : UI_*_Test_YYYYMMDD)
SELECT id, name, type FROM organization_groups
WHERE name LIKE 'UI %Test%'
   OR name LIKE '%QA%'
   OR name LIKE '%test%';
```

### 2. Script de suppression

Adapter les IDs trouvés à l'étape 1, puis exécuter **dans cet ordre** (contraintes FK) :

```sql
-- a) Supprimer les memberships liés aux groupes QA
DELETE FROM student_groups WHERE group_id IN ('<group_id_1>', '<group_id_2>');

-- b) Supprimer les posts de groupe QA
DELETE FROM group_posts WHERE group_id IN ('<group_id_1>', '<group_id_2>');

-- c) Supprimer les groupes / communautés QA
DELETE FROM organization_groups WHERE id IN ('<group_id_1>', '<group_id_2>');

-- d) Supprimer les social_posts des comptes QA
DELETE FROM social_posts WHERE author_id IN ('<student_id_1>', '<student_id_2>');

-- e) Supprimer les memberships restants des comptes QA
DELETE FROM student_groups WHERE student_id IN ('<student_id_1>', '<student_id_2>');

-- f) Supprimer les follows des comptes QA
DELETE FROM social_follows
WHERE follower_id IN ('<student_id_1>', '<student_id_2>')
   OR following_id IN ('<student_id_1>', '<student_id_2>');

-- g) Supprimer les notifications des comptes QA
DELETE FROM student_notifications WHERE student_id IN ('<student_id_1>', '<student_id_2>');

-- h) Supprimer les comptes étudiants QA (par id ET par uid Firebase)
DELETE FROM students
WHERE id IN ('<student_id_1>', '<student_id_2>')
   OR uid IN ('<firebase_uid_1>', '<firebase_uid_2>');
```

> **Note** : supprimer aussi les comptes Firebase correspondants depuis la console Firebase si besoin.

### 3. Vérification post-cleanup

```sql
-- Doit retourner 0 pour chaque vérification
SELECT 'students_qa_restants' AS check, COUNT(*) FROM students
WHERE email LIKE '%brainetqa.com' OR email LIKE '%qa%@gmail.com';

SELECT 'groupes_qa_restants' AS check, COUNT(*) FROM organization_groups
WHERE name LIKE 'UI %Test%' OR name LIKE '%QA%';
```

### 4. Exécution depuis le VPS

```bash
ssh root@212.227.79.78
cat > /tmp/qa_cleanup.sql << 'SQL'
  -- Coller le script adapté ici
SQL
PGPASSWORD='...' psql -h 127.0.0.1 -U brainet_app -d brainet_db \
  -v ON_ERROR_STOP=1 -f /tmp/qa_cleanup.sql
rm /tmp/qa_cleanup.sql
```

## Procédure de validation E2E UI

Avant de marquer un déploiement comme stable, valider les flux suivants sur `lebrainet.com` :

| Flux | Résultat attendu |
|------|-----------------|
| Inscription + login étudiant | Dashboard accessible, profil créé en DB |
| Création communauté publique | "Communauté créée avec succès." + apparaît dans la liste |
| Rejoindre une communauté | Bouton "Rejoindre" → "Ouvrir" |
| Création groupe privé | "Groupe privé créé avec succès !" + apparaît dans la liste |
| Accès non invité à groupe privé | UI affiche "Groupe privé / Cet espace n'est pas listé…" (403) |
| Invitation par email | 201 → le lien donne accès au groupe |

## Variables d'environnement clés

| Variable | Valeur |
|----------|--------|
| `POSTGRES_HOST` | `127.0.0.1` |
| `POSTGRES_DB` | `brainet_db` |
| `POSTGRES_USER` | `brainet_app` |
| `POSTGRES_PORT` | `5432` |

Fichier complet : `/root/Brainet/backend/.env` sur le VPS.
