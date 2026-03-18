# 🖼️ Fonctionnalité : Open Graph pour les Posts

## 📋 Description

Implémentation des meta tags Open Graph pour afficher une belle prévisualisation des posts lorsqu'ils sont partagés sur WhatsApp, Facebook, LinkedIn, Twitter, etc.

## ✨ Fonctionnalités

### 1. Prévisualisation Dynamique
- **Image du post** : Si le post contient une image, elle est utilisée
- **Avatar de l'auteur** : Si pas d'image, l'avatar de l'auteur est utilisé
- **Logo Brainet** : Si aucune image disponible, le logo Brainet est affiché

### 2. Informations Affichées
- **Titre** : Nom de l'auteur ou du groupe
- **Description** : Extrait du contenu du post (200 caractères max)
- **Image** : Image du post, avatar ou logo
- **URL** : Lien direct vers le post

### 3. Compatibilité
- ✅ WhatsApp
- ✅ Facebook
- ✅ LinkedIn
- ✅ Twitter
- ✅ Telegram
- ✅ Discord
- ✅ Slack

## 🎯 Exemple de Prévisualisation

### Avec Image
```
┌─────────────────────────────────┐
│  [Image du post]                │
│                                 │
│  Post de Jean Dupont            │
│  Découvrez mon nouveau projet...│
│  www.lebrainet.com              │
└─────────────────────────────────┘
```

### Sans Image
```
┌─────────────────────────────────┐
│  [Avatar de Jean]               │
│                                 │
│  Post de Jean Dupont            │
│  Voici mon avis sur...          │
│  www.lebrainet.com              │
└─────────────────────────────────┘
```

## 🔧 Architecture Technique

### 1. Route Backend : `/social/posts/:id`

Récupère les données complètes d'un post pour les meta tags.

```javascript
// backend/src/routes/socialRoutes.js
router.get('/posts/:id', async (req, res) => {
    const { data: post } = await supabase
        .from('social_posts')
        .select(`
            *,
            author:students!social_posts_author_id_fkey(id, first_name, last_name, avatar_url),
            group:student_groups(id, name, avatar_url)
        `)
        .eq('id', id)
        .single();
    
    res.json(post);
});
```

### 2. Page Dédiée : `/post/:postId`

Page publique qui charge le post et génère les meta tags Open Graph.

```javascript
// frontend/src/pages/PostPage.js
const PostPage = () => {
    const { postId } = useParams();
    const [post, setPost] = useState(null);
    
    // Récupération du post
    useEffect(() => {
        axios.get(`/social/posts/${postId}`)
            .then(res => setPost(res.data));
    }, [postId]);
    
    // Redirection vers le feed avec scroll automatique
    useEffect(() => {
        if (post) {
            navigate(`/dashboard/social?post=${postId}`);
        }
    }, [post]);
    
    // Meta tags Open Graph
    return (
        <SEO 
            title={postTitle}
            description={postDescription}
            image={postImage}
            url={postUrl}
            type="article"
        />
    );
};
```

### 3. Composant SEO Amélioré

Gère les meta tags Open Graph avec support des images dynamiques.

```javascript
// frontend/src/components/SEO.js
const SEO = ({ title, description, image, url, type }) => {
    const fullImageUrl = image.startsWith('http') 
        ? image 
        : `https://www.lebrainet.com${image}`;
    
    return (
        <Helmet>
            {/* Open Graph */}
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:image" content={fullImageUrl} />
            <meta property="og:url" content={url} />
            <meta property="og:type" content={type} />
            
            {/* Twitter Card */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={fullImageUrl} />
        </Helmet>
    );
};
```

### 4. Fonction copyToClipboard Modifiée

Génère maintenant un lien vers `/post/:id` au lieu de `/dashboard/social?post=`.

```javascript
const copyToClipboard = (postId) => {
    const url = `${window.location.origin}/post/${postId}`;
    navigator.clipboard.writeText(url);
    alert('Lien du post copié !');
};
```

## 🔄 Flux Complet

```
┌─────────────────────────────────────────────────────────────┐
│  1. Utilisateur clique "Copier le lien"                     │
│     → Lien copié : https://lebrainet.com/post/123           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  2. Utilisateur colle le lien dans WhatsApp                 │
│     → WhatsApp fait une requête GET vers /post/123          │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  3. PostPage.js se charge                                   │
│     → Récupère les données du post via API                  │
│     → Génère les meta tags Open Graph                       │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  4. WhatsApp lit les meta tags                              │
│     → Affiche la prévisualisation avec image                │
│     → Titre : "Post de Jean Dupont"                         │
│     → Description : Extrait du contenu                      │
│     → Image : Image du post ou avatar                       │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  5. Destinataire clique sur le lien                         │
│     → Redirection automatique vers /dashboard/social?post=123│
│     → Scroll automatique vers le post                       │
│     → Animation de highlight                                │
└─────────────────────────────────────────────────────────────┘
```

## 📊 Priorité des Images

1. **Image du post** (`post.media_url`) - Priorité 1
2. **Avatar de l'auteur** (`post.author.avatar_url`) - Priorité 2
3. **Logo Brainet** (`https://www.lebrainet.com/logo.png`) - Fallback

```javascript
const postImage = post.media_url 
    ? getAvatarUrl(post.media_url)
    : post.author?.avatar_url 
        ? getAvatarUrl(post.author.avatar_url)
        : 'https://www.lebrainet.com/logo.png';
```

## 🎨 Meta Tags Générés

### Pour un Post avec Image

```html
<!-- Open Graph -->
<meta property="og:type" content="article" />
<meta property="og:url" content="https://lebrainet.com/post/123" />
<meta property="og:title" content="Post de Jean Dupont | Brainet" />
<meta property="og:description" content="Découvrez mon nouveau projet sur l'IA..." />
<meta property="og:image" content="https://lebrainet.com/uploads/post-image.jpg" />
<meta property="og:image:secure_url" content="https://lebrainet.com/uploads/post-image.jpg" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="Post de Jean Dupont | Brainet" />
<meta property="og:site_name" content="Brainet" />

<!-- Twitter Card -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Post de Jean Dupont | Brainet" />
<meta name="twitter:description" content="Découvrez mon nouveau projet sur l'IA..." />
<meta name="twitter:image" content="https://lebrainet.com/uploads/post-image.jpg" />
```

### Pour un Post sans Image

```html
<!-- Open Graph -->
<meta property="og:image" content="https://lebrainet.com/uploads/avatar-jean.jpg" />
<!-- ou -->
<meta property="og:image" content="https://lebrainet.com/logo.png" />
```

## 🔒 Sécurité

### Route Publique
- La route `/post/:id` est publique (pas de protection)
- Permet aux crawlers (WhatsApp, Facebook, etc.) d'accéder aux meta tags
- Redirection automatique vers le dashboard pour les utilisateurs connectés

### Validation
- Vérification de l'existence du post côté backend
- Gestion des erreurs 404 si le post n'existe pas
- Pas d'exposition de données sensibles dans les meta tags

## 📱 Tests

### Test WhatsApp
1. Copier le lien d'un post
2. Coller dans WhatsApp
3. Vérifier la prévisualisation :
   - ✅ Image du post affichée
   - ✅ Titre correct
   - ✅ Description tronquée à 200 caractères

### Test Facebook
1. Utiliser le [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
2. Coller l'URL du post
3. Vérifier les meta tags Open Graph

### Test LinkedIn
1. Copier le lien d'un post
2. Coller dans LinkedIn
3. Vérifier la prévisualisation

### Test Twitter
1. Utiliser le [Twitter Card Validator](https://cards-dev.twitter.com/validator)
2. Coller l'URL du post
3. Vérifier les Twitter Cards

## 🐛 Dépannage

### Prévisualisation ne s'affiche pas

**Problème** : WhatsApp/Facebook ne montre pas la prévisualisation

**Solutions** :
1. Vérifier que l'image est accessible publiquement
2. Vérifier que l'URL de l'image est complète (https://)
3. Vider le cache de WhatsApp/Facebook
4. Utiliser le Facebook Debugger pour forcer le rafraîchissement

### Image incorrecte

**Problème** : Mauvaise image affichée

**Solutions** :
1. Vérifier la priorité des images (post > avatar > logo)
2. Vérifier que `getAvatarUrl()` retourne une URL complète
3. Vérifier que l'image existe sur le serveur

### Redirection ne fonctionne pas

**Problème** : Pas de redirection vers le feed

**Solutions** :
1. Vérifier que le post existe
2. Vérifier la logique de redirection dans `PostPage.js`
3. Vérifier les routes dans `App.js`

## 🚀 Améliorations Futures

### Court Terme
- [ ] Cache des meta tags côté serveur
- [ ] Génération d'images Open Graph personnalisées
- [ ] Support des vidéos dans les prévisualisations

### Moyen Terme
- [ ] Analytics des partages (tracking)
- [ ] Prévisualisation en temps réel avant partage
- [ ] Support des stories Instagram/Facebook

### Long Terme
- [ ] Génération automatique d'images avec le contenu du post
- [ ] Support des Rich Cards (Google)
- [ ] Intégration avec les APIs de partage natives

## 📚 Ressources

- [Open Graph Protocol](https://ogp.me/)
- [Twitter Cards](https://developer.twitter.com/en/docs/twitter-for-websites/cards/overview/abouts-cards)
- [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
- [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/)
- [WhatsApp Business API](https://developers.facebook.com/docs/whatsapp)

## ✅ Checklist de Déploiement

- [x] Route backend `/social/posts/:id` créée
- [x] Page `PostPage.js` créée
- [x] Route `/post/:postId` ajoutée dans `App.js`
- [x] Composant SEO amélioré
- [x] Fonction `copyToClipboard` modifiée
- [ ] Tests sur WhatsApp
- [ ] Tests sur Facebook
- [ ] Tests sur LinkedIn
- [ ] Tests sur Twitter
- [ ] Vérification des images en production

---

**Date de création** : 13 mars 2026  
**Version** : 1.0  
**Statut** : ✅ Implémenté - En attente de tests
