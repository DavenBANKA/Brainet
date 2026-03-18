# 🔗 Fonctionnalité : Lien Direct vers un Post

## 📋 Description

Permet de copier un lien direct vers un post spécifique. Lorsqu'un utilisateur clique sur ce lien, il est automatiquement redirigé vers le post avec un scroll automatique et un effet de highlight.

## ✨ Fonctionnalités

### 1. Copie du Lien
- Bouton "Copier le lien" dans le menu du post (3 points)
- Génère un lien au format : `https://brainet.com/dashboard/social?post=POST_ID`
- Copie automatique dans le presse-papier
- Notification de confirmation

### 2. Navigation Automatique
- Détection du paramètre `?post=` dans l'URL
- Scroll automatique vers le post ciblé (smooth scroll)
- Centrage du post dans la fenêtre

### 3. Effet Visuel
- Animation de highlight pendant 3 secondes
- Bordure bleue pulsante
- Ombre portée accentuée
- Attire l'attention sur le post ciblé

## 🔧 Implémentation Technique

### Frontend - SocialFeed.js

#### 1. Détection du Paramètre URL
```javascript
const postIdInQuery = searchParams.get('post');
```

#### 2. Scroll Automatique
```javascript
useEffect(() => {
    if (postIdInQuery && feed.length > 0) {
        const timer = setTimeout(() => {
            const postElement = document.getElementById(`post-${postIdInQuery}`);
            if (postElement) {
                postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                postElement.classList.add('post-highlighted');
                setTimeout(() => {
                    postElement.classList.remove('post-highlighted');
                }, 3000);
            }
        }, 500);
        return () => clearTimeout(timer);
    }
}, [postIdInQuery, feed]);
```

#### 3. ID Unique sur Chaque Post
```javascript
<div id={`post-${post.id}`} className={`fb-post-card fadeIn ${post.is_pinned ? 'pinned-post-fb' : ''}`}>
```

#### 4. Fonction de Copie
```javascript
const copyToClipboard = (postId) => {
    const url = `${window.location.origin}/dashboard/social?post=${postId}`;
    navigator.clipboard.writeText(url);
    alert('Lien du post copié !');
    setActiveMenuId(null);
};
```

### Frontend - SocialFeed.css

#### Animation de Highlight
```css
.fb-post-card.post-highlighted {
    animation: highlightPulse 2s ease-in-out;
    border-color: var(--accent-primary);
    box-shadow: 0 0 0 4px rgba(30, 64, 175, 0.15), 0 20px 40px rgba(30, 64, 175, 0.15);
}

@keyframes highlightPulse {
    0%, 100% {
        box-shadow: 0 0 0 4px rgba(30, 64, 175, 0.15), 0 20px 40px rgba(30, 64, 175, 0.15);
    }
    50% {
        box-shadow: 0 0 0 8px rgba(30, 64, 175, 0.25), 0 25px 50px rgba(30, 64, 175, 0.25);
    }
}
```

## 🎯 Cas d'Usage

### Partage de Post
1. Utilisateur clique sur "..." sur un post
2. Sélectionne "Copier le lien"
3. Partage le lien (email, messagerie, etc.)
4. Le destinataire clique sur le lien
5. Redirection automatique vers le post avec highlight

### Navigation Directe
- Permet de bookmarker des posts spécifiques
- Facilite le partage de contenu pertinent
- Améliore l'engagement communautaire

## 🔄 Flux Utilisateur

```
┌─────────────────────┐
│  Utilisateur A      │
│  Clique "Copier"    │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Lien copié dans    │
│  le presse-papier   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Partage le lien    │
│  à Utilisateur B    │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Utilisateur B      │
│  Clique sur le lien │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Page se charge     │
│  Feed s'affiche     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Scroll automatique │
│  vers le post       │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Highlight 3s       │
│  Post centré        │
└─────────────────────┘
```

## ⚙️ Configuration

### Délais
- **Scroll delay** : 500ms (attente du chargement du DOM)
- **Highlight duration** : 3000ms (3 secondes)

### Comportement du Scroll
- **behavior** : 'smooth' (animation fluide)
- **block** : 'center' (centrage vertical)

## 🐛 Gestion des Erreurs

### Post Introuvable
Si le post n'existe pas ou a été supprimé :
- Aucune erreur affichée
- Le feed s'affiche normalement
- Pas de scroll automatique

### Chargement Lent
- Délai de 500ms pour s'assurer que le DOM est prêt
- Si le post n'est pas encore chargé, pas de scroll

## 📱 Responsive

La fonctionnalité fonctionne sur tous les appareils :
- Desktop : Scroll smooth
- Mobile : Scroll natif du navigateur
- Tablette : Comportement adaptatif

## 🎨 Design

### Couleurs
- Bordure highlight : `var(--accent-primary)` (#1e40af)
- Ombre : `rgba(30, 64, 175, 0.15-0.25)`

### Animation
- Durée : 2 secondes
- Type : ease-in-out
- Effet : Pulsation de l'ombre

## ✅ Tests

### Scénarios à Tester
1. ✅ Copier le lien d'un post
2. ✅ Ouvrir le lien dans un nouvel onglet
3. ✅ Vérifier le scroll automatique
4. ✅ Vérifier l'animation de highlight
5. ✅ Tester avec un post inexistant
6. ✅ Tester sur mobile

## 🚀 Améliorations Futures

### Possibles
- [ ] Partage direct sur réseaux sociaux
- [ ] Prévisualisation du post (Open Graph)
- [ ] Historique des posts visités
- [ ] Notification au créateur du post
- [ ] Statistiques de partage

### SEO
- [ ] Meta tags dynamiques pour chaque post
- [ ] Génération de sitemap avec les posts
- [ ] Schema.org markup pour les posts

---

**Date de création** : 13 mars 2026  
**Version** : 1.0  
**Statut** : ✅ Implémenté et fonctionnel
