# 🔄 Migration Images vers R2

## 📊 Situation

### Avant
- Images existantes: `public/uploads/` (local)
- Nouvelles images: Cloudflare R2 ✅

### Problème
Les anciennes images sont toujours en local et ne bénéficient pas du CDN R2.

## 💡 Options

### Option 1: Migration Progressive (Recommandé)
**Principe:** Les nouvelles images vont sur R2, les anciennes restent en local
- ✅ Pas de downtime
- ✅ Pas de risque
- ✅ Migration naturelle au fil du temps
- ❌ Stockage mixte temporaire

### Option 2: Migration Complète
**Principe:** Migrer toutes les images existantes vers R2
- ✅ Stockage 100% R2 immédiatement
- ✅ Bénéfice CDN pour tout
- ❌ Nécessite script de migration
- ❌ Mise à jour des URLs en base

### Option 3: Laisser en Local
**Principe:** Garder les anciennes images en local
- ✅ Aucun travail
- ✅ Pas de risque
- ❌ Stockage mixte permanent
- ❌ Pas de CDN pour anciennes images

## 🎯 Recommandation

**Option 1: Migration Progressive**

Les nouvelles images iront automatiquement sur R2. Les anciennes restent accessibles en local. Pas de travail supplémentaire nécessaire.

## 🔧 Script de Migration (Option 2)

Si tu veux migrer les images existantes, voici un script:

```javascript
// backend/src/scripts/migrate_images_to_r2.js
import fs from 'fs';
import path from 'path';
import { cloudflareR2 } from '../services/cloudflareR2Service.js';
import { supabase } from '../config/supabase.js';

async function migrateImagesToR2() {
    const uploadsDir = 'public/uploads';
    const files = fs.readdirSync(uploadsDir);
    
    console.log(`📦 ${files.length} fichiers trouvés`);
    
    let migrated = 0;
    let errors = 0;
    
    for (const file of files) {
        try {
            const filePath = path.join(uploadsDir, file);
            const stats = fs.statSync(filePath);
            
            // Ignorer les dossiers
            if (stats.isDirectory()) continue;
            
            // Ignorer les non-images
            const ext = path.extname(file).toLowerCase();
            if (!['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) continue;
            
            console.log(`📤 Upload: ${file}`);
            
            // Upload vers R2
            const fileKey = cloudflareR2.generateFileKey(file, 'images');
            const contentType = `image/${ext.substring(1)}`;
            
            const result = await cloudflareR2.uploadFile(filePath, fileKey, contentType);
            
            console.log(`✅ Uploadé: ${result.url}`);
            
            // Mettre à jour les URLs en base de données
            const oldUrl = `/uploads/${file}`;
            const newUrl = result.url;
            
            // Posts
            await supabase
                .from('posts')
                .update({ media_url: newUrl })
                .eq('media_url', oldUrl);
            
            // Avatars students
            await supabase
                .from('students')
                .update({ avatar_url: newUrl })
                .eq('avatar_url', oldUrl);
            
            // Avatars organizations
            await supabase
                .from('organizations')
                .update({ avatar_url: newUrl })
                .eq('avatar_url', oldUrl);
            
            // Covers students
            await supabase
                .from('students')
                .update({ cover_url: newUrl })
                .eq('cover_url', oldUrl);
            
            // Covers organizations
            await supabase
                .from('organizations')
                .update({ cover_url: newUrl })
                .eq('cover_url', oldUrl);
            
            // Messages
            await supabase
                .from('messages')
                .update({ content: newUrl })
                .eq('content', oldUrl)
                .eq('media_type', 'image');
            
            console.log(`✅ Base de données mise à jour`);
            
            // Supprimer le fichier local (optionnel)
            // fs.unlinkSync(filePath);
            
            migrated++;
        } catch (error) {
            console.error(`❌ Erreur: ${file}`, error.message);
            errors++;
        }
    }
    
    console.log(`\n📊 Résumé:`);
    console.log(`✅ Migrés: ${migrated}`);
    console.log(`❌ Erreurs: ${errors}`);
}

migrateImagesToR2();
```

### Utilisation du Script

```bash
cd backend
node src/scripts/migrate_images_to_r2.js
```

## ⚠️ Précautions

### Avant Migration
1. ✅ Backup de la base de données
2. ✅ Backup du dossier `public/uploads/`
3. ✅ Vérifier les credentials R2
4. ✅ Tester sur quelques images d'abord

### Pendant Migration
1. ⏸️ Mettre le site en maintenance (optionnel)
2. 📊 Surveiller les logs
3. ✅ Vérifier les uploads R2

### Après Migration
1. ✅ Tester l'affichage des images
2. ✅ Vérifier les URLs en base
3. ✅ Garder le backup local quelques jours
4. 🗑️ Supprimer les fichiers locaux après confirmation

## 🎯 Décision

**Pour l'instant:**
- ✅ Nouvelles images → R2 automatiquement
- ⏸️ Anciennes images → Local (fonctionnent toujours)

**Plus tard (optionnel):**
- 🔄 Migrer les anciennes images avec le script
- 🗑️ Nettoyer le stockage local

## 📝 Résumé

**Actuellement:**
- Nouvelles images: R2 ✅
- Anciennes images: Local ✅ (toujours accessibles)

**Pas d'action requise immédiatement!**

Les nouvelles images bénéficient déjà du CDN R2. Les anciennes continuent de fonctionner normalement.

---

**Migration progressive en cours! 🚀**
