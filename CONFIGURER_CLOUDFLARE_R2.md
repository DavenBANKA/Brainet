# ⚙️ Configuration Cloudflare R2

## ❌ Problème Actuel

```
Error: No value provided for input HTTP label: Bucket
```

Les credentials Cloudflare R2 ne sont pas configurés dans `.env`

## 🔧 Solution

### Étape 1: Créer un Compte Cloudflare R2

1. Aller sur: https://dash.cloudflare.com/
2. Se connecter ou créer un compte
3. Aller dans "R2" dans le menu de gauche
4. Cliquer "Purchase R2"

### Étape 2: Créer un Bucket

1. Dans R2, cliquer "Create bucket"
2. Nom du bucket: `brainet-media` (ou autre nom)
3. Région: Automatic
4. Cliquer "Create bucket"

### Étape 3: Obtenir les Credentials

1. Dans R2, aller dans "Manage R2 API Tokens"
2. Cliquer "Create API Token"
3. Permissions: "Object Read & Write"
4. Cliquer "Create API Token"
5. **COPIER** les informations affichées:
   - Access Key ID
   - Secret Access Key
   - Endpoint URL

### Étape 4: Configurer le Domaine Public (Optionnel)

**Option A: Domaine Personnalisé**
1. Dans le bucket, aller dans "Settings"
2. "Public Access" → "Allow Access"
3. "Custom Domains" → Ajouter ton domaine
4. Exemple: `media.brainet.com`

**Option B: URL R2 Directe**
1. Utiliser l'URL R2 par défaut
2. Format: `https://[account-id].r2.cloudflarestorage.com`

### Étape 5: Ajouter dans .env

Ouvrir `backend/.env` et ajouter:

```env
# Cloudflare R2 Configuration
CLOUDFLARE_R2_ENDPOINT=https://[account-id].r2.cloudflarestorage.com
CLOUDFLARE_R2_ACCESS_KEY_ID=your_access_key_here
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_secret_key_here
CLOUDFLARE_R2_BUCKET_NAME=brainet-media
CLOUDFLARE_R2_PUBLIC_URL=https://[account-id].r2.cloudflarestorage.com/brainet-media
```

**Remplacer:**
- `[account-id]` par ton Account ID Cloudflare
- `your_access_key_here` par l'Access Key ID
- `your_secret_key_here` par le Secret Access Key
- `brainet-media` par le nom de ton bucket

### Étape 6: Redémarrer le Backend

```bash
cd backend
# Arrêter le backend (Ctrl+C)
npm start
```

### Étape 7: Relancer la Migration

```bash
cd backend
node src/scripts/migrate_supabase_to_r2.js
```

## 📝 Exemple Complet .env

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_supabase_anon_key

# Cloudflare R2
CLOUDFLARE_R2_ENDPOINT=https://abc123.r2.cloudflarestorage.com
CLOUDFLARE_R2_ACCESS_KEY_ID=1234567890abcdef
CLOUDFLARE_R2_SECRET_ACCESS_KEY=abcdefghijklmnopqrstuvwxyz1234567890
CLOUDFLARE_R2_BUCKET_NAME=brainet-media
CLOUDFLARE_R2_PUBLIC_URL=https://abc123.r2.cloudflarestorage.com/brainet-media

# Mistral API
MISTRAL_API_KEY_1=your_mistral_key_1
MISTRAL_API_KEY_2=your_mistral_key_2
```

## 🎯 Vérification

Après configuration, teste:

```bash
cd backend
node -e "console.log(process.env.CLOUDFLARE_R2_BUCKET_NAME)"
```

Devrait afficher: `brainet-media` (ou ton nom de bucket)

## 💰 Coûts Cloudflare R2

### Gratuit
- 10 GB de stockage/mois
- 1 million d'opérations Classe B (read)
- Bande passante sortie gratuite

### Payant (au-delà)
- Stockage: $0.015/GB/mois
- Classe A (write): $4.50/million
- Classe B (read): $0.36/million

**Pour un petit projet:** Probablement gratuit!

## 🐛 Dépannage

### Erreur: "Access Denied"
- Vérifier les credentials
- Vérifier les permissions du token API

### Erreur: "Bucket not found"
- Vérifier le nom du bucket
- Vérifier que le bucket existe

### Erreur: "Invalid endpoint"
- Vérifier l'endpoint URL
- Format: `https://[account-id].r2.cloudflarestorage.com`

## ✅ Checklist

- [ ] Compte Cloudflare créé
- [ ] Bucket R2 créé
- [ ] API Token créé
- [ ] Credentials copiés
- [ ] .env mis à jour
- [ ] Backend redémarré
- [ ] Migration relancée

---

**Une fois configuré, la migration fonctionnera! 🚀**
