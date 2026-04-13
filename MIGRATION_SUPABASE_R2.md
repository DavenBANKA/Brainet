# 🔄 Migration Supabase → Cloudflare R2

## 📋 Ce que fait le script

Le script migre automatiquement:
- ✅ Images des posts
- ✅ Vidéos des posts
- ✅ Avatars (étudiants + organisations)
- ✅ Covers/Bannières (étudiants + organisations)
- ✅ Images/Vidéos/Audio des messages

## 🚀 Utilisation

### Étape 1: Vérifier la Configuration

Assure-toi que ton fichier `.env` contient:

```env
# Cloudflare R2
CLOUDFLARE_R2_ENDPOINT=https://[account-id].r2.cloudflarestorage.com
CLOUDFLARE_R2_ACCESS_KEY_ID=your_access_key
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_secret_key
CLOUDFLARE_R2_BUCKET_NAME=brainet-media
CLOUDFLARE_R2_PUBLIC_URL=https://media.brainet.com

# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
```

### Étape 2: Lancer la Migration

```bash
cd backend
node src/scripts/migrate_supabase_to_r2.js
```

### Étape 3: Suivre la Progression

Le script affiche:
```
🚀 Début de la migration Supabase → Cloudflare R2

📝 Migration des posts...
📊 150 posts à migrer

📥 Téléchargement: https://supabase.co/storage/...
✅ Téléchargé: 2.5 MB
📤 Upload vers R2: images/1234567890_photo.jpg
✅ Uploadé: https://media.brainet.com/images/...
✅ Base de données mise à jour

📊 Progression: 10/150
...
```

## 📊 Statistiques Finales

À la fin, tu verras:

```
==================================================
📊 STATISTIQUES DE MIGRATION
==================================================
✅ Total fichiers: 500
✅ Migrés avec succès: 450
⏭️  Ignorés (déjà sur R2): 40
❌ Erreurs: 10
⏱️  Durée: 15.5 minutes
==================================================
```

## ⚙️ Configuration Avancée

### Modifier le Batch Size

Dans le script, ligne 12:
```javascript
const BATCH_SIZE = 10; // Nombre de fichiers en parallèle
```

- Plus petit (5) = Plus lent mais plus stable
- Plus grand (20) = Plus rapide mais plus de RAM

### Ignorer Certaines Tables

Commenter les lignes dans `main()`:
```javascript
async function main() {
    await migratePosts();        // Posts
    // await migrateAvatars();   // Désactiver avatars
    await migrateCovers();        // Covers
    await migrateMessages();      // Messages
}
```

## 🐛 Dépannage

### Erreur: "Cannot find module"
```bash
cd backend
npm install axios
```

### Erreur: "Access Denied" R2
Vérifier les credentials Cloudflare dans `.env`

### Erreur: "Network timeout"
Réduire le BATCH_SIZE à 5

### Erreur: "Supabase error"
Vérifier SUPABASE_URL et SUPABASE_KEY

### Fichiers non migrés
Le script ignore automatiquement:
- URLs déjà sur R2
- URLs locales (/uploads/)
- URLs invalides

## ⚠️ Précautions

### Avant Migration

1. ✅ **Backup de la base de données**
   ```bash
   # Exporter depuis Supabase Dashboard
   ```

2. ✅ **Tester sur quelques fichiers**
   - Modifier BATCH_SIZE à 2
   - Commenter certaines migrations
   - Vérifier que ça fonctionne

3. ✅ **Vérifier l'espace R2**
   - Calculer la taille totale
   - S'assurer d'avoir assez d'espace

### Pendant Migration

1. ⏸️ **Ne pas arrêter le script**
   - Laisser tourner jusqu'à la fin
   - Peut prendre 10-30 minutes selon volume

2. 📊 **Surveiller les logs**
   - Vérifier les erreurs
   - Noter les fichiers problématiques

### Après Migration

1. ✅ **Vérifier les URLs**
   - Ouvrir quelques posts
   - Vérifier que les images s'affichent
   - Tester les vidéos

2. ✅ **Vérifier la base de données**
   ```sql
   -- Compter les URLs R2
   SELECT COUNT(*) FROM posts 
   WHERE media_url LIKE '%r2.cloudflarestorage.com%'
   OR media_url LIKE '%media.brainet.com%';
   ```

3. 🗑️ **Nettoyer Supabase Storage (optionnel)**
   - Attendre quelques jours
   - Vérifier que tout fonctionne
   - Supprimer les anciens fichiers

## 📈 Estimation Temps/Coûts

### Temps de Migration

```
100 fichiers  → ~2 minutes
500 fichiers  → ~10 minutes
1000 fichiers → ~20 minutes
5000 fichiers → ~1.5 heures
```

### Coûts Cloudflare R2

**Upload (une fois):**
```
1000 fichiers → $0.005 (négligeable)
```

**Stockage (mensuel):**
```
10 GB  → Gratuit
50 GB  → $0.60/mois
100 GB → $1.35/mois
```

**Bande passante:**
```
Gratuite via Cloudflare CDN
```

## 🎯 Résultat Attendu

### Avant Migration
```
Posts:        https://supabase.co/storage/v1/object/public/...
Avatars:      https://supabase.co/storage/v1/object/public/...
Messages:     https://supabase.co/storage/v1/object/public/...
```

### Après Migration
```
Posts:        https://media.brainet.com/images/...
Avatars:      https://media.brainet.com/images/...
Messages:     https://media.brainet.com/videos/...
```

## ✅ Checklist

- [ ] Configuration R2 dans .env
- [ ] Configuration Supabase dans .env
- [ ] Backup base de données
- [ ] Test sur quelques fichiers
- [ ] Lancement migration complète
- [ ] Vérification URLs
- [ ] Vérification affichage
- [ ] Nettoyage Supabase (optionnel)

## 🎉 Avantages Post-Migration

- ✅ CDN global Cloudflare
- ✅ Latence réduite
- ✅ Coûts réduits
- ✅ Bande passante illimitée
- ✅ Meilleure performance
- ✅ Scalabilité illimitée

---

**Prêt à migrer! 🚀**
