# Correction de la fonctionnalité de localisation

## Problème
Lorsqu'un post était créé avec une localisation, celle-ci n'était pas affichée sur le post.

## Cause
Le backend ne récupérait pas et ne stockait pas le champ `location` lors de la création d'un post.

## Corrections apportées

### 1. Backend - Route (`backend/src/routes/socialRoutes.js`)
**Avant:**
```javascript
const { authorId, authorType, content, mediaType, mediaUrl, groupId } = req.body;
const post = await socialService.createPost(authorId, authorType, content, mediaType, mediaUrl, groupId);
```

**Après:**
```javascript
const { authorId, authorType, content, mediaType, mediaUrl, groupId, location } = req.body;
const post = await socialService.createPost(authorId, authorType, content, mediaType, mediaUrl, groupId, location);
```

### 2. Backend - Service (`backend/src/services/socialService.js`)
**Avant:**
```javascript
async createPost(authorId, authorType, content, mediaType = 'text', mediaUrl = null, groupId = null) {
    const insertData = {
        author_id: authorId,
        author_type: authorType,
        content,
        media_type: mediaType,
        media_url: mediaUrl
    };
    // ...
}
```

**Après:**
```javascript
async createPost(authorId, authorType, content, mediaType = 'text', mediaUrl = null, groupId = null, location = null) {
    const insertData = {
        author_id: authorId,
        author_type: authorType,
        content,
        media_type: mediaType,
        media_url: mediaUrl
    };
    
    // Ajouter la localisation si présente
    if (location) {
        insertData.location = location;
    }
    // ...
}
```

### 3. Frontend - Z-index du LocationPicker (`frontend/src/components/LocationPicker.css`)
**Avant:**
```css
.location-picker-overlay {
    z-index: 1000;
}
```

**Après:**
```css
.location-picker-overlay {
    z-index: 2147483647; /* Même z-index que le modal de création */
}
```

## Fonctionnement

### Création d'un post avec localisation
1. L'utilisateur clique sur le bouton de localisation (icône Globe)
2. Le modal LocationPicker s'ouvre
3. L'utilisateur peut:
   - Obtenir sa position actuelle via GPS
   - Rechercher un lieu par nom/adresse
   - Sélectionner une localisation récente
4. La localisation sélectionnée est affichée en prévisualisation
5. Lors de la publication, la localisation est envoyée au backend avec:
   - `latitude`: Coordonnée latitude
   - `longitude`: Coordonnée longitude
   - `address`: Adresse ou description du lieu

### Affichage de la localisation
- Le composant `MediaDisplay` détecte le type `'location'`
- Affiche les coordonnées GPS
- Fournit un lien "Voir sur la carte" qui ouvre Google Maps
- Style visuel cohérent avec le reste de l'interface

## Structure de données

### Objet location envoyé au backend:
```javascript
{
    latitude: 48.856614,
    longitude: 2.352222,
    address: "Paris, France"
}
```

### Stockage en base de données:
- Table: `social_posts`
- Colonne: `location` (type JSONB)
- Le champ stocke l'objet JSON complet

## Tests à effectuer

1. ✅ Créer un post avec localisation actuelle (GPS)
2. ✅ Créer un post avec localisation recherchée
3. ✅ Vérifier que la localisation s'affiche sur le post
4. ✅ Vérifier que le lien Google Maps fonctionne
5. ✅ Vérifier que la localisation est sauvegardée en base de données

## Notes
- La localisation est optionnelle
- Un post peut avoir une localisation ET du texte/médias
- Les localisations récentes sont stockées dans le localStorage (max 10)
- Le modal LocationPicker utilise l'API Nominatim d'OpenStreetMap pour la recherche
