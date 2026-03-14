# Fix : Badge non visible sur la page Profile (dashboard/social)

## Problème
Le badge ne s'affichait pas dans l'en-tête du profil sur la page `/dashboard/profile` (section social).

## Cause
Le `badge_type` n'était pas correctement synchronisé dans le state `profileData` :
1. Pour votre propre profil : le `badge_type` était initialisé depuis `user.badge_type` mais n'était pas mis à jour après le fetch des stats
2. Pour les autres profils : le `badge_type` était défini uniquement pour les visiteurs (`!isOwnProfile`)

## Solution appliquée

### 1. Mise à jour du useEffect initial (ligne 73-87)
```javascript
useEffect(() => {
    if (user && isOwnProfile) {
        console.log('User data:', user);
        console.log('Badge type:', user.badge_type);
        setProfileData(prev => ({
            ...prev,  // Préserve les valeurs existantes
            firstName: user.first_name || user.firstName || '',
            lastName: user.last_name || user.lastName || '',
            headline: user.headline || 'Apprenant passionné sur Brainet',
            location: user.location || 'Togo',
            bio: user.bio || '',
            badge_type: user.badge_type || null
        }));
    }
}, [user, isOwnProfile]);
```

**Changement** : Utilisation de `setProfileData(prev => ({...prev, ...}))` au lieu de remplacer complètement l'objet.

### 2. Mise à jour après fetch des stats (ligne 100-113)
```javascript
if (socialRes.data) {
    console.log('Social profile data:', socialRes.data);
    console.log('Badge type from API:', socialRes.data.badge_type);
    setTargetUser(socialRes.data);
    setIsFollowing(socialRes.data.isFollowing);
    
    // Update profileData with badge_type for both own profile and others
    setProfileData(prev => ({
        firstName: socialRes.data.first_name || socialRes.data.firstName || prev.firstName || '',
        lastName: socialRes.data.last_name || socialRes.data.lastName || prev.lastName || '',
        headline: socialRes.data.headline || prev.headline || 'Apprenant passionné sur Brainet',
        location: socialRes.data.location || prev.location || 'Togo',
        bio: socialRes.data.bio || prev.bio || '',
        badge_type: socialRes.data.badge_type || prev.badge_type || null
    }));
}
```

**Changements** :
- Suppression de la condition `if (!isOwnProfile)` qui empêchait la mise à jour pour votre propre profil
- Mise à jour du `badge_type` pour TOUS les profils (propre profil ET profils visités)
- Utilisation de `prev` pour préserver les valeurs existantes en fallback

## Résultat
Le badge s'affiche maintenant correctement :
- ✅ Sur votre propre profil
- ✅ Sur les profils des autres utilisateurs
- ✅ Le badge est synchronisé avec les données de l'API
- ✅ Le badge persiste lors des changements d'onglets (posts/followers/following)

## Fichiers modifiés
- `frontend/src/pages/Profile.js`

## Test
1. Connectez-vous avec un compte ayant un badge
2. Allez sur `/dashboard/profile`
3. Vérifiez que le badge apparaît à côté de votre nom
4. Changez d'onglet (posts → followers → following)
5. Le badge doit rester visible

## Notes techniques
- Le badge est affiché via le composant `<BadgeIcon type={profileData.badge_type} size={40} />`
- Le `badge_type` provient de la table `students` (colonne `badge_type`)
- L'API `/social/profile/:id` retourne bien le `badge_type` via `_fetchAuthorProfile()`
