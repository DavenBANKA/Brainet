# ☁️ Stockage Cloudflare R2 - 100% Cloud

## ✅ Modification Appliquée

Tous les médias sont maintenant stockés sur Cloudflare R2!

## 📦 Nouveau Stockage

### ☁️ Cloudflare R2 (TOUT)
- ✅ **Images** (.jpg, .jpeg, .png, .gif, .webp)
  - Compression: JPEG, 75%, 800x600px
  - Dossier: `images/`
  - Exemple: `images/1234567890_xxxxx_photo.jpg`

- ✅ **Vidéos** (.mp4, .avi, .mov, .mkv, .webm)
  - Compression: 720p, 1000kbps
  - Dossier: `videos/`
  - Exemple: `videos/1234567890_xxxxx_video.mp4`

- ✅ **Audio/Vocaux** (.mp3, .wav, .ogg, .m4a, .aac)
  - Compression: MP3, 64kbps, mono
  - Dossier: `audio/`
  - Exemple: `audio/1234567890_xxxxx_audio.mp3`

- ✅ **Documents** (.pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx)
  - Compression: PDF optimisé
  - Dossier: `documents/`
  - Exemple: `documents/1234567890_xxxxx_document.pdf`

### 💾 Stockage Local (Fallback uniquement)
- ⚠️ Utilisé seulement si R2 échoue
- Dossier: `public/uploads/`

## 🎯 Avantages

### Performance
- ✅ CDN global Cloudflare
- ✅ Latence réduite partout dans le monde
- ✅ Bande passante illimitée

### Scalabilité
- ✅ Stockage illimité
- ✅ Pas de limite de fichiers
- ✅ Croissance sans contrainte

### Fiabilité
- ✅ Backup automatique
- ✅ Redondance géographique
- ✅ Disponibilité 99.9%

### Maintenance
- ✅ Pas de gestion disque serveur
- ✅ Pas de backup manuel
- ✅ Monitoring Cloudflare

## 📊 Structure R2

```
your-bucket/
├── images/
│   ├── 1234567890_abc123_photo1.jpg
│   ├── 1234567890_def456_photo2.jpg
│   └── 1234567890_ghi789_avatar.jpg
├── videos/
│   ├── 1234567890_jkl012_video1.mp4
│   └── 1234567890_mno345_video2.mp4
├── audio/
│   ├── 1234567890_pqr678_vocal1.mp3
│   └── 1234567890_stu901_vocal2.mp3
└── documents/
    ├── 1234567890_vwx234_doc1.pdf
    └── 1234567890_yza567_doc2.pdf
```

## 🔧 Configuration Requise

### Variables d'Environnement (.env)
```env
# Cloudflare R2
CLOUDFLARE_R2_ENDPOINT=https://[account-id].r2.cloudflarestorage.com
CLOUDFLARE_R2_ACCESS_KEY_ID=your_access_key
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_secret_key
CLOUDFLARE_R2_BUCKET_NAME=brainet-media
CLOUDFLARE_R2_PUBLIC_URL=https://media.brainet.com
```

### Bucket R2
1. Créer un bucket sur Cloudflare
2. Configurer l'accès public
3. Optionnel: Configurer un domaine personnalisé

## 🚀 Redémarrage Requis

Le backend doit être redémarré pour appliquer les changements:

```bash
# Terminal du backend
Ctrl + C

# Puis
cd backend
npm start
```

## ✅ Test

Après redémarrage, tester chaque type:

### 1. Image
```
1. Créer un post avec une image
2. Vérifier dans les logs: "Upload vers R2: images/..."
3. Vérifier l'URL: https://your-domain.com/images/...
```

### 2. Vidéo
```
1. Envoyer une vidéo dans la messagerie
2. Vérifier dans les logs: "Upload vers R2: videos/..."
3. Vérifier l'URL: https://your-domain.com/videos/...
```

### 3. Audio
```
1. Enregistrer un vocal
2. Vérifier dans les logs: "Upload vers R2: audio/..."
3. Vérifier l'URL: https://your-domain.com/audio/...
```

### 4. Document
```
1. Envoyer un PDF
2. Vérifier dans les logs: "Upload vers R2: documents/..."
3. Vérifier l'URL: https://your-domain.com/documents/...
```

## 📊 Logs Attendus

```
Traitement média: photo.jpg
Image originale: 4000x3000, 2500KB
Compression: 2500KB → 350KB (86% réduit)
✅ Fichier uploadé vers R2: https://media.brainet.com/images/1234567890_abc123_photo.jpg
```

## 🐛 Fallback Local

Si R2 échoue (credentials invalides, réseau, etc.):
```
❌ Erreur upload R2 image: Error: ...
⚠️  Fallback: Stockage local activé
✅ Image stockée: /uploads/photo_compressed.jpg
```

Le système continue de fonctionner en mode dégradé.

## 💰 Coûts Cloudflare R2

### Stockage
- 10 GB/mois: Gratuit
- Au-delà: $0.015/GB/mois

### Opérations
- Classe A (write): $4.50/million
- Classe B (read): $0.36/million

### Bande Passante
- Sortie: Gratuite (via Cloudflare)
- Entrée: Gratuite

### Exemple pour 1000 utilisateurs actifs
```
Stockage: 50 GB → $0.60/mois
Uploads: 100k/mois → $0.45/mois
Reads: 1M/mois → $0.36/mois
Total: ~$1.50/mois
```

## 🎯 Résultat

**Stockage 100% Cloud:**
- ✅ Images → R2
- ✅ Vidéos → R2
- ✅ Audio → R2
- ✅ Documents → R2

**Avantages:**
- Performance globale optimale
- Scalabilité illimitée
- Maintenance simplifiée
- Coûts prévisibles

---

**Tout est sur Cloudflare R2! 🚀**
