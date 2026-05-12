# Fix: Connexion Google sur Mobile (iOS/Android)

## 🐛 Problème

Quand un utilisateur essayait de se connecter avec Google depuis l'app mobile Brainet:
1. ❌ L'app quittait vers Safari
2. ❌ L'utilisateur s'authentifiait dans Safari
3. ❌ Retour sur l'app avec erreur: `Firebase: Error (auth/popup-blocked)`
4. ❌ Impossible de se connecter

## 🔍 Cause

L'app web utilisait `signInWithPopup` pour Google, qui ouvre une popup. Ce comportement n'existe pas dans une WebView mobile, forçant iOS/Android à ouvrir Safari et cassant le flux.

## ✅ Solution Implémentée

### 1. Détection de l'app native
L'app mobile injecte un marqueur global:
```javascript
window.__BRAINET_NATIVE__ // { platform: 'flutter', version: '1.0.0+1' }
```

### 2. Utilisation de `signInWithRedirect` sur mobile
```javascript
const isNativeApp = !!window.__BRAINET_NATIVE__;

if (isNativeApp) {
  // Mobile: redirect (reste dans la WebView)
  await signInWithRedirect(auth, provider);
} else {
  // Desktop: popup (comme avant)
  await signInWithPopup(auth, provider);
}
```

### 3. Gestion du résultat de redirection
```javascript
useEffect(() => {
  const handleRedirectResult = async () => {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      console.log('✅ Connexion Google via redirect réussie');
    }
  };
  handleRedirectResult();
}, []);
```

## 📁 Fichiers Modifiés

### `frontend/src/context/AuthContext.js`
- Import de `signInWithRedirect` et `getRedirectResult`
- Ajout du useEffect pour gérer le résultat de redirection
- Modification de `loginWithGoogle()` pour détecter l'app native

### `frontend/src/pages/Login.js`
- Gestion du cas `result?.redirecting` pour ne pas naviguer immédiatement
- Ajout du message d'erreur pour `auth/popup-blocked`

### `frontend/src/pages/Register.js`
- Même logique que Login.js pour l'inscription

## 🎯 Résultat

### Avant
```
1. Clic "Se connecter avec Google"
2. App quitte → Safari s'ouvre
3. Authentification Google
4. Retour app → Erreur popup-blocked
5. ❌ Échec
```

### Après
```
1. Clic "Se connecter avec Google"
2. Redirection dans la WebView (pas de Safari)
3. Authentification Google
4. Retour automatique dans l'app
5. ✅ Connecté
```

## ✅ Tests à Effectuer

### Sur Mobile (iOS/Android)
1. Ouvrir l'app Brainet
2. Cliquer sur "Se connecter avec Google"
3. ✅ Vérifier que l'app ne quitte PAS vers Safari
4. ✅ Sélectionner un compte Google
5. ✅ Vérifier que l'utilisateur est connecté dans l'app

### Sur Desktop/Web
1. Ouvrir https://www.lebrainet.com
2. Cliquer sur "Se connecter avec Google"
3. ✅ Vérifier que la popup s'ouvre (comportement normal)
4. ✅ Sélectionner un compte Google
5. ✅ Vérifier que l'utilisateur est connecté

## 🚀 Déploiement

```bash
# Sur le serveur de production
cd /chemin/vers/Brainet
./deploy-production.sh
```

Puis dans l'app mobile:
1. Vider le cache de la WebView
2. Redémarrer l'app
3. Tester la connexion Google

## 📝 Notes Techniques

- `signInWithPopup`: Ouvre une popup → Ne fonctionne pas en WebView
- `signInWithRedirect`: Redirige la page → Fonctionne en WebView
- `getRedirectResult`: Récupère le résultat après redirection
- Aucune régression sur desktop (popup toujours utilisée)

## 🔗 Références

- [Firebase Auth - signInWithRedirect](https://firebase.google.com/docs/reference/js/auth.md#signinwithredirect)
- [Firebase Auth - getRedirectResult](https://firebase.google.com/docs/reference/js/auth.md#getredirectresult)
- Issue: Connexion Google bloquée sur mobile (auth/popup-blocked)
