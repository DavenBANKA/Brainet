# 🔍 Problème des Avatars 404 - Diagnostic

## ❌ Problème Identifié

Les avatars ne s'affichent pas car les fichiers n'existent PAS physiquement sur le serveur (erreur 404).

### Erreurs Console
```
avatar-1772622001375-956434092.jpg:1 Failed to load resource: the server responded with a status of 404 (Not Found)
avatar-1772587701664-925181589.png:1 Failed to load resource: the server responded with a status of 404 (Not Found)
file-1773347340771-365090211.png:1 Failed to load resource: the server responded with a status of 404 (Not Found)
```

## 🔎 Cause Racine

1. **Base de données** : Contient des références à des fichiers qui n'existent plus
2. **Dossier uploads** : Ne contient que des fichiers anciens (avant janvier 2025)
3. **Fichiers manquants** : Les avatars uploadés récemment ne sont pas dans `backend/public/uploads/`

## 📊 Analyse

### Fichiers Existants
```bash
backend/public/uploads/
├── avatar-1769388181476-523353523.png  ✅ (Ancien)
├── avatar-1769799478814-600407580.png  ✅ (Ancien)
├── avatar-1772554098443-726793134.jpeg ✅ (Janvier 2025)
└── ... (autres fichiers anciens)
```

### Fichiers Manquants (référencés en BDD)
```
❌ avatar-1772622001375-956434092.jpg
❌ avatar-1772587701664-925181589.png
❌ file-1773347340771-365090211.png
❌ file-1773346819774-171689897.jpg
```

## 🎯 Solutions Possibles

### Solution 1 : Nettoyer la Base de Données (RECOMMANDÉ)
Supprimer les références aux fichiers inexistants :

```sql
-- Mettre à NULL les avatar_url qui pointent vers des fichiers inexistants
UPDATE students 
SET avatar_url = NULL 
WHERE avatar_url IS NOT NULL 
AND avatar_url NOT LIKE 'http%';

UPDATE organizations 
SET avatar_url = NULL 
WHERE avatar_url IS NOT NULL 
AND avatar_url NOT LIKE 'http%';
```

### Solution 2 : Utiliser Supabase Storage
Migrer vers Supabase Storage pour un stockage cloud :

```javascript
// Dans uploadRoutes.js
import { supabase } from '../config/supabase.js';

router.post('/avatar', upload.single('avatar'), async (req, res) => {
    const file = req.file;
    
    // Upload vers Supabase Storage
    const { data, error } = await supabase.storage
        .from('avatars')
        .upload(`${userId}/${file.filename}`, file.buffer);
    
    if (error) throw error;
    
    // Obtenir l'URL publique
    const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(data.path);
    
    // Sauvegarder l'URL complète en BDD
    await supabase
        .from('students')
        .update({ avatar_url: publicUrl })
        .eq('id', userId);
});
```

### Solution 3 : Avatar par Défaut
Utiliser un avatar par défaut pour les utilisateurs sans avatar :

```javascript
// Dans imageUtils.js
export const getAvatarUrl = (avatarUrl) => {
  if (!avatarUrl) return '/uploads/avatar-default.png';
  
  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl;
  }
  
  return `${API_BASE_URL}${avatarUrl.startsWith('/') ? '' : '/'}${avatarUrl}`;
};
```

## 🚀 Action Immédiate

### Étape 1 : Nettoyer la BDD
```bash
cd backend
node -e "
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function cleanAvatars() {
  // Récupérer tous les avatars
  const { data: students } = await supabase
    .from('students')
    .select('id, avatar_url')
    .not('avatar_url', 'is', null);
  
  console.log('Étudiants avec avatars:', students.length);
  
  // TODO: Vérifier si les fichiers existent et nettoyer
}

cleanAvatars();
"
```

### Étape 2 : Ajouter un Avatar par Défaut
```bash
# Copier un avatar par défaut
cp frontend/public/logo.png backend/public/uploads/avatar-default.png
```

### Étape 3 : Modifier imageUtils.js
Ajouter le fallback vers l'avatar par défaut (déjà fait dans la Solution 3)

## 📝 Recommandations

1. **Court terme** : Nettoyer la BDD + Avatar par défaut
2. **Moyen terme** : Migrer vers Supabase Storage
3. **Long terme** : Implémenter un CDN (Cloudflare, AWS CloudFront)

## ✅ Checklist

- [ ] Nettoyer les références en BDD
- [ ] Ajouter un avatar par défaut
- [ ] Modifier imageUtils.js pour le fallback
- [ ] Tester l'affichage des avatars
- [ ] Documenter le processus d'upload
- [ ] Planifier la migration vers Supabase Storage

---

**Date** : 12 mars 2026  
**Statut** : En cours de résolution
