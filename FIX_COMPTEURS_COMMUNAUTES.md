# 🔧 Fix - Compteurs Communautés (0 membres • 0 posts)

## 🐛 Problème

Quand tu crées une communauté et publies un post, puis tu reviens au dashboard dans la section communautés, ça affiche:
```
0 membres • 0 posts
Aucune activité récente
```

Alors que la communauté a au moins 1 membre (toi) et 1 post.

---

## 🔍 Cause

Le frontend affichait `community.members_count` mais le backend renvoie `community.member_count` (sans le 's').

**Backend renvoie:**
```javascript
{
  id: "abc-123",
  name: "Ma Communauté",
  member_count: 1,  // ← Sans 's'
  ...
}
```

**Frontend attendait:**
```javascript
{
  members_count: 1  // ← Avec 's'
}
```

---

## ✅ Solution Appliquée

### Fichier Modifié: `frontend/src/components/SocialFeed.js`

**Avant:**
```javascript
<CommunityCard
    community={{
        ...community,
        posts_count: postsCount  // ← Manque members_count
    }}
/>
```

**Après:**
```javascript
<CommunityCard
    community={{
        ...community,
        members_count: community.member_count || 0,  // ← Ajouté
        posts_count: postsCount
    }}
/>
```

---

## 🎯 Résultat Attendu

Maintenant, quand tu crées une communauté:

### Avant:
```
Ma Communauté
0 membres • 0 posts
Aucune activité récente
```

### Après:
```
Ma Communauté
1 membre • 1 post
Dernier post • Il y a 2 min
```

---

## 🧪 Pour Tester

1. **Crée une communauté:**
   ```
   Dashboard → Communautés → Créer une communauté
   Nom: "Test Compteurs"
   Description: "Test"
   ```

2. **Publie un post dans la communauté:**
   ```
   Accède à la communauté
   Publie: "Premier post!"
   ```

3. **Retourne au dashboard:**
   ```
   Dashboard → Section Communautés
   ```

4. **Vérifie:**
   - ✅ "1 membre • 1 post" (au lieu de "0 membres • 0 posts")
   - ✅ "Dernier post • Il y a X min" (au lieu de "Aucune activité récente")
   - ✅ Aperçu du post visible

---

## 📊 Détails Techniques

### Backend (`studentService.js`)

La fonction `getPublicGroups()` renvoie déjà le bon compteur:

```javascript
async getPublicGroups() {
    const { data, error } = await supabase
        .from('organization_groups')
        .select(`
            *,
            members: student_groups(count)  // ← Compte les membres
        `)
        .eq('type', 'public');
    
    return data.map(group => ({
        ...group,
        member_count: group.members?.[0]?.count || 0  // ← Renvoie member_count
    }));
}
```

### Frontend (`SocialFeed.js`)

Le mapping était incomplet:

```javascript
// Ligne 2768-2780
sortedCommunities.map(({ community, latestPost, postsCount }) => {
    return (
        <CommunityCard
            community={{
                ...community,
                members_count: community.member_count || 0,  // ← Fix ici
                posts_count: postsCount
            }}
        />
    );
})
```

### Composant (`CommunityCard.js`)

Le composant affiche correctement les valeurs:

```javascript
<p className="community-meta">
    {community.members_count || 0} membres • {community.posts_count || 0} posts
</p>
```

---

## 🔄 Mise à Jour en Temps Réel

Les compteurs se mettent à jour automatiquement quand:

1. **Tu rejoins une communauté:**
   - `member_count` augmente de 1

2. **Tu publies un post:**
   - `posts_count` augmente de 1
   - Le post apparaît dans "Dernier post"

3. **Tu quittes une communauté:**
   - `member_count` diminue de 1

---

## 🐛 Autres Problèmes Potentiels

### Si les compteurs sont toujours à 0:

**Vérifier 1: Le créateur est bien membre**
```sql
-- Dans Supabase SQL Editor
SELECT 
    og.id,
    og.name,
    og.created_by,
    COUNT(sg.student_id) as member_count
FROM organization_groups og
LEFT JOIN student_groups sg ON sg.group_id = og.id
WHERE og.type = 'public'
GROUP BY og.id;
```

**Vérifier 2: Les posts sont bien liés au groupe**
```sql
SELECT 
    p.id,
    p.content,
    p.group_id,
    og.name as group_name
FROM posts p
JOIN organization_groups og ON og.id = p.group_id
WHERE p.group_id IS NOT NULL;
```

**Vérifier 3: Le cache du navigateur**
```
Ctrl + F5 (Windows)
Cmd + Shift + R (Mac)
```

---

## ✅ Checklist

- [x] Code modifié dans `SocialFeed.js`
- [x] Mapping `member_count` → `members_count` ajouté
- [x] Backend vérifié (renvoie bien `member_count`)
- [ ] Build frontend: `cd frontend && npm run build`
- [ ] Test: Créer une communauté
- [ ] Test: Publier un post
- [ ] Test: Vérifier les compteurs
- [ ] Commit et push sur GitHub

---

## 🚀 Déploiement

```bash
# Build le frontend
cd frontend
npm run build

# Redémarre le serveur si nécessaire
cd ../backend
pm2 restart brainet-api

# Teste dans le navigateur
# Vide le cache: Ctrl + F5
```

---

**Créé le:** 24 avril 2026  
**Statut:** ✅ Corrigé  
**Impact:** Affichage correct des compteurs de membres et posts  
**Prochaine étape:** Tester et valider
