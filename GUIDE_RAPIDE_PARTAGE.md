# Guide Rapide - Partage de Posts

## ✅ Problèmes corrigés

### 1. Posts supprimés
- ❌ Avant: Les liens vers des posts supprimés affichaient "Post introuvable"
- ✅ Maintenant: Les posts supprimés sont correctement filtrés partout

### 2. Prévisualisations WhatsApp/Facebook
- ❌ Avant: Seul le logo Brainet s'affichait
- ✅ Maintenant: L'image du post s'affiche correctement

## 🚀 Déploiement

### Étape 1: Redémarrer le backend
```bash
cd backend
pm2 restart brainet-api
# ou si tu utilises npm
npm start
```

### Étape 2: Tester un post
```bash
# Récupère l'ID d'un post avec image
node test-og-preview.mjs <postId>
```

### Étape 3: Vérifier sur WhatsApp
1. Crée un nouveau post avec une image
2. Copie le lien du post
3. Envoie-le sur WhatsApp
4. ✅ L'image et le titre devraient s'afficher

## 🔍 Débogage

### Si l'image ne s'affiche pas:

#### 1. Vérifier les logs du serveur
```bash
pm2 logs brainet-api
```
Cherche les lignes:
```
[OG] Building Open Graph for post: xxx
[OG] Media type: images
[OG] Media URL: https://...
[OG] Final OG Image: https://...
```

#### 2. Tester avec le script
```bash
node test-og-preview.mjs <postId>
```
Vérifie que `og:image` contient une URL valide.

#### 3. Vider le cache WhatsApp
- Supprime la conversation
- Renvoie le lien
- Ou attends 24h pour le rafraîchissement automatique

#### 4. Tester avec Facebook Debugger
1. Va sur: https://developers.facebook.com/tools/debug/
2. Colle l'URL: `https://www.lebrainet.com/post/<postId>`
3. Clique "Scrape Again"
4. Vérifie les meta tags

## 📝 Format des URLs d'images

### Cloudflare R2 (préféré)
```
https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/images/xxx.jpg
```
✅ URL complète, fonctionne directement

### Stockage local (fallback)
```
/uploads/1234567890_image_compressed.jpg
```
✅ Converti automatiquement en: `https://www.lebrainet.com/uploads/...`

### Images multiples
```json
["https://r2.dev/img1.jpg", "https://r2.dev/img2.jpg"]
```
✅ La première image est utilisée pour Open Graph

## 🧪 Tests

### Test 1: Post avec image simple
```bash
# Crée un post avec 1 image
# Copie l'ID du post
node test-og-preview.mjs <postId>
# Vérifie que og:image contient l'URL de l'image
```

### Test 2: Post avec images multiples
```bash
# Crée un post avec plusieurs images
node test-og-preview.mjs <postId>
# Vérifie que og:image contient la première image
```

### Test 3: Post texte sans image
```bash
# Crée un post texte uniquement
node test-og-preview.mjs <postId>
# Vérifie que og:image contient l'avatar de l'auteur
```

### Test 4: Post supprimé
```bash
# Supprime un post
node test-og-preview.mjs <postId>
# Devrait afficher: "Post introuvable ou supprimé"
```

## 🔧 Variables d'environnement

Dans `backend/.env`, vérifie:
```env
PUBLIC_SITE_URL=https://www.lebrainet.com
PUBLIC_API_BASE=https://www.lebrainet.com
OG_DEFAULT_IMAGE=https://www.lebrainet.com/blo.png
```

## 📱 Plateformes supportées

- ✅ WhatsApp
- ✅ Facebook
- ✅ LinkedIn
- ✅ Twitter/X
- ✅ Telegram
- ✅ Discord

## ⚠️ Notes importantes

1. **Cache des plateformes**: Les prévisualisations sont mises en cache. Pour forcer le rafraîchissement:
   - WhatsApp: Supprimer et renvoyer
   - Facebook: Utiliser le Sharing Debugger
   - Attendre 24h pour le rafraîchissement automatique

2. **Robots vs Utilisateurs**: 
   - Les robots (WhatsApp, Facebook) voient le HTML statique
   - Les utilisateurs voient l'application React
   - Les deux doivent fonctionner correctement

3. **HTTPS obligatoire**: 
   - Les images doivent être en HTTPS
   - Les URLs HTTP sont automatiquement converties en HTTPS

4. **Taille des images**:
   - Recommandé: 1200x630 pixels
   - Format: JPG ou PNG
   - Poids max: 8 MB pour WhatsApp

## 🆘 Problèmes courants

### "Post introuvable"
- ✅ Vérifie que le post existe
- ✅ Vérifie qu'il n'est pas supprimé (`deleted_at = null`)
- ✅ Vérifie l'ID du post

### "Image ne s'affiche pas"
- ✅ Vérifie que `media_type = 'images'` ou `'image'`
- ✅ Vérifie que `media_url` contient une URL valide
- ✅ Vérifie que l'image est accessible publiquement
- ✅ Vide le cache de la plateforme

### "Logo Brainet au lieu de l'image"
- ✅ Vérifie les logs: `[OG] Final OG Image:`
- ✅ Vérifie que l'URL de l'image est complète
- ✅ Teste avec le script: `node test-og-preview.mjs`

## 📞 Support

Si les problèmes persistent:
1. Vérifie les logs: `pm2 logs brainet-api`
2. Teste avec le script: `node test-og-preview.mjs <postId>`
3. Vérifie les variables d'environnement
4. Redémarre le serveur: `pm2 restart brainet-api`
