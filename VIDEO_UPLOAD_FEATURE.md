# Fonctionnalité d'Upload de Vidéos

## Résumé
Ajout d'un bouton séparé pour uploader des vidéos dans les posts du réseau social.

## Modifications apportées

### Backend (`backend/src/routes/uploadRoutes.js`)

#### Modification de la fonction `processAndCompress`
- Détection des fichiers vidéo par extension (.mp4, .avi, .mov, .mkv, .webm, .flv, .wmv)
- Upload direct des vidéos SANS compression (pour éviter les problèmes avec FFmpeg)
- Les vidéos sont stockées localement dans `public/uploads/`
- Nom de fichier avec timestamp pour éviter les conflits
- Retourne les mêmes informations que pour les autres médias

### Frontend (`frontend/src/components/SocialFeed.js`)

#### 1. Nouveaux imports
- Ajout de l'icône `Video` depuis lucide-react

#### 2. Nouveaux états
```javascript
const [selectedVideo, setSelectedVideo] = useState(null); // Pour les vidéos
const [videoPreview, setVideoPreview] = useState(null); // Prévisualisation vidéo
```

#### 3. Nouvelle fonction `handleVideoSelect`
- Validation du type de fichier (vidéos uniquement)
- Limite de taille: 100MB maximum
- Création d'une prévisualisation
- Réinitialisation automatique des autres médias (images, documents)

#### 4. Modification de `handleFileSelect`
- Réinitialise la vidéo quand des images sont sélectionnées

#### 5. Modification de `handleCreatePost`
- Support de l'upload de vidéos
- Détection du type de média: `'video'` quand une vidéo est sélectionnée
- Réinitialisation de `selectedVideo` et `videoPreview` après publication

#### 6. Interface utilisateur
- Nouveau bouton avec icône vidéo dans la barre d'outils du modal
- Badge de compteur (affiche "1" quand une vidéo est sélectionnée)
- Prévisualisation vidéo avec lecteur intégré
- Affichage du nom du fichier vidéo
- Bouton de suppression pour retirer la vidéo

### Styles CSS (`frontend/src/components/SocialFeed.css`)

#### Nouveaux styles ajoutés:
- `.video-preview-modal` - Conteneur de prévisualisation vidéo
- `.video-info` - Informations sur la vidéo (icône + nom)
- `.file-count-badge` - Badge de compteur pour les fichiers
- Styles pour le lecteur vidéo intégré

## Fonctionnalités

### Upload de vidéos
- Formats acceptés: MP4, MOV, AVI, WebM, etc. (tous les formats vidéo)
- Taille maximum: 100MB
- Un seul fichier vidéo par post

### Exclusivité des médias
- Quand une vidéo est sélectionnée, les images et documents sont réinitialisés
- Quand des images sont sélectionnées, la vidéo est réinitialisée
- Permet de garder une interface claire et éviter les conflits

### Prévisualisation
- Lecteur vidéo intégré avec contrôles natifs
- Affichage du nom du fichier
- Bouton de suppression pour retirer la vidéo

### Validation
- Vérification du type de fichier (vidéos uniquement)
- Vérification de la taille (max 100MB)
- Messages d'erreur clairs en cas de problème

## Utilisation

1. Cliquer sur le bouton avec l'icône vidéo dans le modal de création de post
2. Sélectionner un fichier vidéo depuis votre ordinateur
3. La vidéo apparaît en prévisualisation avec un lecteur
4. Ajouter du texte si souhaité
5. Cliquer sur "PUBLIER"

## Notes techniques

- Les vidéos sont uploadées via l'endpoint `/upload/media` existant
- Le type de média est défini comme `'video'` dans la base de données
- L'URL de la vidéo est stockée dans le champ `media_url`
- Le composant `MediaDisplay` existant gère déjà l'affichage des vidéos dans le feed
- **IMPORTANT**: Les vidéos ne sont PAS compressées côté serveur pour éviter les problèmes de dépendances (FFmpeg)
- Les vidéos sont stockées directement dans `public/uploads/` avec un timestamp unique

## Pourquoi pas de compression vidéo?

La compression vidéo nécessite FFmpeg qui:
- Doit être installé sur le serveur
- Peut causer des erreurs si mal configuré
- Prend beaucoup de temps pour les grosses vidéos
- Consomme beaucoup de ressources CPU

Pour simplifier, les vidéos sont uploadées directement sans compression. La limite de 100MB côté client suffit pour la plupart des cas d'usage.

## Améliorations futures possibles

- Compression vidéo côté client
- Support de plusieurs vidéos par post
- Miniatures personnalisées
- Indicateur de progression d'upload
- Prévisualisation avant upload avec édition basique
