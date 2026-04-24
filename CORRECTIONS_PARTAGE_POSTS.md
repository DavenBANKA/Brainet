# Corrections - Partage de Posts

## Problèmes identifiés et corrigés

### 1. Posts supprimés affichés comme "introuvables"

**Problème:** Quand un post était supprimé (soft delete avec `deleted_at`), les liens partagés continuaient à pointer vers lui mais retournaient "Post introuvable".

**Solution:** Ajout du filtre `.is('deleted_at', null)` dans:
- `backend/src/routes/socialRoutes.js` - Route `/api/social/posts/:id`
- `backend/src/utils/postOpenGraphHtml.js` - Fonction `fetchPostForOg`
- `backend/src/services/socialService.js` - Fonctions `toggleLike`, `repost`, `addComment`

### 2. Prévisualisations Open Graph (WhatsApp/Facebook)

**Problème:** Les liens partagés affichaient uniquement le logo Brainet au lieu de l'image du post.

**Solutions appliquées:**

#### a) Amélioration de la fonction `pickOgImage`
```javascript
// Avant: Ne gérait que les tableaux JSON
// Après: Gère aussi les URLs simples d'images
function pickOgImage(mediaUrl, mediaType, apiPublicBase) {
    if (!mediaUrl) return null;
    const mt = (mediaType || '').toLowerCase();
    
    if (mt === 'images' || mt === 'image') {
        const s = String(mediaUrl).trim();
        // Tableau JSON → première image
        if (s.startsWith('[')) {
            try {
                const arr = JSON.parse(s);
                if (Array.isArray(arr) && arr.length > 0 && arr[0]) {
                    return resolveMediaUrl(String(arr[0]), apiPublicBase);
                }
            } catch { /* ignore */ }
        }
        // URL simple → résoudre directement
        return resolveMediaUrl(s, apiPublicBase);
    }
    
    return resolveMediaUrl(mediaUrl, apiPublicBase);
}
```

#### b) Amélioration de la logique de sélection d'image
```javascript
// Priorité:
// 1. Image du post (si type = images/image)
// 2. Avatar de l'auteur
// 3. Logo Brainet par défaut

if (mediaType === 'images' || mediaType === 'image') {
    const img = pickOgImage(post.media_url, mediaType, apiPublicBase);
    if (img) {
        ogImage = img;
    } else {
        ogImage = authorPic || DEFAULT_OG_IMAGE;
    }
}
```

#### c) Ajout de logs pour le débogage
```javascript
console.log('[OG] Building Open Graph for post:', post.id);
console.log('[OG] Media type:', post.media_type);
console.log('[OG] Media URL:', post.media_url);
console.log('[OG] Final OG Image:', ogImage);
```

### 3. Gestion des URLs Cloudflare R2

**Problème:** Les images stockées sur Cloudflare R2 ont des URLs complètes (https://pub-xxx.r2.dev/...) qui n'étaient pas correctement gérées.

**Solution:** La fonction `resolveMediaUrl` détecte maintenant les URLs complètes:
```javascript
function resolveMediaUrl(path, apiPublicBase) {
    if (!path || typeof path !== 'string') return null;
    const p = path.trim();
    if (!p) return null;
    
    // URL complète → retourner telle quelle
    if (p.startsWith('http://') || p.startsWith('https://')) {
        return p.replace(/^http:\/\//i, 'https://');
    }
    
    // URL relative → construire l'URL complète
    const base = (apiPublicBase || '').replace(/\/$/, '');
    const joined = `${base}${p.startsWith('/') ? '' : '/'}${p}`;
    return joined.replace(/^http:\/\//i, 'https://');
}
```

## Comment tester

### 1. Tester un post spécifique
```bash
cd backend
node test-og-preview.mjs <postId>
```

### 2. Tester sur WhatsApp
1. Créer un post avec une image
2. Copier le lien du post
3. Partager sur WhatsApp
4. Vérifier que l'image et le titre s'affichent

### 3. Tester sur Facebook
1. Utiliser le [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
2. Coller l'URL du post: `https://www.lebrainet.com/post/<postId>`
3. Cliquer sur "Scrape Again" pour forcer le rafraîchissement
4. Vérifier les meta tags Open Graph

## Variables d'environnement importantes

Dans `backend/.env`:
```env
PUBLIC_SITE_URL=https://www.lebrainet.com
PUBLIC_API_BASE=https://www.lebrainet.com
OG_DEFAULT_IMAGE=https://www.lebrainet.com/blo.png
```

## Structure des URLs d'images

### Images sur Cloudflare R2
```
https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/images/xxx.jpg
```

### Images en local
```
/uploads/1234567890_image_compressed.jpg
→ Résolu en: https://www.lebrainet.com/uploads/1234567890_image_compressed.jpg
```

### Images multiples (JSON)
```json
["https://r2.dev/image1.jpg", "https://r2.dev/image2.jpg"]
→ Première image utilisée pour Open Graph
```

## Déploiement

Après avoir appliqué ces corrections:

1. **Redémarrer le serveur backend**
   ```bash
   cd backend
   pm2 restart brainet-api
   # ou
   npm start
   ```

2. **Vider le cache des plateformes sociales**
   - WhatsApp: Supprimer et renvoyer le lien
   - Facebook: Utiliser le Sharing Debugger
   - LinkedIn: Utiliser le Post Inspector

3. **Tester avec un nouveau post**
   - Créer un post avec une image
   - Partager le lien
   - Vérifier la prévisualisation

## Notes importantes

- Les robots WhatsApp/Facebook ne voient que le HTML statique (pas le JavaScript React)
- Les meta tags Open Graph doivent être dans le `<head>` du HTML initial
- Le cache des plateformes peut prendre jusqu'à 24h pour se rafraîchir
- Utiliser les outils de débogage des plateformes pour forcer le rafraîchissement

## Fichiers modifiés

1. `backend/src/routes/socialRoutes.js` - Filtre posts supprimés
2. `backend/src/utils/postOpenGraphHtml.js` - Amélioration Open Graph
3. `backend/src/services/socialService.js` - Vérifications posts supprimés
4. `backend/test-og-preview.mjs` - Script de test (nouveau)
5. `CORRECTIONS_PARTAGE_POSTS.md` - Documentation (nouveau)
