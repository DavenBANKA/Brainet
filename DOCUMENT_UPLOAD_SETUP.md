# Configuration Upload de Documents avec Cloudflare R2

## Vue d'ensemble
Cette fonctionnalité permet aux utilisateurs d'uploader des documents (PDF, Word, Excel, PowerPoint, etc.) via le même bouton que les images et vidéos. Les documents sont automatiquement compressés et stockés sur Cloudflare R2 pour une meilleure performance et évolutivité.

## Types de fichiers supportés
- **Images**: JPG, PNG, GIF, WebP, BMP, TIFF
- **Vidéos**: MP4, AVI, MOV, MKV, WebM  
- **Documents**: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, RTF

## Configuration Cloudflare R2

### 1. Créer un bucket R2
1. Connectez-vous à votre dashboard Cloudflare
2. Allez dans R2 Object Storage
3. Créez un nouveau bucket (ex: `brainet-documents`)
4. Configurez les permissions publiques si nécessaire

### 2. Obtenir les clés API
1. Dans R2, allez dans "Manage R2 API tokens"
2. Créez un nouveau token avec les permissions:
   - Object:Read
   - Object:Write
   - Bucket:Read
3. Notez l'Access Key ID et Secret Access Key

### 3. Configuration du domaine personnalisé (optionnel)
1. Dans les paramètres du bucket, configurez un domaine personnalisé
2. Cela permet d'avoir des URLs plus propres (ex: `files.brainet.com`)

## Variables d'environnement

Ajoutez ces variables dans votre fichier `.env`:

```env
# Cloudflare R2 Configuration
CLOUDFLARE_R2_ENDPOINT=https://your-account-id.r2.cloudflarestorage.com
CLOUDFLARE_R2_ACCESS_KEY_ID=your_r2_access_key_id
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
CLOUDFLARE_R2_BUCKET_NAME=brainet-documents
CLOUDFLARE_R2_PUBLIC_URL=https://your-custom-domain.com
```

## Installation des dépendances

```bash
cd backend
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

## Compression des documents

### PDF
- Utilise Ghostscript pour la compression
- Installation sur Ubuntu/Debian: `sudo apt-get install ghostscript`
- Installation sur macOS: `brew install ghostscript`
- Installation sur Windows: Télécharger depuis le site officiel

### Autres documents
- Les documents Office ne sont pas compressés côté serveur
- La compression se fait naturellement lors de l'upload vers R2

## Fonctionnalités

### Upload unifié
- Un seul bouton pour tous les types de médias
- Validation automatique du type de fichier
- Limite de 50MB par fichier

### Compression intelligente
- **Images**: Compression avec Sharp (côté client et serveur)
- **Vidéos**: Compression avec FFmpeg (côté serveur)
- **PDF**: Compression avec Ghostscript (côté serveur)
- **Autres documents**: Stockage direct

### Stockage hybride
- **Images/Vidéos**: Stockage local (comme avant)
- **Documents**: Stockage Cloudflare R2
- Fallback automatique vers stockage local si R2 indisponible

### Interface utilisateur
- Prévisualisation pour images et vidéos
- Icône et nom pour les documents
- Bouton "Ouvrir" pour accéder aux documents
- Indicateur de type de fichier dans les posts

## Sécurité

### Validation des fichiers
- Vérification du type MIME
- Vérification de l'extension
- Limite de taille stricte
- Noms de fichiers sécurisés

### Accès aux documents
- URLs publiques pour un accès facile
- Possibilité d'URLs signées pour un accès restreint
- Noms de fichiers uniques pour éviter les conflits

## Dépannage

### Ghostscript non disponible
Si Ghostscript n'est pas installé, les PDF seront stockés sans compression avec un avertissement dans les logs.

### R2 indisponible
Si Cloudflare R2 n'est pas accessible, les documents seront automatiquement stockés localement avec un avertissement.

### Erreurs de permissions
Vérifiez que les clés API R2 ont les bonnes permissions et que le bucket existe.

## Utilisation

1. Cliquez sur le bouton "Média" dans le composer de post
2. Sélectionnez n'importe quel type de fichier supporté
3. Le système détecte automatiquement le type et applique le traitement approprié
4. Les documents apparaissent avec une icône et un bouton "Ouvrir"
5. Les utilisateurs peuvent cliquer pour télécharger/ouvrir le document

## Monitoring

Les logs incluent:
- Taille des fichiers avant/après compression
- Ratio de compression
- Méthode de stockage utilisée (R2 ou local)
- Avertissements en cas de fallback

Cette implémentation offre une expérience utilisateur unifiée tout en optimisant les performances et les coûts de stockage.