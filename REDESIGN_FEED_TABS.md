# Redesign des onglets du feed social

## Modifications apportées

### 1. Ajout d'un 3ème onglet "Tendances"
**Fichier**: `frontend/src/pages/Dashboard.js`

Les onglets sont maintenant divisés en 3 au lieu de 2:
- **Pour vous** - Feed personnalisé (global)
- **Communautés** - Posts des groupes
- **Tendances** - Posts populaires/tendances

### 2. Réduction de la taille des onglets
**Fichier**: `frontend/src/pages/Dashboard.css`

#### Changements de style:

**Avant:**
- Texte en MAJUSCULES
- Font-size: 0.88rem
- Font-weight: 700/800
- Padding: 14px 0
- Pas de gap entre les onglets

**Après:**
- Texte en Capitalize (première lettre majuscule)
- Font-size: 0.8rem (plus petit)
- Font-weight: 600/700 (plus léger)
- Padding: 12px 16px (plus compact)
- Gap et bordure pour séparer visuellement

### 3. Amélioration visuelle

#### Header du feed:
- Background: blanc pur au lieu de gris
- Box-shadow subtile pour la profondeur
- Suppression du backdrop-filter (plus simple)

#### Onglets:
- Bordure inférieure pour séparer du contenu
- Hover effect plus visible
- Indicateur actif plus court (60% de largeur, max 80px)
- Animation plus fluide (cubic-bezier)
- Text-transform: capitalize pour un look plus moderne

#### Indicateur actif:
- Largeur: 60% de l'onglet (max 80px)
- Plus centré et proportionnel
- Animation améliorée

## Résultat visuel

### Avant:
```
┌─────────────────────────────────────┐
│  POUR VOUS    │    COMMUNAUTÉS      │
│  ═══════════                        │
└─────────────────────────────────────┘
```

### Après:
```
┌─────────────────────────────────────┐
│ Pour vous │ Communautés │ Tendances │
│   ═════                             │
└─────────────────────────────────────┘
```

## Avantages

1. **Plus compact**: Les onglets prennent moins d'espace vertical
2. **Plus élégant**: Texte en capitalize au lieu de MAJUSCULES
3. **Plus d'options**: 3 onglets au lieu de 2
4. **Meilleure lisibilité**: Séparation visuelle claire
5. **Plus moderne**: Style épuré et minimaliste

## Comportement

- **Pour vous** (feedTab = 0): Affiche tous les posts (filterMode = 'global')
- **Communautés** (feedTab = 1): Affiche uniquement les posts des groupes (filterMode = 'groups')
- **Tendances** (feedTab = 2): Affiche les posts populaires (filterMode = 'trending')

## Notes techniques

Le 3ème onglet "Tendances" utilise le filterMode 'trending'. Si ce mode n'est pas encore implémenté côté backend, il affichera les mêmes posts que "Pour vous" jusqu'à ce que la logique de tri par popularité soit ajoutée.

## Responsive

Les styles sont automatiquement responsives grâce à `flex: 1` qui divise l'espace équitablement entre les 3 onglets.

## Prochaines étapes (optionnel)

Si vous souhaitez implémenter la logique "Tendances":
1. Ajouter un tri par nombre de likes + commentaires + vues
2. Filtrer les posts des dernières 24h/7 jours
3. Afficher les posts avec le plus d'engagement
