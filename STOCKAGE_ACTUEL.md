# 📦 Stockage Actuel - Brainet

## 📊 Répartition du Stockage

### ☁️ Cloudflare R2
- ✅ **Vidéos** (.mp4, .avi, .mov, .mkv, .webm)
  - Compression: 720p, 1000kbps
  - Dossier: `videos/`
  - Exemple: `videos/1234567890_xxxxx_video.mp4`

- ✅ **Audio/Vocaux** (.mp3, .wav, .ogg, .m4a, .aac, .webm audio)
  - Compression: MP3, 64kbps, mono
  - Dossier: `audio/`
  - Exemple: `audio/1234567890_xxxxx_audio.mp3`

- ✅ **Documents** (.pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx, .txt)
  - Compression: PDF optimisé
  - Dossier: `documents/`
  - Exemple: `documents/1234567890_xxxxx_document.pdf`

### 💾 Stockage Local
- ❌ **Images** (.jpg, .jpeg, .png, .gif, .webp)
  - Compression: JPEG, 75%, 800x600px
  - Dossier: `public/uploads/`
  - Exemple: `public/uploads/avatar-1234567890_compressed.jpg`

## 🤔 Pourquoi les Images sont Locales?

Dans le code actuel, les images restent en local car:
```javascript
// Pour les images, stockage local comme avant
const finalDir = 'public/uploads';
fs.renameSync(tempCompressedPath, finalPath);
return {
    url: `/uploads/${compressedFile}`,
    storage: 'local'
};
```

## 💡 Options

### Option 1: Garder les Images en Local
**Avantages:**
- ✅ Accès plus rapide (pas de latence R2)
- ✅ Pas de coût R2 pour les images
- ✅ Bon pour les avatars et petites images

**Inconvénients:**
- ❌ Consomme l'espace disque du serveur
- ❌ Pas de CDN global
- ❌ Backup manuel nécessaire

### Option 2: Mettre les Images sur R2
**Avantages:**
- ✅ Stockage centralisé
- ✅ CDN global (plus rapide pour utilisateurs éloignés)
- ✅ Backup automatique
- ✅ Scalabilité illimitée

**Inconvénients:**
- ❌ Coût R2 supplémentaire
- ❌ Légère latence pour le premier accès

## 🎯 Recommandation

### Images Fréquentes → Local
- Avatars
- Icônes
- Petites images UI

### Images Volumineuses → R2
- Photos de posts
- Images haute résolution
- Galeries

## 🔧 Modification Possible

Si tu veux mettre TOUTES les images sur R2, je peux modifier le code pour:
```javascript
// Pour les images, uploader vers Cloudflare R2
if (!isDocument) {
    const fileKey = cloudflareR2.generateFileKey(file.originalname, 'images');
    const contentType = 'image/jpeg';
    const uploadResult = await cloudflareR2.uploadFile(tempCompressedPath, fileKey, contentType);
    return {
        url: uploadResult.url,
        storage: 'cloudflare-r2'
    };
}
```

## 📋 Résumé

**Actuellement:**
- Vidéos → R2 ✅
- Audio → R2 ✅
- Documents → R2 ✅
- Images → Local ❌

**Veux-tu que je modifie pour mettre les images sur R2 aussi?**
